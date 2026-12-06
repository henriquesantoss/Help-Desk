import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  PauseCircle,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { formatDateTime } from '../components/StatusBadge.jsx';
import { apiRequest } from '../services/api.js';

const STATUS_BADGES = {
  ativa: { label: 'Ativa', className: 'badge-role-cliente' },
  trial: { label: 'Trial', className: 'badge-prio-media' },
  suspensa: { label: 'Inativa / Suspensa', className: 'badge-status-aberto' },
};

function toSlug(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function PlatformCompaniesPage() {
  const [empresas, setEmpresas] = useState([]);
  const [busca, setBusca] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [copiedSlug, setCopiedSlug] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [empresaNome, setEmpresaNome] = useState('');
  const [empresaSlug, setEmpresaSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [statusInicial, setStatusInicial] = useState('ativa');
  const [corPrimaria, setCorPrimaria] = useState('#4f46e5');
  const [adminNome, setAdminNome] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminSenha, setAdminSenha] = useState('');
  const [creating, setCreating] = useState(false);

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/empresas');
      setEmpresas(res.empresas || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  function handleNameChange(val) {
    setEmpresaNome(val);
    if (!slugEdited) {
      setEmpresaSlug(toSlug(val));
    }
  }

  async function handleToggleStatus(emp) {
    const nextStatus = emp.status_assinatura === 'suspensa' ? 'ativa' : 'suspensa';
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/empresas/${emp.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status_assinatura: nextStatus }),
      });
      setFeedback(
        `Empresa "${emp.nome}" ${nextStatus === 'ativa' ? 'ativada' : 'desativada (suspensa)'} com sucesso.`
      );
      loadCompanies();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateCompany(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    setCreating(true);
    try {
      await apiRequest('/empresas', {
        method: 'POST',
        body: JSON.stringify({
          empresa_nome: empresaNome,
          empresa_slug: empresaSlug,
          status_assinatura: statusInicial,
          cor_primaria: corPrimaria,
          nome: adminNome,
          email: adminEmail,
          senha: adminSenha,
        }),
      });
      setModalOpen(false);
      setEmpresaNome('');
      setEmpresaSlug('');
      setSlugEdited(false);
      setStatusInicial('ativa');
      setCorPrimaria('#4f46e5');
      setAdminNome('');
      setAdminEmail('');
      setAdminSenha('');
      setFeedback('Nova empresa e administrador inicial criados com sucesso!');
      loadCompanies();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function copyPortalLink(slug) {
    const url = `${window.location.origin}/portal/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(''), 2000);
    } catch {
      setCopiedSlug('');
    }
  }

  const totalEmpresas = empresas.length;
  const totalAtivas = empresas.filter((e) => e.status_assinatura === 'ativa').length;
  const totalTrial = empresas.filter((e) => e.status_assinatura === 'trial').length;
  const totalSuspensas = empresas.filter((e) => e.status_assinatura === 'suspensa').length;

  const filtered = empresas.filter((emp) => {
    if (statusFilter && emp.status_assinatura !== statusFilter) return false;
    const q = busca.trim().toLowerCase();
    if (!q) return true;
    return emp.nome.toLowerCase().includes(q) || emp.slug.toLowerCase().includes(q);
  });

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Crown size={24} color="#d97706" />
            Gestão de Empresas (Dono do SaaS)
          </h1>
          <p className="page-subtitle">
            Painel exclusivo da plataforma: cadastre novos clientes e ative ou suspenda assinaturas.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setModalOpen(true)}
        >
          <Plus size={17} />
          Nova Empresa
        </button>
      </div>

      <div className="grid-4" style={{ marginBottom: 20 }}>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total de Empresas</div>
            <div className="kpi-value">{totalEmpresas}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>
            <Building2 size={22} />
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Ativas</div>
            <div className="kpi-value">{totalAtivas}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#d1fae5', color: '#059669' }}>
            <CheckCircle2 size={22} />
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Em Trial</div>
            <div className="kpi-value">{totalTrial}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
            <Clock size={22} />
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Inativas / Suspensas</div>
            <div className="kpi-value">{totalSuspensas}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#fee2e2', color: '#dc2626' }}>
            <PauseCircle size={22} />
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="filters-bar">
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search
              size={16}
              color="#64748b"
              style={{ position: 'absolute', left: 10, top: 11 }}
            />
            <input
              className="form-control"
              style={{ width: '100%', paddingLeft: 32 }}
              placeholder="Buscar empresa por nome ou slug..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Todos os status</option>
            <option value="ativa">Ativas</option>
            <option value="trial">Em Trial</option>
            <option value="suspensa">Inativas / Suspensas</option>
          </select>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <p style={{ color: '#64748b' }}>Carregando empresas...</p>
        ) : filtered.length === 0 ? (
          <p style={{ color: '#64748b', fontSize: 14 }}>
            Nenhuma empresa encontrada com os filtros selecionados.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Empresa</th>
                  <th>Portal (/portal/:slug)</th>
                  <th>Status</th>
                  <th>Uso (Usuários / Chamados)</th>
                  <th>Criada em</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((emp) => {
                  const statusInfo = STATUS_BADGES[emp.status_assinatura] || {
                    label: emp.status_assinatura,
                    className: 'badge-status-fechado',
                  };
                  const isSuspended = emp.status_assinatura === 'suspensa';
                  return (
                    <tr key={emp.id}>
                      <td className="mono">#{emp.id}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              width: 12,
                              height: 12,
                              borderRadius: '50%',
                              background: emp.cor_primaria || '#4f46e5',
                              display: 'inline-block',
                              flexShrink: 0,
                            }}
                          />
                          <strong>{emp.nome}</strong>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <code style={{ fontSize: 12 }}>/portal/{emp.slug}</code>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '4px 6px' }}
                            title="Copiar link do portal"
                            onClick={() => copyPortalLink(emp.slug)}
                          >
                            {copiedSlug === emp.slug ? (
                              <Check size={14} color="#059669" />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>
                          <a
                            href={`/portal/${emp.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '4px 6px' }}
                            title="Abrir portal em nova aba"
                          >
                            <ExternalLink size={14} />
                          </a>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${statusInfo.className}`}>{statusInfo.label}</span>
                      </td>
                      <td>
                        {emp.total_usuarios} usuário(s) • {emp.total_chamados} chamado(s)
                      </td>
                      <td>{formatDateTime(emp.criado_em)}</td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${isSuspended ? 'btn-primary' : 'btn-danger'}`}
                          onClick={() => handleToggleStatus(emp)}
                        >
                          {isSuspended ? 'Ativar' : 'Desativar'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={18} color="#4f46e5" />
                Cadastrar Nova Empresa Cliente
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateCompany}>
              <div className="form-group">
                <label className="form-label" htmlFor="new-emp-name">
                  Nome da Empresa
                </label>
                <input
                  id="new-emp-name"
                  className="form-control"
                  placeholder="Ex.: Oficina do Silva"
                  value={empresaNome}
                  onChange={(e) => handleNameChange(e.target.value)}
                  required
                  minLength={2}
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="new-emp-slug">
                    Slug do Portal
                  </label>
                  <input
                    id="new-emp-slug"
                    className="form-control mono"
                    placeholder="oficina-silva"
                    value={empresaSlug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setEmpresaSlug(toSlug(e.target.value));
                    }}
                    required
                    minLength={2}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="new-emp-status">
                    Status Inicial
                  </label>
                  <select
                    id="new-emp-status"
                    className="form-control"
                    value={statusInicial}
                    onChange={(e) => setStatusInicial(e.target.value)}
                  >
                    <option value="ativa">Ativa</option>
                    <option value="trial">Trial</option>
                    <option value="suspensa">Inativa / Suspensa</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="new-emp-color">
                  Cor da Marca
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input
                    id="new-emp-color"
                    type="color"
                    value={corPrimaria}
                    onChange={(e) => setCorPrimaria(e.target.value)}
                    style={{ width: 44, height: 36, border: 'none', cursor: 'pointer' }}
                  />
                  <span className="mono" style={{ fontSize: 13, color: '#475569' }}>
                    {corPrimaria}
                  </span>
                </div>
              </div>

              <div
                style={{
                  borderTop: '1px solid #e2e8f0',
                  marginTop: 6,
                  paddingTop: 14,
                  marginBottom: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#0f172a',
                }}
              >
                Primeiro Administrador da Empresa
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="new-emp-admin-name">
                  Nome do Administrador
                </label>
                <input
                  id="new-emp-admin-name"
                  className="form-control"
                  placeholder="Ex.: João Silva"
                  value={adminNome}
                  onChange={(e) => setAdminNome(e.target.value)}
                  required
                  minLength={3}
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="new-emp-admin-email">
                    E-mail do Admin
                  </label>
                  <input
                    id="new-emp-admin-email"
                    type="email"
                    className="form-control"
                    placeholder="admin@oficina.com"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="new-emp-admin-pass">
                    Senha inicial
                  </label>
                  <input
                    id="new-emp-admin-pass"
                    type="password"
                    className="form-control"
                    placeholder="Mínimo 6 caracteres"
                    value={adminSenha}
                    onChange={(e) => setAdminSenha(e.target.value)}
                    required
                    minLength={6}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Criando...' : 'Criar Empresa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
