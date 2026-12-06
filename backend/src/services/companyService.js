import bcrypt from 'bcryptjs';
import defaultDb from '../config/db.js';
import { AppError } from '../utils/AppError.js';

const DEFAULT_CATEGORIES = [
  { nome: 'Suporte Técnico', descricao: 'Atendimento técnico e erros operacionais.', sla_horas: 8 },
  { nome: 'Acessos e Permissões', descricao: 'Senhas, perfis e liberações de acesso.', sla_horas: 4 },
  { nome: 'Financeiro', descricao: 'Dúvidas sobre cobranças, boletos e faturamento.', sla_horas: 24 },
];

export function createCompanyService(db = defaultDb) {
  return {
    async getPublicCompanyBySlug(slug) {
      const normalized = slug.trim().toLowerCase();
      if (normalized === 'plataforma') {
        throw new AppError('Portal da empresa não encontrado.', 404);
      }

      const { rows } = await db.query(
        `SELECT id, nome, slug, cor_primaria
         FROM empresas
         WHERE slug = $1 AND status_assinatura <> 'suspensa'`,
        [normalized]
      );
      if (rows.length === 0) {
        throw new AppError('Portal da empresa não encontrado ou assinatura suspensa.', 404);
      }
      return rows[0];
    },

    async getMyCompany(empresaId) {
      const { rows } = await db.query(
        `SELECT
           e.id,
           e.nome,
           e.slug,
           e.status_assinatura,
           e.cor_primaria,
           e.criado_em,
           e.atualizado_em,
           (SELECT COUNT(*)::int FROM usuarios u WHERE u.empresa_id = e.id) AS total_usuarios,
           (SELECT COUNT(*)::int FROM usuarios u WHERE u.empresa_id = e.id AND u.role IN ('tecnico', 'admin')) AS total_atendentes,
           (SELECT COUNT(*)::int FROM categorias cat WHERE cat.empresa_id = e.id) AS total_categorias,
           (SELECT COUNT(*)::int FROM chamados ch WHERE ch.empresa_id = e.id) AS total_chamados
         FROM empresas e
         WHERE e.id = $1`,
        [empresaId]
      );

      if (rows.length === 0) {
        throw new AppError('Empresa não encontrada.', 404);
      }
      return rows[0];
    },

    async updateMyCompany(empresaId, payload) {
      const fields = [];
      const values = [];
      let idx = 1;

      if (payload.nome !== undefined) {
        fields.push(`nome = $${idx++}`);
        values.push(payload.nome);
      }
      if (payload.cor_primaria !== undefined) {
        fields.push(`cor_primaria = $${idx++}`);
        values.push(payload.cor_primaria);
      }

      values.push(empresaId);

      const { rows } = await db.query(
        `UPDATE empresas
         SET ${fields.join(', ')}
         WHERE id = $${idx}
         RETURNING id, nome, slug, status_assinatura, cor_primaria, criado_em, atualizado_em`,
        values
      );

      if (rows.length === 0) {
        throw new AppError('Empresa não encontrada.', 404);
      }
      return rows[0];
    },

    async listAllCompanies(filters = {}) {
      const conditions = ["e.slug <> 'plataforma'"];
      const params = [];
      let idx = 1;

      if (filters.status) {
        conditions.push(`e.status_assinatura = $${idx++}`);
        params.push(filters.status);
      }

      if (filters.busca && filters.busca.trim()) {
        const term = `%${filters.busca.trim()}%`;
        conditions.push(`(e.nome ILIKE $${idx} OR e.slug ILIKE $${idx})`);
        params.push(term);
        idx++;
      }

      const { rows } = await db.query(
        `SELECT
           e.id,
           e.nome,
           e.slug,
           e.status_assinatura,
           e.cor_primaria,
           e.criado_em,
           e.atualizado_em,
           (SELECT COUNT(*)::int FROM usuarios u WHERE u.empresa_id = e.id) AS total_usuarios,
           (SELECT COUNT(*)::int FROM usuarios u WHERE u.empresa_id = e.id AND u.role IN ('tecnico', 'admin')) AS total_atendentes,
           (SELECT COUNT(*)::int FROM chamados ch WHERE ch.empresa_id = e.id) AS total_chamados
         FROM empresas e
         WHERE ${conditions.join(' AND ')}
         ORDER BY e.criado_em DESC, e.id DESC`,
        params
      );
      return rows;
    },

    async createCompanyWithAdmin({
      empresa_nome,
      empresa_slug,
      status_assinatura = 'ativa',
      cor_primaria = '#4f46e5',
      nome,
      email,
      senha,
    }) {
      const normalizedEmail = email.toLowerCase();
      const normalizedSlug = empresa_slug.toLowerCase();

      if (normalizedSlug === 'plataforma') {
        throw new AppError('O slug "plataforma" é reservado para uso interno.', 400);
      }

      const client = await db.getClient();
      try {
        await client.query('BEGIN');

        const existingCompany = await client.query(
          'SELECT id FROM empresas WHERE slug = $1',
          [normalizedSlug]
        );
        if (existingCompany.rowCount > 0) {
          throw new AppError('Já existe uma empresa utilizando este slug.', 409);
        }

        const existingUser = await client.query(
          'SELECT id FROM usuarios WHERE email = $1',
          [normalizedEmail]
        );
        if (existingUser.rowCount > 0) {
          throw new AppError('Já existe um usuário cadastrado com este e-mail.', 409);
        }

        const companyRes = await client.query(
          `INSERT INTO empresas (nome, slug, status_assinatura, cor_primaria)
           VALUES ($1, $2, $3, $4)
           RETURNING id, nome, slug, status_assinatura, cor_primaria, criado_em, atualizado_em`,
          [empresa_nome, normalizedSlug, status_assinatura, cor_primaria]
        );
        const empresa = companyRes.rows[0];

        const senhaHash = await bcrypt.hash(senha, 10);
        const adminRes = await client.query(
          `INSERT INTO usuarios (empresa_id, nome, email, senha_hash, role, is_super_admin, ativo)
           VALUES ($1, $2, $3, $4, 'admin', FALSE, TRUE)
           RETURNING id, empresa_id, nome, email, role, is_super_admin, ativo, criado_em`,
          [empresa.id, nome, normalizedEmail, senhaHash]
        );

        for (const cat of DEFAULT_CATEGORIES) {
          await client.query(
            `INSERT INTO categorias (empresa_id, nome, descricao, sla_horas, ativo)
             VALUES ($1, $2, $3, $4, TRUE)`,
            [empresa.id, cat.nome, cat.descricao, cat.sla_horas]
          );
        }

        await client.query('COMMIT');

        return {
          empresa: {
            ...empresa,
            total_usuarios: 1,
            total_atendentes: 1,
            total_chamados: 0,
          },
          admin: adminRes.rows[0],
        };
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },

    async updateCompanyById(id, payload) {
      const currentRes = await db.query(
        'SELECT id, slug FROM empresas WHERE id = $1',
        [id]
      );
      if (currentRes.rowCount === 0) {
        throw new AppError('Empresa não encontrada.', 404);
      }

      if (currentRes.rows[0].slug === 'plataforma') {
        throw new AppError(
          'A empresa interna da plataforma não pode ser alterada ou suspensa.',
          400
        );
      }

      const fields = [];
      const values = [];
      let idx = 1;

      if (payload.nome !== undefined) {
        fields.push(`nome = $${idx++}`);
        values.push(payload.nome);
      }
      if (payload.status_assinatura !== undefined) {
        fields.push(`status_assinatura = $${idx++}`);
        values.push(payload.status_assinatura);
      }
      if (payload.cor_primaria !== undefined) {
        fields.push(`cor_primaria = $${idx++}`);
        values.push(payload.cor_primaria);
      }

      values.push(id);

      const { rows } = await db.query(
        `UPDATE empresas
         SET ${fields.join(', ')}
         WHERE id = $${idx}
         RETURNING id, nome, slug, status_assinatura, cor_primaria, criado_em, atualizado_em`,
        values
      );
      return rows[0];
    },
  };
}
