# Modelo Relacional Multi-Tenant — HelpDesk Pro (PostgreSQL 18)

## Notação Relacional (6 Tabelas)

- **empresas** (`<u>id</u>`, nome, slug *(UQ)*, status_assinatura, cor_primaria, criado_em, atualizado_em)
- **usuarios** (`<u>id</u>`, *empresa_id* → `empresas(id)`, nome, email *(UQ)*, senha_hash, role, is_super_admin, ativo, criado_em, atualizado_em)
- **categorias** (`<u>id</u>`, *empresa_id* → `empresas(id)`, nome *(UQ com empresa_id)*, descricao, sla_horas, ativo, criado_em)
- **chamados** (`<u>id</u>`, *empresa_id* → `empresas(id)`, protocolo *(UQ com empresa_id)*, titulo, descricao, status, prioridade, *solicitante_id* → `usuarios(id)`, *tecnico_id* → `usuarios(id)`, *categoria_id* → `categorias(id)`, criado_em, atualizado_em, resolvido_em)
- **comentarios** (`<u>id</u>`, *empresa_id* → `empresas(id)`, *chamado_id* → `chamados(id)`, *autor_id* → `usuarios(id)`, mensagem, interno, criado_em)
- **historico_chamados** (`<u>id</u>`, *empresa_id* → `empresas(id)`, *chamado_id* → `chamados(id)`, *usuario_id* → `usuarios(id)`, campo_alterado, valor_anterior, valor_novo, criado_em)

## Dicionário de Dados

### 1. `empresas`
| Coluna | Tipo | Restrições |
|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` |
| `nome` | `VARCHAR(120)` | `NOT NULL` |
| `slug` | `VARCHAR(60)` | `NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$')` |
| `status_assinatura` | `VARCHAR(20)` | `NOT NULL DEFAULT 'ativa' CHECK (status_assinatura IN ('ativa','trial','suspensa'))` |
| `cor_primaria` | `VARCHAR(20)` | `NOT NULL DEFAULT '#4f46e5'` |
| `criado_em` / `atualizado_em` | `TIMESTAMPTZ` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` *(trigger em atualização)* |

### 2. `usuarios`
| Coluna | Tipo | Restrições |
|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` |
| `empresa_id` | `INTEGER` | `NOT NULL REFERENCES empresas(id) ON DELETE RESTRICT` |
| `nome` | `VARCHAR(120)` | `NOT NULL` |
| `email` | `VARCHAR(180)` | `NOT NULL UNIQUE` |
| `senha_hash` | `TEXT` | `NOT NULL` |
| `role` | `VARCHAR(20)` | `NOT NULL DEFAULT 'cliente' CHECK (role IN ('cliente','tecnico','admin'))` |
| `is_super_admin` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` *(define o Dono do SaaS)* |
| `ativo` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` |
| `criado_em` / `atualizado_em` | `TIMESTAMPTZ` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` *(trigger em atualização)* |

### 3. `categorias`
| Coluna | Tipo | Restrições |
|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` |
| `empresa_id` | `INTEGER` | `NOT NULL REFERENCES empresas(id) ON DELETE CASCADE` |
| `nome` | `VARCHAR(80)` | `NOT NULL`, `UNIQUE (empresa_id, nome)` |
| `descricao` | `TEXT` | `NULL` |
| `sla_horas` | `INTEGER` | `NOT NULL DEFAULT 24 CHECK (sla_horas > 0)` |
| `ativo` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` |
| `criado_em` | `TIMESTAMPTZ` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |

### 4. `chamados`
| Coluna | Tipo | Restrições |
|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` |
| `empresa_id` | `INTEGER` | `NOT NULL REFERENCES empresas(id) ON DELETE CASCADE` |
| `protocolo` | `VARCHAR(20)` | `NOT NULL`, `UNIQUE (empresa_id, protocolo)` |
| `titulo` | `VARCHAR(160)` | `NOT NULL` |
| `descricao` | `TEXT` | `NOT NULL` |
| `status` | `VARCHAR(25)` | `NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto','em_andamento','aguardando_cliente','resolvido','fechado'))` |
| `prioridade` | `VARCHAR(15)` | `NOT NULL DEFAULT 'media' CHECK (prioridade IN ('baixa','media','alta','urgente'))` |
| `solicitante_id` | `INTEGER` | `NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT` |
| `tecnico_id` | `INTEGER` | `NULL REFERENCES usuarios(id) ON DELETE SET NULL` |
| `categoria_id` | `INTEGER` | `NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT` |
| `criado_em` / `atualizado_em` | `TIMESTAMPTZ` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| `resolvido_em` | `TIMESTAMPTZ` | `NULL` |

### 5. `comentarios`
| Coluna | Tipo | Restrições |
|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` |
| `empresa_id` | `INTEGER` | `NOT NULL REFERENCES empresas(id) ON DELETE CASCADE` |
| `chamado_id` | `INTEGER` | `NOT NULL REFERENCES chamados(id) ON DELETE CASCADE` |
| `autor_id` | `INTEGER` | `NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT` |
| `mensagem` | `TEXT` | `NOT NULL` |
| `interno` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` |
| `criado_em` | `TIMESTAMPTZ` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |

### 6. `historico_chamados`
| Coluna | Tipo | Restrições |
|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` |
| `empresa_id` | `INTEGER` | `NOT NULL REFERENCES empresas(id) ON DELETE CASCADE` |
| `chamado_id` | `INTEGER` | `NOT NULL REFERENCES chamados(id) ON DELETE CASCADE` |
| `usuario_id` | `INTEGER` | `NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT` |
| `campo_alterado` | `VARCHAR(40)` | `NOT NULL` |
| `valor_anterior` / `valor_novo` | `VARCHAR(120)` | `NULL` |
| `criado_em` | `TIMESTAMPTZ` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |
