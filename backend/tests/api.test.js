import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbDir = path.resolve(__dirname, '../database');

const MOCK_COMPANIES = {
  1: {
    id: 1,
    nome: 'TechNova Soluções',
    slug: 'technova',
    status_assinatura: 'ativa',
    cor_primaria: '#4f46e5',
  },
  2: {
    id: 2,
    nome: 'Clínica Vida Mais',
    slug: 'vidamais',
    status_assinatura: 'ativa',
    cor_primaria: '#059669',
  },
  3: {
    id: 3,
    nome: 'Empresa Suspensa',
    slug: 'suspensa',
    status_assinatura: 'suspensa',
    cor_primaria: '#dc2626',
  },
  4: {
    id: 4,
    nome: 'HelpDesk Pro (Plataforma)',
    slug: 'plataforma',
    status_assinatura: 'ativa',
    cor_primaria: '#0f172a',
  },
};

const MOCK_USERS = {
  1: { id: 1, empresa_id: 1, nome: 'Ana Admin', email: 'admin@technova.com', role: 'admin', is_super_admin: false, ativo: true },
  2: { id: 2, empresa_id: 1, nome: 'Bruno Técnico', email: 'tecnico@technova.com', role: 'tecnico', is_super_admin: false, ativo: true },
  4: { id: 4, empresa_id: 1, nome: 'Diego Cliente', email: 'cliente@technova.com', role: 'cliente', is_super_admin: false, ativo: true },
  6: { id: 6, empresa_id: 2, nome: 'Ricardo Admin VidaMais', email: 'admin@vidamais.com', role: 'admin', is_super_admin: false, ativo: true },
  9: { id: 9, empresa_id: 3, nome: 'Usuário Suspenso', email: 'user@suspensa.com', role: 'admin', is_super_admin: false, ativo: true },
  10: { id: 10, empresa_id: 4, nome: 'Dono do SaaS', email: 'dono@helpdeskpro.com', role: 'admin', is_super_admin: true, ativo: true },
};

const MOCK_TICKETS = {
  1: {
    id: 1,
    empresa_id: 1,
    protocolo: 'HD-2026-0001',
    titulo: 'Chamado TechNova',
    descricao: 'Descrição do chamado da TechNova.',
    status: 'aberto',
    prioridade: 'alta',
    solicitante_id: 4,
    solicitante_nome: 'Diego Cliente',
    solicitante_email: 'cliente@technova.com',
    tecnico_id: null,
    tecnico_nome: null,
    tecnico_email: null,
    categoria_id: 1,
    categoria_nome: 'Suporte Técnico',
    sla_horas: 8,
    criado_em: new Date().toISOString(),
    atualizado_em: new Date().toISOString(),
    resolvido_em: null,
    total_comentarios_publicos: 0,
  },
  5: {
    id: 5,
    empresa_id: 2,
    protocolo: 'HD-2026-0001',
    titulo: 'Chamado Clínica Vida Mais',
    descricao: 'Descrição do chamado da Clínica.',
    status: 'aberto',
    prioridade: 'urgente',
    solicitante_id: 6,
    solicitante_nome: 'Ricardo Admin VidaMais',
    solicitante_email: 'admin@vidamais.com',
    tecnico_id: null,
    tecnico_nome: null,
    tecnico_email: null,
    categoria_id: 5,
    categoria_nome: 'Prontuário Eletrônico',
    sla_horas: 4,
    criado_em: new Date().toISOString(),
    atualizado_em: new Date().toISOString(),
    resolvido_em: null,
    total_comentarios_publicos: 0,
  },
};

