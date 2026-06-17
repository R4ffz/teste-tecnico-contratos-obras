# Sistema de Controle de Contratos & Gestão Orçamentária

SaaS local **multi-tenant** que cobre o ciclo de vida de contratos — criação a partir de templates,
preenchimento guiado, assinatura eletrônica (e-mail/WhatsApp), acompanhamento de vigência — e a
gestão operacional e financeira de **obras** (roteiro por fase, vistorias, custos, ordens de compra),
com **dashboard** de métricas reais, **relatórios** com exportação CSV, **parametrização** e
**gestão de usuários** por empresa. Entrega do teste técnico.

---

## 1. Visão geral

- **Monorepo** (npm workspaces): `backend/` (API REST) e `frontend/` (SPA).
- **Multi-tenant** por `companyId` em todas as entidades, com isolamento garantido na API.
- **Trilha de auditoria** (`audit_logs`) nas ações críticas.
- **Integrações externas simuladas** por adapters locais trocáveis (e-mail, WhatsApp, assinatura,
  embeddings) — funcionam offline e expõem variáveis no `.env.example` para provedores reais.

## 2. Stack (conforme o PDF)

| Camada        | Tecnologia              | Responsabilidade                          |
| ------------- | ----------------------- | ----------------------------------------- |
| Front-end     | React + Vite            | SPA responsiva e builder de contrato      |
| Estilização   | TailwindCSS             | Design system consistente                 |
| Estado global | Zustand                 | Gerenciamento de estado (auth/UI)         |
| Back-end      | Node.js + Express       | API REST e lógica de negócio              |
| ORM           | Prisma                  | Mapeamento e migrations                   |
| Banco         | PostgreSQL + pgvector   | Persistência e busca semântica            |
| Autenticação  | JWT                     | Controle de acesso multi-tenant           |

Linguagem: **TypeScript** no backend e no frontend.

## 3. Pré-requisitos

- Node.js >= 20
- Docker (para PostgreSQL + pgvector)

## 4. Instalação

```bash
npm install
```

Instala as dependências dos dois workspaces (backend e frontend).

## 5. Configuração do `.env`

O arquivo canônico é [`.env.example`](.env.example). Copie para cada workspace:

```bash
cp .env.example backend/.env
cp .env.example frontend/.env
```

Variáveis principais (já vêm com defaults de desenvolvimento):

- `DATABASE_URL` — conexão Postgres.
- `JWT_SECRET`, `JWT_REFRESH_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` — autenticação.
- `UPLOAD_DIR`, `MAX_UPLOAD_MB` — uploads locais.
- `SIGNATURE_TOKEN_TTL_HOURS`, `SIGNATURE_WEBHOOK_URL` — assinatura.
- `SMTP_*`, `MAIL_FROM`, `WHATSAPP_MODE`, `WHATSAPP_PROVIDER`, `WHATSAPP_API_KEY` — notificação.
- `SIGNATURE_PROVIDER`, `SIGNATURE_API_KEY` — provedor de assinatura real (futuro).
- `EMBEDDING_PROVIDER`, `EMBEDDING_API_KEY` — busca semântica.
- `VITE_API_URL` — base da API no frontend (`/api`, via proxy do Vite em dev).

Sem segredos reais no repositório: apenas `.env.example` é versionado; `backend/.env` é ignorado.

## 6. PostgreSQL + pgvector

Sobe via Docker Compose ([`docker-compose.yml`](docker-compose.yml), imagem `pgvector/pgvector:pg16`):

```bash
npm run db:up      # sobe o Postgres + pgvector
npm run db:down    # derruba
```

## 7. Migrations e seed

```bash
npm run prisma:generate   # gera o Prisma Client
npm run prisma:migrate    # aplica migrations (dev)
npm run prisma:seed       # popula o cenário de demonstração
```

A primeira migration habilita a extensão `vector`. As migrations aplicam do zero (validado em base
limpa). O seed pode ser re-executado a qualquer momento (recria o cenário).

## 8. Iniciar backend e frontend

