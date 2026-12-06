import { Router } from 'express';

export function createDashboardRouter(dashboardController, authenticateJWT) {
  const router = Router();

  router.use(authenticateJWT);
  router.get('/', dashboardController.summary);

  return router;
}
