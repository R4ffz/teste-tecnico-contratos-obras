# Diagnóstico do Projeto — Contratos & Gestão Orçamentária

Análise objetiva do repositório antes da implementação. Fonte de escopo:
`Teste_Desenvolvedor_Contratos_Orcamentos.pdf`. Base atual: scaffold da Etapa 1 (commit `1c70939`).

---

## 1. Stack existente e lacunas em relação ao PDF

### Existe hoje (scaffold)

| Camada | Estado |
| --- | --- |
| Monorepo npm workspaces (`backend`, `frontend`) | OK |
| Backend Express + TypeScript em camadas | Esqueleto (só `/api/health`) |
| Prisma + datasource Postgres + `extensions = [vector]` | Datasource/generator apenas, **sem models** |
| Middlewares `auth`/`tenant`/`validate`/`errorHandler` | Stubs passthrough |
| Config `env` (Zod) + Prisma Client singleton | OK |
| Docker Compose Postgres 16 + pgvector | OK |
| Frontend React + Vite + TS + Tailwind + Zustand + Router | Shell + 12 telas placeholder |
| Axios client + authStore | Stubs |
| `.env.example`, `README`, `docs/PLAN.md` | OK |

### Lacunas (a implementar)

- **Modelagem**: 13 tabelas do PDF, enums, migration inicial e seed — inexistentes.
- **Auth real**: registro/login, hash de senha, emissão/validação JWT, `req.user` — stub.
- **Multi-tenant real**: isolamento por `companyId` (extension Prisma + repositório) — stub.
- **Módulos de domínio**: contracts, templates, signatures, obras, purchaseOrders, uploads, dashboard, reports, audit — inexistentes.
- **Assinatura**: token/link público, status, histórico, tentativas, adapters e-mail/WhatsApp — inexistente.
- **Obras**: roteiro, vistorias com foto, custos, orçado×realizado, O.C. — inexistente.
- **Uploads**: handler multipart + persistência de metadados — inexistente.
- **Auditoria**: gravação de `audit_logs` por ação — inexistente.
- **Dashboard/Relatórios**: queries agregadas reais — inexistente.
- **pgvector**: coluna/embedding + busca semântica de contratos/templates — inexistente.
- **Qualidade**: ESLint/Prettier e testes não configurados (regra 12 exige lint/typecheck/testes).

### Dívidas do scaffold a sanar

- **Regra 1**: arquivos de código do scaffold contêm comentários → remover.
- **Regra 11**: shell/telas atuais são o visual genérico proibido → substituir por UI autêntica nas etapas de frontend.

---

## 2. Estrutura de pastas recomendada

```
backend/
  prisma/
    schema.prisma
    migrations/
    seed.ts
  src/
    config/            env, prisma
    lib/               jwt, password, mailer, whatsapp, signature, embeddings
    middlewares/       auth, tenant, validate, error, audit, upload
    modules/
      auth/            routes, controller, service, repository, schema
      companies/
      users/
      templates/
      contracts/
      signatures/
      obras/
      purchase-orders/
      uploads/
      dashboard/
      reports/
    utils/             AppError, asyncHandler, pagination, http
    types/             express.d.ts (req.user, req.companyId)
    app.ts
    server.ts
  uploads/

frontend/
  src/
    app/               router, providers
    layout/            AppShell, Topbar, Sidebar
    pages/             uma por rota
    features/
      contracts/       components, hooks, api, types
      templates/
      signatures/
      obras/
      purchase-orders/
      dashboard/
      auth/
    components/ui/      design system (Button, Input, Table, Badge, Modal, ...)
    stores/            zustand por domínio
    lib/               api client, formatters, masks
    styles/
```

Cada módulo do backend mantém o padrão `routes → controller → service → repository (+ schema Zod)`.
Cada feature do frontend agrupa UI, hooks, chamadas de API e tipos do domínio.

---

## 3. Decisão de arquitetura local

**Monorepo simples com npm workspaces** (já adotado). Mantido.

| Critério | Monorepo workspaces | Pastas separadas (repos/instalações independentes) |
| --- | --- | --- |
| Entrega "1 repositório Git completo" | Atende direto | Atende, com mais fricção |
| Rodar local | `npm install` único + `npm run dev` | Dois installs, dois fluxos |
| Commits atômicos front+back | Sim | Difícil |
| Compartilhar tipos/contratos | Viável | Custoso |
| Complexidade | Baixa | Média |

Decisão: **monorepo workspaces**. Sem orquestração extra (Nx/Turborepo) — escopo de 1 dia não justifica.

---

## 4. Entidades principais e relações

