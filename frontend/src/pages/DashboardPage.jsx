import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Ticket,
  Users,
} from 'lucide-react';
import { NewTicketModal } from '../components/NewTicketModal.jsx';
import {
  PRIORITY_LABELS,
  PriorityBadge,
  ROLE_LABELS,
  STATUS_LABELS,
  StatusBadge,
  formatDateTime,
} from '../components/StatusBadge.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiRequest } from '../services/api.js';

const STATUS_COLORS = {
  aberto: '#dc2626',
  em_andamento: '#2563eb',
  aguardando_cliente: '#d97706',
  resolvido: '#059669',
  fechado: '#475569',
};

const PRIORITY_COLORS = {
  baixa: '#64748b',
  media: '#0284c7',
  alta: '#ea580c',
  urgente: '#dc2626',
};

export function DashboardPage() {
  const { usuario } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/dashboard');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const resumo = data?.resumo || {
    total: 0,
    abertos: 0,
    em_andamento: 0,
    aguardando_cliente: 0,
    resolvidos: 0,
    fechados: 0,
    sem_responsavel: 0,
    criticos_ativos: 0,
  };

  const totalBase = Math.max(resumo.total, 1);

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Olá, {usuario?.nome?.split(' ')[0]}
          </h1>
          <p className="page-subtitle">
            Visão do painel ({ROLE_LABELS[usuario?.role] || usuario?.role}) —{' '}
            {usuario?.role === 'cliente'
              ? 'acompanhamento dos seus chamados.'
              : 'métricas gerais de atendimento e SLA.'}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setModalOpen(true)}
        >
          <Plus size={17} />
          Novo Chamado
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">Carregando indicadores...</div>
      ) : (
        <>
          <div className="grid-4" style={{ marginBottom: 20 }}>
            <div className="kpi-card">
              <div>
                <div className="kpi-label">Total de Chamados</div>
                <div className="kpi-value">{resumo.total}</div>
              </div>
              <div className="kpi-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>
                <Ticket size={22} />
              </div>
            </div>

            <div className="kpi-card">
              <div>
                <div className="kpi-label">Abertos / Em Andamento</div>
                <div className="kpi-value">{resumo.abertos + resumo.em_andamento}</div>
              </div>
              <div className="kpi-icon" style={{ background: '#dbeafe', color: '#1d4ed8' }}>
                <Clock size={22} />
              </div>
            </div>

            <div className="kpi-card">
              <div>
                <div className="kpi-label">
                  {usuario?.role === 'cliente' ? 'Aguardando Sua Resposta' : 'Fila Sem Técnico'}
                </div>
                <div className="kpi-value">
                  {usuario?.role === 'cliente'
                    ? resumo.aguardando_cliente
                    : resumo.sem_responsavel}
                </div>
              </div>
              <div className="kpi-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                <AlertTriangle size={22} />
              </div>
            </div>

            <div className="kpi-card">
              <div>
                <div className="kpi-label">Resolvidos / Fechados</div>
                <div className="kpi-value">{resumo.resolvidos + resumo.fechados}</div>
              </div>
              <div className="kpi-icon" style={{ background: '#d1fae5', color: '#059669' }}>
                <CheckCircle2 size={22} />
              </div>
            </div>
          </div>

          <div className="grid-3" style={{ marginBottom: 20 }}>
            <div className="card">
              <h2 className="card-title">Por Status</h2>
              {['aberto', 'em_andamento', 'aguardando_cliente', 'resolvido', 'fechado'].map(
                (st) => {
                  const found = data?.por_status?.find((item) => item.status === st);
                  const count = found ? found.total : 0;
                  const pct = Math.round((count / totalBase) * 100);
                  return (
                    <div className="bar-row" key={st}>
                      <div className="bar-label-row">
                        <span>{STATUS_LABELS[st]}</span>
                        <strong>{count}</strong>
                      </div>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${pct}%`, background: STATUS_COLORS[st] }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>

            <div className="card">
              <h2 className="card-title">Por Prioridade</h2>
              {['urgente', 'alta', 'media', 'baixa'].map((prio) => {
                const found = data?.por_prioridade?.find((item) => item.prioridade === prio);
                const count = found ? found.total : 0;
                const pct = Math.round((count / totalBase) * 100);
                return (
                  <div className="bar-row" key={prio}>
                    <div className="bar-label-row">
                      <span>{PRIORITY_LABELS[prio]}</span>
                      <strong>{count}</strong>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ width: `${pct}%`, background: PRIORITY_COLORS[prio] }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="card">
              <h2 className="card-title">Categorias e SLA</h2>
              {(data?.por_categoria || []).map((cat) => {
                const pct = Math.round((cat.total / totalBase) * 100);
                return (
                  <div className="bar-row" key={cat.id}>
                    <div className="bar-label-row">
                      <span>
                        {cat.nome}{' '}
                        <small style={{ color: '#64748b' }}>({cat.sla_horas}h)</small>
                      </span>
                      <strong>{cat.total}</strong>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {usuario?.role !== 'cliente' && data?.por_tecnico?.length > 0 && (
            <div className="card" style={{ marginBottom: 20 }}>
              <h2 className="card-title">
                <Users size={18} />
                Carga por Técnico / Atendente
              </h2>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Atendente</th>
                      <th>Role</th>
                      <th>Chamados Ativos</th>
                      <th>Concluídos</th>
                      <th>Total Atribuído</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.por_tecnico.map((tec) => (
                      <tr key={tec.id}>
                        <td>
                          <strong>{tec.nome}</strong>
                        </td>
                        <td>{ROLE_LABELS[tec.role] || tec.role}</td>
                        <td>{tec.ativos}</td>
                        <td>{tec.concluidos}</td>
                        <td>{tec.total_atribuidos}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                Chamados Recentes
              </h2>
              <Link to="/chamados" className="btn btn-secondary btn-sm">
                Ver todos
              </Link>
            </div>

            {data?.recentes?.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: 14 }}>
                Nenhum chamado registrado ainda. Clique em &ldquo;Novo Chamado&rdquo; para abrir o primeiro.
              </p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Protocolo</th>
                      <th>Título</th>
                      <th>Categoria</th>
                      <th>Prioridade</th>
                      <th>Status</th>
                      <th>Responsável</th>
                      <th>Aberto em</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.recentes?.map((ticket) => (
                      <tr key={ticket.id}>
                        <td className="mono" style={{ fontWeight: 600 }}>
                          <Link
                            to={`/chamados/${ticket.id}`}
                            style={{ color: '#4f46e5' }}
                          >
                            {ticket.protocolo}
                          </Link>
                        </td>
                        <td>
                          <Link to={`/chamados/${ticket.id}`}>{ticket.titulo}</Link>
                        </td>
                        <td>{ticket.categoria_nome}</td>
                        <td>
                          <PriorityBadge prioridade={ticket.prioridade} />
                        </td>
                        <td>
                          <StatusBadge status={ticket.status} />
                        </td>
                        <td>{ticket.tecnico_nome || 'Não atribuído'}</td>
                        <td>{formatDateTime(ticket.criado_em)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <NewTicketModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={loadDashboard}
      />
    </div>
  );
}
