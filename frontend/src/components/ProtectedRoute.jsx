import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

export function ProtectedRoute({ allowedRoles, requireSuperAdmin = false, children }) {
  const { usuario, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: '#64748b' }}>
        Verificando sessão...
      </div>
    );
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (requireSuperAdmin && !usuario.is_super_admin) {
    return (
      <div className="page-content">
        <div className="card" style={{ maxWidth: 520, margin: '40px auto', textAlign: 'center' }}>
          <ShieldAlert size={42} color="#dc2626" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ marginBottom: 8 }}>Acesso Exclusivo do Dono do SaaS</h2>
          <p style={{ color: '#475569', fontSize: 14, marginBottom: 20 }}>
            Apenas a administração global da plataforma pode gerenciar as empresas contratantes.
          </p>
          <Link to="/dashboard" className="btn btn-primary">
            Voltar ao Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(usuario.role)) {
    return (
      <div className="page-content">
        <div className="card" style={{ maxWidth: 520, margin: '40px auto', textAlign: 'center' }}>
          <ShieldAlert size={42} color="#dc2626" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ marginBottom: 8 }}>Acesso Restrito</h2>
          <p style={{ color: '#475569', fontSize: 14, marginBottom: 20 }}>
            Seu perfil atual (<strong>{usuario.role}</strong>) não possui permissão para acessar esta área.
          </p>
          <Link to="/dashboard" className="btn btn-primary">
            Voltar ao Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
