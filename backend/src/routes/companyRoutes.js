import { Router } from 'express';
import { requireRole, requireSuperAdmin } from '../middlewares/rbac.js';

export function createCompanyRouter(companyController, authenticateJWT) {
  const router = Router();

  router.get('/portal/:slug', companyController.getBySlug);
  router.get('/minha', authenticateJWT, companyController.getMine);
  router.patch('/minha', authenticateJWT, requireRole('admin'), companyController.updateMine);

  router.get('/', authenticateJWT, requireSuperAdmin, companyController.listAll);
  router.post('/', authenticateJWT, requireSuperAdmin, companyController.create);
  router.patch('/:id', authenticateJWT, requireSuperAdmin, companyController.updateById);

  return router;
}
