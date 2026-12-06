# Arquitetura Multi-Tenant do Sistema — HelpDesk Pro SaaS

O sistema adota a **Opção 1 de SaaS Multi-Tenant** (*Shared Database, Discriminator Column*): um único banco PostgreSQL e um único servidor Node/Express atendem múltiplas empresas clientes com isolamento lógico rigoroso pela coluna `empresa_id`.

## Visão Geral em Camadas

```mermaid
flowchart LR
    subgraph Front["1. Front-end (Vite + React - JavaScript)"]
        UI["Telas: Login/Portal por Slug, Onboarding SaaS, Dashboard, Chamados, Admin"]
        CTX["AuthContext + White-Label Dinâmico (--primary = empresa_cor)"]
    end

    subgraph Back["2. Back-end (Node.js + Express)"]
        MW["Middlewares: authenticateJWT (carrega empresa_id + bloqueia suspensa), requireRole, Zod"]
        SRV["Routes → Controllers → Services (WHERE empresa_id = req.user.empresa_id)"]
        PG["Pool PostgreSQL (SQL Parametrizado + Transações ACID)"]
    end

    subgraph DB["3. Banco de Dados (PostgreSQL 18)"]
        TBL["6 Tabelas (3FN): empresas, usuarios, categorias, chamados, comentarios, historico_chamados"]
    end

    UI --> CTX
    CTX -->|"HTTP/JSON + Authorization: Bearer <JWT>"| MW
    MW --> SRV --> PG
    PG -->|"TCP :5432 (Isolado por empresa_id)"| TBL
```

## Isolamento Multi-Tenant, Privacidade de Carteira e Segurança

1. **Prevenção de Enumeração de Clientes**: o login geral (`/login`) **não** lista empresas clientes e não possui aba pública de criação de empresa. O cadastro público de `cliente` acontece apenas dentro do portal específico `/portal/:slug`, que retorna exclusivamente os dados daquela empresa.
2. **Dono do SaaS (`is_super_admin`)**: única conta global responsável por cadastrar novas empresas e ativar/suspender assinaturas no painel `/plataforma/empresas` (protegido por `requireSuperAdmin`).
3. **Tenant carregado do banco**: `authenticateJWT` valida o JWT e consulta `usuarios JOIN empresas`, preenchendo `req.user.empresa_id` e `req.tenantId`. O back-end **nunca** confia em `empresa_id` vindo do navegador.
4. **Controle de Assinatura**: se `empresas.status_assinatura = 'suspensa'`, o middleware bloqueia com HTTP `403` todos os usuários da empresa (exceto `is_super_admin`).
5. **3 Roles dentro de cada empresa (`cliente`, `tecnico`, `admin`)**:
   - `cliente`: vê apenas os próprios chamados dentro da empresa, não acessa notas internas e confirma fechamento/reabertura.
   - `tecnico`: atende toda a fila da sua empresa e escreve notas internas.
   - `admin`: gerencia usuários/roles da empresa, categorias/SLA, marca/portal (`/admin/empresa`) e exclusão de chamados.

## Mapa de Endpoints da API REST

| Método | Endpoint | Acesso / Roles | Descrição |
|---|---|---|---|
| `GET` | `/api/health` | Público | Verifica saúde da API e conexão com PostgreSQL |
| `GET` | `/api/docs/schema` | Público | Retorna `backend/database/schema.sql` |
| `GET` | `/api/empresas/portal/:slug` | Público | Retorna nome, slug e cor apenas da empresa informada no `/portal/:slug` |
| `POST` | `/api/auth/register` | Público (via portal) | Cadastra novo `cliente` vinculado a uma empresa via `empresa_slug` |
| `POST` | `/api/auth/login` | Público | Autentica usuário e emite JWT com `empresa_id`, `role` e `is_super_admin` |
| `GET` | `/api/auth/me` | Autenticado | Retorna perfil e metadados da empresa |
| `GET / POST / PATCH` | `/api/empresas/*` | `is_super_admin` (Dono do SaaS) | Lista empresas, cria novas empresas+admin e ativa/suspende assinaturas |
| `GET / PATCH` | `/api/empresas/minha` | Auth / `admin` | Consulta uso ou edita nome e cor da própria empresa |
| `GET` | `/api/dashboard` | Autenticado | Métricas e KPIs isolados por `empresa_id` e `role` |
| `GET / POST` | `/api/chamados` | Autenticado | Lista ou abre chamados na empresa (protocolo independente) |
| `GET / PATCH` | `/api/chamados/:id` | Autenticado | Detalhes, atualizações e auditoria (isolado por `empresa_id`) |
| `POST` | `/api/chamados/:id/assumir` | `tecnico`, `admin` | Assume chamado da própria empresa |
| `DELETE` | `/api/chamados/:id` | `admin` | Exclui chamado da própria empresa |
| `POST` | `/api/chamados/:id/comentarios` | Autenticado | Comentário público ou nota interna na empresa |
| `GET / POST / PUT / PATCH` | `/api/categorias/*` | Auth / `admin` | Lista ou gerencia categorias e SLA da empresa |
| `GET / POST / PATCH` | `/api/usuarios/*` | `admin` (e `tecnico`) | Lista, cria e altera roles dentro da empresa |
