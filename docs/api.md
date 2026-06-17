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

## Auditoria

As ações relevantes gravam em `audit_logs` (`action`, `userId`, `entityType`, `entityId`, `companyId`, `payload`, `createdAt`):

- `auth.login`
- `company.registered`, `company.updated`
- `user.created`, `user.updated`, `user.permissions.changed`, `user.deactivated`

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
