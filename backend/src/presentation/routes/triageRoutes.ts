import { Router, type RequestHandler } from 'express';
import type { DemandController } from '../controllers/DemandController';
import type { TriageController } from '../controllers/TriageController';
import { createRateLimiter } from '../middlewares/rateLimiter';

export function createTriageRoutes(
  triageController: TriageController,
  demandController: DemandController,
  authMiddleware: RequestHandler
): Router {
  const router = Router();
  const aiCreateRateLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 5,
    message:
      'Limite de proteção atingido (máximo de 5 triagens por minuto). Aguarde alguns segundos antes de enviar novamente.',
  });

  router.use(authMiddleware);

  router.post('/', aiCreateRateLimiter, triageController.create);
  router.get('/', triageController.list);
  router.get('/ai-quota', triageController.getAiQuota);
  router.get('/dashboard/overview', triageController.dashboard);
  router.post(
    '/notifications/send-summary',
    aiCreateRateLimiter,
    triageController.sendDeadlineSummary
  );
  router.get('/:id', triageController.getById);
  router.delete('/:id', triageController.delete);
  router.patch('/:id/share', triageController.toggleShare);
  router.get('/:id/export/markdown', triageController.exportMarkdown);

  router.post('/:id/demands', demandController.add);
  router.patch('/:id/demands/:demandId', demandController.update);
  router.delete('/:id/demands/:demandId', demandController.delete);

  return router;
}
