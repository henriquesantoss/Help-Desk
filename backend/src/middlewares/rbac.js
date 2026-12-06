import { AppError } from '../utils/AppError.js';

export function requireRole(...allowedRoles) {
  return function authorizeRole(req, _res, next) {
    if (!req.user) {
      return next(new AppError('Autenticação obrigatória.', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Acesso negado. Seu perfil (${req.user.role}) não possui permissão para esta ação.`,
          403
        )
      );
    }

    return next();
  };
}

export function requireSuperAdmin(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Autenticação obrigatória.', 401));
  }

  if (!req.user.is_super_admin) {
    return next(
      new AppError('Acesso restrito ao Dono do SaaS.', 403)
    );
  }

  return next();
}
