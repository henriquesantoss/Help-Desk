import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  Crown,
  Database,
  Headset,
  Layers,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { apiRequest } from '../services/api.js';

const DEMO_TENANTS = [
  {
    empresa: 'TechNova Soluções',
    slug: 'technova',
    cor: '#4f46e5',
    contas: [
      { label: 'Admin', email: 'admin@technova.com' },
      { label: 'Técnico', email: 'tecnico@technova.com' },
      { label: 'Cliente', email: 'cliente@technova.com' },
    ],
  },
  {
    empresa: 'Clínica Vida Mais',
    slug: 'vidamais',
    cor: '#059669',
    contas: [
      { label: 'Admin', email: 'admin@vidamais.com' },
      { label: 'Técnico', email: 'tecnico@vidamais.com' },
      { label: 'Cliente', email: 'cliente@vidamais.com' },
    ],
  },
];

export function LoginPage() {
  const { slug } = useParams();
  const { isAuthenticated, usuario, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [portalEmpresa, setPortalEmpresa] = useState(null);
  const [portalError, setPortalError] = useState('');

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMode('login');
    setError('');
    if (!slug) {
      setPortalEmpresa(null);
      setPortalError('');
      return;
    }

    apiRequest(`/empresas/portal/${slug}`)
      .then((res) => {
        setPortalEmpresa(res.empresa);
        setPortalError('');
      })
      .catch((err) => {
        setPortalEmpresa(null);
        setPortalError(err.message);
      });
  }, [slug]);

  if (isAuthenticated) {
    return (
      <Navigate
        to={usuario?.is_super_admin ? '/plataforma/empresas' : '/dashboard'}
        replace
      />
    );
  }

  function fillDemo(demoEmail) {
    setMode('login');
    setEmail(demoEmail);
    setSenha('123456');
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let loggedUser;
      if (mode === 'login') {
        loggedUser = await login(email, senha);
      } else {
        loggedUser = await register({
          empresa_slug: slug,
          nome,
          email,
          senha,
        });
      }
      navigate(loggedUser?.is_super_admin ? '/plataforma/empresas' : '/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const heroAccent = portalEmpresa?.cor_primaria || '#4f46e5';

  return (
    <div className="login-page">
      <section
        className="login-hero"
        style={
          portalEmpresa
            ? {
                background: `linear-gradient(155deg, #0f172a 0%, ${heroAccent} 100%)`,
              }
            : undefined
        }
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
            <div className="sidebar-logo" style={{ background: heroAccent }}>
              <Headset size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 700 }}>
                {portalEmpresa ? portalEmpresa.nome : 'HelpDesk Pro SaaS'}
              </h1>
              <p style={{ fontSize: 13, color: '#cbd5e1' }}>
                {portalEmpresa
                  ? `Portal de Suporte • /portal/${portalEmpresa.slug}`
                  : 'Arquitetura Multi-Tenant (PostgreSQL 18 + Node + Vite)'}
              </p>
            </div>
          </div>

          <h2 style={{ fontSize: 30, lineHeight: 1.2, fontWeight: 700, marginBottom: 16 }}>
            {portalEmpresa
              ? `Central de Atendimento — ${portalEmpresa.nome}`
              : 'Help Desk Multi-Empresa com Isolamento por Tenant (empresa_id)'}
          </h2>
          <p style={{ color: '#e2e8f0', fontSize: 15, maxWidth: 520, marginBottom: 28 }}>
            {portalEmpresa
              ? `Acesse sua conta ou crie um cadastro de cliente exclusivo para abrir e acompanhar chamados junto à equipe da ${portalEmpresa.nome}.`
              : 'Cada empresa cliente opera em um ambiente isolado, sem exposição pública da carteira de clientes. Apenas o Dono do SaaS cria e gerencia empresas contratantes.'}
          </p>

          <div style={{ display: 'grid', gap: 12, maxWidth: 500, marginBottom: 28 }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <Building2 size={20} color="#a5b4fc" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 13.5, color: '#e2e8f0' }}>
                <strong>Privacidade de Carteira:</strong> o login geral não expõe nomes de empresas clientes; cada cliente acessa pelo seu link exclusivo <code>/portal/:slug</code>.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <ShieldCheck size={20} color="#a5b4fc" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 13.5, color: '#e2e8f0' }}>
                <strong>3 Roles por Empresa + Dono do SaaS:</strong> <code>admin</code>,{' '}
                <code>tecnico</code> e <code>cliente</code> por empresa, mais o painel do{' '}
                <strong>Dono do SaaS</strong> para ativar, suspender e criar empresas.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <Database size={20} color="#a5b4fc" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 13.5, color: '#e2e8f0' }}>
                <strong>6 Tabelas Normalizadas (3FN):</strong>{' '}
                <code>empresas</code>, <code>usuarios</code>, <code>categorias</code>,{' '}
                <code>chamados</code>, <code>comentarios</code> e{' '}
                <code>historico_chamados</code>.
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link
            to="/documentacao"
            className="btn"
            style={{
              background: 'rgba(255, 255, 255, 0.14)',
              color: '#fff',
              borderColor: 'rgba(255, 255, 255, 0.25)',
            }}
          >
            <BookOpen size={17} />
            Ver Arquitetura, DER e Modelo Relacional
          </Link>
          {slug && (
            <Link
              to="/login"
              className="btn"
              style={{
                background: 'transparent',
                color: '#e2e8f0',
                borderColor: 'rgba(255, 255, 255, 0.25)',
              }}
            >
              <Layers size={16} />
              Voltar ao Login Geral
            </Link>
          )}
        </div>
      </section>

      <section className="login-panel">
        <div className="login-box" style={{ maxWidth: 460 }}>
          {slug ? (
            <div className="tabs" style={{ marginBottom: 18 }}>
              <button
                type="button"
                className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                <LogIn size={15} />
                Entrar
              </button>
              <button
                type="button"
                className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                disabled={!portalEmpresa}
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
              >
                <UserPlus size={15} />
                Criar Conta
              </button>
            </div>
          ) : (
            <div style={{ marginBottom: 18 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#0f172a' }}>
                Entrar no Sistema
              </h2>
              <p style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                Identificamos automaticamente sua empresa e seu perfil pelo e-mail.
              </p>
            </div>
          )}

          {portalError && <div className="alert alert-warning">{portalError}</div>}
          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {slug && mode === 'register' && (
              <div className="form-group">
                <label className="form-label" htmlFor="auth-nome">
                  Seu nome completo
                </label>
                <input
                  id="auth-nome"
                  className="form-control"
                  placeholder="Ex.: Maria Oliveira"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  minLength={3}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="auth-email">
                E-mail
              </label>
              <input
                id="auth-email"
                type="email"
                className="form-control"
                placeholder="voce@empresa.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="auth-senha">
                Senha
              </label>
              <input
                id="auth-senha"
                type="password"
                className="form-control"
                placeholder="Mínimo 6 caracteres"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                minLength={6}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 4 }}
              disabled={loading || (Boolean(slug) && mode === 'register' && !portalEmpresa)}
            >
              {loading
                ? 'Processando...'
                : mode === 'login'
                  ? 'Acessar Sistema'
                  : 'Cadastrar como Cliente'}
            </button>
          </form>

          {!slug && (
            <div
              style={{
                marginTop: 14,
                padding: '10px 12px',
                background: '#f8fafc',
                borderRadius: 8,
                fontSize: 12.5,
                color: '#475569',
                border: '1px solid #e2e8f0',
              }}
            >
              É cliente de uma empresa atendida? Utilize o link exclusivo{' '}
              <code>/portal/sua-empresa</code> enviado pelo suporte para se cadastrar com segurança.
            </div>
          )}

          {mode === 'login' && (
            <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 8 }}>
                Contas de demonstração (senha: <code>123456</code>)
              </div>

              <div style={{ display: 'grid', gap: 10 }}>
                {!slug && (
                  <div
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      border: '1px solid #fde68a',
                      background: '#fffbeb',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: '#92400e',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <Crown size={14} />
                        Dono do SaaS (Plataforma)
                      </div>
                      <div style={{ fontSize: 11, color: '#78350f' }}>
                        Gerencia empresas ativas/inativas e cria novas
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ background: '#0f172a', color: '#fff', flexShrink: 0 }}
                      onClick={() => fillDemo('dono@helpdeskpro.com')}
                    >
                      Dono SaaS
                    </button>
                  </div>
                )}

                {DEMO_TENANTS.filter((t) => !slug || t.slug === slug).map((tenant) => (
                  <div
                    key={tenant.empresa}
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 6,
                      }}
                    >
                      <span style={{ fontSize: 12, fontWeight: 700, color: tenant.cor }}>
                        {tenant.empresa}
                      </span>
                      {!slug && (
                        <Link
                          to={`/portal/${tenant.slug}`}
                          style={{ fontSize: 11, color: '#4f46e5', fontWeight: 600 }}
                        >
                          /portal/{tenant.slug} →
                        </Link>
                      )}
                    </div>
                    <div className="demo-grid" style={{ marginTop: 0 }}>
                      {tenant.contas.map((acc) => (
                        <button
                          key={acc.email}
                          type="button"
                          className="demo-btn"
                          style={{ background: '#fff', textAlign: 'center', padding: '6px 8px' }}
                          onClick={() => fillDemo(acc.email)}
                        >
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>
                            {acc.label}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