```bash
npm run dev        # sobe API (:3333) e SPA (:5173) juntas
```

- API: http://localhost:3333 — health: `GET /api/health`
- SPA: http://localhost:5173

## 9. Usuários de demonstração (seed)

Empresa **Construtora Aurora Ltda**. Senha de todos: `senha123`.

| E-mail                  | Perfil   |
| ----------------------- | -------- |
| `admin@aurora.local`    | ADMIN    |
| `gestor@aurora.local`   | GESTOR   |
| `operador@aurora.local` | OPERADOR |

O seed também cria 3 templates, 3 contratos (vigente, aguardando assinatura, rascunho), 1 assinatura
pendente, 1 obra com etapas/custos/vistorias, 1 ordem de compra e trilha de auditoria.

## 10. Roteiro de demonstração

1. **Login** — `http://localhost:5173/login` com `admin@aurora.local` / `senha123`.
2. **Dashboard** — KPIs reais (contratos por status, valor mensal/total, obras orçado×realizado,
   O.C., alertas de vigência e estouro).
3. **Templates** — biblioteca de modelos; “Ver campos” mostra os campos parametrizáveis.
4. **Novo contrato** — a partir de um template (ou do zero); preenchimento guiado dos campos.
5. **Preview** — pré-visualização do documento (serifa) atualizando conforme os campos; salvar rascunho.
6. **Envio para assinatura** — no detalhe do contrato, “Enviar para assinatura” por E-mail / WhatsApp / Ambos.
7. **Assinatura por link** — abrir `/sign/:token` (o link aparece no console do backend em dev e na
   solicitação) e clicar “Aceitar e assinar”.
8. **Gerenciador de contratos** — contrato assinado aparece com status, vigência restante e ações
   rápidas (visualizar/renovar/encerrar/gerar aditivo).
9. **Criar obra vinculada** — em Obras → “Nova obra”, vincular ao contrato e gerar o roteiro padrão.
10. **Vistoria inicial** — no detalhe da obra, aba Vistorias, registrar inicial com fotos.
11. **Custos** — aba Custos: lançar custos por categoria; acompanhar orçado × realizado.
12. **Ordem de compra** — em Ordens de Compra, emitir O.C. selecionando o **CNPJ pagador** e os itens.
13. **Vistoria final** — registrar vistoria final (comparativo com a inicial) e conclusão.
14. **Relatórios** — consultar por período e **baixar CSV** (contratos, obras, custos, O.C.).

## 11. Arquitetura multi-tenant

- Toda entidade de negócio carrega `companyId`.
- O **JWT** transporta `sub` (usuário), `companyId` e `role`.
- `requireAuth` valida o token e popula `req.user`; `tenantGuard` injeta `req.companyId` no contexto.
- Os services/repositories filtram **sempre** por `companyId` do token — `companyId` nunca é lido do
  corpo da requisição.
- Acesso a recurso de outra empresa retorna **404** (não revela existência). Validado por smoke tests
  de isolamento em todos os módulos.
- `requireRole(...)` restringe rotas por perfil (ADMIN/GESTOR/OPERADOR).

## 12. Fluxo de assinatura local e troca por provedor real

Fluxo atual (local, sem dependência externa):

- `POST /signatures/contracts/:id/{email|whatsapp|both}` cria uma `signature_request` por signatário
  com **token aleatório**, **link público** (`FRONTEND_URL/sign/:token`) e **expiração**
  (`SIGNATURE_TOKEN_TTL_HOURS`). Cada envio/tentativa é registrado em `attempts`.
- Adapters locais ([`mailer.ts`](backend/src/lib/notifications/mailer.ts),
  [`whatsapp.ts`](backend/src/lib/notifications/whatsapp.ts)) “entregam” registrando o link (apenas em
  desenvolvimento; em produção não logam o token).
