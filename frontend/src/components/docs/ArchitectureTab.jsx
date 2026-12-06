import React from 'react';
import { Building2, Check, Layers, Minus, Server, Shield } from 'lucide-react';

const PERMISSION_MATRIX = [
  { recurso: 'Abrir novo chamado', cliente: true, tecnico: true, admin: true },
  { recurso: 'Visualizar próprios chamados (na empresa)', cliente: true, tecnico: true, admin: true },
  { recurso: 'Visualizar fila geral da empresa', cliente: false, tecnico: true, admin: true },
  { recurso: 'Assumir chamado da fila', cliente: false, tecnico: true, admin: true },
  { recurso: 'Alterar status / prioridade / categoria', cliente: false, tecnico: true, admin: true },
  { recurso: 'Confirmar fechamento ou reabrir próprio chamado', cliente: true, tecnico: false, admin: false },
  { recurso: 'Atribuir / reatribuir a qualquer técnico da empresa', cliente: false, tecnico: false, admin: true },
  { recurso: 'Enviar comentário público', cliente: true, tecnico: true, admin: true },
  { recurso: 'Criar / ler notas internas', cliente: false, tecnico: true, admin: true },
  { recurso: 'Excluir chamado da empresa', cliente: false, tecnico: false, admin: true },
  { recurso: 'Gerenciar categorias e SLA da empresa', cliente: false, tecnico: false, admin: true },
  { recurso: 'Gerenciar usuários e definir roles na empresa', cliente: false, tecnico: false, admin: true },
  { recurso: 'Personalizar marca e portal da empresa', cliente: false, tecnico: false, admin: true },
];

const ENDPOINTS = [
  { method: 'GET', path: '/api/empresas/portal/:slug', roles: 'Público', desc: 'Retorna branding apenas da empresa informada no slug (sem expor outros tenants)' },
  { method: 'POST', path: '/api/auth/register', roles: 'Público (via portal)', desc: 'Cadastro de cliente vinculado exclusivamente ao :slug do portal da empresa' },
  { method: 'POST', path: '/api/auth/login', roles: 'Público', desc: 'Autentica usuário e emite JWT com empresa_id, role e is_super_admin' },
  { method: 'GET', path: '/api/auth/me', roles: 'Autenticado', desc: 'Retorna usuário logado e metadados da empresa' },
  { method: 'GET / POST / PATCH', path: '/api/empresas/*', roles: 'Dono do SaaS (is_super_admin)', desc: 'Lista empresas, cria novas empresas+admin e ativa/suspende assinaturas' },
  { method: 'GET / PATCH', path: '/api/empresas/minha', roles: 'Auth / admin', desc: 'Consulta resumo ou edita nome e cor da própria empresa' },
  { method: 'GET', path: '/api/dashboard', roles: 'Autenticado', desc: 'KPIs isolados por empresa_id e role' },
  { method: 'GET / POST', path: '/api/chamados', roles: 'Autenticado', desc: 'Lista ou cria chamados dentro do tenant' },
  { method: 'GET / PATCH', path: '/api/chamados/:id', roles: 'Autenticado', desc: 'Consulta ou atualiza chamado isolado por empresa_id' },
  { method: 'POST', path: '/api/chamados/:id/assumir', roles: 'tecnico, admin', desc: 'Assume chamado da empresa para o atendente' },
  { method: 'DELETE', path: '/api/chamados/:id', roles: 'admin', desc: 'Exclui chamado da empresa (cascata)' },
  { method: 'POST', path: '/api/chamados/:id/comentarios', roles: 'Autenticado', desc: 'Comentário público ou nota interna na empresa' },
  { method: 'GET / POST / PUT', path: '/api/categorias/*', roles: 'Auth / admin', desc: 'Lista ou gerencia categorias e SLA da empresa' },
  { method: 'GET / POST / PATCH', path: '/api/usuarios/*', roles: 'admin (e tecnico)', desc: 'Gerencia usuários e roles dentro da própria empresa' },
];

