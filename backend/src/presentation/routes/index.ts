import { Router } from 'express';
import { env } from '../../infrastructure/config/env';

export const apiRouter = Router();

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
