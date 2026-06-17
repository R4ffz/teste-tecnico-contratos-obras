# Sistema de Controle de Contratos & Gestão Orçamentária

SaaS local (multi-tenant) para o ciclo de vida de contratos — criação a partir de templates,
assinatura eletrônica (e-mail/WhatsApp), acompanhamento de vigência — e gestão operacional e
financeira de obras (roteiro, vistorias, custos, ordens de compra).

## Stack

| Camada        | Tecnologia                     |
| ------------- | ------------------------------ |
| Front-end     | React + Vite + TypeScript      |
| Estilização   | TailwindCSS                    |
| Estado global | Zustand                        |
| Back-end      | Node.js + Express + TypeScript |
| ORM           | Prisma                         |
| Banco         | PostgreSQL + pgvector          |
| Auth          | JWT (multi-tenant)             |

## Estrutura

```
.
├─ backend/    API REST (Express + Prisma) — modular, por domínio
│  └─ src/
│     ├─ config/        env, prisma
│     ├─ middlewares/   auth, tenant, validate, error, notFound
│     ├─ modules/       auth, companies, users, contracts, templates,
│     │                 signatures, obras, purchase-orders, uploads,
│     │                 dashboard, reports, audit
│     ├─ routes/        agregador + healthcheck
│     ├─ utils/         AppError, asyncHandler
│     └─ types/         augmentations (req.user, req.companyId)
├─ frontend/   SPA (React + Vite + Tailwind + Zustand)
├─ docs/       PLAN.md, ANALYSIS.md
├─ docker-compose.yml   Postgres 16 + pgvector
└─ .env.example
```

## Pré-requisitos

- Node.js >= 20
- Docker (para Postgres + pgvector)

## Setup local

```bash
npm install

npm run db:up

cp .env.example backend/.env
cp .env.example frontend/.env

npm run prisma:generate

npm run dev
```

- API: http://localhost:3333 — health: `GET /api/health`
- SPA: http://localhost:5173

> Modelos do Prisma, migrations e seed são adicionados na próxima etapa
> (`feat/prisma-schema-seed`). Por isso `npm run prisma:migrate` e `npm run prisma:seed`
> ainda não criam tabelas nesta fase.

## Scripts (raiz)

| Script                   | Ação                                       |
| ------------------------ | ------------------------------------------ |
| `npm run dev`            | Sobe API + SPA juntas                      |
| `npm run build`          | Build de backend e frontend                |
| `npm run lint`           | ESLint em todo o repositório               |
| `npm run typecheck`      | `tsc --noEmit` nos dois workspaces         |
| `npm run format`         | Prettier (escrita)                         |
| `npm run db:up` / `db:down` | Sobe/derruba o Postgres + pgvector      |
| `npm run prisma:generate` | Gera o Prisma Client                      |
| `npm run prisma:migrate` | Aplica migrations (dev)                    |
| `npm run prisma:seed`    | Popula dados de demonstração               |

## Documentação

- [docs/ANALYSIS.md](docs/ANALYSIS.md) — diagnóstico técnico e plano de execução
- [docs/PLAN.md](docs/PLAN.md) — decisões de arquitetura e roadmap
