import { asc } from 'drizzle-orm';
import { db } from '../db.ts';
import { topics } from '../schema.ts';
import type { Topic } from '../trainer-types.ts';

export async function listTopics(): Promise<Topic[]> {
    return db
        .select({ slug: topics.slug, name: topics.name })
        .from(topics)
        .orderBy(asc(topics.name));
}
