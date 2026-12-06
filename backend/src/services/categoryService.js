import defaultDb from '../config/db.js';
import { AppError } from '../utils/AppError.js';

export function createCategoryService(db = defaultDb) {
  return {
    async listCategories({ onlyActive = false, empresaId }) {
      const conditions = ['cat.empresa_id = $1'];
      if (onlyActive) {
        conditions.push('cat.ativo = TRUE');
      }

      const { rows } = await db.query(
        `SELECT
           cat.id,
           cat.empresa_id,
           cat.nome,
           cat.descricao,
           cat.sla_horas,
           cat.ativo,
           cat.criado_em,
           COUNT(ch.id)::int AS total_chamados
         FROM categorias cat
         LEFT JOIN chamados ch
           ON ch.categoria_id = cat.id
           AND ch.empresa_id = cat.empresa_id
         WHERE ${conditions.join(' AND ')}
         GROUP BY cat.id
         ORDER BY cat.nome ASC`,
        [empresaId]
      );
      return rows;
    },

    async createCategory({ nome, descricao = null, sla_horas, ativo = true }, empresaId) {
      const existing = await db.query(
        'SELECT id FROM categorias WHERE empresa_id = $1 AND LOWER(nome) = LOWER($2)',
        [empresaId, nome]
      );
      if (existing.rowCount > 0) {
        throw new AppError('Já existe uma categoria com este nome nesta empresa.', 409);
      }

      const { rows } = await db.query(
        `INSERT INTO categorias (empresa_id, nome, descricao, sla_horas, ativo)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, empresa_id, nome, descricao, sla_horas, ativo, criado_em`,
        [empresaId, nome, descricao || null, sla_horas, ativo]
      );
      return rows[0];
    },

    async updateCategory(id, { nome, descricao = null, sla_horas, ativo }, empresaId) {
      const current = await db.query(
        'SELECT id FROM categorias WHERE id = $1 AND empresa_id = $2',
        [id, empresaId]
      );
      if (current.rowCount === 0) {
        throw new AppError('Categoria não encontrada.', 404);
      }

      const duplicate = await db.query(
        'SELECT id FROM categorias WHERE empresa_id = $1 AND LOWER(nome) = LOWER($2) AND id <> $3',
        [empresaId, nome, id]
      );
      if (duplicate.rowCount > 0) {
        throw new AppError('Já existe outra categoria com este nome nesta empresa.', 409);
      }

      const { rows } = await db.query(
        `UPDATE categorias
         SET nome = $1,
             descricao = $2,
             sla_horas = $3,
             ativo = COALESCE($4, ativo)
         WHERE id = $5 AND empresa_id = $6
         RETURNING id, empresa_id, nome, descricao, sla_horas, ativo, criado_em`,
        [nome, descricao || null, sla_horas, ativo, id, empresaId]
      );
      return rows[0];
    },

    async toggleCategoryStatus(id, empresaId) {
      const { rows } = await db.query(
        `UPDATE categorias
         SET ativo = NOT ativo
         WHERE id = $1 AND empresa_id = $2
         RETURNING id, empresa_id, nome, descricao, sla_horas, ativo, criado_em`,
        [id, empresaId]
      );
      if (rows.length === 0) {
        throw new AppError('Categoria não encontrada.', 404);
      }
      return rows[0];
    },
  };
}
