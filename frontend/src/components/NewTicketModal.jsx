import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { apiRequest } from '../services/api.js';

export function NewTicketModal({ isOpen, onClose, onCreated }) {
  const [categorias, setCategorias] = useState([]);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [prioridade, setPrioridade] = useState('media');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    apiRequest('/categorias?ativas=true')
      .then((data) => {
        if (!active) return;
        const list = data.categorias || [];
        setCategorias(list);
        if (list.length > 0 && !categoriaId) {
          setCategoriaId(String(list[0].id));
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await apiRequest('/chamados', {
        method: 'POST',
        body: JSON.stringify({
          titulo,
          descricao,
          categoria_id: Number(categoriaId),
          prioridade,
        }),
      });
      setTitulo('');
      setDescricao('');
      setPrioridade('media');
      onCreated(data.chamado);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title">Abrir Novo Chamado</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="ticket-title">
              Título do chamado
            </label>
            <input
              id="ticket-title"
              className="form-control"
              placeholder="Ex.: Erro ao acessar sistema de faturamento"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              required
              minLength={5}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="ticket-category">
                Categoria (SLA)
              </label>
              <select
                id="ticket-category"
                className="form-control"
                value={categoriaId}
                onChange={(e) => setCategoriaId(e.target.value)}
                required
              >
                {categorias.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nome} (SLA {cat.sla_horas}h)
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="ticket-priority">
                Prioridade
              </label>
              <select
                id="ticket-priority"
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
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ticket-description">
              Descrição detalhada
            </label>
            <textarea
              id="ticket-description"
              className="form-control"
              placeholder="Informe o que aconteceu, passos para reproduzir e mensagens de erro..."
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              required
              minLength={10}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Enviando...' : 'Criar Chamado'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
