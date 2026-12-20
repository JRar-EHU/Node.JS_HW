import { createTrainerApp } from './trainerApp.ts';
import { connectMongo } from './mongo/connection.ts';
import { config } from './config.ts';

await connectMongo();
createTrainerApp().listen(config.port, '127.0.0.1', () => {
    console.log(`Trainer on http://127.0.0.1:${config.port}`);
});