Enums: `UserRole` (ADMIN, GESTOR, OPERADOR), `ContractStatus` (RASCUNHO, AGUARDANDO_ASSINATURA, ASSINADO,
VIGENTE, VENCENDO, ENCERRADO), `ContractValueType` (TOTAL, MENSAL), `TemplateFieldType` (TEXT, TEXTAREA, NUMBER,
DATE, ADDRESS, PARTY, SIGNATURE), `SignatureChannel` (EMAIL, WHATSAPP, AMBOS), `SignatureStatus` (AGUARDANDO,
ASSINADO, EXPIRADO), `ObraStatus` (PLANEJAMENTO, EXECUCAO, ENTREGA, CONCLUIDA), `ObraStepPhase` (PLANEJAMENTO,
EXECUCAO, ENTREGA), `VistoriaTipo` (INICIAL, FINAL), `CustoCategoria` (MATERIAL, MAO_DE_OBRA, EQUIPAMENTO,
MANUTENCAO, OUTROS), `PurchaseOrderStatus` (ABERTA, APROVADA, CANCELADA).

| Entidade | Campos-chave | Relações |
| --- | --- | --- |
| **companies** | id, name, cnpj, createdAt | 1:N users, contracts, templates, obras, purchase_orders, uploads, audit_logs |
| **users** | id, companyId, name, email(unique por empresa), passwordHash, role | N:1 company |
| **contract_templates** | id, companyId, name, type, description, body | N:1 company; 1:N fields; 1:N contracts |
| **contract_template_fields** | id, templateId, key, label, type, required, order, options | N:1 template |
| **contracts** | id, companyId, templateId?, type, title, counterpartyName, counterpartyDoc, value, valueType, startDate, endDate, status, fieldValues(json), createdById, signedAt | N:1 company; N:1 template?; 1:N signature_requests; 1:N obras |
| **signature_requests** | id, companyId, contractId, signerName, signerEmail?, signerPhone?, channel, token(unique), status, expiresAt, sentAt, signedAt, attempts(json) | N:1 contract |
| **obras** | id, companyId, contractId?, name, status, address, budgetPlanned, cnpjPagador?, startDate, endDate | N:1 company; N:1 contract?; 1:N steps, vistorias, custos, purchase_orders |
| **obra_steps** | id, obraId, phase, title, order, done, dueDate, completedAt | N:1 obra |
| **obra_vistorias** | id, obraId, tipo, description, createdById, createdAt | N:1 obra; fotos via uploads (polimórfico) |
| **obra_custos** | id, obraId, categoria, description, amount, date | N:1 obra |
| **purchase_orders** | id, companyId, obraId, number, cnpjPagador, supplierName, items(json), total, status, issuedAt | N:1 company; N:1 obra |
| **uploads** | id, companyId, entityType, entityId, filename, path, mime, size, uploadedById, createdAt | polimórfico (vistoria, contrato, O.C.) |
| **audit_logs** | id, companyId, userId?, action, entityType, entityId?, metadata(json), createdAt | rastreabilidade global |

Notas:
- **Manutenções** (PDF 3.4): não há tabela própria na lista oficial; modeladas como lançamentos em
  `obra_custos` com `categoria = MANUTENCAO` + histórico em `audit_logs`. Fidelidade ao escopo sem inflar o schema.
- **pgvector**: coluna de embedding em `contracts` (e opcional em `contract_templates`) tipo `vector`, populada
  na criação/edição; busca semântica via distância. Sem provider configurado, cai para busca textual.
- Toda tabela de negócio carrega `companyId` (exceto entidades já filhas que herdam escopo via pai e também
  recebem `companyId` denormalizado quando consultadas diretamente).

---

## 5. Endpoints REST necessários

Prefixo `/api`. Todos exigem JWT + escopo `companyId`, exceto `auth/*` (parcial) e a rota pública de assinatura.

