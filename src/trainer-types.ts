export const LEVELS = ['junior', 'middle', 'senior'] as const;

export type Level = (typeof LEVELS)[number];

export interface Topic {
    slug: string;
    name: string;
}

export interface QuestionOption {
    id: number;
    body: string;
}

export interface RandomQuestion {
    id: number;
    body: string;
    codeSnippet: string | null;
    options: QuestionOption[];
}

export interface AttemptResponse {
    correct: boolean;
    correctOptionId: number;
    explanation: string;
}

export interface SubmitAnswerInput {
    questionId: number;
    selectedOptionId: number;
    userName: string;
    timeSpentMs: number | null;
}

export interface SubmitResult extends AttemptResponse {
    attemptId: number;
}

export type EventType = 'question_shown' | 'answer_submitted' | 'question_skipped';

export interface EventMeta {
    userName?: string;
    userAgent?: string;
}

export type EventPayload = Record<string, unknown>;
