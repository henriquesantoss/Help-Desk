import { Router } from 'express';

export function createAuthRouter(authController, authenticateJWT) {
  const router = Router();

  router.post('/register', authController.register);
  router.post('/login', authController.login);
  router.get('/me', authenticateJWT, authController.me);

  return router;
}
