import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import defaultDb from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      empresa_id: user.empresa_id,
      is_super_admin: Boolean(user.is_super_admin),
      nome: user.nome,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

export function createAuthService(db = defaultDb) {
  return {
    async register({ empresa_slug, nome, email, senha }) {
      const normalizedEmail = email.toLowerCase();
      const normalizedSlug = empresa_slug.toLowerCase();

      if (normalizedSlug === 'plataforma') {
        throw new AppError('Portal inválido para cadastro de cliente.', 404);
      }

      const companyRes = await db.query(
        `SELECT id, nome, slug, status_assinatura, cor_primaria
         FROM empresas
         WHERE slug = $1`,
        [normalizedSlug]
      );
      if (companyRes.rowCount === 0) {
        throw new AppError('Empresa informada não foi encontrada.', 404);
      }

      const empresa = companyRes.rows[0];
      if (empresa.status_assinatura === 'suspensa') {
        throw new AppError('Esta empresa está com a assinatura suspensa no momento.', 403);
      }

      const existing = await db.query(
        'SELECT id FROM usuarios WHERE email = $1',
        [normalizedEmail]
      );
      if (existing.rowCount > 0) {
        throw new AppError('Já existe uma conta cadastrada com este e-mail.', 409);
      }

      const senhaHash = await bcrypt.hash(senha, 10);
      const { rows } = await db.query(
        `INSERT INTO usuarios (empresa_id, nome, email, senha_hash, role, is_super_admin, ativo)
         VALUES ($1, $2, $3, $4, 'cliente', FALSE, TRUE)
         RETURNING id, empresa_id, nome, email, role, is_super_admin, ativo, criado_em`,
        [empresa.id, nome, normalizedEmail, senhaHash]
      );

      const usuario = {
        ...rows[0],
        empresa_nome: empresa.nome,
        empresa_slug: empresa.slug,
        empresa_status: empresa.status_assinatura,
        empresa_cor: empresa.cor_primaria,
      };
      const token = signToken(usuario);
      return { token, usuario };
    },

    async login({ email, senha }) {
      const normalizedEmail = email.toLowerCase();
      const { rows } = await db.query(
        `SELECT
           u.id,
           u.empresa_id,
           u.nome,
           u.email,
           u.senha_hash,
           u.role,
           u.is_super_admin,
           u.ativo,
           u.criado_em,
           e.nome AS empresa_nome,
           e.slug AS empresa_slug,
           e.status_assinatura AS empresa_status,
           e.cor_primaria AS empresa_cor
         FROM usuarios u
         JOIN empresas e ON e.id = u.empresa_id
         WHERE u.email = $1`,
        [normalizedEmail]
      );

      const userRow = rows[0];
      if (!userRow) {
        throw new AppError('E-mail ou senha inválidos.', 401);
      }

      if (!userRow.ativo) {
        throw new AppError('Sua conta está desativada. Contate o administrador.', 403);
      }

      if (userRow.empresa_status === 'suspensa' && !userRow.is_super_admin) {
        throw new AppError(
          'A assinatura desta empresa está suspensa. Contate o suporte comercial.',
          403
        );
      }

      const senhaValida = await bcrypt.compare(senha, userRow.senha_hash);
      if (!senhaValida) {
        throw new AppError('E-mail ou senha inválidos.', 401);
      }

      const usuario = {
        id: userRow.id,
        empresa_id: userRow.empresa_id,
        nome: userRow.nome,
        email: userRow.email,
        role: userRow.role,
        is_super_admin: Boolean(userRow.is_super_admin),
        ativo: userRow.ativo,
        criado_em: userRow.criado_em,
        empresa_nome: userRow.empresa_nome,
        empresa_slug: userRow.empresa_slug,
        empresa_status: userRow.empresa_status,
        empresa_cor: userRow.empresa_cor,
      };
      const token = signToken(usuario);
      return { token, usuario };
    },
  };
}