function createMockDb() {
  return {
    async checkDatabaseConnection() {
      return true;
    },
    async query(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();

      if (normalized.includes('FROM usuarios u JOIN empresas e ON e.id = u.empresa_id WHERE u.id = $1')) {
        const user = MOCK_USERS[Number(params[0])];
        if (!user) return { rows: [], rowCount: 0 };
        const comp = MOCK_COMPANIES[user.empresa_id];
        return {
          rows: [
            {
              ...user,
              empresa_nome: comp.nome,
              empresa_slug: comp.slug,
              empresa_status: comp.status_assinatura,
              empresa_cor: comp.cor_primaria,
            },
          ],
          rowCount: 1,
        };
      }

      if (normalized.includes("FROM empresas WHERE slug = $1 AND status_assinatura <> 'suspensa'")) {
        const slug = String(params[0]);
        const comp = Object.values(MOCK_COMPANIES).find(
          (c) => c.slug === slug && c.status_assinatura !== 'suspensa'
        );
        return { rows: comp ? [comp] : [], rowCount: comp ? 1 : 0 };
      }

      if (normalized.includes("FROM empresas e WHERE e.slug <> 'plataforma'")) {
        const rows = Object.values(MOCK_COMPANIES)
          .filter((c) => c.slug !== 'plataforma')
          .map((c) => ({
            ...c,
            criado_em: new Date().toISOString(),
            atualizado_em: new Date().toISOString(),
            total_usuarios: 2,
            total_atendentes: 1,
            total_chamados: 1,
          }));
        return { rows, rowCount: rows.length };
      }

      if (normalized.startsWith('SELECT id, slug FROM empresas WHERE id = $1')) {
        const comp = MOCK_COMPANIES[Number(params[0])];
        return { rows: comp ? [{ id: comp.id, slug: comp.slug }] : [], rowCount: comp ? 1 : 0 };
      }

      if (normalized.startsWith('UPDATE empresas SET')) {
        const id = Number(params[params.length - 1]);
        const comp = MOCK_COMPANIES[id];
        if (!comp) return { rows: [], rowCount: 0 };
        return {
          rows: [
            {
              ...comp,
              status_assinatura: params[0],
              criado_em: new Date().toISOString(),
              atualizado_em: new Date().toISOString(),
            },
          ],
          rowCount: 1,
        };
      }

      if (normalized.includes('FROM usuarios u WHERE u.empresa_id = $1 ORDER BY u.id ASC')) {
        const empresaId = Number(params[0]);
        const rows = Object.values(MOCK_USERS)
          .filter((u) => u.empresa_id === empresaId)
          .map((u) => ({
            ...u,
            criado_em: new Date().toISOString(),
            atualizado_em: new Date().toISOString(),
            chamados_abertos: 1,
            chamados_atendidos: 0,
          }));
        return { rows, rowCount: rows.length };
      }

      if (normalized.startsWith('SELECT id, empresa_id, nome, email, role, is_super_admin, ativo FROM usuarios WHERE id = $1 AND empresa_id = $2')) {
        const user = MOCK_USERS[Number(params[0])];
        const empresaId = Number(params[1]);
        if (!user || user.empresa_id !== empresaId) {
          return { rows: [], rowCount: 0 };
        }
        return { rows: [user], rowCount: 1 };
      }

      if (normalized.includes('FROM chamados c') && normalized.includes('WHERE c.id = $1 AND c.empresa_id = $2')) {
        const ticket = MOCK_TICKETS[Number(params[0])];
        const empresaId = Number(params[1]);
        if (!ticket || ticket.empresa_id !== empresaId) {
          return { rows: [], rowCount: 0 };
        }
        return { rows: [ticket], rowCount: 1 };
      }

      if (normalized.startsWith('DELETE FROM chamados WHERE id = $1 AND empresa_id = $2 RETURNING id')) {
        const ticket = MOCK_TICKETS[Number(params[0])];
        const empresaId = Number(params[1]);
        if (!ticket || ticket.empresa_id !== empresaId) {
          return { rows: [], rowCount: 0 };
        }
        return { rows: [{ id: ticket.id }], rowCount: 1 };
      }

      if (normalized.startsWith('SELECT id, solicitante_id FROM chamados WHERE id = $1 AND empresa_id = $2')) {
        const ticket = MOCK_TICKETS[Number(params[0])];
        const empresaId = Number(params[1]);
        if (!ticket || ticket.empresa_id !== empresaId) {
          return { rows: [], rowCount: 0 };
        }
        return { rows: [{ id: ticket.id, solicitante_id: ticket.solicitante_id }], rowCount: 1 };
      }

      return { rows: [], rowCount: 0 };
    },
    async getClient() {
      return {
        query: (sql, params) => this.query(sql, params),
        release() {},
      };
    },
  };
}

