import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  Lock,
  MessageSquare,
  RotateCcw,
  Send,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  PriorityBadge,
  RoleBadge,
  STATUS_LABELS,
  StatusBadge,
  formatDateTime,
} from '../components/StatusBadge.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiRequest } from '../services/api.js';

const FIELD_LABELS = {
  criacao: 'Abertura do chamado',
  status: 'Status',
  prioridade: 'Prioridade',
  tecnico_id: 'Técnico responsável',
  categoria_id: 'Categoria',
};

export function TicketDetailPage() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const navigate = useNavigate();

  const [chamado, setChamado] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [status, setStatus] = useState('');
  const [prioridade, setPrioridade] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [tecnicoId, setTecnicoId] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);

  const [mensagem, setMensagem] = useState('');
  const [interno, setInterno] = useState(false);
  const [sendingComment, setSendingComment] = useState(false);

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/chamados/${id}`);
      const item = res.chamado;
      setChamado(item);
      setStatus(item.status);
      setPrioridade(item.prioridade);
      setCategoriaId(String(item.categoria_id));
      setTecnicoId(item.tecnico_id ? String(item.tecnico_id) : '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  useEffect(() => {
    if (!usuario || usuario.role === 'cliente') return;

    apiRequest('/categorias?ativas=true')
      .then((res) => setCategorias(res.categorias || []))
      .catch(() => {});

    if (usuario.role === 'admin') {
      apiRequest('/usuarios/tecnicos')
        .then((res) => setTecnicos(res.tecnicos || []))
        .catch(() => {});
    }
  }, [usuario]);

  async function handleSaveChanges(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSavingMeta(true);

    try {
      const payload = {
        status,
        prioridade,
        categoria_id: Number(categoriaId),
      };
      if (usuario.role === 'admin') {
        payload.tecnico_id = tecnicoId ? Number(tecnicoId) : null;
      }

      await apiRequest(`/chamados/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setFeedback('Chamado atualizado e registrado no histórico.');
      await loadTicket();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleAssume() {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/chamados/${id}/assumir`, { method: 'POST' });
      setFeedback('Você assumiu o atendimento deste chamado.');
      await loadTicket();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleClientStatusAction(nextStatus) {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/chamados/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setFeedback(
        nextStatus === 'fechado'
          ? 'Fechamento confirmado com sucesso.'
          : 'Chamado reaberto para nova análise.'
      );
      await loadTicket();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Tem certeza que deseja excluir este chamado permanentemente?')) {
      return;
    }
    try {
      await apiRequest(`/chamados/${id}`, { method: 'DELETE' });
      navigate('/chamados');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSendComment(e) {
    e.preventDefault();
    if (!mensagem.trim()) return;
    setError('');
    setSendingComment(true);

    try {
      await apiRequest(`/chamados/${id}/comentarios`, {
        method: 'POST',
        body: JSON.stringify({
          mensagem,
          interno: usuario.role === 'cliente' ? false : interno,
        }),
      });
      setMensagem('');
      setInterno(false);
      await loadTicket();
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingComment(false);
    }
  }

  if (loading) {
    return (
      <div className="page-content">
        <div className="card">Carregando detalhes do chamado...</div>
      </div>
    );
  }

  if (!chamado) {
    return (
      <div className="page-content">
        <div className="alert alert-error">{error || 'Chamado não encontrado.'}</div>
        <Link to="/chamados" className="btn btn-secondary">
          <ArrowLeft size={16} />
          Voltar para chamados
        </Link>
      </div>
    );
  }

  return (
    <div className="page-content">
      <div style={{ marginBottom: 14 }}>
        <Link to="/chamados" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
          <ArrowLeft size={16} />
          Voltar para lista de chamados
        </Link>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="mono" style={{ fontWeight: 700, color: '#4f46e5', fontSize: 15 }}>
              {chamado.protocolo}
            </span>
            <StatusBadge status={chamado.status} />
            <PriorityBadge prioridade={chamado.prioridade} />
          </div>
          <h1 className="page-title" style={{ marginTop: 6 }}>
            {chamado.titulo}
          </h1>
          <p className="page-subtitle">
            Aberto por <strong>{chamado.solicitante_nome}</strong> em{' '}
            {formatDateTime(chamado.criado_em)} • SLA da categoria:{' '}
            <strong>{chamado.sla_horas}h</strong>
          </p>
        </div>

        {usuario?.role === 'admin' && (
          <button type="button" className="btn btn-danger btn-sm" onClick={handleDelete}>
            <Trash2 size={15} />
            Excluir Chamado
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="ticket-detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <h2 className="card-title">Descrição do Problema / Solicitação</h2>
            <p style={{ whiteSpace: 'pre-wrap', color: '#1e293b', fontSize: 14.5 }}>
              {chamado.descricao}
            </p>
          </div>

          <div className="card">
            <h2 className="card-title">
              <MessageSquare size={18} />
              Interações e Comentários ({chamado.comentarios?.length || 0})
            </h2>

            {chamado.comentarios?.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: 14, marginBottom: 16 }}>
                Nenhum comentário registrado até o momento.
              </p>
            ) : (
              <div style={{ marginBottom: 18 }}>
                {chamado.comentarios.map((comment) => (
                  <div
                    key={comment.id}
                    className={`comment-item ${comment.interno ? 'internal' : ''}`}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginBottom: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 13.5 }}>{comment.autor_nome}</strong>
                        <RoleBadge role={comment.autor_role} />
                        {comment.interno && (
                          <span
                            className="badge"
                            style={{ background: '#fde68a', color: '#92400e' }}
                          >
                            <Lock size={11} />
                            Nota Interna (oculta para cliente)
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: 12, color: '#64748b' }}>
                        {formatDateTime(comment.criado_em)}
                      </span>
                    </div>
                    <p style={{ whiteSpace: 'pre-wrap', fontSize: 14, color: '#0f172a' }}>
                      {comment.mensagem}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSendComment}>
              <div className="form-group">
                <label className="form-label" htmlFor="comment-msg">
                  Adicionar resposta
                </label>
                <textarea
                  id="comment-msg"
                  className="form-control"
                  placeholder={
                    interno
                      ? 'Escreva uma nota técnica interna (não visível para o cliente)...'
                      : 'Escreva uma mensagem pública para este chamado...'
                  }
                  value={mensagem}
                  onChange={(e) => setMensagem(e.target.value)}
                  required
                  minLength={2}
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                {usuario?.role !== 'cliente' ? (
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 13.5,
                      cursor: 'pointer',
                      color: interno ? '#92400e' : '#475569',
                      fontWeight: interno ? 600 : 400,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={interno}
                      onChange={(e) => setInterno(e.target.checked)}
                    />
                    <Lock size={14} />
                    Marcar como Nota Interna (apenas técnicos e admin)
                  </label>
                ) : (
                  <span style={{ fontSize: 12.5, color: '#64748b' }}>
                    Sua mensagem ficará visível para a equipe de suporte.
                  </span>
                )}

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={sendingComment}
                >
                  <Send size={15} />
                  {sendingComment ? 'Enviando...' : 'Enviar Mensagem'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <h2 className="card-title">Detalhes &amp; Ações</h2>
            <div style={{ display: 'grid', gap: 8, fontSize: 13.5, marginBottom: 16 }}>
              <div>
                <span style={{ color: '#64748b' }}>Solicitante: </span>
                <strong>{chamado.solicitante_nome}</strong>
              </div>
              <div>
                <span style={{ color: '#64748b' }}>Técnico atual: </span>
                <strong>{chamado.tecnico_nome || 'Não atribuído'}</strong>
              </div>
              <div>
                <span style={{ color: '#64748b' }}>Categoria: </span>
                <strong>{chamado.categoria_nome}</strong>
              </div>
              <div>
                <span style={{ color: '#64748b' }}>Atualizado em: </span>
                <span>{formatDateTime(chamado.atualizado_em)}</span>
              </div>
              {chamado.resolvido_em && (
                <div>
                  <span style={{ color: '#64748b' }}>Resolvido em: </span>
                  <span>{formatDateTime(chamado.resolvido_em)}</span>
                </div>
              )}
            </div>

            {usuario?.role === 'cliente' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {chamado.status === 'resolvido' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleClientStatusAction('fechado')}
                  >
                    <CheckCircle size={16} />
                    Confirmar Fechamento
                  </button>
                )}
                {(chamado.status === 'resolvido' || chamado.status === 'fechado') && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => handleClientStatusAction('aberto')}
                  >
                    <RotateCcw size={16} />
                    Reabrir Chamado
                  </button>
                )}
                {chamado.status !== 'resolvido' && chamado.status !== 'fechado' && (
                  <div className="alert alert-info" style={{ marginBottom: 0, fontSize: 12.5 }}>
                    Quando o suporte marcar como <strong>Resolvido</strong>, você poderá confirmar o fechamento ou reabrir aqui.
                  </div>
                )}
              </div>
            )}

            {usuario?.role !== 'cliente' && (
              <form onSubmit={handleSaveChanges}>
                {chamado.tecnico_id !== usuario?.id && chamado.status !== 'fechado' && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: '100%', marginBottom: 14 }}
                    onClick={handleAssume}
                  >
                    <UserCheck size={16} />
                    Assumir Chamado para Mim
                  </button>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="detail-status">
                    Status
                  </label>
                  <select
                    id="detail-status"
                    className="form-control"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    {Object.entries(STATUS_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="detail-priority">
                    Prioridade
                  </label>
                  <select
                    id="detail-priority"
                    className="form-control"
                    value={prioridade}
                    onChange={(e) => setPrioridade(e.target.value)}
                  >
                    <option value="baixa">Baixa</option>
                    <option value="media">Média</option>
                    <option value="alta">Alta</option>
                    <option value="urgente">Urgente</option>
                  </select>
                </div>

                {categorias.length > 0 && (
                  <div className="form-group">
                    <label className="form-label" htmlFor="detail-cat">
                      Categoria
                    </label>
                    <select
                      id="detail-cat"
                      className="form-control"
                      value={categoriaId}
                      onChange={(e) => setCategoriaId(e.target.value)}
                    >
                      {categorias.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {usuario?.role === 'admin' && (
                  <div className="form-group">
                    <label className="form-label" htmlFor="detail-tech">
                      Atribuir Técnico (Admin)
                    </label>
                    <select
                      id="detail-tech"
                      className="form-control"
                      value={tecnicoId}
                      onChange={(e) => setTecnicoId(e.target.value)}
                    >
                      <option value="">Sem responsável</option>
                      {tecnicos.map((tec) => (
                        <option key={tec.id} value={tec.id}>
                          {tec.nome} ({tec.role})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  disabled={savingMeta}
                >
                  {savingMeta ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </form>
            )}
          </div>

          <div className="card">
            <h2 className="card-title">
              <Clock size={17} />
              Histórico de Auditoria
            </h2>
            {chamado.historico?.length === 0 ? (
              <p style={{ fontSize: 13, color: '#64748b' }}>Sem registros.</p>
            ) : (
              <div>
                {chamado.historico.map((item) => (
                  <div className="timeline-item" key={item.id}>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>
                      {FIELD_LABELS[item.campo_alterado] || item.campo_alterado}
                    </div>
                    <div style={{ color: '#475569', margin: '2px 0' }}>
                      {item.valor_anterior ? (
                        <>
                          <code>{item.valor_anterior}</code> → <code>{item.valor_novo || '—'}</code>
                        </>
                      ) : (
                        <code>{item.valor_novo}</code>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>
                      por {item.usuario_nome} • {formatDateTime(item.criado_em)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
