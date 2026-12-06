import { parsePositiveId } from '../utils/parseId.js';
import {
  createCommentSchema,
  createTicketSchema,
  updateTicketSchema,
} from '../validators/schemas.js';

export function createTicketController(ticketService) {
  return {
    async list(req, res, next) {
      try {
        const chamados = await ticketService.listTickets(req.query, req.user);
        res.json({ chamados });
      } catch (error) {
        next(error);
      }
    },

    async create(req, res, next) {
      try {
        const data = createTicketSchema.parse(req.body);
        const chamado = await ticketService.createTicket(data, req.user);
        res.status(201).json({ chamado });
      } catch (error) {
        next(error);
      }
    },

    async getById(req, res, next) {
      try {
        const id = parsePositiveId(req.params.id, 'ID do chamado');
        const chamado = await ticketService.getTicketById(id, req.user);
        res.json({ chamado });
      } catch (error) {
        next(error);
      }
    },

    async update(req, res, next) {
      try {
        const id = parsePositiveId(req.params.id, 'ID do chamado');
        const data = updateTicketSchema.parse(req.body);
        const chamado = await ticketService.updateTicket(id, data, req.user);
        res.json({ chamado });
      } catch (error) {
        next(error);
      }
    },

    async assume(req, res, next) {
      try {
        const id = parsePositiveId(req.params.id, 'ID do chamado');
        const chamado = await ticketService.assumeTicket(id, req.user);
        res.json({ chamado });
      } catch (error) {
        next(error);
      }
    },

    async remove(req, res, next) {
      try {
        const id = parsePositiveId(req.params.id, 'ID do chamado');
        const result = await ticketService.deleteTicket(id, req.user.empresa_id);
        res.json(result);
      } catch (error) {
        next(error);
      }
    },

    async addComment(req, res, next) {
      try {
        const id = parsePositiveId(req.params.id, 'ID do chamado');
        const data = createCommentSchema.parse(req.body);
        const comentario = await ticketService.addComment(id, data, req.user);
        res.status(201).json({ comentario });
      } catch (error) {
        next(error);
      }
    },
  };
}
