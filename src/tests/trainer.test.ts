import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import type { Server } from 'node:http';
import { createTrainerApp } from '../trainerApp.ts';
import { connectMongo, disconnectMongo } from '../mongo/connection.ts';
import { Event } from '../mongo/Event.ts';
import { pool, db } from '../db.ts';
import { answerOptions, attempts } from '../schema.ts';
import type { Topic, RandomQuestion, AttemptResponse } from '../trainer-types.ts';
import { eq, and, desc } from 'drizzle-orm';

let server: Server;
let baseUrl: string;

beforeAll(async () => {
    await connectMongo();
    server = createTrainerApp().listen(0, '127.0.0.1');
    await new Promise<void>((r) => server.once('listening', () => r()));
    const a = server.address();
    if (!a || typeof a === 'string') throw new Error('bad addr');
    baseUrl = `http://127.0.0.1:${a.port}`;
});

afterAll(async () => {
    await pool.query('DELETE FROM attempts');
    await Event.deleteMany({});
    await new Promise<void>((r) => server.close(() => r()));
    await disconnectMongo();
    await pool.end();
});

const JSON_HEADER = { 'Content-Type': 'application/json' };

interface ApiErrorBody {
    error: string;
}

async function json<T>(res: Response): Promise<T> {
    return (await res.json()) as T;
}

async function getRandomQuestion(topic: string, level: string) {
    const res = await fetch(
        `${baseUrl}/questions/random?topic=${encodeURIComponent(topic)}&level=${level}`,
    );
    return { status: res.status, body: await json<RandomQuestion>(res) };
}

async function findCorrectOptionId(questionId: number): Promise<number> {
    const rows = await db
        .select({ id: answerOptions.id })
        .from(answerOptions)
        .where(and(eq(answerOptions.questionId, questionId), eq(answerOptions.isCorrect, true)));
    if (rows.length === 0) throw new Error(`no correct option for question ${questionId}`);
    return rows[0].id;
}

async function postAttempts(body: Record<string, unknown>) {
    const res = await fetch(`${baseUrl}/attempts`, {
        method: 'POST',
        headers: JSON_HEADER,
        body: JSON.stringify(body),
    });
    return { status: res.status, body: await json<AttemptResponse>(res) };
}

async function postSkip(id: string, body: Record<string, unknown>) {
    const res = await fetch(`${baseUrl}/questions/${id}/skip`, {
        method: 'POST',
        headers: JSON_HEADER,
        body: JSON.stringify(body),
    });
    return { status: res.status, body: await res.text() };
}

describe('GET /topics', () => {
    test('200 with 5 topics in name-ASC order, only slug/name', async () => {
        const res = await fetch(`${baseUrl}/topics`);
        expect(res.status).toBe(200);
        const body = await json<Topic[]>(res);
        expect(Array.isArray(body)).toBe(true);
        expect(body).toHaveLength(5);
        for (const item of body) {
            expect(Object.keys(item).sort()).toEqual(['name', 'slug']);
            expect(typeof item.slug).toBe('string');
            expect(typeof item.name).toBe('string');
        }
        expect(body.map((t) => t.slug)).toEqual([
            'algorithms',
            'databases',
            'javascript',
            'nodejs',
            'typescript',
        ]);
    });
});