- Páginas públicas `GET/POST /public/sign/:token`: dados mínimos do contrato e aceite local. Ao
  assinar, a solicitação vira `ASSINADO`; quando todas são assinadas, o contrato vai para `ASSINADO`
  (`signedAt`) e dispara o **evento interno** `contract.signed` (audit + webhook local opcional via
  `SIGNATURE_WEBHOOK_URL`).
- Status: `AGUARDANDO`, `ASSINADO`, `EXPIRADO`; expiração preguiçosa + endpoint `expire-overdue`.

**Como substituir por provedor real:**
- E-mail: configurar `SMTP_*`/`MAIL_FROM` e implementar o envio real em `mailer.ts`.
- WhatsApp: configurar `WHATSAPP_PROVIDER`/`WHATSAPP_API_KEY` (Twilio/Meta) e implementar em `whatsapp.ts`.
- Assinatura eletrônica (DocuSign/Clicksign/etc.): configurar `SIGNATURE_PROVIDER`/`SIGNATURE_API_KEY`
  e plugar a criação/callback do provedor no serviço de assinatura, mantendo a persistência de status,
  tentativas e histórico já existente.

## 13. Módulo de obras e práticas de mercado

Implementado a partir de pesquisa de mercado (sem consulta a time interno), documentada em
[docs/obras-praticas.md](docs/obras-praticas.md):

- **Roteiro por fase** (planejamento → execução → entrega → pós-entrega) com checklist e gerador de
  roteiro padrão (marcos típicos de obra).
- **Controle orçamentário**: previsto vs. realizado, variância, % consumido e alerta de estouro.
- **Vistoria inicial/final** com descrição, checklist, responsável, data, fotos (uploads) e comparativo.
- **Registro de manutenções/intervenções** (evento operacional separado do lançamento financeiro).
- **Custos por categoria** (material, mão de obra, serviço terceiro, equipamento, taxa, imprevisto,
  manutenção, outros).
- **Ordem de compra** vinculada à obra com CNPJ pagador.
- **Indicadores**: progresso físico (etapas) e financeiro (orçado×realizado) lado a lado — separados
  de propósito (gastar ≠ avançar, inspirado em Earned Value). A tela de detalhe é uma **central
  operacional** (linha do tempo, checklist, orçamento), não uma tabela genérica.

## 14. pgvector / busca semântica

- As tabelas `contract_templates` e `contracts` têm coluna `embedding vector(1536)`.
- O cálculo de embeddings é isolado em um **adapter substituível**: `embed()` em
  [backend/src/lib/embeddings.ts](backend/src/lib/embeddings.ts). Sem provedor real, usa um gerador
  **interno determinístico** (dimensão 1536), suficiente para demonstração local; a busca usa
  proximidade de cosseno (`embedding <=> $query`).
- Para um provedor real (ex.: OpenAI), registrar em `providers` e configurar
  `EMBEDDING_PROVIDER`/`EMBEDDING_API_KEY`.
- **Limitação:** não há índice ANN (HNSW/IVFFlat) por padrão — varredura exata, adequada ao volume
  local; para escala, criar o índice em migration dedicada.

## 15. Endpoints principais

Base `/api`. Detalhes completos em [docs/api.md](docs/api.md).

- **Auth:** `POST /auth/login`, `/auth/register`, `/auth/refresh`, `GET /auth/me`.
- **Contratos:** `GET/POST /contracts`, `GET /contracts/:id`, `GET /contracts/manager`,
  `POST /contracts/:id/{renew,terminate,addendum}`.
- **Templates:** `GET /templates`, `GET /templates/:id`.
- **Assinaturas:** `POST /signatures/contracts/:id/{email,whatsapp,both}`, `GET /signatures`,
  `POST /signatures/:id/resend`, `POST /signatures/expire-overdue`,
  `GET/POST /public/sign/:token`.
- **Obras:** `GET/POST /obras`, `GET /obras/:id`, `GET /obras/:id/summary`, `PATCH /obras/:id`,
  `…/steps`, `…/vistorias`, `…/custos`, `…/maintenances`.
