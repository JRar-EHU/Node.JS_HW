import { db, pool } from './db.ts';
import { topics, questions, answerOptions } from './schema.ts';
import type { Level, Topic } from './trainer-types.ts';

interface OptionSeed {
  position: number;
  body: string;
  isCorrect: boolean;
}

interface QuestionSeed {
  slug: string;
  level: Level;
  body: string;
  codeSnippet: string | null;
  explanation: string;
  options: OptionSeed[];
}

const topicSeed: Topic[] = [
  { slug: 'javascript', name: 'JavaScript' },
  { slug: 'typescript', name: 'TypeScript' },
  { slug: 'nodejs', name: 'Node.js' },
  { slug: 'databases', name: 'Databases' },
  { slug: 'algorithms', name: 'Algorithms' },
];

const questionSeed: QuestionSeed[] = [
  {
    slug: 'javascript',
    level: 'junior',
    body: 'What does `typeof null` return in JavaScript?',
    codeSnippet: null,
    explanation:
      'Due to a historical bug, `typeof null` returns the string "object" instead of "null". The behavior is kept for backward compatibility.',
    options: [
      { position: 1, body: 'null', isCorrect: false },
      { position: 2, body: 'object', isCorrect: true },
      { position: 3, body: 'undefined', isCorrect: false },
      { position: 4, body: 'number', isCorrect: false },
    ],
  },
  {
    slug: 'javascript',
    level: 'middle',
    body: 'What is the output of this comparison?',
    codeSnippet: 'console.log(0.1 + 0.2 === 0.3);',
    explanation:
      '0.1 and 0.2 cannot be represented exactly in binary floating point; their sum is 0.30000000000000004, so the comparison is false.',
    options: [
      { position: 1, body: 'true', isCorrect: false },
      { position: 2, body: 'false', isCorrect: true },
      { position: 3, body: 'TypeError', isCorrect: false },
      { position: 4, body: 'NaN', isCorrect: false },
    ],
  },
  {
    slug: 'javascript',
    level: 'senior',
    body: 'What happens when Promise.all receives an array containing a rejected promise?',
    codeSnippet: null,
    explanation:
      'Promise.all rejects as soon as any input promise rejects, with the reason of the first rejection. Use Promise.allSettled to wait for all results.',
    options: [
      { position: 1, body: 'It rejects with the first rejection reason', isCorrect: true },
      { position: 2, body: 'It resolves with null', isCorrect: false },
      { position: 3, body: 'It resolves with undefined in that slot', isCorrect: false },
      { position: 4, body: 'It never settles', isCorrect: false },
    ],
  },
  {
    slug: 'typescript',
    level: 'junior',
    body: 'Which utility type makes every property of a type optional?',
    codeSnippet: null,
    explanation:
      'Partial<T> maps each property to an optional version. Required<T> is the opposite; Readonly<T> makes properties read-only.',
    options: [
      { position: 1, body: 'Partial', isCorrect: true },
      { position: 2, body: 'Required', isCorrect: false },
      { position: 3, body: 'Readonly', isCorrect: false },
      { position: 4, body: 'Record', isCorrect: false },
    ],
  },
  {
    slug: 'typescript',
    level: 'middle',
    body: 'What must you do before using a value typed as unknown?',
    codeSnippet: null,
    explanation:
      'unknown is the type-safe counterpart of any: you must narrow or assert its type before operating on it.',
    options: [
      { position: 1, body: 'Narrow or assert its type', isCorrect: true },
      { position: 2, body: 'Nothing, it behaves like any', isCorrect: false },
      { position: 3, body: 'Cast it to never', isCorrect: false },
      { position: 4, body: 'Assign it to any variable', isCorrect: false },
    ],
  },
  {
    slug: 'typescript',
    level: 'senior',
    body: 'What does the satisfies operator do?',
    codeSnippet: null,
    explanation:
      'satisfies checks that an expression matches a type while preserving the narrower literal (inferred) type, unlike an annotation which widens it.',
    options: [
      { position: 1, body: 'Checks compatibility while keeping the inferred literal type', isCorrect: true },
      { position: 2, body: 'Casts a value to a type', isCorrect: false },
      { position: 3, body: 'Widens a value to a union', isCorrect: false },
      { position: 4, body: 'Declares a new type alias', isCorrect: false },
    ],
  },
  {
    slug: 'nodejs',
    level: 'junior',
    body: 'Which call returns the current working directory in Node.js?',
    codeSnippet: null,
    explanation:
      'process.cwd() returns the process working directory. __dirname is the directory of the current module file, which is not the same.',
    options: [
      { position: 1, body: 'process.cwd()', isCorrect: true },
      { position: 2, body: '__dirname', isCorrect: false },
      { position: 3, body: 'os.homedir()', isCorrect: false },
      { position: 4, body: 'path.resolve()', isCorrect: false },
    ],
  },
  {
    slug: 'nodejs',
    level: 'middle',
    body: 'When does a callback passed to process.nextTick run?',
    codeSnippet: null,
    explanation:
      'process.nextTick schedules the callback to run after the current operation completes and before the event loop continues, ahead of setImmediate and timers.',
    options: [
      { position: 1, body: 'After the current operation, before the event loop continues', isCorrect: true },
      { position: 2, body: 'On the next loop iteration after timers', isCorrect: false },
      { position: 3, body: 'Only after the event loop is empty', isCorrect: false },
      { position: 4, body: 'Synchronously inside the call', isCorrect: false },
    ],
  },
  {
    slug: 'databases',
    level: 'junior',
    body: 'Which SQL clause filters rows before aggregation?',
    codeSnippet: null,
    explanation: 'WHERE filters rows before grouping; HAVING filters groups after aggregation.',
    options: [
      { position: 1, body: 'WHERE', isCorrect: true },
      { position: 2, body: 'HAVING', isCorrect: false },
      { position: 3, body: 'ORDER BY', isCorrect: false },
      { position: 4, body: 'LIMIT', isCorrect: false },
    ],
  },
  {
    slug: 'databases',
    level: 'middle',
    body: 'In ACID, what does the letter A stand for?',
    codeSnippet: null,
    explanation: 'A stands for Atomicity: a transaction is all-or-nothing.',
    options: [
      { position: 1, body: 'Atomicity', isCorrect: true },
      { position: 2, body: 'Availability', isCorrect: false },
      { position: 3, body: 'Agility', isCorrect: false },
      { position: 4, body: 'Associativity', isCorrect: false },
    ],
  },
  {
    slug: 'algorithms',
    level: 'junior',
    body: 'What is the time complexity of binary search on a sorted array?',
    codeSnippet: null,
    explanation: 'Binary search halves the search space each step, giving O(log n) time complexity.',
    options: [
      { position: 1, body: 'O(log n)', isCorrect: true },
      { position: 2, body: 'O(n)', isCorrect: false },
      { position: 3, body: 'O(n log n)', isCorrect: false },
      { position: 4, body: 'O(1)', isCorrect: false },
    ],
  },
  {
    slug: 'algorithms',
    level: 'middle',
    body: 'Which data structure follows the LIFO principle?',
    codeSnippet: null,
    explanation: 'A stack is last-in-first-out; a queue is first-in-first-out.',
    options: [
      { position: 1, body: 'Stack', isCorrect: true },
      { position: 2, body: 'Queue', isCorrect: false },
      { position: 3, body: 'Hash table', isCorrect: false },
      { position: 4, body: 'Binary tree', isCorrect: false },
    ],
  },
];

