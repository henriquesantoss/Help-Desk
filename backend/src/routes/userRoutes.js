import { Router } from 'express';
import { requireRole } from '../middlewares/rbac.js';

export function createUserRouter(userController, authenticateJWT) {
  const router = Router();

  router.use(authenticateJWT);

  router.get('/tecnicos', requireRole('tecnico', 'admin'), userController.listTechnicians);
  router.get('/', requireRole('admin'), userController.list);
  router.post('/', requireRole('admin'), userController.create);
  router.patch('/:id', requireRole('admin'), userController.update);

  return router;
}
