# Sistema de Controle de Contratos & Gestão Orçamentária

SaaS local (multi-tenant) para o ciclo de vida de contratos — criação a partir de templates,
assinatura eletrônica (e-mail/WhatsApp), acompanhamento de vigência — e gestão operacional e
financeira de obras (roteiro, vistorias, custos, ordens de compra).

## Módulos

Contratos & Assinaturas: Dashboard, Contratos (busca/filtros/paginação), Templates, Novo Contrato
(builder com preview), Assinaturas (e-mail/WhatsApp/ambos, link público tokenizado), Gerenciador
(vigência, ações: visualizar/renovar/encerrar/aditivo).

Obras & Configurações: Obras, Detalhe de Obra (roteiro, custos, vistorias inicial/final, manutenções,
O.C.), Ordens de Compra (CNPJ pagador, itens, status), Relatórios (consulta + CSV), Parametrização e
Gestão de Usuários. Multi-tenant por `companyId`, uploads locais e trilha de auditoria.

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
npm run prisma:migrate
npm run prisma:seed

npm run dev
```

- API: http://localhost:3333 — health: `GET /api/health`
- SPA: http://localhost:5173

Após o seed, use os logins de demonstração (senha `senha123`):
`admin@aurora.local`, `gestor@aurora.local`, `operador@aurora.local`.

## Banco de dados

Modelagem multi-tenant em Prisma (13 entidades) com isolamento por `companyId`, integração
contrato ↔ obra ↔ ordem de compra e trilha de auditoria (`audit_logs`). O schema vive em
[backend/prisma/schema.prisma](backend/prisma/schema.prisma); a migration inicial habilita a
extensão `vector` no PostgreSQL.

### Busca semântica (pgvector)

As tabelas `contract_templates` e `contracts` têm uma coluna `embedding vector(1536)` para busca
semântica por proximidade de cosseno (`embedding <=> $query`).

O cálculo de embeddings é isolado em um adapter substituível: `embed()` em
[backend/src/lib/embeddings.ts](backend/src/lib/embeddings.ts). Sem provedor real configurado, é
usado um gerador interno determinístico (dimensão 1536), suficiente para demonstração local. Para
plugar um provedor real (ex.: OpenAI), registre-o em `providers` e configure no `.env`:

```bash
EMBEDDING_PROVIDER=openai
EMBEDDING_API_KEY=...
```

Não há índice ANN (HNSW/IVFFlat) por padrão — a busca usa varredura exata sobre a coluna, adequada
ao volume local. Para escala, crie o índice em uma migration dedicada.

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
| `npm run smoke:auth` … `smoke:dashboard` | Smoke tests por módulo (exigem DB no estado do seed) |

## Validação

Antes de cada smoke, rode `npm run prisma:seed` (os smokes conferem contagens do cenário do seed):

```bash
npm run typecheck
npm run lint
npm run build
npm run prisma:seed && npm run smoke:auth -w backend
```

Smokes disponíveis (workspace backend): `smoke:auth`, `smoke:signature`, `smoke:contracts-api`,
`smoke:contract-manager`, `smoke:obras`, `smoke:purchase-orders`, `smoke:uploads`, `smoke:dashboard`.

## Documentação

- [docs/api.md](docs/api.md) — endpoints da API
- [docs/ANALYSIS.md](docs/ANALYSIS.md) — diagnóstico técnico e plano de execução
- [docs/PLAN.md](docs/PLAN.md) — decisões de arquitetura e roadmap
- [docs/design-direction.md](docs/design-direction.md) — direção visual do frontend
- [docs/obras-praticas.md](docs/obras-praticas.md) — práticas de mercado de gestão de obras