export function ArchitectureTab() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card">
        <h2 className="card-title">
          <Layers size={18} color="#4f46e5" />
          Arquitetura SaaS Multi-Tenant em 3 Camadas (Opção 1: <code>empresa_id</code>)
        </h2>
        <p style={{ fontSize: 14, color: '#475569', marginBottom: 16 }}>
          O sistema adota o modelo <strong>Shared Database, Discriminator Column</strong>: um único
          servidor Node/Express e um único banco PostgreSQL atendem múltiplas empresas isoladas por{' '}
          <code>empresa_id</code>, garantindo sigilo total e portal white-label por{' '}
          <code>/portal/:slug</code>.
        </p>

        <div className="diagram-container">
          <svg
            viewBox="0 0 960 440"
            width="100%"
            role="img"
            aria-label="Diagrama da arquitetura SaaS Multi-Tenant"
            style={{ minWidth: 740, display: 'block' }}
          >
            <defs>
              <marker
                id="arrow-arch"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#4f46e5" />
              </marker>
              <marker
                id="arrow-db"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
              </marker>
            </defs>

            <rect x="24" y="28" width="256" height="316" rx="14" fill="#eef2ff" stroke="#6366f1" strokeWidth="2" />
            <rect x="24" y="28" width="256" height="44" rx="14" fill="#4f46e5" />
            <rect x="24" y="56" width="256" height="16" fill="#4f46e5" />
            <text x="152" y="55" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="700">
              1. Front-end (Vite + React)
            </text>

            <rect x="42" y="88" width="220" height="50" rx="8" fill="#ffffff" stroke="#c7d2fe" />
            <text x="152" y="109" textAnchor="middle" fill="#1e1b4b" fontSize="12.5" fontWeight="600">
              Login &amp; Portal (/portal/:slug)
            </text>
            <text x="152" y="126" textAnchor="middle" fill="#475569" fontSize="11">
              Sem expor carteira + Painel Dono SaaS
            </text>

            <rect x="42" y="150" width="220" height="50" rx="8" fill="#ffffff" stroke="#c7d2fe" />
            <text x="152" y="171" textAnchor="middle" fill="#1e1b4b" fontSize="12.5" fontWeight="600">
              Operação por Role (3 Perfis)
            </text>
            <text x="152" y="188" textAnchor="middle" fill="#475569" fontSize="11">
              Dashboard, Chamados, Notas Internas
            </text>

            <rect x="42" y="212" width="220" height="50" rx="8" fill="#ffffff" stroke="#c7d2fe" />
            <text x="152" y="233" textAnchor="middle" fill="#1e1b4b" fontSize="12.5" fontWeight="600">
              Painel Admin da Empresa
            </text>
            <text x="152" y="250" textAnchor="middle" fill="#475569" fontSize="11">
              Usuários, Roles, Categorias e Minha Empresa
            </text>

            <rect x="42" y="274" width="220" height="50" rx="8" fill="#ffffff" stroke="#c7d2fe" />
            <text x="152" y="295" textAnchor="middle" fill="#1e1b4b" fontSize="12.5" fontWeight="600">
              Seção de Documentação
            </text>
            <text x="152" y="312" textAnchor="middle" fill="#475569" fontSize="11">
              Arquitetura, DER e Modelo Relacional
            </text>

            <line x1="282" y1="150" x2="348" y2="150" stroke="#4f46e5" strokeWidth="2.5" markerEnd="url(#arrow-arch)" />
            <text x="315" y="128" textAnchor="middle" fill="#312e81" fontSize="11" fontWeight="700">HTTP / JSON</text>
            <text x="315" y="142" textAnchor="middle" fill="#475569" fontSize="10">Bearer JWT</text>

            <line x1="350" y1="225" x2="284" y2="225" stroke="#4f46e5" strokeWidth="2" strokeDasharray="5 3" markerEnd="url(#arrow-arch)" />
            <text x="317" y="244" textAnchor="middle" fill="#475569" fontSize="10.5" fontWeight="600">Dados do Tenant</text>

            <rect x="352" y="28" width="256" height="316" rx="14" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
            <rect x="352" y="28" width="256" height="44" rx="14" fill="#0f172a" />
            <rect x="352" y="56" width="256" height="16" fill="#0f172a" />
            <text x="480" y="55" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="700">
              2. Back-end (Node.js + Express)
            </text>

            <rect x="370" y="88" width="220" height="50" rx="8" fill="#ffffff" stroke="#cbd5e1" />
            <text x="480" y="109" textAnchor="middle" fill="#0f172a" fontSize="12.5" fontWeight="600">
              Auth JWT + Tenant Guard
            </text>
            <text x="480" y="126" textAnchor="middle" fill="#475569" fontSize="11">
              Injeta req.tenantId e bloqueia suspensas
            </text>

            <rect x="370" y="150" width="220" height="50" rx="8" fill="#ffffff" stroke="#cbd5e1" />
            <text x="480" y="171" textAnchor="middle" fill="#0f172a" fontSize="12.5" fontWeight="600">
              RBAC (requireRole + Zod)
            </text>
            <text x="480" y="188" textAnchor="middle" fill="#475569" fontSize="11">
              Permissões cliente / tecnico / admin
            </text>

            <rect x="370" y="212" width="220" height="50" rx="8" fill="#ffffff" stroke="#cbd5e1" />
            <text x="480" y="233" textAnchor="middle" fill="#0f172a" fontSize="12.5" fontWeight="600">
              Services Isolados por Tenant
            </text>
            <text x="480" y="250" textAnchor="middle" fill="#475569" fontSize="11">
              WHERE empresa_id = req.user.empresa_id
            </text>

            <rect x="370" y="274" width="220" height="50" rx="8" fill="#ffffff" stroke="#cbd5e1" />
            <text x="480" y="295" textAnchor="middle" fill="#0f172a" fontSize="12.5" fontWeight="600">
              Pool PostgreSQL (pg)
            </text>
            <text x="480" y="312" textAnchor="middle" fill="#475569" fontSize="11">
              Protocolo por empresa + Transações ACID
            </text>

            <line x1="610" y1="150" x2="676" y2="150" stroke="#059669" strokeWidth="2.5" markerEnd="url(#arrow-db)" />
            <text x="643" y="128" textAnchor="middle" fill="#065f46" fontSize="11" fontWeight="700">TCP :5432</text>
            <text x="643" y="142" textAnchor="middle" fill="#475569" fontSize="10">SQL + empresa_id</text>

            <line x1="678" y1="225" x2="612" y2="225" stroke="#059669" strokeWidth="2" strokeDasharray="5 3" markerEnd="url(#arrow-db)" />
            <text x="645" y="244" textAnchor="middle" fill="#475569" fontSize="10.5" fontWeight="600">Rows / TX</text>

            <rect x="680" y="28" width="256" height="316" rx="14" fill="#ecfdf5" stroke="#059669" strokeWidth="2" />
            <rect x="680" y="28" width="256" height="44" rx="14" fill="#059669" />
            <rect x="680" y="56" width="256" height="16" fill="#059669" />
            <text x="808" y="55" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="700">
              3. PostgreSQL 18 (Multi-Tenant)
            </text>

            <rect x="698" y="88" width="220" height="72" rx="8" fill="#ffffff" stroke="#a7f3d0" />
            <text x="808" y="110" textAnchor="middle" fill="#064e3b" fontSize="12.5" fontWeight="600">
              6 Tabelas Normalizadas (3FN)
            </text>
            <text x="808" y="128" textAnchor="middle" fill="#334155" fontSize="11">
              empresas • usuarios • categorias
            </text>
            <text x="808" y="145" textAnchor="middle" fill="#334155" fontSize="11">
              chamados • comentarios • historico
            </text>

            <rect x="698" y="174" width="220" height="68" rx="8" fill="#ffffff" stroke="#a7f3d0" />
            <text x="808" y="196" textAnchor="middle" fill="#064e3b" fontSize="12.5" fontWeight="600">
              Unicidade por Empresa
            </text>
            <text x="808" y="214" textAnchor="middle" fill="#475569" fontSize="11">
              UNIQUE(empresa_id, nome) em categorias
            </text>
            <text x="808" y="230" textAnchor="middle" fill="#475569" fontSize="11">
              UNIQUE(empresa_id, protocolo) em chamados
            </text>

            <rect x="698" y="256" width="220" height="68" rx="8" fill="#ffffff" stroke="#a7f3d0" />
            <text x="808" y="278" textAnchor="middle" fill="#064e3b" fontSize="12.5" fontWeight="600">
              Índices &amp; Triggers
            </text>
            <text x="808" y="296" textAnchor="middle" fill="#475569" fontSize="11">
              Índices compostos por empresa_id
            </text>
            <text x="808" y="312" textAnchor="middle" fill="#475569" fontSize="11">
              Triggers atualizado_em + seed 2 empresas
            </text>

            <rect x="24" y="366" width="912" height="54" rx="10" fill="#f1f5f9" stroke="#cbd5e1" />
            <text x="480" y="388" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="700">
              Garantia de Isolamento Entre Empresas
            </text>
            <text x="480" y="406" textAnchor="middle" fill="#475569" fontSize="11.5">
              ① JWT identifica usuário → ② Middleware consulta empresa_id e assinatura no PG → ③ Services ignoram empresa_id do body → ④ Queries filtram WHERE empresa_id = req.user.empresa_id
            </text>
          </svg>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">
          <Building2 size={18} color="#4f46e5" />
          Como Funciona a Separação Comerciável (SaaS)
        </h2>
        <div className="grid-3" style={{ fontSize: 13.5, color: '#334155' }}>
          <div style={{ padding: 14, background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0' }}>
            <strong style={{ display: 'block', marginBottom: 6, color: '#0f172a' }}>
              1. Banco Único Compartilhado
            </strong>
            Todas as empresas clientes rodam na mesma infraestrutura, reduzindo custos de servidor e facilitando atualizações instantâneas.
          </div>
          <div style={{ padding: 14, background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0' }}>
            <strong style={{ display: 'block', marginBottom: 6, color: '#0f172a' }}>
              2. Portal White-Label por Slug
            </strong>
            Cada empresa recebe uma URL exclusiva (ex.: <code>/portal/technova</code>) com sua cor e nome para enviar aos seus clientes.
          </div>
          <div style={{ padding: 14, background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0' }}>
            <strong style={{ display: 'block', marginBottom: 6, color: '#0f172a' }}>
              3. Controle de Assinatura
            </strong>
            A coluna <code>status_assinatura</code> (<code>ativa</code>, <code>trial</code>, <code>suspensa</code>) bloqueia automaticamente empresas inadimplentes no middleware JWT.
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">
          <Shield size={18} color="#4f46e5" />
          Matriz de Permissões das 3 Roles (dentro de cada Empresa)
        </h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Funcionalidade / Regra</th>
                <th style={{ textAlign: 'center' }}>cliente</th>
                <th style={{ textAlign: 'center' }}>tecnico</th>
                <th style={{ textAlign: 'center' }}>admin</th>
              </tr>
            </thead>
            <tbody>
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.recurso}>
                  <td>{row.recurso}</td>
                  {['cliente', 'tecnico', 'admin'].map((roleKey) => (
                    <td key={roleKey} style={{ textAlign: 'center' }}>
                      {row[roleKey] ? (
                        <Check size={17} color="#059669" style={{ verticalAlign: 'middle' }} />
                      ) : (
                        <Minus size={16} color="#94a3b8" style={{ verticalAlign: 'middle' }} />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">
          <Server size={18} color="#4f46e5" />
          Endpoints da API REST Multi-Tenant
        </h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Método</th>
                <th>Rota</th>
                <th>Acesso / Role</th>
                <th>Descrição</th>
              </tr>
            </thead>
            <tbody>
              {ENDPOINTS.map((ep) => (
                <tr key={`${ep.method}-${ep.path}`}>
                  <td>
                    <span className="badge badge-prio-media mono">{ep.method}</span>
                  </td>
                  <td className="mono" style={{ fontWeight: 600 }}>
                    {ep.path}
                  </td>
                  <td>
                    <code>{ep.roles}</code>
                  </td>
                  <td>{ep.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
