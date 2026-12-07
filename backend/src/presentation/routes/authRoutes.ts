import { Router, type RequestHandler } from 'express';
import type { AuthController } from '../controllers/AuthController';

export function createAuthRoutes(
  authController: AuthController,
  authMiddleware: RequestHandler
): Router {
  const router = Router();

  router.post('/register', authController.register);
  router.post('/login', authController.login);
  router.post('/google', authController.loginWithGoogle);
  router.get('/me', authMiddleware, authController.me);
  router.patch('/preferences', authMiddleware, authController.updatePreferences);

  return router;
}
