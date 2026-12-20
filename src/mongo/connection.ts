import mongoose from 'mongoose';
import { config } from '../config.ts';

let connected = false;

export async function connectMongo(): Promise<void> {
    if (connected) return;
    await mongoose.connect(config.mongoUrl);
    connected = true;
}

export async function disconnectMongo(): Promise<void> {
    if (!connected) return;
    await mongoose.disconnect();
    connected = false;
}

export function isMongoConnected(): boolean {
    return connected;
}
