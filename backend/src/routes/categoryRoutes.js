import { Router } from 'express';
import { requireRole } from '../middlewares/rbac.js';

export function createCategoryRouter(categoryController, authenticateJWT) {
  const router = Router();

  router.use(authenticateJWT);

  router.get('/', categoryController.list);
  router.post('/', requireRole('admin'), categoryController.create);
  router.put('/:id', requireRole('admin'), categoryController.update);
  router.patch('/:id/status', requireRole('admin'), categoryController.toggleStatus);

  return router;
}
