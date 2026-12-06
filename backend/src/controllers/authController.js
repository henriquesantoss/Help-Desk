import { loginSchema, registerSchema } from '../validators/schemas.js';

export function createAuthController(authService) {
  return {
    async register(req, res, next) {
      try {
        const data = registerSchema.parse(req.body);
        const result = await authService.register(data);
        res.status(201).json(result);
      } catch (error) {
        next(error);
      }
    },

    async login(req, res, next) {
      try {
        const data = loginSchema.parse(req.body);
        const result = await authService.login(data);
        res.json(result);
      } catch (error) {
        next(error);
      }
    },

    me(req, res) {
      res.json({ usuario: req.user });
    },
  };
}
