import { existsSync } from 'node:fs';
import express from 'express';
import { connectToDatabase } from './db_utils/connect';
import authRoutes from './routes/authRoutes';
import ticketRoutes from './routes/ticketRoutes';
import userRoutes from './routes/userRoutes';
import { errorHandler } from './service/errorHandler';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/auth', authRoutes);
  app.use('/tickets', ticketRoutes);
  app.use('/users', userRoutes);
  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });
  app.use(errorHandler);

  return app;
}

async function start(): Promise<void> {
  const port = Number(process.env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  const app = createApp();
  await connectToDatabase();
  
  app.listen(port, () => {
    console.log(`User app listening on port ${port}`);
  });
}

if (require.main === module) {
  start().catch((error: unknown) => {
    console.error('Failed to start user app:', error);
    process.exitCode = 1;
  });
}
