import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Database, GitFork, Headset, Layers } from 'lucide-react';
import { ArchitectureTab } from '../components/docs/ArchitectureTab.jsx';
import { DerTab } from '../components/docs/DerTab.jsx';
import { RelationalModelTab } from '../components/docs/RelationalModelTab.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export function DocumentationPage() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('arquitetura');

  const innerContent = (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Arquitetura, DER e Modelo Relacional</h1>
          <p className="page-subtitle">
            Documentação técnica interativa do trabalho — PostgreSQL 18, Node.js e Vite.
          </p>
        </div>

        {!isAuthenticated && (
          <Link to="/login" className="btn btn-primary">
            <ArrowLeft size={16} />
            Voltar para Login
          </Link>
        )}
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'arquitetura' ? 'active' : ''}`}
          onClick={() => setActiveTab('arquitetura')}
        >
          <Layers size={16} />
          1. Arquitetura do Sistema
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'der' ? 'active' : ''}`}
          onClick={() => setActiveTab('der')}
        >
          <GitFork size={16} />
          2. Diagrama de Banco (DER)
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'relacional' ? 'active' : ''}`}
          onClick={() => setActiveTab('relacional')}
        >
          <Database size={16} />
          3. Modelo Relacional &amp; DDL
        </button>
      </div>

      {activeTab === 'arquitetura' && <ArchitectureTab />}
      {activeTab === 'der' && <DerTab />}
      {activeTab === 'relacional' && <RelationalModelTab />}
    </div>
  );

  if (isAuthenticated) {
    return innerContent;
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <header className="public-doc-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Headset size={22} color="#818cf8" />
          <strong>HelpDesk Pro</strong>
          <span style={{ color: '#94a3b8', fontSize: 13 }}>| Documentação Técnica</span>
        </div>
        <Link to="/login" className="btn btn-dark-ghost btn-sm">
          <ArrowLeft size={15} />
          Entrar no Sistema
        </Link>
      </header>
      {innerContent}
    </div>
  );
}
