# Plano Técnico — Contratos & Gestão Orçamentária

Fonte do escopo: `Teste_Desenvolvedor_Contratos_Orcamentos.pdf`.

## Decisões (Etapa 1)

| Tema       | Decisão                | Motivo                                                        |
| ---------- | ---------------------- | ------------------------------------------------------------ |
| Linguagem  | TypeScript (front+back) | Sinaliza clean code/robustez (critério "Arquitetura" = Alto) |
| Escopo     | Profundidade no core   | Contrato→Assinatura→Obra→Dashboard sólidos; resto stub        |
| Assinatura | Simulada/local         | Link+token reais, status rastreável, dev SMTP + link wa.me    |
| Repo       | Monorepo (npm workspaces) | Atende "1 repositório Git completo"                        |
| Auth       | JWT stateless          | Padrão SPA; claim `companyId` para multi-tenant              |
| Banco      | Postgres 16 + pgvector via Docker | "Rodar localmente" sem instalação manual          |

## Arquitetura

**Backend** — camadas `routes → controller → service → repository (Prisma) → DB`,
organizado por domínio em `src/modules/{auth,contracts,templates,signatures,obras,purchaseOrders,dashboard,uploads}`.
Middlewares: `auth (JWT)`, `tenantGuard`, `validate (Zod)`, `upload (multer)`, `errorHandler`, `audit`.

**Multi-tenant** — DB e schema únicos; isolamento por `company_id` em toda linha.
JWT carrega `companyId` → `tenantGuard` injeta no contexto → Prisma extension força o
filtro por empresa em todo query. Sem vazamento entre empresas.

**Frontend** — feature-folders, stores Zustand por domínio, camada Axios (interceptor
JWT), React Router, layout shell com sidebar (as 12 páginas), design system Tailwind.

## Modelo de dados (13 tabelas)

```
companies ─1:N─ users, contracts, contract_templates, obras,
                purchase_orders, uploads, audit_logs   (escopo por company)
contract_templates ─1:N─ contract_template_fields
contracts ─N:1─ contract_templates (opcional: do zero)
contracts ─1:N─ signature_requests
contracts ─1:N─ obras                      (vínculo contrato ↔ obra)
obras ─1:N─ obra_steps, obra_vistorias, obra_custos, purchase_orders
uploads / audit_logs → polimórfico (entity_type, entity_id)
```

Enums: `ContractStatus` (RASCUNHO·AGUARDANDO_ASSINATURA·ASSINADO·VIGENTE·VENCENDO·ENCERRADO),
`SignatureChannel` (EMAIL·WHATSAPP·AMBOS), `SignatureStatus` (AGUARDANDO·ASSINADO·EXPIRADO),
`ObraStatus` (PLANEJAMENTO·EXECUCAO·ENTREGA·CONCLUIDA), `VistoriaTipo` (INICIAL·FINAL),
`UserRole` (ADMIN·GESTOR·OPERADOR), `PurchaseOrderStatus` (ABERTA·APROVADA·CANCELADA).

Calculados (não persistir): vigência restante, status "Vencendo" (< N dias),
orçado × realizado (soma de `obra_custos`).

## Integração entre módulos (diferencial avaliado)

`Contrato (locação/serviço) → vincula Obra → Obra gera Ordem de Compra (CNPJ pagador)
→ custos somam no orçado/realizado → Dashboard consolida`. Toda mudança de estado
registra em `audit_logs`.

## Roadmap (etapas)

| Etapa | Entrega                                                              |
| ----- | ------------------------------------------------------------------- |
| 1 ✅  | Plano + scaffold (estrutura, configs, Docker, boot API, shell SPA)   |
| 2     | `schema.prisma` completo + migration + seed                         |
| 3     | Backend base: auth JWT, tenantGuard, errorHandler, audit            |
| 4     | Contratos + templates + campos dinâmicos                            |
| 5     | Fluxo de assinatura (canais, status, link público)                  |
| 6     | Obras: roteiro, vistorias, custos, O.C., vínculo contrato           |
| 7     | Front: shell + auth + Contratos/Templates/Novo                      |
| 8     | Front: Obras + Gerenciador + Dashboard                              |
| 9     | Relatórios/Parametrização + README final + polish                   |