describe('GET /questions/random', () => {
    test('200 for javascript/junior with 4 shuffled options (only id/body)', async () => {
        const { status, body } = await getRandomQuestion('javascript', 'junior');
        expect(status).toBe(200);
        expect(typeof body.id).toBe('number');
        expect(typeof body.body).toBe('string');
        expect(body.options).toHaveLength(4);
        for (const opt of body.options) {
            expect(Object.keys(opt).sort()).toEqual(['body', 'id']);
            expect(typeof opt.id).toBe('number');
            expect(typeof opt.body).toBe('string');
        }
        expect(body.options.map((o) => o.id).sort((a: number, b: number) => a - b)).toEqual([
            1, 2, 3, 4,
        ]);
    });

    test('400 when topic is missing', async () => {
        const res = await fetch(`${baseUrl}/questions/random?level=junior`);
        expect(res.status).toBe(400);
    });

    test('400 when level=expert', async () => {
        const res = await fetch(`${baseUrl}/questions/random?topic=javascript&level=expert`);
        expect(res.status).toBe(400);
    });

    test('404 when topic=nope', async () => {
        const res = await fetch(`${baseUrl}/questions/random?topic=nope&level=junior`);
        expect(res.status).toBe(404);
        const body = await json<ApiErrorBody>(res);
        expect(body.error).toContain('No active questions');
    });

    test('404 when topic=nodejs&level=senior', async () => {
        const res = await fetch(`${baseUrl}/questions/random?topic=nodejs&level=senior`);
        expect(res.status).toBe(404);
        const body = await json<ApiErrorBody>(res);
        expect(body.error).toContain('No active questions');
    });
});

