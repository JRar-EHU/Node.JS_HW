import express, { type Request, type Response, type NextFunction } from 'express';
import { topicsRouter } from './routes/topics.ts';
import { questionsRouter } from './routes/questions.ts';
import { attemptsRouter } from './routes/attempts.ts';

interface HttpErrorLike {
    status?: unknown;
    statusCode?: unknown;
    type?: unknown;
}

function clientError(err: unknown): { status: number; message: string } | null {
    if (typeof err !== 'object' || err === null) return null;
    const e = err as HttpErrorLike;
    const status = typeof e.statusCode === 'number' ? e.statusCode
        : typeof e.status === 'number' ? e.status : null;
    if (status === null || status < 400 || status >= 500) return null;
    const message = e.type === 'entity.parse.failed' ? 'Invalid JSON body'
        : e.type === 'entity.too.large' ? 'Payload too large'
        : 'Bad Request';
    return { status, message };
}

export function createTrainerApp() {
    const app = express();
    app.use(express.json());

    app.use('/topics', topicsRouter);
    app.use('/questions', questionsRouter);
    app.use('/attempts', attemptsRouter);

    app.use((_req, res) => {
        res.status(404).json({ error: 'Not Found' });
    });

    app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
        const client = clientError(err);
        if (client) {
            return res.status(client.status).json({ error: client.message });
        }
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    });

    return app;
}
