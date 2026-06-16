# Módulos de domínio

Cada módulo segue o mesmo padrão de camadas, isolando um domínio do negócio:

```
modules/<dominio>/
├─ <dominio>.routes.ts       Endpoints (Express Router)
├─ <dominio>.controller.ts   HTTP: recebe req/res, delega ao service
├─ <dominio>.service.ts      Regra de negócio
├─ <dominio>.repository.ts   Acesso a dados (Prisma)
└─ <dominio>.schema.ts       Validação (Zod) e tipos de entrada
```

Módulos planejados (criados nas Etapas 3–6):

- `auth` — login, registro, refresh, perfis (multi-tenant)
- `contracts` — CRUD de contratos, status, vínculos
- `templates` — biblioteca de templates + campos dinâmicos
- `signatures` — solicitações de assinatura (e-mail/WhatsApp), status, link público
- `obras` — roteiro, vistorias, custos
- `purchaseOrders` — ordens de compra (CNPJ pagador)
- `dashboard` — métricas consolidadas
- `uploads` — arquivos/imagens por entidade