describe('POST /attempts', () => {
    test('201 valid returns { correct, correctOptionId, explanation }', async () => {
        const { body: q } = await getRandomQuestion('javascript', 'junior');
        const correctId = await findCorrectOptionId(q.id);
        const { status, body } = await postAttempts({
            questionId: q.id,
            selectedOptionId: correctId,
            userName: 'Anna',
            timeSpentMs: 1200,
        });
        expect(status).toBe(201);
        expect(typeof body.correct).toBe('boolean');
        expect(typeof body.correctOptionId).toBe('number');
        expect(typeof body.explanation).toBe('string');
    });

    test('201 and correct===true when the correct option is submitted', async () => {
        const { body: q } = await getRandomQuestion('javascript', 'junior');
        const correctId = await findCorrectOptionId(q.id);
        const { status, body } = await postAttempts({
            questionId: q.id,
            selectedOptionId: correctId,
            userName: 'Bob',
        });
        expect(status).toBe(201);
        expect(body.correct).toBe(true);
        expect(body.correctOptionId).toBe(correctId);
    });

    test('201 and correct===false when a wrong option is submitted', async () => {
        const { body: q } = await getRandomQuestion('javascript', 'junior');
        const correctId = await findCorrectOptionId(q.id);
        const allOptions = await db
            .select({ id: answerOptions.id })
            .from(answerOptions)
            .where(eq(answerOptions.questionId, q.id));
        const wrong = allOptions.find((o) => o.id !== correctId);
        if (!wrong) throw new Error('no wrong option found');
        const { status, body } = await postAttempts({
            questionId: q.id,
            selectedOptionId: wrong.id,
            userName: 'Cara',
        });
        expect(status).toBe(201);
        expect(body.correct).toBe(false);
        expect(body.correctOptionId).toBe(correctId);
    });

    test('400 when userName is missing', async () => {
        const { body: q } = await getRandomQuestion('javascript', 'junior');
        const correctId = await findCorrectOptionId(q.id);
        const { status } = await postAttempts({ questionId: q.id, selectedOptionId: correctId });
        expect(status).toBe(400);
    });

    test('400 when userName="A"', async () => {
        const { body: q } = await getRandomQuestion('javascript', 'junior');
        const correctId = await findCorrectOptionId(q.id);
        const { status } = await postAttempts({
            questionId: q.id,
            selectedOptionId: correctId,
            userName: 'A',
        });
        expect(status).toBe(400);
    });

    test('400 when timeSpentMs=-1', async () => {
        const { body: q } = await getRandomQuestion('javascript', 'junior');
        const correctId = await findCorrectOptionId(q.id);
        const { status } = await postAttempts({
            questionId: q.id,
            selectedOptionId: correctId,
            userName: 'Dana',
            timeSpentMs: -1,
        });
        expect(status).toBe(400);
    });

    test('400 when questionId is not an integer', async () => {
        const { status } = await postAttempts({ questionId: 1.5, selectedOptionId: 1, userName: 'Eve' });
        expect(status).toBe(400);
    });

    test('400 when selectedOptionId is not an integer', async () => {
        const { body: q } = await getRandomQuestion('javascript', 'junior');
        const { status } = await postAttempts({
            questionId: q.id,
            selectedOptionId: 1.5,
            userName: 'Eve',
        });
        expect(status).toBe(400);
    });

    test('400 for malformed JSON body', async () => {
        const res = await fetch(`${baseUrl}/attempts`, {
            method: 'POST',
            headers: JSON_HEADER,
            body: '{questionId:1}',
        });
        expect(res.status).toBe(400);
        const body = await json<ApiErrorBody>(res);
        expect(body.error).toBe('Invalid JSON body');
    });

    test('404 when selectedOptionId=999999 does not belong to the question', async () => {
        const { body: q } = await getRandomQuestion('javascript', 'junior');
        const res = await fetch(`${baseUrl}/attempts`, {
            method: 'POST',
            headers: JSON_HEADER,
            body: JSON.stringify({ questionId: q.id, selectedOptionId: 999999, userName: 'Finn' }),
        });
        expect(res.status).toBe(404);
        const body = await json<ApiErrorBody>(res);
        expect(body.error).toBe('Question or option not found');
    });

    test('404 when questionId=999999 does not exist', async () => {
        const res = await fetch(`${baseUrl}/attempts`, {
            method: 'POST',
            headers: JSON_HEADER,
            body: JSON.stringify({ questionId: 999999, selectedOptionId: 1, userName: 'Gina' }),
        });
        expect(res.status).toBe(404);
        const body = await json<ApiErrorBody>(res);
        expect(body.error).toBe('Question or option not found');
    });

    test('logs an answer_submitted event to Mongo', async () => {
        const { body: q } = await getRandomQuestion('javascript', 'junior');
        const correctId = await findCorrectOptionId(q.id);
        const userName = 'Hana';
        const timeSpentMs = 1500;
        const res = await fetch(`${baseUrl}/attempts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'User-Agent': 'jest-integration-test' },
            body: JSON.stringify({ questionId: q.id, selectedOptionId: correctId, userName, timeSpentMs }),
        });
        expect(res.status).toBe(201);
        const body = await json<AttemptResponse>(res);

        const [latest] = await db
            .select({ id: attempts.id })
            .from(attempts)
            .orderBy(desc(attempts.id))
            .limit(1);
        const attemptId = latest.id;

        const doc = await Event.findOne({ type: 'answer_submitted', 'payload.attemptId': attemptId }).lean();
        expect(doc).not.toBeNull();
        expect(doc!.userName).toBe(userName);
        expect(doc!.userAgent).toBe('jest-integration-test');
        expect(doc!.payload).toMatchObject({
            questionId: q.id,
            attemptId,
            optionId: correctId,
            isCorrect: body.correct,
            timeSpentMs,
        });
    });
});

describe('POST /questions/:id/skip', () => {
    test('204 with no body for a valid id', async () => {
        const { body: q } = await getRandomQuestion('javascript', 'junior');
        const { status, body } = await postSkip(String(q.id), { userName: 'Anna' });
        expect(status).toBe(204);
        expect(body).toBe('');
    });

    test('400 for a non-integer id (/questions/abc/skip)', async () => {
        const { status } = await postSkip('abc', { userName: 'Anna' });
        expect(status).toBe(400);
    });

    test('400 when userName is missing', async () => {
        const { body: q } = await getRandomQuestion('javascript', 'junior');
        const { status } = await postSkip(String(q.id), {});
        expect(status).toBe(400);
    });

    test('404 for a non-existent id (999999)', async () => {
        const { status } = await postSkip('999999', { userName: 'Anna' });
        expect(status).toBe(404);
    });
});

describe('Routing', () => {
    test('404 for GET /nope', async () => {
        const res = await fetch(`${baseUrl}/nope`);
        expect(res.status).toBe(404);
        expect(await res.json()).toEqual({ error: 'Not Found' });
    });
});
