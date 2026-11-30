import { Router, type RequestHandler } from 'express';
import type { DemandController } from '../controllers/DemandController';
import type { TriageController } from '../controllers/TriageController';

export function createTriageRoutes(
  triageController: TriageController,
  demandController: DemandController,
  authMiddleware: RequestHandler
): Router {
  const router = Router();

  router.use(authMiddleware);

  router.post('/', triageController.create);
  router.get('/', triageController.list);
  router.get('/dashboard/overview', triageController.dashboard);
  router.get('/:id', triageController.getById);
  router.delete('/:id', triageController.delete);
  router.patch('/:id/share', triageController.toggleShare);
  router.get('/:id/export/markdown', triageController.exportMarkdown);

  router.post('/:id/demands', demandController.add);
  router.patch('/:id/demands/:demandId', demandController.update);
  router.delete('/:id/demands/:demandId', demandController.delete);

  return router;
}