function makeToken(userId, role, empresaId = 1, isSuperAdmin = false) {
  return jwt.sign(
    { sub: userId, role, empresa_id: empresaId, is_super_admin: isSuperAdmin },
    env.jwt.secret,
    { expiresIn: '1h' }
  );
}

describe('HelpDesk Pro SaaS — Privacidade de Carteira, Dono do SaaS, RBAC e Isolamento Multi-Tenant', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp(createMockDb());
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('schema.sql deve definir as 6 tabelas Multi-Tenant e coluna is_super_admin', async () => {
    const schemaSql = await fs.readFile(path.join(dbDir, 'schema.sql'), 'utf8');
    const expectedTables = [
      'empresas',
      'usuarios',
      'categorias',
      'chamados',
      'comentarios',
      'historico_chamados',
    ];

    for (const table of expectedTables) {
      assert.match(schemaSql, new RegExp(`CREATE TABLE IF NOT EXISTS ${table}\\b`, 'i'));
    }

    assert.match(schemaSql, /is_super_admin BOOLEAN NOT NULL DEFAULT FALSE/i);
    assert.doesNotMatch(schemaSql, /\bplano\b/i);
    assert.match(schemaSql, /REFERENCES empresas\(id\)/i);
    assert.match(schemaSql, /UNIQUE \(empresa_id, nome\)/i);
    assert.match(schemaSql, /UNIQUE \(empresa_id, protocolo\)/i);
  });

  it('seed.sql deve conter Dono do SaaS, 2 empresas clientes, 3 roles e hash bcrypt válido', async () => {
    const seedSql = await fs.readFile(path.join(dbDir, 'seed.sql'), 'utf8');
    assert.match(seedSql, /'dono@helpdeskpro\.com'/);
    assert.match(seedSql, /'plataforma'/);
    assert.match(seedSql, /'technova'/);
    assert.match(seedSql, /'vidamais'/);
    assert.match(seedSql, /'admin'/);
    assert.match(seedSql, /'tecnico'/);
    assert.match(seedSql, /'cliente'/);

    const hashMatch = seedSql.match(/\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/);
    assert.ok(hashMatch, 'Deve existir um hash bcrypt válido em seed.sql');
    assert.equal(bcrypt.compareSync('123456', hashMatch[0]), true);
  });

  it('GET /api/docs/schema deve retornar 200 com as 6 tabelas', async () => {
    const res = await fetch(`${baseUrl}/api/docs/schema`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.match(body.sql, /empresas/);
    assert.match(body.sql, /is_super_admin/);
  });

  it('Privacidade: GET /api/empresas/publicas não deve mais existir (404)', async () => {
    const res = await fetch(`${baseUrl}/api/empresas/publicas`);
    assert.equal(res.status, 404);
  });

  it('Segurança: POST /api/auth/register-empresa pública não deve existir (404)', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register-empresa`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 404);
  });

  it('Privacidade: portal/plataforma deve retornar 404 enquanto portal/technova retorna 200', async () => {
    const resPlataforma = await fetch(`${baseUrl}/api/empresas/portal/plataforma`);
    assert.equal(resPlataforma.status, 404);

    const resTechNova = await fetch(`${baseUrl}/api/empresas/portal/technova`);
    assert.equal(resTechNova.status, 200);
    const body = await resTechNova.json();
    assert.equal(body.empresa.slug, 'technova');
  });

  it('Dono do SaaS: admin comum tentando GET /api/empresas, POST /api/empresas ou PATCH /api/empresas/2 recebe 403', async () => {
    const tokenAdmin = makeToken(1, 'admin', 1, false);

    const resGet = await fetch(`${baseUrl}/api/empresas`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert.equal(resGet.status, 403);

    const resPost = await fetch(`${baseUrl}/api/empresas`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenAdmin}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        empresa_nome: 'Hack',
        empresa_slug: 'hack',
        nome: 'Hack Admin',
        email: 'hack@hack.com',
        senha: '123456',
      }),
    });
    assert.equal(resPost.status, 403);

    const resPatch = await fetch(`${baseUrl}/api/empresas/2`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${tokenAdmin}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status_assinatura: 'suspensa' }),
    });
    assert.equal(resPatch.status, 403);
  });

  it('Dono do SaaS: is_super_admin lista todas as empresas clientes (200) e ativa/suspende empresa (200)', async () => {
    const tokenDono = makeToken(10, 'admin', 4, true);

    const resList = await fetch(`${baseUrl}/api/empresas`, {
      headers: { Authorization: `Bearer ${tokenDono}` },
    });
    assert.equal(resList.status, 200);
    const listBody = await resList.json();
    assert.equal(listBody.empresas.length, 3);
    assert.ok(listBody.empresas.every((e) => e.slug !== 'plataforma'));

    const resSuspend = await fetch(`${baseUrl}/api/empresas/2`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${tokenDono}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status_assinatura: 'suspensa' }),
    });
    assert.equal(resSuspend.status, 200);
    const suspendBody = await resSuspend.json();
    assert.equal(suspendBody.empresa.status_assinatura, 'suspensa');

    const resPlatform = await fetch(`${baseUrl}/api/empresas/4`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${tokenDono}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status_assinatura: 'suspensa' }),
    });
    assert.equal(resPlatform.status, 400);
  });

  it('GET /api/chamados sem token deve retornar 401', async () => {
    const res = await fetch(`${baseUrl}/api/chamados`);
    assert.equal(res.status, 401);
  });

  it('RBAC: cliente tentando listar usuários deve retornar 403', async () => {
    const token = makeToken(4, 'cliente', 1);
    const res = await fetch(`${baseUrl}/api/usuarios`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 403);
  });

  it('RBAC + Tenant: admin da TechNova lista apenas usuários da TechNova (200)', async () => {
    const token = makeToken(1, 'admin', 1);
    const res = await fetch(`${baseUrl}/api/usuarios`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.usuarios.length, 3);
    assert.ok(body.usuarios.every((u) => u.empresa_id === 1));
  });

  it('RBAC: cliente tentando criar categoria deve retornar 403', async () => {
    const token = makeToken(4, 'cliente', 1);
    const res = await fetch(`${baseUrl}/api/categorias`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ nome: 'Nova', sla_horas: 12 }),
    });
    assert.equal(res.status, 403);
  });

  it('RBAC: tecnico tentando alterar usuário/role deve retornar 403', async () => {
    const token = makeToken(2, 'tecnico', 1);
    const res = await fetch(`${baseUrl}/api/usuarios/4`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ role: 'admin' }),
    });
    assert.equal(res.status, 403);
  });

  it('RBAC: cliente tentando excluir chamado deve retornar 403', async () => {
    const token = makeToken(4, 'cliente', 1);
    const res = await fetch(`${baseUrl}/api/chamados/1`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 403);
  });

  it('RBAC: cliente tentando enviar nota interna deve retornar 403', async () => {
    const token = makeToken(4, 'cliente', 1);
    const res = await fetch(`${baseUrl}/api/chamados/1/comentarios`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ mensagem: 'Tentativa interna', interno: true }),
    });
    assert.equal(res.status, 403);
  });

  it('Isolamento Multi-Tenant: admin da Empresa 1 tentando visualizar ou excluir chamado da Empresa 2 recebe 404', async () => {
    const token = makeToken(1, 'admin', 1);
    const resGet = await fetch(`${baseUrl}/api/chamados/5`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(resGet.status, 404);

    const resDel = await fetch(`${baseUrl}/api/chamados/5`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(resDel.status, 404);
  });

  it('Isolamento Multi-Tenant: admin da Empresa 1 tentando alterar usuário da Empresa 2 recebe 404', async () => {
    const token = makeToken(1, 'admin', 1);
    const res = await fetch(`${baseUrl}/api/usuarios/6`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ role: 'cliente' }),
    });
    assert.equal(res.status, 404);
  });

  it('Assinatura Suspensa: usuário de empresa suspensa tentando acessar rota protegida recebe 403', async () => {
    const token = makeToken(9, 'admin', 3);
    const res = await fetch(`${baseUrl}/api/usuarios`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 403);
  });

  it('Validação Zod: POST /api/auth/register com e-mail inválido retorna 400', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        empresa_slug: 'technova',
        nome: 'Usuário Teste',
        email: 'email-invalido',
        senha: '123',
      }),
    });
    assert.equal(res.status, 400);
  });
});
