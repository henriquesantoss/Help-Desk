import bcrypt from 'bcryptjs';
import defaultDb from '../config/db.js';
import { AppError } from '../utils/AppError.js';

export function createUserService(db = defaultDb) {
  return {
    async listUsers(empresaId) {
      const { rows } = await db.query(
        `SELECT
           u.id,
           u.empresa_id,
           u.nome,
           u.email,
           u.role,
           u.ativo,
           u.criado_em,
           u.atualizado_em,
           (SELECT COUNT(*)::int FROM chamados c WHERE c.solicitante_id = u.id AND c.empresa_id = $1) AS chamados_abertos,
           (SELECT COUNT(*)::int FROM chamados c WHERE c.tecnico_id = u.id AND c.empresa_id = $1) AS chamados_atendidos
         FROM usuarios u
         WHERE u.empresa_id = $1
         ORDER BY u.id ASC`,
        [empresaId]
      );
      return rows;
    },

    async listTechnicians(empresaId) {
      const { rows } = await db.query(
        `SELECT id, nome, email, role
         FROM usuarios
         WHERE empresa_id = $1 AND ativo = TRUE AND role IN ('tecnico', 'admin')
         ORDER BY nome ASC`,
        [empresaId]
      );
      return rows;
    },

    async createUser({ nome, email, senha, role, ativo = true }, empresaId) {
      const normalizedEmail = email.toLowerCase();
      const existing = await db.query(
        'SELECT id FROM usuarios WHERE email = $1',
        [normalizedEmail]
      );
      if (existing.rowCount > 0) {
        throw new AppError('Já existe um usuário com este e-mail.', 409);
      }

      const senhaHash = await bcrypt.hash(senha, 10);
      const { rows } = await db.query(
        `INSERT INTO usuarios (empresa_id, nome, email, senha_hash, role, ativo)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, empresa_id, nome, email, role, ativo, criado_em, atualizado_em`,
        [empresaId, nome, normalizedEmail, senhaHash, role, ativo]
      );
      return rows[0];
    },

    async updateUser(targetId, payload, currentUser) {
      if (targetId === currentUser.id) {
        if (payload.role && payload.role !== 'admin') {
          throw new AppError('Você não pode alterar o próprio perfil de administrador.', 400);
        }
        if (payload.ativo === false) {
          throw new AppError('Você não pode desativar a própria conta.', 400);
        }
      }

      const currentRes = await db.query(
        'SELECT id, empresa_id, nome, email, role, is_super_admin, ativo FROM usuarios WHERE id = $1 AND empresa_id = $2',
        [targetId, currentUser.empresa_id]
      );
      if (currentRes.rowCount === 0) {
        throw new AppError('Usuário não encontrado nesta empresa.', 404);
      }

      if (currentRes.rows[0].is_super_admin && !currentUser.is_super_admin) {
        throw new AppError('Você não tem permissão para alterar uma conta de plataforma.', 403);
      }

      const fields = [];
      const values = [];
      let idx = 1;

      if (payload.nome !== undefined) {
        fields.push(`nome = $${idx++}`);
        values.push(payload.nome);
      }
      if (payload.role !== undefined) {
        fields.push(`role = $${idx++}`);
        values.push(payload.role);
      }
      if (payload.ativo !== undefined) {
        fields.push(`ativo = $${idx++}`);
        values.push(payload.ativo);
      }

      values.push(targetId);
      values.push(currentUser.empresa_id);

      const { rows } = await db.query(
        `UPDATE usuarios
         SET ${fields.join(', ')}
         WHERE id = $${idx} AND empresa_id = $${idx + 1}
         RETURNING id, empresa_id, nome, email, role, ativo, criado_em, atualizado_em`,
        values
      );

      return rows[0];
    },
  };
}
