import 'dotenv/config';

const port = Number(process.env.PORT) || 3002;
const databaseUrl = process.env.DATABASE_URL;
const mongoUrl = process.env.MONGO_URL;

if (!databaseUrl) {
    throw new Error('DATABASE_URL is required');
}
if (!mongoUrl) {
    throw new Error('MONGO_URL is required');
}

export const config = {
    port,
    databaseUrl,
    mongoUrl,
};
