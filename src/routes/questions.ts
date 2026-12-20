import { Router } from 'express';
import { getRandomQuestion, getQuestionTopicAndLevel } from '../questions/questions.repository.ts';
import { isValidLevel, isPositiveInteger, isValidUserName } from '../validation.ts';
import {
    logEvent,
    buildQuestionShownPayload,
    buildQuestionSkippedPayload,
} from '../mongo/Event.ts';
import type { EventType, EventPayload, EventMeta } from '../trainer-types.ts';

async function safeLog(type: EventType, payload: EventPayload, meta: EventMeta) {
    try {
        await logEvent(type, payload, meta);
    } catch (err) {
        console.error(`Failed to log ${type} event:`, err);
    }
}

export const questionsRouter = Router();

questionsRouter.get('/random', async (req, res) => {
    const topic = req.query.topic;
    const level = req.query.level;

    if (typeof topic !== 'string' || topic.length === 0) {
        return res.status(400).json({ error: 'Query parameter "topic" (slug) is required' });
    }
    if (!isValidLevel(level)) {
        return res
            .status(400)
            .json({ error: 'Query parameter "level" is required and must be one of: junior, middle, senior' });
    }

    const question = await getRandomQuestion(topic, level);
    if (!question) {
        return res.status(404).json({ error: 'No active questions for this topic and level' });
    }

    await safeLog('question_shown', buildQuestionShownPayload(question.id, topic, level), {
        userAgent: req.headers['user-agent'],
    });

    return res.json({
        id: question.id,
        body: question.body,
        codeSnippet: question.codeSnippet ?? undefined,
        options: question.options,
    });
});

questionsRouter.post('/:id/skip', async (req, res) => {
    const id = Number(req.params.id);
    if (!isPositiveInteger(id)) {
        return res.status(400).json({ error: '"id" must be a positive integer' });
    }

    const { userName } = req.body ?? {};
    if (!isValidUserName(userName)) {
        return res.status(400).json({ error: '"userName" must be a string of 2 to 50 characters' });
    }

    const info = await getQuestionTopicAndLevel(id);
    if (!info) {
        return res.status(404).json({ error: 'Question not found' });
    }

    await safeLog('question_skipped', buildQuestionSkippedPayload(id, info.topic, info.level), {
        userName,
        userAgent: req.headers['user-agent'],
    });

    return res.status(204).end();
});
