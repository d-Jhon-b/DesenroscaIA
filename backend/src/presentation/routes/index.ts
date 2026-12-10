import { Router, type NextFunction, type Request, type Response } from 'express';
import { env } from '../../infrastructure/config/env';
import type { AppContainer } from '../../main/container';
import { createRateLimiter } from '../middlewares/rateLimiter';
import { createAuthRoutes } from './authRoutes';
import { createPublicRoutes } from './publicRoutes';
import { createTriageRoutes } from './triageRoutes';

export function createApiRouter(container: AppContainer): Router {
  const apiRouter = Router();

  const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 25,
    message:
      'Muitas tentativas de autenticação deste IP. Aguarde alguns minutos antes de tentar novamente.',
  });

  apiRouter.get('/health', (_req, res) => {
    const baseHealth = {
      status: 'ok',
      service: 'anunciaaiapi',
      timestamp: new Date().toISOString(),
    };

    if (env.NODE_ENV === 'production') {
      res.json(baseHealth);
      return;
    }

    res.json({
      ...baseHealth,
      providers: {
        databaseConfigured: Boolean(env.DATABASE_URL),
        geminiConfigured: Boolean(env.GEMINI_API_KEY),
        geminiFastModel: env.GEMINI_FAST_MODEL,
        geminiModel: env.GEMINI_MODEL,
        groqConfigured: Boolean(env.GROQ_API_KEY),
        brevoConfigured: Boolean(
          (env.PRIVATE_API_BREVO_KEY || env.BREVO_API_KEY) &&
            env.BREVO_SENDER_EMAIL
        ),
      },
    });
  });

  apiRouter.use(
    '/auth',
    authRateLimiter,
    createAuthRoutes(
      container.controllers.authController,
      container.middlewares.authMiddleware
    )
  );

  apiRouter.use(
    '/triages',
    createTriageRoutes(
      container.controllers.triageController,
      container.controllers.demandController,
      container.middlewares.authMiddleware
    )
  );

  apiRouter.use(
    '/public',
    createPublicRoutes(container.controllers.publicTriageController)
  );

  const handleDeadlineCron = async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      if (!env.CRON_SECRET) {
        res.status(503).json({
          error: {
            code: 'CRON_NOT_CONFIGURED',
            message: 'CRON_SECRET não configurado no servidor.',
          },
        });
        return;
      }

      const authHeader = req.headers.authorization ?? '';
      const bearerToken = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
      const headerSecret =
        typeof req.headers['x-cron-secret'] === 'string'
          ? req.headers['x-cron-secret'].trim()
          : '';

      if (bearerToken !== env.CRON_SECRET && headerSecret !== env.CRON_SECRET) {
        res.status(401).json({
          error: {
            code: 'UNAUTHORIZED_CRON',
            message: 'Credencial de cron inválida.',
          },
        });
        return;
      }

      const result =
        await container.useCases.sendDeadlineAlertsUseCase.sendDailyCronBatch();
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  apiRouter.get('/cron/deadline-alerts', handleDeadlineCron);
  apiRouter.post('/cron/deadline-alerts', handleDeadlineCron);

  return apiRouter;
}
