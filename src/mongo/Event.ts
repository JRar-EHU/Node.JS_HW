import mongoose from 'mongoose';
import type { EventType, EventMeta, EventPayload } from '../trainer-types.ts';

const eventSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            required: true,
            enum: ['question_shown', 'answer_submitted', 'question_skipped'],
            index: true,
        },
        userName: { type: String },
        userAgent: { type: String },
        payload: { type: mongoose.Schema.Types.Mixed, required: true },
    },
    {
        collection: 'events',
        timestamps: { createdAt: true, updatedAt: false },
    },
);

eventSchema.index({ createdAt: -1 });

export const Event = mongoose.model('Event', eventSchema);

export async function logEvent(
    type: EventType,
    payload: EventPayload,
    meta: EventMeta = {},
): Promise<void> {
    await Event.create({
        type,
        payload,
        userName: meta.userName,
        userAgent: meta.userAgent,
    });
}

export function buildQuestionShownPayload(
    questionId: number,
    topic: string,
    level: string,
): EventPayload {
    return { questionId, topic, level };
}

export function buildAnswerSubmittedPayload(
    questionId: number,
    attemptId: number,
    optionId: number,
    isCorrect: boolean,
    timeSpentMs: number | null,
): EventPayload {
    return { questionId, attemptId, optionId, isCorrect, timeSpentMs };
}

export function buildQuestionSkippedPayload(
    questionId: number,
    topic: string,
    level: string,
): EventPayload {
    return { questionId, topic, level };
}
