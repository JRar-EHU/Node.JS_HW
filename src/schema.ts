import { sql } from 'drizzle-orm';
import {
  pgTable, pgEnum, smallint, integer, bigint, text, boolean, timestamp,
  unique, check, foreignKey,
} from 'drizzle-orm/pg-core';

export const questionLevelEnum = pgEnum('question_level', ['junior', 'middle', 'senior']);

export const topics = pgTable('topics', {
  id: smallint('id').primaryKey().generatedAlwaysAsIdentity(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check('topics_slug_check', sql`${t.slug} ~ '^[a-z0-9-]+$'`),
]);

export const questions = pgTable('questions', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  topicId: smallint('topic_id').notNull().references(() => topics.id, { onDelete: 'restrict' }),
  level: questionLevelEnum('level').notNull(),
  body: text('body').notNull(),
  codeSnippet: text('code_snippet'),
  explanation: text('explanation').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check('questions_body_length_check', sql`char_length(${t.body}) >= 10`),
]);

export const answerOptions = pgTable('answer_options', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  isCorrect: boolean('is_correct').notNull().default(false),
  position: smallint('position').notNull(),
}, (t) => [
  check('answer_options_position_check', sql`${t.position} > 0`),
  unique('answer_options_question_position_unique').on(t.questionId, t.position),
  unique('answer_options_id_question_unique').on(t.id, t.questionId),
]);

export const attempts = pgTable('attempts', {
  id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'restrict' }),
  selectedOptionId: integer('selected_option_id').notNull(),
  userName: text('user_name').notNull(),
  timeSpentMs: integer('time_spent_ms'),
  answeredAt: timestamp('answered_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check('attempts_user_name_length_check', sql`char_length(${t.userName}) between 2 and 50`),
  check('attempts_time_spent_ms_check', sql`${t.timeSpentMs} >= 0`),
  foreignKey({
    name: 'attempts_selected_option_fk',
    columns: [t.selectedOptionId, t.questionId],
    foreignColumns: [answerOptions.id, answerOptions.questionId],
  }),
]);

export type Attempt = typeof attempts.$inferInsert;
