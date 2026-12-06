import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  Crown,
  FolderKanban,
  Headset,
  LayoutDashboard,
  LogOut,
  Menu,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { RoleBadge } from './StatusBadge.jsx';

export function Layout({ children }) {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const closeMenu = () => setMenuOpen(false);
  const brandColor = usuario?.empresa_cor || '#4f46e5';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Headset size={22} color="#818cf8" />
          <strong>{usuario?.empresa_nome || 'HelpDesk Pro'}</strong>
        </div>
        <button
          type="button"
          className="btn btn-dark-ghost btn-sm"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Abrir menu"
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>

      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-logo" style={{ background: brandColor }}>
            <Headset size={20} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              className="sidebar-brand-title"
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {usuario?.empresa_nome || 'HelpDesk Pro'}
            </div>
            <div className="sidebar-brand-sub">
              {usuario?.is_super_admin ? 'Dono do SaaS' : 'HelpDesk SaaS'}
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {usuario?.is_super_admin && (
            <>
              <div className="nav-section-label">Plataforma SaaS</div>
              <NavLink to="/plataforma/empresas" className="nav-link" onClick={closeMenu}>
                <Crown size={18} />
                Empresas (SaaS)
              </NavLink>
            </>
          )}

          <div className="nav-section-label">Operação</div>
          <NavLink to="/dashboard" className="nav-link" onClick={closeMenu}>
            <LayoutDashboard size={18} />
            Dashboard
          </NavLink>
          <NavLink to="/chamados" className="nav-link" onClick={closeMenu}>
            <Ticket size={18} />
            Chamados
          </NavLink>

          {usuario?.role === 'admin' && (
            <>
              <div className="nav-section-label">Administração</div>
              <NavLink to="/admin/usuarios" className="nav-link" onClick={closeMenu}>
                <Users size={18} />
                Usuários e Roles
              </NavLink>
              <NavLink to="/admin/categorias" className="nav-link" onClick={closeMenu}>
                <FolderKanban size={18} />
                Categorias e SLA
              </NavLink>
              {!usuario?.is_super_admin && (
                <NavLink to="/admin/empresa" className="nav-link" onClick={closeMenu}>
                  <Building2 size={18} />
                  Minha Empresa
                </NavLink>
              )}
            </>
          )}

          <div className="nav-section-label">Projeto &amp; Banco</div>
          <NavLink to="/documentacao" className="nav-link" onClick={closeMenu}>
            <BookOpen size={18} />
            Arquitetura, DER &amp; BD
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          {usuario && (
            <div className="user-card">
              <div className="user-card-name">{usuario.nome}</div>
              <div className="user-card-email">{usuario.email}</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <RoleBadge role={usuario.role} />
                {usuario.is_super_admin && (
                  <span
                    className="badge"
                    style={{ background: '#fef3c7', color: '#92400e' }}
                  >
                    Dono SaaS
                  </span>
                )}
              </div>
            </div>
          )}
          <button type="button" className="btn btn-dark-ghost" onClick={handleLogout}>
            <LogOut size={16} />
            Sair da conta
          </button>
        </div>
      </aside>

      <main className="main-area">
        {children || <Outlet />}
      </main>
    </div>
  );
}