const existing = await db.select({ id: topics.id }).from(topics).limit(1);
if (existing.length > 0) {
  console.log('Already seeded, skipping');
  await pool.end();
  process.exit(0);
}

const summary = await db.transaction(async (tx) => {
  const insertedTopics = await tx
    .insert(topics)
    .values(topicSeed)
    .returning({ id: topics.id, slug: topics.slug });

  const topicIdBySlug = new Map(insertedTopics.map((t) => [t.slug, t.id]));

  let questionCount = 0;
  let optionCount = 0;

  for (const q of questionSeed) {
    const topicId = topicIdBySlug.get(q.slug);
    if (topicId === undefined) {
      throw new Error(`Unknown topic slug: ${q.slug}`);
    }

    const [insertedQuestion] = await tx
      .insert(questions)
      .values({
        topicId,
        level: q.level,
        body: q.body,
        codeSnippet: q.codeSnippet,
        explanation: q.explanation,
        isActive: true,
      })
      .returning({ id: questions.id });

    questionCount += 1;

    await tx.insert(answerOptions).values(
      q.options.map((o) => ({
        questionId: insertedQuestion.id,
        body: o.body,
        isCorrect: o.isCorrect,
        position: o.position,
      })),
    );

    optionCount += q.options.length;
  }

  return { topics: insertedTopics.length, questions: questionCount, options: optionCount };
});

console.log(
  `Seed complete: ${summary.topics} topics, ${summary.questions} questions, ${summary.options} answer_options`,
);

await pool.end();
