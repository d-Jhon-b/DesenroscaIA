import express, { type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './infrastructure/config/env';
import { createContainer } from './main/container';
import { createApiRouter } from './presentation/routes';
import { errorHandler, AppError } from './presentation/middlewares/errorHandler';
import { createRateLimiter } from './presentation/middlewares/rateLimiter';

export function buildAllowedOrigins(): Set<string> {
  const allowed = new Set<string>();

  for (const raw of env.CORS_ORIGIN.split(',')) {
    const origin = raw.trim().replace(/\/+$/, '');
    if (origin && origin !== '*') {
      allowed.add(origin);
    }
  }

  if (env.VERCEL_URL) {
    allowed.add(`https://${env.VERCEL_URL.trim()}`);
  }
  if (env.VERCEL_PROJECT_PRODUCTION_URL) {
    allowed.add(`https://${env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`);
  }

  return allowed;
}

export function createApp() {
  const app = express();
  const container = createContainer();
  const allowedOrigins = buildAllowedOrigins();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'same-origin' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (requestOrigin, callback) => {
        if (!requestOrigin) {
          callback(null, true);
          return;
        }

        const normalizedOrigin = requestOrigin.trim().replace(/\/+$/, '');
        if (allowedOrigins.has(normalizedOrigin)) {
          callback(null, true);
          return;
        }

        callback(
          new AppError(
            'Origem não autorizada pela política de segurança (CORS).',
            403,
            'CORS_ORIGIN_FORBIDDEN'
          )
        );
      },
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: true,
      maxAge: 86400,
    })
  );

  app.use(
    createRateLimiter({
      windowMs: 60 * 1000,
      maxRequests: 120,
    })
  );

  app.use(express.json({ limit: '256kb', strict: true }));

  const apiRouter = createApiRouter(container);
  app.use('/api', apiRouter);
  app.use('/', apiRouter);

  app.get('/', (_req: Request, res: Response) => {
    return res.json({ message: 'API DesenroscaAI (anunciaAI-api)' });
  });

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
