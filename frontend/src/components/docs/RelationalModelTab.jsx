import React, { useEffect, useState } from 'react';
import { Check, Copy, Database, Table2 } from 'lucide-react';
import { apiRequest } from '../../services/api.js';

const FALLBACK_SQL = `-- Consulte o arquivo completo em backend/database/schema.sql
CREATE TABLE IF NOT EXISTS empresas (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    slug VARCHAR(60) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
    status_assinatura VARCHAR(20) NOT NULL DEFAULT 'ativa' CHECK (status_assinatura IN ('ativa', 'trial', 'suspensa')),
    cor_primaria VARCHAR(20) NOT NULL DEFAULT '#4f46e5',
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE RESTRICT,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    senha_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'cliente' CHECK (role IN ('cliente', 'tecnico', 'admin')),
    is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categorias (
    id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    nome VARCHAR(80) NOT NULL,
    descricao TEXT,
    sla_horas INTEGER NOT NULL DEFAULT 24 CHECK (sla_horas > 0),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (empresa_id, nome)
);

CREATE TABLE IF NOT EXISTS chamados (
    id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    protocolo VARCHAR(20) NOT NULL,
    titulo VARCHAR(160) NOT NULL,
    descricao TEXT NOT NULL,
    status VARCHAR(25) NOT NULL DEFAULT 'aberto'
        CHECK (status IN ('aberto', 'em_andamento', 'aguardando_cliente', 'resolvido', 'fechado')),
    prioridade VARCHAR(15) NOT NULL DEFAULT 'media'
        CHECK (prioridade IN ('baixa', 'media', 'alta', 'urgente')),
    solicitante_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    tecnico_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    categoria_id INTEGER NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolvido_em TIMESTAMPTZ,
    UNIQUE (empresa_id, protocolo)
);

CREATE TABLE IF NOT EXISTS comentarios (
    id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    chamado_id INTEGER NOT NULL REFERENCES chamados(id) ON DELETE CASCADE,
    autor_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    mensagem TEXT NOT NULL,
    interno BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS historico_chamados (
    id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    chamado_id INTEGER NOT NULL REFERENCES chamados(id) ON DELETE CASCADE,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    campo_alterado VARCHAR(40) NOT NULL,
    valor_anterior VARCHAR(120),
    valor_novo VARCHAR(120),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);`;

