# API — Contratos & Gestão Orçamentária

Base URL: `http://localhost:3333/api`

Autenticação por JWT (Bearer). O token de acesso carrega `sub` (userId), `companyId` e `role`.
Todas as rotas protegidas exigem o header `Authorization: Bearer <accessToken>` e operam apenas
sobre os dados da empresa do token — `companyId` nunca é lido do corpo da requisição.

Perfis (`role`): `ADMIN`, `GESTOR`, `OPERADOR`.

## Convenções

- Erros: `{ "error": string, "details"?: unknown }` com status apropriado (400, 401, 403, 404, 409, 500).
- Senhas e hashes nunca são retornados em nenhuma resposta.
- Validação de entrada por schema (Zod); campos desconhecidos no corpo são ignorados.

## Autenticação — `/auth`

| Método | Rota             | Auth   | Descrição |
| ------ | ---------------- | ------ | --------- |
| POST   | `/auth/register` | pública | Cria empresa + usuário ADMIN (bootstrap de tenant). Retorna `user`, `accessToken`, `refreshToken`. |
| POST   | `/auth/login`    | pública | Autentica por e-mail/senha. Retorna `user`, `accessToken`, `refreshToken`. |
| POST   | `/auth/refresh`  | pública | Recebe `{ refreshToken }` e retorna novo par `accessToken`/`refreshToken`. |
| GET    | `/auth/me`       | Bearer | Dados do usuário autenticado. |
| POST   | `/auth/logout`   | Bearer | Encerra a sessão no cliente (stateless); responde 204. |

### Exemplos

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "admin@aurora.local", "password": "senha123" }
```

```json
{
  "user": { "id": "...", "companyId": "...", "name": "Helena Prado", "email": "admin@aurora.local", "role": "ADMIN", "active": true },
  "accessToken": "eyJ...",
  "refreshToken": "eyJ..."
}
```

```http
POST /api/auth/register
Content-Type: application/json

{ "companyName": "Minha Empresa", "name": "Admin", "email": "admin@minha.local", "password": "senha123" }
```

## Empresa — `/companies`

| Método | Rota             | Role          | Descrição |
| ------ | ---------------- | ------------- | --------- |
| GET    | `/companies/me`  | autenticado   | Dados da empresa do token. |
| PATCH  | `/companies/me`  | ADMIN         | Atualiza `name`, `cnpj`, `email`, `phone`. |

## Usuários — `/users` (Gestão de Usuários)

Escopo sempre limitado à empresa do token.

| Método | Rota          | Role          | Descrição |
| ------ | ------------- | ------------- | --------- |
| GET    | `/users`      | ADMIN, GESTOR | Lista usuários da empresa. |
| GET    | `/users/:id`  | ADMIN, GESTOR | Detalha um usuário da empresa (404 se for de outra empresa). |
| POST   | `/users`      | ADMIN         | Cria usuário. Corpo: `{ name, email, password, role? }`. |
| PATCH  | `/users/:id`  | ADMIN         | Atualiza `name`, `role`, `active`. Mudança de `role` gera log de permissão. |
| DELETE | `/users/:id`  | ADMIN         | Desativa o usuário (`active = false`). Não permite desativar a si mesmo. |

```http
POST /api/users
Authorization: Bearer <accessToken>
Content-Type: application/json

