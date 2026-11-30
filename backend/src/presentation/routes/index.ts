import { Router } from 'express';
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
      service: 'anunciaAI-api',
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
        groqConfigured: Boolean(env.GROQ_API_KEY),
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

  return apiRouter;
}