const DICTIONARY_ROWS = [
  { tabela: 'empresas', coluna: 'id / slug', tipo: 'SERIAL / VARCHAR(60)', restricoes: 'PK / NOT NULL UNIQUE (regex ^[a-z0-9-]+$)' },
  { tabela: 'empresas', coluna: 'status_assinatura', tipo: 'VARCHAR(20)', restricoes: "CHECK IN ('ativa','trial','suspensa')" },
  { tabela: 'empresas', coluna: 'cor_primaria', tipo: 'VARCHAR(20)', restricoes: "NOT NULL DEFAULT '#4f46e5'" },

  { tabela: 'usuarios', coluna: 'id / empresa_id', tipo: 'SERIAL / INTEGER', restricoes: 'PK / FK → empresas(id) ON DELETE RESTRICT' },
  { tabela: 'usuarios', coluna: 'nome / email', tipo: 'VARCHAR(120/180)', restricoes: 'NOT NULL / UNIQUE' },
  { tabela: 'usuarios', coluna: 'role', tipo: 'VARCHAR(20)', restricoes: "CHECK IN ('cliente','tecnico','admin')" },
  { tabela: 'usuarios', coluna: 'is_super_admin / ativo', tipo: 'BOOLEAN', restricoes: 'DEFAULT FALSE (Dono SaaS) / DEFAULT TRUE' },

  { tabela: 'categorias', coluna: 'id / empresa_id', tipo: 'SERIAL / INTEGER', restricoes: 'PK / FK → empresas(id) ON DELETE CASCADE' },
  { tabela: 'categorias', coluna: 'nome', tipo: 'VARCHAR(80)', restricoes: 'NOT NULL, UNIQUE (empresa_id, nome)' },
  { tabela: 'categorias', coluna: 'sla_horas', tipo: 'INTEGER', restricoes: 'NOT NULL DEFAULT 24 CHECK (sla_horas > 0)' },

  { tabela: 'chamados', coluna: 'id / empresa_id', tipo: 'SERIAL / INTEGER', restricoes: 'PK / FK → empresas(id) ON DELETE CASCADE' },
  { tabela: 'chamados', coluna: 'protocolo', tipo: 'VARCHAR(20)', restricoes: 'NOT NULL, UNIQUE (empresa_id, protocolo)' },
  { tabela: 'chamados', coluna: 'status / prioridade', tipo: 'VARCHAR(25/15)', restricoes: 'CHECK domínios de atendimento e urgência' },
  { tabela: 'chamados', coluna: 'solicitante_id', tipo: 'INTEGER', restricoes: 'FK → usuarios(id) ON DELETE RESTRICT' },
  { tabela: 'chamados', coluna: 'tecnico_id', tipo: 'INTEGER', restricoes: 'NULL FK → usuarios(id) ON DELETE SET NULL' },
  { tabela: 'chamados', coluna: 'categoria_id', tipo: 'INTEGER', restricoes: 'FK → categorias(id) ON DELETE RESTRICT' },

  { tabela: 'comentarios', coluna: 'id / empresa_id', tipo: 'SERIAL / INTEGER', restricoes: 'PK / FK → empresas(id) ON DELETE CASCADE' },
  { tabela: 'comentarios', coluna: 'chamado_id / autor_id', tipo: 'INTEGER / INTEGER', restricoes: 'FK → chamados(id) CASCADE / usuarios(id) RESTRICT' },
  { tabela: 'comentarios', coluna: 'interno', tipo: 'BOOLEAN', restricoes: 'NOT NULL DEFAULT FALSE' },

  { tabela: 'historico_chamados', coluna: 'id / empresa_id', tipo: 'SERIAL / INTEGER', restricoes: 'PK / FK → empresas(id) ON DELETE CASCADE' },
  { tabela: 'historico_chamados', coluna: 'chamado_id / usuario_id', tipo: 'INTEGER / INTEGER', restricoes: 'FK → chamados(id) CASCADE / usuarios(id) RESTRICT' },
  { tabela: 'historico_chamados', coluna: 'campo_alterado', tipo: 'VARCHAR(40)', restricoes: 'NOT NULL' },
];

