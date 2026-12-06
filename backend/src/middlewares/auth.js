import jwt from 'jsonwebtoken';
import defaultDb from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function createAuthenticateJWT(db = defaultDb) {
  return async function authenticateJWT(req, _res, next) {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AppError('Token de autenticação não informado.', 401);
      }

      const token = authHeader.slice(7).trim();
      if (!token) {
        throw new AppError('Token de autenticação inválido.', 401);
      }

      let payload;
      try {
        payload = jwt.verify(token, env.jwt.secret);
      } catch {
        throw new AppError('Sessão expirada ou token inválido. Faça login novamente.', 401);
      }

      const { rows } = await db.query(
        `SELECT
           u.id,
           u.nome,
           u.email,
           u.role,
           u.is_super_admin,
           u.ativo,
           u.empresa_id,
           e.nome AS empresa_nome,
           e.slug AS empresa_slug,
           e.status_assinatura AS empresa_status,
           e.cor_primaria AS empresa_cor
         FROM usuarios u
         JOIN empresas e ON e.id = u.empresa_id
         WHERE u.id = $1`,
        [payload.sub]
      );

      const user = rows[0];
      if (!user) {
        throw new AppError('Usuário associado ao token não foi encontrado.', 401);
      }

      if (!user.ativo) {
        throw new AppError('Sua conta está desativada. Contate o administrador.', 403);
      }

      if (user.empresa_status === 'suspensa' && !user.is_super_admin) {
        throw new AppError(
          'A assinatura desta empresa está suspensa. Contate o suporte comercial.',
          403
        );
      }

      req.user = user;
      req.tenantId = user.empresa_id;
      next();
    } catch (error) {
      next(error);
    }
  };
}

export const authenticateJWT = createAuthenticateJWT(defaultDb);
