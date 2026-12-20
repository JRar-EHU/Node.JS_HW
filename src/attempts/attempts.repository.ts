import { and, eq } from 'drizzle-orm';
import { db } from '../db.ts';
import { questions, answerOptions, attempts } from '../schema.ts';
import type { SubmitAnswerInput, SubmitResult } from '../trainer-types.ts';

export function isAnswerCorrect(selectedOptionId: number, correctOptionId: number): boolean {
    return selectedOptionId === correctOptionId;
}

export async function submitAnswer(input: SubmitAnswerInput): Promise<SubmitResult | null> {
    const [question] = await db
        .select({ id: questions.id, explanation: questions.explanation })
        .from(questions)
        .where(and(eq(questions.id, input.questionId), eq(questions.isActive, true)))
        .limit(1);
    if (!question) return null;

    const [correctOption] = await db
        .select({ id: answerOptions.id })
        .from(answerOptions)
        .where(and(eq(answerOptions.questionId, input.questionId), eq(answerOptions.isCorrect, true)))
        .limit(1);
    if (!correctOption) return null;

    const [selectedOption] = await db
        .select({ id: answerOptions.id })
        .from(answerOptions)
        .where(
            and(
                eq(answerOptions.id, input.selectedOptionId),
                eq(answerOptions.questionId, input.questionId),
            ),
        )
        .limit(1);
    if (!selectedOption) return null;

    const [inserted] = await db
        .insert(attempts)
        .values({
            questionId: input.questionId,
            selectedOptionId: input.selectedOptionId,
            userName: input.userName,
            timeSpentMs: input.timeSpentMs,
        })
        .returning({ id: attempts.id });

    return {
        attemptId: inserted.id,
        correct: isAnswerCorrect(input.selectedOptionId, correctOption.id),
        correctOptionId: correctOption.id,
        explanation: question.explanation,
    };
}