| Módulo | Método + rota | Descrição |
| --- | --- | --- |
| auth | POST /auth/register | Cria empresa + usuário admin (bootstrap tenant) |
| auth | POST /auth/login | Autentica, retorna JWT |
| auth | GET /auth/me | Usuário/empresa do token |
| auth | POST /auth/refresh | Renova token |
| users | GET/POST /users · GET/PATCH/DELETE /users/:id | Gestão de usuários (admin) |
| companies | GET/PATCH /companies/me | Dados da empresa logada |
| templates | GET/POST /templates · GET/PATCH/DELETE /templates/:id | Biblioteca de templates |
| templates | PUT /templates/:id/fields | Campos dinâmicos do template |
| contracts | GET /contracts | Listagem com filtros, busca e paginação |
| contracts | POST /contracts · GET/PATCH/DELETE /contracts/:id | CRUD de contrato (template ou do zero) |
| contracts | POST /contracts/:id/send-signature | Dispara assinatura (canal + signatários) |
| contracts | POST /contracts/:id/renew · /terminate · /addendum | Renovar, encerrar, gerar aditivo |
| contracts | GET /contracts/search?q= | Busca semântica (pgvector) com fallback textual |
| signatures | GET /signatures | Fila/status de assinaturas pendentes |
| signatures | GET /signatures/:id · POST /signatures/:id/resend | Detalhe e reenvio (nova tentativa/token) |
| signatures | GET /public/sign/:token | Página pública: valida token e retorna contrato |
| signatures | POST /public/sign/:token | Registra assinatura, atualiza status |
| obras | GET/POST /obras · GET/PATCH/DELETE /obras/:id | CRUD de obra + vínculo a contrato |
| obras | GET /obras/:id/summary | Orçado × realizado, % físico/financeiro, prazo |
| obras | GET/POST /obras/:id/steps · PATCH/DELETE /obras/:id/steps/:stepId | Roteiro/checklist |
| obras | GET/POST /obras/:id/vistorias | Vistoria inicial/final (com upload de fotos) |
| obras | GET/POST /obras/:id/custos · DELETE .../custos/:custoId | Lançamentos de custo/manutenção |
| purchase-orders | GET/POST /purchase-orders · GET/PATCH /purchase-orders/:id | O.C. vinculada à obra, CNPJ pagador |
| uploads | POST /uploads · GET /uploads/:id | Upload multipart + metadados |
| dashboard | GET /dashboard/metrics | KPIs reais agregados do banco |
| reports | GET /reports/contracts · /reports/obras | Consultas/exportação |
| audit | GET /audit | Trilha de auditoria (admin) |

---

## 6. Páginas e fluxos do frontend

| Rota | Página | Conteúdo |
| --- | --- | --- |
| /login | Login | Autenticação multi-tenant (necessária; não listada no PDF mas implícita) |
| /dashboard | Dashboard | KPIs reais de contratos e obras |
| /contratos | Contratos | Listagem, filtros avançados, busca |
| /contratos/novo | Novo Contrato | Criação guiada por template + campos dinâmicos |
| /contratos/:id | Detalhe do Contrato | Visualização completa antes de enviar p/ assinatura |
| /templates | Templates | Biblioteca de modelos + editor de campos |
| /assinaturas | Assinaturas | Fila e status de assinaturas pendentes + histórico |
| /gerenciador | Gerenciador | Contratos ativos: parte, tipo, valor, vigência restante, status, ações |
| /obras | Obras | Listagem de projetos |
| /obras/:id | Detalhe de Obra | Roteiro, vistorias, custos, orçado×realizado, O.C. |
| /ordens-compra | Ordens de Compra | Emissão e acompanhamento, CNPJ pagador |
| /relatorios | Relatórios | Consultas e exportação |
| /parametrizacao | Parametrização | Configurações do sistema |
| /usuarios | Usuários | Gestão multi-tenant por empresa |
| /sign/:token | Assinatura pública | Fora do shell autenticado; visualiza e assina |

Fluxo principal (PDF seção 5): criar contrato (template ou zero) → preencher campos → salvar `RASCUNHO`
→ enviar p/ assinatura (e-mail/WhatsApp/ambos) → parte assina via link → status `ASSINADO` → arquivado e
visível no Gerenciador → vincular obra → roteiro: vistoria inicial → execução → custos → O.C. → vistoria final
→ Dashboard consolida métricas.

---

## 7. Estratégia multi-tenant com companyId obrigatório

- **Token**: JWT carrega `userId`, `companyId`, `role`. `companyId` nunca vem do corpo/query do cliente.
- **tenantGuard**: após `requireAuth`, injeta `req.companyId` a partir do token.
- **Prisma Client Extension** (`$extends`): para todos os models tenant, aplica `where: { companyId }` em
  `findMany/findFirst/findUnique/update/delete` e seta `companyId` em `create`. Camada de defesa primária.
- **Repositórios**: além da extension, sempre recebem/filtram `companyId` explicitamente (defesa em profundidade).
- **Rota pública de assinatura**: única sem auth; resolve a empresa pelo `token` da `signature_request`,
  restringindo o acesso ao contrato daquele tenant.
- **Garantia**: acesso a recurso de outra empresa retorna 404 (não 403, para não revelar existência).
- **Verificação**: seed com 2 empresas; teste de fumaça confirma que usuário da empresa A não enxerga dados da B.