export function RelationalModelTab() {
  const [sql, setSql] = useState(FALLBACK_SQL);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiRequest('/docs/schema')
      .then((res) => {
        if (res?.sql) setSql(res.sql);
      })
      .catch(() => {});
  }, []);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(sql);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card">
        <h2 className="card-title">
          <Table2 size={18} color="#4f46e5" />
          Esquema Relacional Multi-Tenant (6 Tabelas + Chaves Compostas)
        </h2>
        <p style={{ fontSize: 14, color: '#475569', marginBottom: 16 }}>
          Representação física das <strong>6 tabelas</strong> no PostgreSQL 18, destacando as
          chaves estrangeiras <code>empresa_id</code> que garantem o isolamento por tenant e as
          unicidades compostas <code>(empresa_id, nome)</code> e <code>(empresa_id, protocolo)</code>.
        </p>

        <div className="diagram-container">
          <svg
            viewBox="0 0 1080 690"
            width="100%"
            role="img"
            aria-label="Modelo Relacional Multi-Tenant do Banco PostgreSQL"
            style={{ minWidth: 840, display: 'block' }}
          >
            <polyline points="390,96 348,96 348,74 305,74" fill="none" stroke="#7c3aed" strokeWidth="2" />
            <polyline points="765,96 725,96 725,14 328,14 328,62 305,62" fill="none" stroke="#7c3aed" strokeWidth="1.8" strokeDasharray="5 3" />
            <polyline points="30,396 14,396 14,74 30,74" fill="none" stroke="#7c3aed" strokeWidth="2" />

            <polyline points="335,506 364,506 364,74 390,74" fill="none" stroke="#0284c7" strokeWidth="2" />
            <polyline points="335,528 374,528 374,84 390,84" fill="none" stroke="#059669" strokeWidth="2" strokeDasharray="5 3" />
            <polyline points="335,550 384,550 384,296 736,296 736,74 765,74" fill="none" stroke="#d97706" strokeWidth="2" />

            <polyline points="405,422 350,422 350,374 335,374" fill="none" stroke="#4f46e5" strokeWidth="2" />
            <polyline points="405,444 394,444 394,282 378,282 378,74 390,74" fill="none" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="4 3" />

            <polyline points="765,422 722,422 722,312 342,312 342,362 335,362" fill="none" stroke="#4f46e5" strokeWidth="2" />
            <polyline points="765,444 748,444 748,74 680,74" fill="none" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="4 3" />

            <g transform="translate(30, 30)">
              <rect width="275" height="210" rx="8" fill="#fff" stroke="#7c3aed" strokeWidth="2.5" />
              <rect width="275" height="30" rx="8" fill="#7c3aed" />
              <rect y="18" width="275" height="12" fill="#7c3aed" />
              <text x="137" y="20" textAnchor="middle" fill="#fff" fontSize="12.5" fontWeight="700">empresas (Tenant)</text>

              <text x="12" y="50" fill="#b45309" fontSize="11" fontWeight="700">PK</text>
              <text x="38" y="50" fill="#0f172a" fontSize="11.5" fontWeight="700">id</text>
              <text x="263" y="50" textAnchor="end" fill="#64748b" fontSize="10.5">SERIAL</text>

              <text x="38" y="72" fill="#0f172a" fontSize="11.5">nome</text>
              <text x="263" y="72" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(120)</text>

              <text x="12" y="94" fill="#6d28d9" fontSize="10.5" fontWeight="700">UQ</text>
              <text x="38" y="94" fill="#0f172a" fontSize="11.5">slug</text>
              <text x="263" y="94" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(60)</text>

              <text x="38" y="116" fill="#4f46e5" fontSize="11.5">status_assinatura</text>
              <text x="263" y="116" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(20)</text>

              <text x="38" y="138" fill="#0f172a" fontSize="11.5">cor_primaria</text>
              <text x="263" y="138" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(20)</text>

              <text x="38" y="160" fill="#0f172a" fontSize="11.5">criado_em / atualizado_em</text>
              <text x="263" y="160" textAnchor="end" fill="#64748b" fontSize="10.5">TIMESTAMPTZ</text>
            </g>

            <g transform="translate(390, 30)">
              <rect width="290" height="238" rx="8" fill="#fff" stroke="#0f172a" strokeWidth="2" />
              <rect width="290" height="30" rx="8" fill="#0f172a" />
              <rect y="18" width="290" height="12" fill="#0f172a" />
              <text x="145" y="20" textAnchor="middle" fill="#fff" fontSize="12.5" fontWeight="700">usuarios</text>

              <text x="12" y="50" fill="#b45309" fontSize="11" fontWeight="700">PK</text>
              <text x="38" y="50" fill="#0f172a" fontSize="11.5" fontWeight="700">id</text>
              <text x="278" y="50" textAnchor="end" fill="#64748b" fontSize="10.5">SERIAL</text>

              <text x="12" y="72" fill="#7c3aed" fontSize="11" fontWeight="700">FK</text>
              <text x="38" y="72" fill="#7c3aed" fontSize="11.5" fontWeight="600">empresa_id</text>
              <text x="278" y="72" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER</text>

              <text x="38" y="94" fill="#0f172a" fontSize="11.5">nome</text>
              <text x="278" y="94" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(120)</text>

              <text x="12" y="116" fill="#6d28d9" fontSize="10.5" fontWeight="700">UQ</text>
              <text x="38" y="116" fill="#0f172a" fontSize="11.5">email</text>
              <text x="278" y="116" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(180)</text>

              <text x="38" y="138" fill="#0f172a" fontSize="11.5">senha_hash</text>
              <text x="278" y="138" textAnchor="end" fill="#64748b" fontSize="10.5">TEXT</text>

              <text x="38" y="160" fill="#4f46e5" fontSize="11.5" fontWeight="600">role (CHECK)</text>
              <text x="278" y="160" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(20)</text>

              <text x="38" y="182" fill="#0f172a" fontSize="11.5">is_super_admin / ativo</text>
              <text x="278" y="182" textAnchor="end" fill="#64748b" fontSize="10.5">BOOLEAN</text>

              <text x="38" y="204" fill="#0f172a" fontSize="11.5">criado_em / atualizado_em</text>
              <text x="278" y="204" textAnchor="end" fill="#64748b" fontSize="10.5">TIMESTAMPTZ</text>
            </g>

            <g transform="translate(765, 30)">
              <rect width="285" height="198" rx="8" fill="#fff" stroke="#0f172a" strokeWidth="2" />
              <rect width="285" height="30" rx="8" fill="#0f172a" />
              <rect y="18" width="285" height="12" fill="#0f172a" />
              <text x="142" y="20" textAnchor="middle" fill="#fff" fontSize="12.5" fontWeight="700">categorias</text>

              <text x="12" y="50" fill="#b45309" fontSize="11" fontWeight="700">PK</text>
              <text x="38" y="50" fill="#0f172a" fontSize="11.5" fontWeight="700">id</text>
              <text x="273" y="50" textAnchor="end" fill="#64748b" fontSize="10.5">SERIAL</text>

              <text x="12" y="72" fill="#7c3aed" fontSize="11" fontWeight="700">FK</text>
              <text x="38" y="72" fill="#7c3aed" fontSize="11.5" fontWeight="600">empresa_id</text>
              <text x="273" y="72" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER</text>

              <text x="12" y="94" fill="#6d28d9" fontSize="10.5" fontWeight="700">UQ*</text>
              <text x="38" y="94" fill="#0f172a" fontSize="11.5">nome (por empresa)</text>
              <text x="273" y="94" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(80)</text>

              <text x="38" y="116" fill="#0f172a" fontSize="11.5">descricao</text>
              <text x="273" y="116" textAnchor="end" fill="#64748b" fontSize="10.5">TEXT</text>

              <text x="38" y="138" fill="#0f172a" fontSize="11.5">sla_horas</text>
              <text x="273" y="138" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER</text>

              <text x="38" y="160" fill="#0f172a" fontSize="11.5">ativo</text>
              <text x="273" y="160" textAnchor="end" fill="#64748b" fontSize="10.5">BOOLEAN</text>

              <text x="38" y="182" fill="#0f172a" fontSize="11.5">criado_em</text>
              <text x="273" y="182" textAnchor="end" fill="#64748b" fontSize="10.5">TIMESTAMPTZ</text>
            </g>

            <g transform="translate(30, 330)">
              <rect width="305" height="330" rx="8" fill="#fff" stroke="#4f46e5" strokeWidth="2.5" />
              <rect width="305" height="30" rx="8" fill="#4f46e5" />
              <rect y="18" width="305" height="12" fill="#4f46e5" />
              <text x="152" y="20" textAnchor="middle" fill="#fff" fontSize="12.5" fontWeight="700">chamados</text>

              <text x="12" y="50" fill="#b45309" fontSize="11" fontWeight="700">PK</text>
              <text x="40" y="50" fill="#0f172a" fontSize="11.5" fontWeight="700">id</text>
              <text x="293" y="50" textAnchor="end" fill="#64748b" fontSize="10.5">SERIAL</text>

              <text x="12" y="72" fill="#7c3aed" fontSize="11" fontWeight="700">FK</text>
              <text x="40" y="72" fill="#7c3aed" fontSize="11.5" fontWeight="600">empresa_id</text>
              <text x="293" y="72" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER</text>

              <text x="12" y="94" fill="#6d28d9" fontSize="10.5" fontWeight="700">UQ*</text>
              <text x="40" y="94" fill="#0f172a" fontSize="11.5">protocolo (por empresa)</text>
              <text x="293" y="94" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(20)</text>

              <text x="40" y="116" fill="#0f172a" fontSize="11.5">titulo</text>
              <text x="293" y="116" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(160)</text>

              <text x="40" y="138" fill="#0f172a" fontSize="11.5">descricao</text>
              <text x="293" y="138" textAnchor="end" fill="#64748b" fontSize="10.5">TEXT</text>

              <text x="40" y="160" fill="#4f46e5" fontSize="11.5">status (CHECK)</text>
              <text x="293" y="160" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(25)</text>

              <text x="40" y="182" fill="#4f46e5" fontSize="11.5">prioridade (CHECK)</text>
              <text x="293" y="182" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(15)</text>

              <text x="12" y="204" fill="#0284c7" fontSize="11" fontWeight="700">FK</text>
              <text x="40" y="204" fill="#0284c7" fontSize="11.5" fontWeight="600">solicitante_id</text>
              <text x="293" y="204" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER</text>

              <text x="12" y="226" fill="#059669" fontSize="11" fontWeight="700">FK</text>
              <text x="40" y="226" fill="#059669" fontSize="11.5" fontWeight="600">tecnico_id</text>
              <text x="293" y="226" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER NULL</text>

              <text x="12" y="248" fill="#d97706" fontSize="11" fontWeight="700">FK</text>
              <text x="40" y="248" fill="#d97706" fontSize="11.5" fontWeight="600">categoria_id</text>
              <text x="293" y="248" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER</text>

              <text x="40" y="270" fill="#0f172a" fontSize="11.5">criado_em / atualizado_em</text>
              <text x="293" y="270" textAnchor="end" fill="#64748b" fontSize="10.5">TIMESTAMPTZ</text>

              <text x="40" y="292" fill="#0f172a" fontSize="11.5">resolvido_em</text>
              <text x="293" y="292" textAnchor="end" fill="#64748b" fontSize="10.5">TIMESTAMPTZ NULL</text>
            </g>

            <g transform="translate(405, 350)">
              <rect width="285" height="198" rx="8" fill="#fff" stroke="#0f172a" strokeWidth="2" />
              <rect width="285" height="30" rx="8" fill="#0f172a" />
              <rect y="18" width="285" height="12" fill="#0f172a" />
              <text x="142" y="20" textAnchor="middle" fill="#fff" fontSize="12.5" fontWeight="700">comentarios</text>

              <text x="12" y="50" fill="#b45309" fontSize="11" fontWeight="700">PK</text>
              <text x="38" y="50" fill="#0f172a" fontSize="11.5" fontWeight="700">id</text>
              <text x="273" y="50" textAnchor="end" fill="#64748b" fontSize="10.5">SERIAL</text>

              <text x="12" y="72" fill="#7c3aed" fontSize="11" fontWeight="700">FK</text>
              <text x="38" y="72" fill="#7c3aed" fontSize="11.5" fontWeight="600">empresa_id</text>
              <text x="273" y="72" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER</text>

              <text x="12" y="94" fill="#4f46e5" fontSize="11" fontWeight="700">FK</text>
              <text x="38" y="94" fill="#4f46e5" fontSize="11.5" fontWeight="600">chamado_id</text>
              <text x="273" y="94" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER</text>

              <text x="12" y="116" fill="#0284c7" fontSize="11" fontWeight="700">FK</text>
              <text x="38" y="116" fill="#0284c7" fontSize="11.5" fontWeight="600">autor_id</text>
              <text x="273" y="116" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER</text>

              <text x="38" y="138" fill="#0f172a" fontSize="11.5">mensagem</text>
              <text x="273" y="138" textAnchor="end" fill="#64748b" fontSize="10.5">TEXT</text>

              <text x="38" y="160" fill="#0f172a" fontSize="11.5">interno</text>
              <text x="273" y="160" textAnchor="end" fill="#64748b" fontSize="10.5">BOOLEAN</text>

              <text x="38" y="182" fill="#0f172a" fontSize="11.5">criado_em</text>
              <text x="273" y="182" textAnchor="end" fill="#64748b" fontSize="10.5">TIMESTAMPTZ</text>
            </g>

            <g transform="translate(765, 350)">
              <rect width="285" height="220" rx="8" fill="#fff" stroke="#0f172a" strokeWidth="2" />
              <rect width="285" height="30" rx="8" fill="#0f172a" />
              <rect y="18" width="285" height="12" fill="#0f172a" />
              <text x="142" y="20" textAnchor="middle" fill="#fff" fontSize="12.5" fontWeight="700">historico_chamados</text>

              <text x="12" y="50" fill="#b45309" fontSize="11" fontWeight="700">PK</text>
              <text x="38" y="50" fill="#0f172a" fontSize="11.5" fontWeight="700">id</text>
              <text x="273" y="50" textAnchor="end" fill="#64748b" fontSize="10.5">SERIAL</text>

              <text x="12" y="72" fill="#7c3aed" fontSize="11" fontWeight="700">FK</text>
              <text x="38" y="72" fill="#7c3aed" fontSize="11.5" fontWeight="600">empresa_id</text>
              <text x="273" y="72" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER</text>

              <text x="12" y="94" fill="#4f46e5" fontSize="11" fontWeight="700">FK</text>
              <text x="38" y="94" fill="#4f46e5" fontSize="11.5" fontWeight="600">chamado_id</text>
              <text x="273" y="94" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER</text>

              <text x="12" y="116" fill="#0284c7" fontSize="11" fontWeight="700">FK</text>
              <text x="38" y="116" fill="#0284c7" fontSize="11.5" fontWeight="600">usuario_id</text>
              <text x="273" y="116" textAnchor="end" fill="#64748b" fontSize="10.5">INTEGER</text>

              <text x="38" y="138" fill="#0f172a" fontSize="11.5">campo_alterado</text>
              <text x="273" y="138" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(40)</text>

              <text x="38" y="160" fill="#0f172a" fontSize="11.5">valor_anterior</text>
              <text x="273" y="160" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(120)</text>

              <text x="38" y="182" fill="#0f172a" fontSize="11.5">valor_novo</text>
              <text x="273" y="182" textAnchor="end" fill="#64748b" fontSize="10.5">VARCHAR(120)</text>

              <text x="38" y="204" fill="#0f172a" fontSize="11.5">criado_em</text>
              <text x="273" y="204" textAnchor="end" fill="#64748b" fontSize="10.5">TIMESTAMPTZ</text>
            </g>
          </svg>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">Notação Relacional Formal (6 Tabelas)</h2>
          <div style={{ display: 'grid', gap: 10, fontSize: 13 }}>
            <div>
              <strong>empresas</strong> (<u>id</u>, nome, slug <em>[UQ]</em>, status_assinatura, cor_primaria, criado_em, atualizado_em)
            </div>
            <div>
              <strong>usuarios</strong> (<u>id</u>, <em>empresa_id</em> → empresas(id), nome, email <em>[UQ]</em>, senha_hash, role, is_super_admin, ativo, criado_em, atualizado_em)
            </div>
            <div>
              <strong>categorias</strong> (<u>id</u>, <em>empresa_id</em> → empresas(id), nome <em>[UQ comp. empresa_id]</em>, descricao, sla_horas, ativo, criado_em)
            </div>
            <div>
              <strong>chamados</strong> (<u>id</u>, <em>empresa_id</em> → empresas(id), protocolo <em>[UQ comp. empresa_id]</em>, titulo, descricao, status, prioridade, <em>solicitante_id</em> → usuarios(id), <em>tecnico_id</em> → usuarios(id), <em>categoria_id</em> → categorias(id), criado_em, atualizado_em, resolvido_em)
            </div>
            <div>
              <strong>comentarios</strong> (<u>id</u>, <em>empresa_id</em> → empresas(id), <em>chamado_id</em> → chamados(id), <em>autor_id</em> → usuarios(id), mensagem, interno, criado_em)
            </div>
            <div>
              <strong>historico_chamados</strong> (<u>id</u>, <em>empresa_id</em> → empresas(id), <em>chamado_id</em> → chamados(id), <em>usuario_id</em> → usuarios(id), campo_alterado, valor_anterior, valor_novo, criado_em)
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">Normalização e Integridade Multi-Tenant</h2>
          <ul style={{ paddingLeft: 18, fontSize: 13.5, color: '#334155', display: 'grid', gap: 8 }}>
            <li>
              <strong>1FN, 2FN e 3FN:</strong> atributos atômicos, chaves primárias simples e separação de empresa, usuário e categoria evitando dados redundantes em <code>chamados</code>.
            </li>
            <li>
              <strong>Unicidade por Tenant:</strong> <code>UNIQUE (empresa_id, nome)</code> em <code>categorias</code> e <code>UNIQUE (empresa_id, protocolo)</code> em <code>chamados</code> permitem que duas empresas tenham suas próprias categorias &ldquo;Suporte Técnico&rdquo; e protocolo <code>HD-2026-0001</code> sem conflito.
            </li>
            <li>
              <strong>Índices Multi-Tenant:</strong> todas as tabelas indexam <code>empresa_id</code> (e <code>(empresa_id, status)</code> em <code>chamados</code>) para escalar consultas em um único banco.
            </li>
          </ul>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Dicionário de Dados (PostgreSQL 18)</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Tabela</th>
                <th>Coluna(s)</th>
                <th>Tipo PostgreSQL</th>
                <th>Restrições e Integridade</th>
              </tr>
            </thead>
            <tbody>
              {DICTIONARY_ROWS.map((row) => (
                <tr key={`${row.tabela}-${row.coluna}`}>
                  <td className="mono" style={{ fontWeight: 600 }}>
                    {row.tabela}
                  </td>
                  <td className="mono">{row.coluna}</td>
                  <td className="mono">{row.tipo}</td>
                  <td style={{ fontSize: 12.5 }}>{row.restricoes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            <Database size={18} color="#4f46e5" />
            Script DDL PostgreSQL (backend/database/schema.sql)
          </h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopy}>
            {copied ? <Check size={15} color="#059669" /> : <Copy size={15} />}
            {copied ? 'SQL Copiado!' : 'Copiar SQL'}
          </button>
        </div>
        <pre className="sql-block mono">{sql}</pre>
      </div>

      <div className="card">
        <h2 className="card-title">Guia Rápido: Como ver as 6 tabelas e o DER no pgAdmin 4</h2>
        <ol style={{ paddingLeft: 20, fontSize: 13.5, color: '#334155', display: 'grid', gap: 6 }}>
          <li>
            Abra o <strong>pgAdmin 4</strong> no Windows e conecte no servidor <strong>PostgreSQL 18</strong>.
          </li>
          <li>
            Expanda: <code>Servers → PostgreSQL 18 → Databases → helpdesk_db → Schemas → public → Tables</code>.
          </li>
          <li>
            Veja os registros de cada tenant clicando com o botão direito em <code>empresas</code> ou <code>chamados</code> → <strong>View/Edit Data → All Rows</strong> (repare na coluna <code>empresa_id</code> separando TechNova e Clínica Vida Mais).
          </li>
          <li>
            Para gerar o DER automático no pgAdmin 4: botão direito em <strong>helpdesk_db</strong> → <strong>ERD For Database</strong>.
          </li>
        </ol>
      </div>
    </div>
  );
}
