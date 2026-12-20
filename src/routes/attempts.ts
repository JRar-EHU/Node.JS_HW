import { Router } from 'express';
import { submitAnswer } from '../attempts/attempts.repository.ts';
import { isPositiveInteger, isNonNegativeInteger, isValidUserName } from '../validation.ts';
import { logEvent, buildAnswerSubmittedPayload } from '../mongo/Event.ts';

export const attemptsRouter = Router();

attemptsRouter.post('/', async (req, res) => {
    const { questionId, selectedOptionId, userName, timeSpentMs } = req.body ?? {};

    if (!isPositiveInteger(questionId)) {
        return res.status(400).json({ error: '"questionId" must be a positive integer' });
    }
    if (!isPositiveInteger(selectedOptionId)) {
        return res.status(400).json({ error: '"selectedOptionId" must be a positive integer' });
    }
    if (!isValidUserName(userName)) {
        return res.status(400).json({ error: '"userName" must be a string of 2 to 50 characters' });
    }

    let time: number | null = null;
    if (timeSpentMs !== undefined && timeSpentMs !== null) {
        if (!isNonNegativeInteger(timeSpentMs)) {
            return res.status(400).json({ error: '"timeSpentMs" must be a non-negative integer' });
        }
        time = timeSpentMs;
    }

    const result = await submitAnswer({ questionId, selectedOptionId, userName, timeSpentMs: time });
    if (!result) {
        return res.status(404).json({ error: 'Question or option not found' });
    }

    try {
        await logEvent(
            'answer_submitted',
            buildAnswerSubmittedPayload(questionId, result.attemptId, selectedOptionId, result.correct, time),
            { userName, userAgent: req.headers['user-agent'] },
        );
    } catch (err) {
        console.error('Failed to log answer_submitted event:', err);
    }

    return res.status(201).json({
        correct: result.correct,
        correctOptionId: result.correctOptionId,
        explanation: result.explanation,
    });
});
