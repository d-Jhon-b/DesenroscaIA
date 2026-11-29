import { Router } from 'express';
import { env } from '../../infrastructure/config/env';
import type { AppContainer } from '../../main/container';
import { createAuthRoutes } from './authRoutes';
import { createPublicRoutes } from './publicRoutes';
import { createTriageRoutes } from './triageRoutes';

export function createApiRouter(container: AppContainer): Router {
  const apiRouter = Router();

  apiRouter.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'desenrosca-ia-backend',
      timestamp: new Date().toISOString(),
      providers: {
        databaseConfigured: Boolean(env.DATABASE_URL),
        geminiConfigured: Boolean(env.GEMINI_API_KEY),
        groqConfigured: Boolean(env.GROQ_API_KEY),
      },
    });
  });

  apiRouter.use(
    '/auth',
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
