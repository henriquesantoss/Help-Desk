import { parsePositiveId } from '../utils/parseId.js';
import { createUserSchema, updateUserSchema } from '../validators/schemas.js';

export function createUserController(userService) {
  return {
    async list(req, res, next) {
      try {
        const usuarios = await userService.listUsers(req.user.empresa_id);
        res.json({ usuarios });
      } catch (error) {
        next(error);
      }
    },

    async listTechnicians(req, res, next) {
      try {
        const tecnicos = await userService.listTechnicians(req.user.empresa_id);
        res.json({ tecnicos });
      } catch (error) {
        next(error);
      }
    },

    async create(req, res, next) {
      try {
        const data = createUserSchema.parse(req.body);
        const usuario = await userService.createUser(data, req.user.empresa_id);
        res.status(201).json({ usuario });
      } catch (error) {
        next(error);
      }
    },

    async update(req, res, next) {
      try {
        const id = parsePositiveId(req.params.id, 'ID do usuário');
        const data = updateUserSchema.parse(req.body);
        const usuario = await userService.updateUser(id, data, req.user);
        res.json({ usuario });
      } catch (error) {
        next(error);
      }
    },
  };
}
