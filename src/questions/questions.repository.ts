import { and, eq } from 'drizzle-orm';
import { db } from '../db.ts';
import { topics, questions, answerOptions } from '../schema.ts';
import type { Level, RandomQuestion } from '../trainer-types.ts';

export function shuffle<T>(items: readonly T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

export async function getRandomQuestion(
    topicSlug: string,
    level: Level,
): Promise<RandomQuestion | null> {
    const topicRows = await db
        .select({ id: topics.id })
        .from(topics)
        .where(eq(topics.slug, topicSlug))
        .limit(1);
    if (topicRows.length === 0) return null;

    const questionIds = await db
        .select({ id: questions.id })
        .from(questions)
        .where(
            and(
                eq(questions.topicId, topicRows[0].id),
                eq(questions.level, level),
                eq(questions.isActive, true),
            ),
        );
    if (questionIds.length === 0) return null;

    const chosen = questionIds[Math.floor(Math.random() * questionIds.length)];

    const [question] = await db
        .select({ id: questions.id, body: questions.body, codeSnippet: questions.codeSnippet })
        .from(questions)
        .where(eq(questions.id, chosen.id));

    const options = await db
        .select({ id: answerOptions.id, body: answerOptions.body })
        .from(answerOptions)
        .where(eq(answerOptions.questionId, chosen.id));

    return {
        id: question.id,
        body: question.body,
        codeSnippet: question.codeSnippet,
        options: shuffle(options),
    };
}

export async function getQuestionTopicAndLevel(
    questionId: number,
): Promise<{ topic: string; level: Level } | null> {
    const rows = await db
        .select({ slug: topics.slug, level: questions.level })
        .from(questions)
        .innerJoin(topics, eq(questions.topicId, topics.id))
        .where(eq(questions.id, questionId))
        .limit(1);
    return rows[0] ? { topic: rows[0].slug, level: rows[0].level } : null;
}