- **Ordens de compra:** `GET/POST /purchase-orders`, `POST /purchase-orders/:id/{emit,status}`.
- **Dashboard/Relatórios/Parametrização:** `GET /dashboard/metrics`, `GET /reports/{contracts,obras,custos,purchase-orders}` (JSON ou `?format=csv`), `GET/PATCH /settings`.
- **Usuários/Uploads:** `GET/POST/PATCH/DELETE /users`, `POST /uploads`, `GET /uploads/:id/download`.

## 16. Prints

Não incluídos (opcionais). A interface é verificável rodando o projeto (`npm run dev`) e seguindo o
roteiro da seção 10; a rota `/ui-kit` exibe o design system.

## 17. Checklist de avaliação (PDF)

| Item do PDF | Status |
| ----------- | ------ |
| 3.1 Gestão de Contratos (listagem, templates, campos dinâmicos, criação guiada, visualização) | ✅ |
| 3.2 Assinatura Eletrônica (e-mail/WhatsApp/ambos, status, notificação, histórico) | ✅ (adapters locais) |
| 3.3 Gerenciador de Contratos (campos consolidados, vigência, status, ações rápidas) | ✅ |
| 3.4 Gestão de Obras (roteiro, orçado×realizado, vistorias, manutenções, custos, O.C., vínculo) | ✅ |
| 4. Banco (13 tabelas, multi-tenant, migrations Prisma) | ✅ |
| 5. Fluxo da aplicação (contrato → assinatura → vigente → obra → O.C. → dashboard) | ✅ |
| 6. Páginas e navegação (12 telas) | ✅ |
| 7. Diferenciais (multi-tenant, integração entre módulos, vigência/alertas, uploads, dashboard real, rastreabilidade, O.C. com CNPJ) | ✅ |
| Busca semântica (pgvector) | ✅ adapter local substituível |
| 8. Critérios (arquitetura, modelagem, fluxos, obras, UX, dashboard/relatórios, integração) | ✅ |
| 9. Entrega (repo Git, README, migrations, `.env.example`, rodando localmente) | ✅ |

### Limitações reais (não mascaradas)

- **Integrações externas simuladas**: e-mail, WhatsApp e assinatura eletrônica funcionam por adapters
  locais; conectar provedores reais exige implementar os pontos descritos na seção 12.
- **Embeddings**: gerador interno determinístico (não é um modelo real); sem índice ANN.
- **Templates**: a UI consome a biblioteca e usa templates (vindos do seed); **criação/edição de novos
  templates pela UI não foi implementada** (fora do escopo das telas pedidas).
- **Builder de contrato**: preenchimento guiado + preview do documento; não é um editor visual
  drag-and-drop de layout.
- **Testes**: cobertura por **smoke tests** de API por módulo (não há suíte unitária/E2E de browser).

## Estrutura

```
backend/   API Express + Prisma (modular por domínio) + scripts de smoke
frontend/  SPA React + Vite + Tailwind + Zustand (design system + telas)
docs/      api.md, PLAN.md, ANALYSIS.md, design-direction.md, obras-praticas.md
docker-compose.yml · .env.example
```

## Scripts (raiz)

| Script | Ação |
| ------ | ---- |
| `npm run dev` | Sobe API + SPA |
| `npm run build` | Build de backend e frontend |
| `npm run typecheck` / `npm run lint` | Verificações estáticas |
| `npm run db:up` / `db:down` | Postgres + pgvector |
| `npm run prisma:generate` / `prisma:migrate` / `prisma:seed` | Banco |
| `npm run smoke:*` (backend) | Smoke tests por módulo (exigem DB no estado do seed) |

## Validação

```bash
npm run typecheck && npm run lint && npm run build
npm run prisma:seed && npm run smoke:auth -w backend
```

Smokes: `smoke:auth`, `smoke:signature`, `smoke:contracts-api`, `smoke:contract-manager`,
`smoke:obras`, `smoke:purchase-orders`, `smoke:uploads`, `smoke:dashboard`. Rode `npm run prisma:seed`
antes de cada um (os smokes conferem o cenário do seed).
