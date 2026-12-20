import { Router } from 'express';
import { listTopics } from '../topics/topics.repository.ts';

export const topicsRouter = Router();

topicsRouter.get('/', async (_req, res) => {
    const topics = await listTopics();
    res.json(topics);
});
