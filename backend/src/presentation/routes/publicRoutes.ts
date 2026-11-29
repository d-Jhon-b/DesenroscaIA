import { Router } from 'express';
import type { PublicTriageController } from '../controllers/PublicTriageController';

export function createPublicRoutes(
  publicTriageController: PublicTriageController
): Router {
  const router = Router();

  router.get('/triages/:shareToken', publicTriageController.getByShareToken);

  return router;
}
