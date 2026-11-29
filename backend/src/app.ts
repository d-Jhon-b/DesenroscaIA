import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './infrastructure/config/env';
import { createContainer } from './main/container';
import { createApiRouter } from './presentation/routes';
import { errorHandler } from './presentation/middlewares/errorHandler';

export function createApp() {
  const app = express();
  const container = createContainer();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', createApiRouter(container));

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Rota não encontrada.',
      },
    });
  });

  app.use(errorHandler);

  return app;
}
