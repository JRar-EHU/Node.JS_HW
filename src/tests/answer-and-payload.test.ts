import { describe, test, expect } from '@jest/globals';
import { isAnswerCorrect } from '../attempts/attempts.repository.ts';
import {
    buildQuestionShownPayload,
    buildAnswerSubmittedPayload,
    buildQuestionSkippedPayload,
} from '../mongo/Event.ts';

describe('isAnswerCorrect', () => {
    test('selected equals correct → true', () => {
        expect(isAnswerCorrect(2, 2)).toBe(true);
    });

    test('selected differs from correct → false', () => {
        expect(isAnswerCorrect(1, 2)).toBe(false);
    });
});

describe('payload builders', () => {
    test('buildQuestionShownPayload', () => {
        expect(buildQuestionShownPayload(1, 'js', 'junior')).toEqual({
            questionId: 1,
            topic: 'js',
            level: 'junior',
        });
    });

    test('buildAnswerSubmittedPayload', () => {
        expect(buildAnswerSubmittedPayload(1, 5, 2, true, 1200)).toEqual({
            questionId: 1,
            attemptId: 5,
            optionId: 2,
            isCorrect: true,
            timeSpentMs: 1200,
        });
    });

    test('buildQuestionSkippedPayload', () => {
        expect(buildQuestionSkippedPayload(3, 'algo', 'middle')).toEqual({
            questionId: 3,
            topic: 'algo',
            level: 'middle',
        });
    });
});
