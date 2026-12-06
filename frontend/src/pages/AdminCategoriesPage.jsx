import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, X } from 'lucide-react';
import { apiRequest } from '../services/api.js';

export function AdminCategoriesPage() {
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [slaHoras, setSlaHoras] = useState('24');
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/categorias');
      setCategorias(res.categorias || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  function openNewModal() {
    setEditingId(null);
    setNome('');
    setDescricao('');
    setSlaHoras('24');
    setModalOpen(true);
  }

  function openEditModal(cat) {
    setEditingId(cat.id);
    setNome(cat.nome);
    setDescricao(cat.descricao || '');
    setSlaHoras(String(cat.sla_horas));
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSaving(true);

    try {
      const body = JSON.stringify({
        nome,
        descricao: descricao.trim() || null,
        sla_horas: Number(slaHoras),
      });

      if (editingId) {
        await apiRequest(`/categorias/${editingId}`, { method: 'PUT', body });
        setFeedback('Categoria atualizada com sucesso.');
      } else {
        await apiRequest('/categorias', { method: 'POST', body });
        setFeedback('Categoria criada com sucesso.');
      }
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(cat) {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/categorias/${cat.id}/status`, { method: 'PATCH' });
      setFeedback(`Categoria "${cat.nome}" ${cat.ativo ? 'desativada' : 'ativada'}.`);
      loadCategories();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Categorias e SLA</h1>
          <p className="page-subtitle">
            Gerencie os tipos de atendimento e o prazo máximo de resposta (SLA em horas).
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={openNewModal}>
          <Plus size={17} />
          Nova Categoria
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="card">
        {loading ? (
          <p style={{ color: '#64748b' }}>Carregando categorias...</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nome</th>
                  <th>Descrição</th>
                  <th>SLA (horas)</th>
                  <th>Chamados</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {categorias.map((cat) => (
                  <tr key={cat.id}>
                    <td className="mono">#{cat.id}</td>
                    <td>
                      <strong>{cat.nome}</strong>
                    </td>
                    <td style={{ maxWidth: 360, color: '#475569' }}>
                      {cat.descricao || '—'}
                    </td>
                    <td>
                      <span className="badge badge-prio-media">{cat.sla_horas}h</span>
                    </td>
                    <td>{cat.total_chamados}</td>
                    <td>
                      <span
                        className={`badge ${
                          cat.ativo ? 'badge-role-cliente' : 'badge-status-fechado'
                        }`}
                      >
                        {cat.ativo ? 'Ativa' : 'Inativa'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(cat)}
                        >
                          <Edit2 size={14} />
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleToggle(cat)}
                        >
                          {cat.ativo ? 'Desativar' : 'Ativar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingId ? 'Editar Categoria' : 'Nova Categoria'}
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label" htmlFor="cat-name">
                  Nome da categoria
                </label>
                <input
                  id="cat-name"
                  className="form-control"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  minLength={2}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="cat-sla">
                  SLA em horas
                </label>
                <input
                  id="cat-sla"
                  type="number"
                  min={1}
                  max={720}
                  className="form-control"
                  value={slaHoras}
                  onChange={(e) => setSlaHoras(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="cat-desc">
                  Descrição
                </label>
                <textarea
                  id="cat-desc"
                  className="form-control"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Salvando...' : 'Salvar Categoria'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
