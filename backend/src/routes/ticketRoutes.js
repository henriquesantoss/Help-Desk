import { Router } from 'express';
import { requireRole } from '../middlewares/rbac.js';

export function createTicketRouter(ticketController, authenticateJWT) {
  const router = Router();

  router.use(authenticateJWT);

  router.get('/', ticketController.list);
  router.post('/', ticketController.create);
  router.get('/:id', ticketController.getById);
  router.patch('/:id', ticketController.update);
  router.post('/:id/assumir', requireRole('tecnico', 'admin'), ticketController.assume);
  router.delete('/:id', requireRole('admin'), ticketController.remove);
  router.post('/:id/comentarios', ticketController.addComment);

  return router;
}