---

## 8. Estratégia de assinatura eletrônica local

- **Persistência** (`signature_requests`): `channel` (EMAIL/WHATSAPP/AMBOS), `token` único, `status`
  (AGUARDANDO/ASSINADO/EXPIRADO), `sentAt`, `expiresAt` (TTL via `SIGNATURE_TOKEN_TTL_HOURS`), `signedAt`,
  `attempts` (histórico de envios/tentativas com timestamp e canal).
- **Adapters locais** (trocáveis por provider real via `.env`):
  - `MailerAdapter`: nodemailer; dev usa Ethereal/Mailtrap ou log no console. Vars `SMTP_*`, `MAIL_FROM`.
  - `WhatsAppAdapter`: `WHATSAPP_MODE=link` gera URL `wa.me`; `mock` apenas registra. Vars para Twilio/Meta no exemplo.
- **Link público tokenizado**: `APP_URL/sign/:token`. Token aleatório (crypto), com expiração.
- **Fluxo**: `POST /contracts/:id/send-signature {channel, signatários}` cria 1+ `signature_requests`, gera
  token+link, dispara pelos adapters do canal, grava tentativa. Contrato → `AGUARDANDO_ASSINATURA`.
- **Página pública**: valida token (existe, não expirado, status AGUARDANDO), exibe contrato, `POST` registra
  assinatura → `status=ASSINADO`, `signedAt`; contrato → `ASSINADO`/`VIGENTE`, movido para vigentes; grava `audit_log`.
- **Expiração e reenvio**: vencido → `EXPIRADO`; `resend` gera novo token e nova tentativa, preservando histórico.
- **Histórico por contrato**: todos os envios, canais, tentativas e mudanças de status.

---

## 9. Estratégia de gestão de obras (práticas de mercado)

Sem consulta a time interno. Pontos gerenciais priorizados (PDF 3.4 + práticas de mercado):

- **Roteiro por fase** (`obra_steps`): checklist com marcos em PLANEJAMENTO → EXECUCAO → ENTREGA;
  progresso físico = % de etapas concluídas.
- **Controle orçamentário** (`budgetPlanned` × soma de `obra_custos`): orçado vs realizado, saldo,
  % consumido e alerta de estouro.
- **Vistoria inicial e final** (`obra_vistorias` + `uploads`): registro fotográfico e descritivo do estado
  antes e depois; comparativo na entrega.
- **Controle de custos** (`obra_custos` por `categoria`): MATERIAL, MAO_DE_OBRA, EQUIPAMENTO, MANUTENCAO, OUTROS.
- **Registro de manutenções**: lançamentos categoria MANUTENCAO + histórico, como intervenções no local.
- **Ordem de Compra** (`purchase_orders`): emissão vinculada à obra, com `cnpjPagador` selecionável.
- **Vínculo com contrato** (`obras.contractId`): associa a obra ao contrato de locação/serviço de origem.
- **Indicadores** (`/obras/:id/summary`): físico (% etapas), financeiro (% orçamento), prazo (dias restantes),
  status consolidado. Tudo derivado do banco.

---

## 10. Sequência de branches/features

| Ordem | Branch | Entrega | Etapa |
| --- | --- | --- | --- |
| 1 | `chore/project-analysis` | Este diagnóstico | — |
| 2 | `chore/tooling-cleanup` | Remover comentários do scaffold (regra 1), ESLint + Prettier, scripts de lint | — |
| 3 | `feat/prisma-schema-seed` | 13 models + enums + relações, migration inicial, seed 2 empresas demo | 2 |
| 4 | `feat/auth-multitenant` | JWT, hash, requireAuth, tenantGuard, Prisma extension, audit, users/companies | 3 |
| 5 | `feat/contracts-templates` | Templates + campos dinâmicos + CRUD de contratos + busca | 4 |
| 6 | `feat/electronic-signature` | signature_requests, adapters e-mail/WhatsApp, link público, status/histórico | 5 |
| 7 | `feat/obras-management` | Obras, roteiro, vistorias, custos, O.C., vínculo contrato | 6 |
| 8 | `feat/frontend-shell-auth` | UI autêntica: shell, login, Contratos/Templates/Novo | 7 |
| 9 | `feat/frontend-obras-dashboard` | Obras UI + Dashboard com métricas reais | 8 |
| 10 | `feat/reports-settings-polish` | Relatórios, Parametrização, README final, polish | 9 |

Regras de fluxo: branch semântica por feature, commits organizados, **sem merge na `main` sem autorização**,
verificações ao fim de cada etapa (lint, typecheck, `prisma generate`, migrations, smoke).
