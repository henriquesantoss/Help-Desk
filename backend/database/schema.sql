CREATE TABLE IF NOT EXISTS empresas (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    slug VARCHAR(60) NOT NULL UNIQUE
        CHECK (slug ~ '^[a-z0-9-]+$'),
    status_assinatura VARCHAR(20) NOT NULL DEFAULT 'ativa'
        CHECK (status_assinatura IN ('ativa', 'trial', 'suspensa')),
    cor_primaria VARCHAR(20) NOT NULL DEFAULT '#4f46e5',
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL
        REFERENCES empresas(id) ON DELETE RESTRICT,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    senha_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'cliente'
        CHECK (role IN ('cliente', 'tecnico', 'admin')),
    is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categorias (
    id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL
        REFERENCES empresas(id) ON DELETE CASCADE,
    nome VARCHAR(80) NOT NULL,
    descricao TEXT,
    sla_horas INTEGER NOT NULL DEFAULT 24
        CHECK (sla_horas > 0),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (empresa_id, nome)
);

CREATE TABLE IF NOT EXISTS chamados (
    id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL
        REFERENCES empresas(id) ON DELETE CASCADE,
    protocolo VARCHAR(20) NOT NULL,
    titulo VARCHAR(160) NOT NULL,
    descricao TEXT NOT NULL,
    status VARCHAR(25) NOT NULL DEFAULT 'aberto'
        CHECK (status IN ('aberto', 'em_andamento', 'aguardando_cliente', 'resolvido', 'fechado')),
    prioridade VARCHAR(15) NOT NULL DEFAULT 'media'
        CHECK (prioridade IN ('baixa', 'media', 'alta', 'urgente')),
    solicitante_id INTEGER NOT NULL
        REFERENCES usuarios(id) ON DELETE RESTRICT,
    tecnico_id INTEGER
        REFERENCES usuarios(id) ON DELETE SET NULL,
    categoria_id INTEGER NOT NULL
        REFERENCES categorias(id) ON DELETE RESTRICT,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolvido_em TIMESTAMPTZ,
    UNIQUE (empresa_id, protocolo)
);

CREATE TABLE IF NOT EXISTS comentarios (
    id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL
        REFERENCES empresas(id) ON DELETE CASCADE,
    chamado_id INTEGER NOT NULL
        REFERENCES chamados(id) ON DELETE CASCADE,
    autor_id INTEGER NOT NULL
        REFERENCES usuarios(id) ON DELETE RESTRICT,
    mensagem TEXT NOT NULL,
    interno BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS historico_chamados (
    id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL
        REFERENCES empresas(id) ON DELETE CASCADE,
    chamado_id INTEGER NOT NULL
        REFERENCES chamados(id) ON DELETE CASCADE,
    usuario_id INTEGER NOT NULL
        REFERENCES usuarios(id) ON DELETE RESTRICT,
    campo_alterado VARCHAR(40) NOT NULL,
    valor_anterior VARCHAR(120),
    valor_novo VARCHAR(120),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE FUNCTION atualizar_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.atualizado_em = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_empresas_atualizado_em ON empresas;
CREATE TRIGGER trg_empresas_atualizado_em
    BEFORE UPDATE ON empresas
    FOR EACH ROW
    EXECUTE FUNCTION atualizar_timestamp();

DROP TRIGGER IF EXISTS trg_usuarios_atualizado_em ON usuarios;
CREATE TRIGGER trg_usuarios_atualizado_em
    BEFORE UPDATE ON usuarios
    FOR EACH ROW
    EXECUTE FUNCTION atualizar_timestamp();

DROP TRIGGER IF EXISTS trg_chamados_atualizado_em ON chamados;
CREATE TRIGGER trg_chamados_atualizado_em
    BEFORE UPDATE ON chamados
    FOR EACH ROW
    EXECUTE FUNCTION atualizar_timestamp();


CREATE INDEX IF NOT EXISTS idx_usuarios_empresa ON usuarios(empresa_id);
CREATE INDEX IF NOT EXISTS idx_categorias_empresa ON categorias(empresa_id);
CREATE INDEX IF NOT EXISTS idx_chamados_empresa ON chamados(empresa_id);
CREATE INDEX IF NOT EXISTS idx_chamados_empresa_status ON chamados(empresa_id, status);
CREATE INDEX IF NOT EXISTS idx_chamados_solicitante ON chamados(solicitante_id);
CREATE INDEX IF NOT EXISTS idx_chamados_tecnico ON chamados(tecnico_id);
CREATE INDEX IF NOT EXISTS idx_chamados_categoria ON chamados(categoria_id);
CREATE INDEX IF NOT EXISTS idx_comentarios_empresa ON comentarios(empresa_id);
CREATE INDEX IF NOT EXISTS idx_comentarios_chamado ON comentarios(chamado_id);
CREATE INDEX IF NOT EXISTS idx_historico_empresa ON historico_chamados(empresa_id);
CREATE INDEX IF NOT EXISTS idx_historico_chamado ON historico_chamados(chamado_id);
