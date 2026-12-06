# HelpDesk Pro SaaS (Multi-Tenant) — PostgreSQL + Node.js + Vite (JavaScript)

## Autores
- Henrique Alvares de Campos Santos
- Gabriel Cédric Carvalho Damazio
- Matheus Henrique Barbosa de Andrade

Sistema de Help Desk **Multi-Empresa (Opção 1 SaaS: tabela `empresas` + `empresa_id`)** com **3 roles por empresa** (`cliente`, `tecnico`, `admin`), **6 tabelas** no PostgreSQL 18, portal white-label (`/portal/:slug`) e seção visual integrada para **Arquitetura**, **Diagrama Entidade-Relacionamento (DER)** e **Modelo Relacional**.

---

## 1. Tecnologias Utilizadas

- **Banco de Dados:** PostgreSQL 18 (`backend/database/schema.sql` e `seed.sql` com 6 tabelas na 3FN)
- **Back-end:** Node.js + Express + `pg` + `bcryptjs` + `jsonwebtoken` + `zod` (JavaScript ESM)
- **Front-end:** Vite + React + React Router + Lucide Icons (JavaScript)

---

## 2. Como Configurar e Rodar

### Passo 1 — Configurar a senha do PostgreSQL em `backend/.env`
Abra `backend/.env` e substitua `SUA_SENHA_POSTGRES` em `DB_PASSWORD` pela senha que você definiu ao instalar o PostgreSQL:

```env
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=COLOQUE_SUA_SENHA_AQUI
DB_NAME=helpdesk_db
JWT_SECRET=helpdesk_dev_secret_trocar_em_producao
JWT_EXPIRES_IN=8h
```

### Passo 2 — Criar ou atualizar o banco com as 6 tabelas Multi-Tenant
- Se for a **primeira vez**:
  ```bash
  npm run db:setup
  ```
- Se você **já tinha criado** o banco na versão anterior (5 tabelas) e quer recriar com a estrutura Multi-Tenant (6 tabelas + 2 empresas demo):
  ```bash
  npm run db:reset
  ```

### Passo 3 — Iniciar Back-end + Front-end juntos
```bash
npm run dev
```

- **Site / Login:** http://localhost:5173
- **Portal da TechNova:** http://localhost:5173/portal/technova
- **Portal da Clínica Vida Mais:** http://localhost:5173/portal/vidamais
- **Arquitetura, DER e Modelo Relacional:** http://localhost:5173/documentacao

---

## 3. Contas de Demonstração (Dono do SaaS + 2 Empresas Isoladas)

Todos os usuários de exemplo possuem a senha **`123456`**. Entre primeiro como **Dono do SaaS** para gerenciar empresas ativas/inativas e criar novas, e depois teste o isolamento entrando nas empresas clientes:

### Dono do SaaS (Plataforma Global — `/plataforma/empresas`)
| Perfil | E-mail | Nome | O que faz |
|---|---|---|---|
| `is_super_admin` | `dono@helpdeskpro.com` | Dono do SaaS | Cria novas empresas e ativa/suspende assinaturas |

> Por privacidade comercial, o login geral (`/login`) não lista os nomes das empresas clientes nem permite que visitantes criem empresas. Clientes finais se cadastram apenas pelo link exclusivo da empresa (`/portal/technova` ou `/portal/vidamais`).

### Empresa 1 — TechNova Soluções (`slug: technova`, cor `#4f46e5`)
| Role | E-mail | Nome |
|---|---|---|
| `admin` | `admin@technova.com` | Ana Carolina |
| `tecnico` | `tecnico@technova.com` | Bruno Mendes |
| `tecnico` | `tecnico2@technova.com` | Carla Souza |
| `cliente` | `cliente@technova.com` | Diego Ferreira |
| `cliente` | `cliente2@technova.com` | Fernanda Lima |

### Empresa 2 — Clínica Vida Mais (`slug: vidamais`, cor `#059669`)
| Role | E-mail | Nome |
|---|---|---|
| `admin` | `admin@vidamais.com` | Ricardo Alves |
| `tecnico` | `tecnico@vidamais.com` | Juliana Prado |
| `cliente` | `cliente@vidamais.com` | Marcos Rocha |

> Apenas o **Dono do SaaS** (`dono@helpdeskpro.com`) acessa a aba **Empresas (SaaS)** (`/plataforma/empresas`) para criar novas empresas ou ativar/suspender assinaturas.

---

## 4. Guia Prático de pgAdmin 4

1. Abra o **pgAdmin 4** e conecte no servidor **PostgreSQL 18**.
2. Navegue em: `Servers → PostgreSQL 18 → Databases → helpdesk_db → Schemas → public → Tables`.
3. Você verá as **6 tabelas**: `empresas`, `usuarios`, `categorias`, `chamados`, `comentarios`, `historico_chamados`.
4. Clique com o botão direito sobre `empresas` ou `chamados` → **View/Edit Data → All Rows** para conferir o `empresa_id` separando cada cliente SaaS.
5. Para ver o diagrama desenhado pelo próprio pgAdmin: clique com o botão direito em **`helpdesk_db` → ERD For Database**.

---

## 5. Documentação Técnica

- [Arquitetura Multi-Tenant](docs/arquitetura.md)
- [Diagrama Entidade-Relacionamento (DER)](docs/der.md)
- [Modelo Relacional e Dicionário de Dados](docs/modelo-relacional.md)
