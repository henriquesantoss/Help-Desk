import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, UserCheck } from 'lucide-react';
import { NewTicketModal } from '../components/NewTicketModal.jsx';
import {
  PriorityBadge,
  StatusBadge,
  formatDateTime,
} from '../components/StatusBadge.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiRequest } from '../services/api.js';

export function TicketsPage() {
  const { usuario } = useAuth();
  const [chamados, setChamados] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('');
  const [prioridade, setPrioridade] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [atribuicao, setAtribuicao] = useState('');

  useEffect(() => {
    apiRequest('/categorias')
      .then((res) => setCategorias(res.categorias || []))
      .catch(() => {});
  }, []);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    if (busca.trim()) params.set('busca', busca.trim());
    if (status) params.set('status', status);
    if (prioridade) params.set('prioridade', prioridade);
    if (categoriaId) params.set('categoria_id', categoriaId);
    if (atribuicao && usuario?.role !== 'cliente') params.set('atribuicao', atribuicao);

    try {
      const qs = params.toString();
      const res = await apiRequest(`/chamados${qs ? `?${qs}` : ''}`);
      setChamados(res.chamados || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [busca, status, prioridade, categoriaId, atribuicao, usuario?.role]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  async function handleAssume(ticketId) {
    try {
      await apiRequest(`/chamados/${ticketId}/assumir`, { method: 'POST' });
      loadTickets();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {usuario?.role === 'cliente' ? 'Meus Chamados' : 'Fila de Chamados'}
          </h1>
          <p className="page-subtitle">
            {usuario?.role === 'cliente'
              ? 'Acompanhe o andamento e responda aos técnicos nos seus chamados.'
              : 'Gerencie prioridades, assuma atendimentos e atualize status.'}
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

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="filters-bar">
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <Search
              size={16}
              color="#64748b"
              style={{ position: 'absolute', left: 10, top: 11 }}
            />
            <input
              className="form-control"
              style={{ width: '100%', paddingLeft: 32 }}
              placeholder="Buscar protocolo, título ou solicitante..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Todos os status</option>
            <option value="aberto">Aberto</option>
            <option value="em_andamento">Em andamento</option>
            <option value="aguardando_cliente">Aguardando cliente</option>
            <option value="resolvido">Resolvido</option>
            <option value="fechado">Fechado</option>
          </select>

          <select
            className="form-control"
            value={prioridade}
            onChange={(e) => setPrioridade(e.target.value)}
          >
            <option value="">Todas prioridades</option>
            <option value="baixa">Baixa</option>
            <option value="media">Média</option>
            <option value="alta">Alta</option>
            <option value="urgente">Urgente</option>
          </select>

          <select
            className="form-control"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
          >
            <option value="">Todas categorias</option>
            {categorias.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nome}
              </option>
            ))}
          </select>

          {usuario?.role !== 'cliente' && (
            <select
              className="form-control"
              value={atribuicao}
              onChange={(e) => setAtribuicao(e.target.value)}
            >
              <option value="">Toda a fila</option>
              <option value="meus">Atribuídos a mim</option>
              <option value="sem_responsavel">Sem responsável</option>
            </select>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <p style={{ color: '#64748b' }}>Carregando chamados...</p>
        ) : chamados.length === 0 ? (
          <p style={{ color: '#64748b', fontSize: 14 }}>
            Nenhum chamado encontrado com os filtros selecionados.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Protocolo</th>
                  <th>Título</th>
                  <th>Categoria</th>
                  {usuario?.role !== 'cliente' && <th>Solicitante</th>}
                  <th>Técnico</th>
                  <th>Prioridade</th>
                  <th>Status</th>
                  <th>Aberto em</th>
                  {usuario?.role !== 'cliente' && <th>Ações</th>}
                </tr>
              </thead>
              <tbody>
                {chamados.map((ticket) => (
                  <tr key={ticket.id}>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      <Link to={`/chamados/${ticket.id}`} style={{ color: '#4f46e5' }}>
                        {ticket.protocolo}
                      </Link>
                    </td>
                    <td>
                      <Link
                        to={`/chamados/${ticket.id}`}
                        style={{ fontWeight: 500, color: '#0f172a' }}
                      >
                        {ticket.titulo}
                      </Link>
                    </td>
                    <td>
                      {ticket.categoria_nome}{' '}
                      <small style={{ color: '#64748b' }}>({ticket.sla_horas}h)</small>
                    </td>
                    {usuario?.role !== 'cliente' && <td>{ticket.solicitante_nome}</td>}
                    <td>
                      {ticket.tecnico_nome || (
                        <span style={{ color: '#94a3b8' }}>Sem técnico</span>
                      )}
                    </td>
                    <td>
                      <PriorityBadge prioridade={ticket.prioridade} />
                    </td>
                    <td>
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td>{formatDateTime(ticket.criado_em)}</td>
                    {usuario?.role !== 'cliente' && (
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <Link
                            to={`/chamados/${ticket.id}`}
                            className="btn btn-secondary btn-sm"
                          >
                            Abrir
                          </Link>
                          {ticket.tecnico_id !== usuario?.id &&
                            ticket.status !== 'fechado' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleAssume(ticket.id)}
                                title="Assumir chamado para mim"
                              >
                                <UserCheck size={14} />
                                Assumir
                              </button>
                            )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <NewTicketModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={loadTickets}
      />
    </div>
  );
}
