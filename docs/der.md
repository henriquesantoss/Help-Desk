# Diagrama Entidade-Relacionamento (DER Multi-Tenant)

O banco **`helpdesk_db`** possui **6 entidades** normalizadas até a 3ª Forma Normal (3FN), tendo **`EMPRESAS`** como entidade raiz de isolamento do SaaS.

## Diagrama DER

```mermaid
erDiagram
    EMPRESAS ||--o{ USUARIOS : "possui (empresa_id)"
    EMPRESAS ||--o{ CATEGORIAS : "define (empresa_id)"
    EMPRESAS ||--o{ CHAMADOS : "isola (empresa_id)"
    EMPRESAS ||--o{ COMENTARIOS : "isola (empresa_id)"
    EMPRESAS ||--o{ HISTORICO_CHAMADOS : "isola (empresa_id)"
    USUARIOS ||--o{ CHAMADOS : "abre (solicitante_id)"
    USUARIOS |o--o{ CHAMADOS : "atende (tecnico_id)"
    CATEGORIAS ||--o{ CHAMADOS : "classifica (categoria_id)"
    CHAMADOS ||--o{ COMENTARIOS : "possui (chamado_id)"
    USUARIOS ||--o{ COMENTARIOS : "escreve (autor_id)"
    CHAMADOS ||--o{ HISTORICO_CHAMADOS : "gera (chamado_id)"
    USUARIOS ||--o{ HISTORICO_CHAMADOS : "registra (usuario_id)"

    EMPRESAS {
        serial id PK
        varchar nome
        varchar slug UK
        varchar status_assinatura
        varchar cor_primaria
        timestamptz criado_em
        timestamptz atualizado_em
    }

    USUARIOS {
        serial id PK
        integer empresa_id FK
        varchar nome
        varchar email UK
        text senha_hash
        varchar role
        boolean is_super_admin
        boolean ativo
        timestamptz criado_em
        timestamptz atualizado_em
    }

    CATEGORIAS {
        serial id PK
        integer empresa_id FK
        varchar nome
        text descricao
        integer sla_horas
        boolean ativo
        timestamptz criado_em
    }

    CHAMADOS {
        serial id PK
        integer empresa_id FK
        varchar protocolo
        varchar titulo
        text descricao
        varchar status
        varchar prioridade
        integer solicitante_id FK
        integer tecnico_id FK
        integer categoria_id FK
        timestamptz criado_em
        timestamptz atualizado_em
        timestamptz resolvido_em
    }

    COMENTARIOS {
        serial id PK
        integer empresa_id FK
        integer chamado_id FK
        integer autor_id FK
        text mensagem
        boolean interno
        timestamptz criado_em
    }

    HISTORICO_CHAMADOS {
        serial id PK
        integer empresa_id FK
        integer chamado_id FK
        integer usuario_id FK
        varchar campo_alterado
        varchar valor_anterior
        varchar valor_novo
        timestamptz criado_em
    }
```

## Cardinalidades e Regras de Negócio

| Relacionamento | Cardinalidade | Explicação |
|---|---|---|
| **EMPRESAS — possui — USUARIOS** | `(1,1)` para `(0,N)` | Todo usuário pertence a uma empresa contratante (`ON DELETE RESTRICT`). |
| **EMPRESAS — define — CATEGORIAS** | `(1,1)` para `(0,N)` | Cada empresa define suas próprias categorias e SLAs (`ON DELETE CASCADE`). |
| **EMPRESAS — isola — CHAMADOS** | `(1,1)` para `(0,N)` | Cada chamado pertence a um tenant e tem sequência de protocolo isolada (`ON DELETE CASCADE`). |
| **USUARIOS — abre — CHAMADOS** | `(1,1)` para `(0,N)` | Todo chamado tem obrigatoriamente um solicitante (`ON DELETE RESTRICT`). |
| **USUARIOS — atende — CHAMADOS** | `(0,1)` para `(0,N)` | Um chamado inicia sem técnico (`NULL`) e depois pode ser assumido ou atribuído (`ON DELETE SET NULL`). |
| **CATEGORIAS — classifica — CHAMADOS** | `(1,1)` para `(0,N)` | Cada chamado pertence a uma categoria da mesma empresa (`ON DELETE RESTRICT`). |
| **CHAMADOS — possui — COMENTARIOS** | `(1,1)` para `(0,N)` | Comentários vinculados ao chamado (`ON DELETE CASCADE`). |
| **USUARIOS — escreve — COMENTARIOS** | `(1,1)` para `(0,N)` | Autor da interação (`ON DELETE RESTRICT`). |
| **CHAMADOS — gera — HISTORICO_CHAMADOS** | `(1,1)` para `(0,N)` | Auditoria de abertura e alterações (`ON DELETE CASCADE`). |
| **USUARIOS — registra — HISTORICO_CHAMADOS** | `(1,1)` para `(0,N)` | Usuário responsável por cada alteração (`ON DELETE RESTRICT`). |