{ "name": "João Lima", "email": "joao@aurora.local", "password": "senha123", "role": "OPERADOR" }
```

## Gerenciador de Contratos — `/contracts`

Painel consolidado dos contratos ativos/vigentes da empresa, com vigência restante e status
calculados, filtros e ações rápidas. Tudo escopado por `companyId` do token.

| Método | Rota                          | Role          | Descrição |
| ------ | ----------------------------- | ------------- | --------- |
| GET    | `/contracts/manager`          | autenticado   | Painel: parte, tipo, valor, início, encerramento, vigência restante (dias/meses), status e ações. |
| GET    | `/contracts/manager/alerts`   | autenticado   | Alertas de vencimento por data de encerramento (`?days=30`). |
| GET    | `/contracts/:id`              | autenticado   | Visualizar contrato (com vínculos de origem/derivados). |
| POST   | `/contracts/:id/renew`        | ADMIN, GESTOR | Renovar: cria contrato vinculado (`RENOVACAO`), encerra o original, preserva histórico. |
| POST   | `/contracts/:id/terminate`    | ADMIN, GESTOR | Encerrar: registra `reason` e data. |
| POST   | `/contracts/:id/addendum`     | ADMIN, GESTOR | Gerar aditivo: cria contrato vinculado ao original (`ADITIVO`). |

Filtros do painel (query): `status` (ATIVO·VENCENDO·ENCERRADO·AGUARDANDO_ASSINATURA), `type`,
`counterparty` (contém), `expiringInDays`, `startFrom`/`startTo`, `endFrom`/`endTo`.

Status calculado (gerenciador): `ATIVO`, `VENCENDO` (≤ 30 dias do encerramento), `ENCERRADO`
(encerrado ou vencido), `AGUARDANDO_ASSINATURA`. Vigência restante é derivada da data de
encerramento em dias e meses. Corpos: renovar `{ months?, startDate?, endDate? }`; encerrar
`{ reason }`; aditivo `{ title?, value?, endDate?, fieldValues?, note? }`.

## Gestão de Obras — `/obras`

Gestão operacional e financeira de obras, escopada por `companyId`. Práticas de mercado aplicadas
em [docs/obras-praticas.md](obras-praticas.md).

| Método | Rota                                   | Role          | Descrição |
| ------ | -------------------------------------- | ------------- | --------- |
| GET    | `/obras`                               | autenticado   | Lista obras (filtros `status`, `contractId`) com contagens. |
| POST   | `/obras`                               | ADMIN, GESTOR | Cria obra (vínculo opcional a contrato; `seedRoteiro` gera roteiro padrão). |
| GET    | `/obras/:id`                           | autenticado   | Detalhe completo: etapas, vistorias (+fotos), custos, manutenções, O.C., contrato e resumo. |
| GET    | `/obras/:id/summary`                   | autenticado   | Progresso físico, progresso financeiro, resumo de custos e próximos marcos. |
| PATCH  | `/obras/:id`                           | ADMIN, GESTOR | Atualiza dados/status (PLANEJAMENTO·EXECUCAO·PAUSADA·CONCLUIDA·CANCELADA). |
| DELETE | `/obras/:id`                           | ADMIN, GESTOR | Remove a obra (cascata). |
| POST   | `/obras/:id/steps`                     | ADMIN, GESTOR | Adiciona etapa do roteiro (fase: PLANEJAMENTO·EXECUCAO·ENTREGA·POS_ENTREGA·OUTROS). |
| PATCH  | `/obras/:id/steps/:stepId`             | ADMIN, GESTOR | Atualiza etapa (status conclui com `completedAt` automático). |
| DELETE | `/obras/:id/steps/:stepId`             | ADMIN, GESTOR | Remove etapa. |
| POST   | `/obras/:id/vistorias`                 | ADMIN, GESTOR | Vistoria INICIAL/FINAL (descrição, checklist, responsável, data, conclusão, fotos, comparação). |
| GET    | `/obras/:id/vistorias`                 | autenticado   | Lista vistorias com fotos (uploads). |
| POST   | `/obras/:id/custos`                    | ADMIN, GESTOR | Lança custo por categoria. |
| GET    | `/obras/:id/custos`                    | autenticado   | Lista custos. |
| DELETE | `/obras/:id/custos/:custoId`           | ADMIN, GESTOR | Remove custo. |
| POST   | `/obras/:id/maintenances`              | ADMIN, GESTOR | Registra manutenção/intervenção (com fotos). |
| GET    | `/obras/:id/maintenances`              | autenticado   | Lista manutenções. |
| DELETE | `/obras/:id/maintenances/:maintenanceId` | ADMIN, GESTOR | Remove manutenção. |

Categorias de custo: MATERIAL, MAO_DE_OBRA, SERVICO_TERCEIROS, EQUIPAMENTO, TAXA, IMPREVISTO,
MANUTENCAO, OUTROS. O progresso financeiro (`realizado`) soma `obra_custos`; manutenções são
eventos operacionais (custos eventuais entram como `obra_custos` categoria MANUTENCAO).

## Ordens de Compra — `/purchase-orders`

O.C. vinculada a obra, com CNPJ pagador, itens e status controlado. Escopo por `companyId`.

| Método | Rota                            | Role          | Descrição |
| ------ | ------------------------------- | ------------- | --------- |
| GET    | `/purchase-orders`              | autenticado   | Lista (filtros `obraId`, `status`). |
| POST   | `/purchase-orders`              | ADMIN, GESTOR | Cria O.C. (RASCUNHO). Número sequencial por empresa; total calculado no servidor. |
| GET    | `/purchase-orders/:id`          | autenticado   | Detalhe. |
| PATCH  | `/purchase-orders/:id`          | ADMIN, GESTOR | Edita (apenas em RASCUNHO). |
| POST   | `/purchase-orders/:id/emit`     | ADMIN, GESTOR | Emite (RASCUNHO → EMITIDA, define `issuedAt`); bloqueia edição. |
| POST   | `/purchase-orders/:id/status`   | ADMIN, GESTOR | Transição de status (`APROVADA`, `CANCELADA`, `CONCLUIDA`). |
| DELETE | `/purchase-orders/:id`          | ADMIN, GESTOR | Exclui (apenas RASCUNHO; emitidas usam cancelamento). |

Status: RASCUNHO → EMITIDA → APROVADA → CONCLUIDA; CANCELADA a partir de qualquer não-final.
Itens: `{ description, quantity, unit?, unitPrice }` (total por item e total da O.C. calculados pelo
servidor). `cnpjPagador` informado na O.C. ou herdado do CNPJ da empresa.

## Uploads — `/uploads`

Gerenciamento documental local. Arquivos só são persistidos com metadata no banco; nunca expõe
arquivos de outra empresa (sem servidor estático público).

| Método | Rota                       | Role          | Descrição |
| ------ | -------------------------- | ------------- | --------- |
| POST   | `/uploads`                 | autenticado   | Anexa arquivo (multipart `file` + `entityType` + `entityId`). |
| GET    | `/uploads?entityType=&entityId=` | autenticado | Lista arquivos de uma entidade. |
| GET    | `/uploads/:id/download`    | autenticado   | Baixa o arquivo (escopo por empresa). |
| DELETE | `/uploads/:id`             | ADMIN, GESTOR | Remove arquivo (disco + metadata). |

`entityType` ∈ {contract, obra, obra_vistoria, obra_maintenance, purchase_order}; o `entityId` é
validado como pertencente à empresa. Tipos aceitos: JPEG, PNG, WEBP, GIF, PDF; tamanho máx.
`MAX_UPLOAD_MB`. Metadata: entityType, entityId, filename, originalName, mimeType, size, path,
uploadedById, companyId.

## Assinatura Eletrônica — `/signatures`

Encaminhamento de contrato para assinatura por canal. Cria uma `signature_request` por signatário,
com `token` aleatório, link público e expiração (`SIGNATURE_TOKEN_TTL_HOURS`). Cada envio/tentativa
é registrado em `attempts` (canal, destino, provider, status, link tokenizado, timestamp). Se nenhum
signatário for informado no corpo, usa os dados da parte relacionada do contrato.

| Método | Rota                                         | Role          | Descrição |
| ------ | -------------------------------------------- | ------------- | --------- |
| POST   | `/signatures/contracts/:contractId/email`    | ADMIN, GESTOR | Encaminha por e-mail. |
| POST   | `/signatures/contracts/:contractId/whatsapp` | ADMIN, GESTOR | Encaminha por WhatsApp. |
| POST   | `/signatures/contracts/:contractId/both`     | ADMIN, GESTOR | Encaminha por e-mail e WhatsApp simultaneamente. |
| GET    | `/signatures/contracts/:contractId`          | autenticado   | Histórico de envios/tentativas do contrato. |
| GET    | `/signatures/:id`                            | autenticado   | Detalhe de uma solicitação. |
| POST   | `/signatures/:id/resend`                     | ADMIN, GESTOR | Reenvia (novo token + nova tentativa). |
| POST   | `/signatures/expire-overdue`                 | ADMIN, GESTOR | Marca como `EXPIRADO` as solicitações vencidas da empresa. |

Corpo opcional dos envios: `{ "signers": [{ "name": "...", "email": "...", "phone": "..." }] }`.

Status da solicitação: `AGUARDANDO`, `ASSINADO`, `EXPIRADO`.

### Rotas públicas (sem autenticação) — `/public/sign`

| Método | Rota                    | Descrição |
| ------ | ----------------------- | --------- |
| GET    | `/public/sign/:token`   | Dados mínimos do contrato para a tela de assinatura (sem ids internos, sem dados sensíveis). Expira de forma preguiçosa se vencido. |
| POST   | `/public/sign/:token`   | Conclui a assinatura. Marca a solicitação como `ASSINADO`; quando todas as solicitações do contrato são assinadas, o contrato vai para `ASSINADO` (`signedAt`) e dispara o evento interno `contract.signed`. |

O token é aleatório e não carrega dados; respostas públicas não expõem `companyId`, ids internos,
e-mail/telefone do signatário ou hashes. Assinar um link expirado retorna 410; assinar um já
assinado retorna 409.

## Dashboard — `/dashboard`

| Método | Rota                  | Role        | Descrição |
| ------ | --------------------- | ----------- | --------- |
| GET    | `/dashboard/metrics`  | autenticado | KPIs reais do banco (sem mock), escopados por empresa. |

Retorna: `contracts` (total, por status, vencendo, valorTotal, valorMensal), `obras` (total, por
status, orçado, realizado, desvio), `purchaseOrders` (total, por status, total geral, por obra) e
`alerts` (contratos vencendo conforme prazo parametrizado; obras com estouro de orçamento).

## Relatórios — `/reports`

Consultáveis por período (`from`/`to`), status, tipo, contrato e obra. `?format=csv` exporta CSV
(com proteção contra injeção de fórmula); padrão JSON.

| Método | Rota                       | Filtros |
| ------ | -------------------------- | ------- |
| GET    | `/reports/contracts`       | `from,to,status,type,contractId,format` |
| GET    | `/reports/obras`           | `from,to,status,contractId,format` |
| GET    | `/reports/custos`          | `from,to,obraId,categoria,format` |
| GET    | `/reports/purchase-orders` | `from,to,status,obraId,format` |

## Parametrização — `/settings`

| Método | Rota         | Role        | Descrição |
| ------ | ------------ | ----------- | --------- |
| GET    | `/settings`  | autenticado | Enums de referência (tipos de contrato, categorias de custo, status) + parâmetros editáveis. |
| PATCH  | `/settings`  | ADMIN       | Atualiza `payerCnpjs`, `contractExpiryAlertDays`, `signatureValidityHours`. |

Os CNPJs pagadores incluem o CNPJ da empresa; `contractExpiryAlertDays` controla o horizonte dos
alertas de vigência do dashboard. Gestão de usuários multi-tenant: ver seção Usuários.

## Auditoria

As ações relevantes gravam em `audit_logs` (`action`, `userId`, `entityType`, `entityId`, `companyId`, `payload`, `createdAt`):

- `auth.login`
- `company.registered`, `company.updated`
- `user.created`, `user.updated`, `user.permissions.changed`, `user.deactivated`
- `signature.sent`, `signature.resent`, `signature.signed`, `signature.expired`, `signature.expired.batch`
- `contract.signed` (notificação interna ao concluir a assinatura; webhook local opcional via `SIGNATURE_WEBHOOK_URL`)
- `contract.renewed`, `contract.created` (renovação), `contract.terminated`, `contract.addendum.created`
- `obra.created`, `obra.updated`, `obra.status.changed`, `obra.deleted`
- `obra.step.created`, `obra.step.updated`, `obra.step.deleted`
- `obra.vistoria.created`, `obra.custo.created`, `obra.custo.deleted`, `obra.maintenance.created`, `obra.maintenance.deleted`
- `purchase_order.created`, `purchase_order.updated`, `purchase_order.emitted`, `purchase_order.status.changed`, `purchase_order.deleted`
- `upload.created`, `upload.deleted`
- `settings.updated`

## Multi-tenant e segurança

- `requireAuth` valida o JWT e popula `req.user` (`id`, `companyId`, `role`).
- `tenantGuard` garante o `companyId` do token no contexto da requisição.
- `requireRole(...)` restringe rotas por perfil.
- Consultas filtram por `companyId` do token; recursos de outra empresa retornam 404.

## Smoke test

```bash
npm run smoke:auth
```

Exercita login, credenciais inválidas, rota protegida sem token, `me`, CRUD de usuários,
refresh, bloqueio por role (OPERADOR não cria usuário), isolamento cross-tenant (404) e
verifica que `companyId` do corpo é ignorado e que `passwordHash` nunca é retornado.
