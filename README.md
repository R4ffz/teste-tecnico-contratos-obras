# Sistema de Controle de Contratos & Gestão Orçamentária

SaaS local (multi-tenant) para o ciclo de vida de contratos — criação a partir de
templates, assinatura eletrônica (e-mail/WhatsApp), acompanhamento de vigência — e
gestão operacional/financeira de obras (roteiro, vistorias, custos, ordens de compra).

## Stack

| Camada        | Tecnologia                        |
| ------------- | --------------------------------- |
| Front-end     | React + Vite + TypeScript         |
| Estilização   | TailwindCSS                       |
| Estado global | Zustand                           |
| Back-end      | Node.js + Express + TypeScript    |
| ORM           | Prisma                            |
| Banco         | PostgreSQL + pgvector             |
| Auth          | JWT (multi-tenant)                |

## Estrutura

```
.
├─ backend/      API REST (Express + Prisma) — camadas: routes → controller → service → repository
├─ frontend/     SPA (React + Vite + Tailwind + Zustand)
├─ docs/         PLAN.md (plano técnico e decisões)
├─ docker-compose.yml   Postgres 16 + pgvector
└─ .env.example
```

## Pré-requisitos

- Node.js >= 20
- Docker (para Postgres + pgvector) — ou um Postgres local com a extensão `vector`

## Setup local

```bash
# 1. Instalar dependências (workspaces)
npm install

# 2. Subir o banco (Postgres + pgvector)
npm run db:up

# 3. Configurar variáveis de ambiente
cp .env.example backend/.env
cp .env.example frontend/.env   # usa apenas VITE_*

# 4. Migrations + Prisma Client   (a partir da Etapa 2)
npm run prisma:migrate
npm run seed

# 5. Rodar em desenvolvimento (API + SPA)
npm run dev
```

- API: http://localhost:3333 — health: `GET /api/health`
- SPA: http://localhost:5173

## Status

Etapa 1 (scaffold) concluída: estrutura, configs, Docker, boot da API (`/api/health`) e
SPA com navegação. Modelagem de dados e features seguem o roadmap em
[docs/PLAN.md](docs/PLAN.md).
