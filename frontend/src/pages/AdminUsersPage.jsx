import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Shield, X } from 'lucide-react';
import { RoleBadge, formatDateTime } from '../components/StatusBadge.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiRequest } from '../services/api.js';

export function AdminUsersPage() {
  const { usuario: currentUser } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [role, setRole] = useState('tecnico');
  const [creating, setCreating] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/usuarios');
      setUsuarios(res.usuarios || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleRoleChange(userId, nextRole) {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/usuarios/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      setFeedback('Role atualizada com sucesso.');
      loadUsers();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleActive(user) {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/usuarios/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ ativo: !user.ativo }),
      });
      setFeedback(`Usuário ${user.ativo ? 'desativado' : 'ativado'} com sucesso.`);
      loadUsers();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    setCreating(true);
    try {
      await apiRequest('/usuarios', {
        method: 'POST',
        body: JSON.stringify({ nome, email, senha, role, ativo: true }),
      });
      setNome('');
      setEmail('');
      setSenha('');
      setRole('tecnico');
      setModalOpen(false);
      setFeedback('Novo usuário criado com sucesso.');
      loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  const filtered = usuarios.filter((u) => {
    const q = busca.trim().toLowerCase();
    if (!q) return true;
    return u.nome.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestão de Usuários e Roles</h1>
          <p className="page-subtitle">
            Defina quem possui perfil <strong>cliente</strong>, <strong>tecnico</strong> ou{' '}
            <strong>admin</strong> e controle acessos ativos.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setModalOpen(true)}
        >
          <Plus size={17} />
          Novo Usuário
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ position: 'relative', maxWidth: 360 }}>
          <Search
            size={16}
            color="#64748b"
            style={{ position: 'absolute', left: 10, top: 11 }}
          />
          <input
            className="form-control"
            style={{ paddingLeft: 32 }}
            placeholder="Filtrar por nome ou e-mail..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        {loading ? (
          <p style={{ color: '#64748b' }}>Carregando usuários...</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Role Atual</th>
                  <th>Alterar Role</th>
                  <th>Chamados (Abertos / Atendidos)</th>
                  <th>Status</th>
                  <th>Criado em</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => {
                  const isSelf = user.id === currentUser?.id;
                  return (
                    <tr key={user.id}>
                      <td className="mono">#{user.id}</td>
                      <td>
                        <strong>{user.nome}</strong>
                        {isSelf && (
                          <span
                            style={{
                              marginLeft: 6,
                              fontSize: 11,
                              color: '#4f46e5',
                              fontWeight: 600,
                            }}
                          >
                            (Você)
                          </span>
                        )}
                      </td>
                      <td>{user.email}</td>
                      <td>
                        <RoleBadge role={user.role} />
                      </td>
                      <td>
                        <select
                          className="form-control"
                          style={{ padding: '5px 8px', width: 140 }}
                          value={user.role}
                          disabled={isSelf}
                          onChange={(e) => handleRoleChange(user.id, e.target.value)}
                        >
                          <option value="cliente">cliente</option>
                          <option value="tecnico">tecnico</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td>
                        {user.chamados_abertos} abertos / {user.chamados_atendidos} atendidos
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            user.ativo ? 'btn-secondary' : 'btn-danger'
                          }`}
                          disabled={isSelf}
                          onClick={() => handleToggleActive(user)}
                        >
                          {user.ativo ? 'Ativo' : 'Inativo'}
                        </button>
                      </td>
                      <td>{formatDateTime(user.criado_em)}</td>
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
                <Shield size={18} color="#4f46e5" />
                Cadastrar Novo Usuário
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateUser}>
              <div className="form-group">
                <label className="form-label" htmlFor="new-user-name">
                  Nome completo
                </label>
                <input
                  id="new-user-name"
                  className="form-control"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  minLength={3}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="new-user-email">
                  E-mail
                </label>
                <input
                  id="new-user-email"
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="new-user-pass">
                    Senha inicial
                  </label>
                  <input
                    id="new-user-pass"
                    type="password"
                    className="form-control"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    required
                    minLength={6}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="new-user-role">
                    Role (Perfil)
                  </label>
                  <select
                    id="new-user-role"
                    className="form-control"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="cliente">cliente</option>
                    <option value="tecnico">tecnico</option>
                    <option value="admin">admin</option>
                  </select>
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
                  {creating ? 'Salvando...' : 'Criar Usuário'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
