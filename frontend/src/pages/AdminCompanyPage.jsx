import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Check, Copy, ExternalLink, Palette } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiRequest } from '../services/api.js';

const COLOR_PRESETS = ['#4f46e5', '#059669', '#0284c7', '#d97706', '#dc2626', '#7c3aed'];

export function AdminCompanyPage() {
  const { refreshUser } = useAuth();
  const [empresa, setEmpresa] = useState(null);
  const [nome, setNome] = useState('');
  const [corPrimaria, setCorPrimaria] = useState('#4f46e5');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadCompany = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/empresas/minha');
      setEmpresa(res.empresa);
      setNome(res.empresa.nome);
      setCorPrimaria(res.empresa.cor_primaria || '#4f46e5');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompany();
  }, [loadCompany]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFeedback('');

    try {
      await apiRequest('/empresas/minha', {
        method: 'PATCH',
        body: JSON.stringify({
          nome,
          cor_primaria: corPrimaria,
        }),
      });
      await Promise.all([loadCompany(), refreshUser()]);
      setFeedback('Configurações da empresa atualizadas e aplicadas ao portal.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const portalUrl = empresa ? `${window.location.origin}/portal/${empresa.slug}` : '';

  async function handleCopyPortal() {
    if (!portalUrl) return;
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Minha Empresa (Tenant)</h1>
          <p className="page-subtitle">
            Personalize a marca, acompanhe os indicadores de uso e compartilhe o link exclusivo do portal de clientes.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {loading ? (
        <div className="card">Carregando dados da empresa...</div>
      ) : (
        empresa && (
          <>
            <div className="grid-4" style={{ marginBottom: 20 }}>
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">ID do Tenant</div>
                  <div className="kpi-value mono">#{empresa.id}</div>
                </div>
                <Building2 size={26} color={corPrimaria} />
              </div>
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">Usuários na Empresa</div>
                  <div className="kpi-value">{empresa.total_usuarios}</div>
                </div>
              </div>
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">Categorias Ativas/Totais</div>
                  <div className="kpi-value">{empresa.total_categorias}</div>
                </div>
              </div>
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">Chamados Isolados</div>
                  <div className="kpi-value">{empresa.total_chamados}</div>
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <h2 className="card-title">
                  <Palette size={18} color={corPrimaria} />
                  Identidade Visual da Empresa
                </h2>

                <form onSubmit={handleSave}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="emp-name">
                      Nome da Empresa
                    </label>
                    <input
                      id="emp-name"
                      className="form-control"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      required
                      minLength={2}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="emp-color">
                      Cor Principal (White-Label)
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <input
                        id="emp-color"
                        type="color"
                        value={corPrimaria}
                        onChange={(e) => setCorPrimaria(e.target.value)}
                        style={{ width: 44, height: 36, border: 'none', cursor: 'pointer' }}
                      />
                      {COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCorPrimaria(preset)}
                          title={preset}
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: '50%',
                            background: preset,
                            border:
                              corPrimaria.toLowerCase() === preset
                                ? '3px solid #0f172a'
                                : '2px solid #e2e8f0',
                            cursor: 'pointer',
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Salvando...' : 'Salvar Configurações'}
                  </button>
                </form>
              </div>

              <div className="card">
                <h2 className="card-title">Portal Exclusivo para Clientes</h2>
                <p style={{ fontSize: 13.5, color: '#475569', marginBottom: 14 }}>
                  Envie este endereço aos seus clientes. Eles já caem na tela personalizada da{' '}
                  <strong>{empresa.nome}</strong> e, ao se cadastrarem, entram vinculados apenas à sua empresa.
                </p>

                <div
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: 8,
                    padding: '10px 12px',
                    fontSize: 13,
                    marginBottom: 14,
                    wordBreak: 'break-all',
                  }}
                  className="mono"
                >
                  {portalUrl}
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleCopyPortal}
                  >
                    {copied ? <Check size={16} color="#059669" /> : <Copy size={16} />}
                    {copied ? 'Link Copiado!' : 'Copiar Link'}
                  </button>
                  <a
                    href={`/portal/${empresa.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary"
                  >
                    <ExternalLink size={16} />
                    Abrir Portal
                  </a>
                </div>

                <div className="alert alert-info" style={{ marginTop: 18, marginBottom: 0 }}>
                  <div>
                    <strong>Slug:</strong> <code>{empresa.slug}</code> •{' '}
                    <strong>Status:</strong> <code>{empresa.status_assinatura}</code>
                  </div>
                </div>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
