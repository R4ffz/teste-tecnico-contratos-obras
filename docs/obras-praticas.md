# Gestão de Obras — práticas de mercado aplicadas

Pesquisa de mercado (sem consulta a time interno) que fundamenta o módulo de Obras. Resume as
práticas adotadas e como foram traduzidas em modelo de dados e endpoints, mantendo a entrega
viável localmente.

## 1. Fases e roteiro

Projetos de construção/obra seguem, de forma consolidada, três grandes blocos — pré-obra
(planejamento), obra (execução) e pós-obra (entrega/closeout) — frequentemente com uma etapa
adicional de pós-entrega/manutenção (garantia, assistência). Marcos típicos: aprovação/contrato,
licença/alvará, mobilização, fundação, estrutura, cobertura/estanqueidade, instalações (rough-in),
habite-se, punch list e entrega final.

**Aplicado:** `obra_steps` com fases `PLANEJAMENTO`, `EXECUCAO`, `ENTREGA`, `POS_ENTREGA`, `OUTROS`
e status `PENDENTE`/`EM_ANDAMENTO`/`CONCLUIDA`; gerador de roteiro padrão por fase (checklist de marcos).

## 2. Controle orçamentário e categorias de custo

A prática padrão é orçar e acompanhar custo previsto vs. realizado, com variância e % consumido,
categorizando despesas. Categorias usuais: material, mão de obra, equipamento, serviços de
terceiros (subempreitada), taxas/licenças e contingência/imprevisto (3–10% do orçamento).

**Aplicado:** `obra.budgetPlanned` (previsto) vs. soma de `obra_custos.amount` (realizado);
`CustoCategoria` = MATERIAL, MAO_DE_OBRA, SERVICO_TERCEIROS, EQUIPAMENTO, TAXA, IMPREVISTO,
MANUTENCAO, OUTROS. Endpoint financeiro calcula realizado, variância, % consumido e estouro.

## 3. Vistorias (entrada/saída)

Vistorias de condição (entrada/saída) registram o estado do local com checklist e fotografias
datadas (planos gerais + detalhes), com responsável identificado; a vistoria final compara
lado a lado com a inicial para distinguir desgaste normal de dano.

**Aplicado:** `obra_vistorias` tipo `INICIAL`/`FINAL` com `description`, `checklist` (Json),
`responsible`, `conclusion` e fotos via `uploads` (polimórfico); a final referencia a inicial
(`compareToId`) para comparação.

## 4. Progresso físico vs. financeiro

Boas práticas separam progresso físico (trabalho concluído) de progresso financeiro (custo
incorrido) — gastar não significa avançar. Conceitos de Earned Value (PV/EV/AC) e curva S são a
referência; para entrega local adotamos uma aproximação: progresso físico por etapas concluídas e
progresso financeiro por realizado/previsto.

**Aplicado:** endpoint de resumo com progresso físico (% de etapas concluídas, por fase),
progresso financeiro (previsto × realizado, variância, % consumido) e próximos marcos
(etapas futuras por data).

## 5. Manutenções/intervenções

Sistemas de manutenção predial registram intervenções no local (ordens/serviços) com data,
descrição e responsável, separando o evento operacional do lançamento financeiro.

**Aplicado:** `obra_maintenances` (evento operacional: título, descrição, data, responsável,
fotos via uploads). Custos eventuais entram em `obra_custos` (categoria `MANUTENCAO`), evitando
dupla contagem no realizado.

## Fontes

- [Construction project phases — RIB](https://www.rib-software.com/en/blogs/construction-project-phases)
- [Construction project management 101 — Smartsheet](https://www.smartsheet.com/construction-project-management-101)
- [Construction milestones — Premier](https://premiercs.com/blog/how-to-create-a-construction-project-schedule-with-milestones)
- [Construction cost management — ProjectManager](https://www.projectmanager.com/blog/construction-cost-management)
- [Construction contingency — ProjectManager](https://www.projectmanager.com/blog/construction-contingency)
- [Move-in/move-out inspection checklist — Landlord Studio](https://www.landlordstudio.com/blog/move-in-move-out-inspection-template)
- [S-curve modeling in construction — Procore](https://www.procore.com/library/s-curve-modeling-construction)
- [Earned Value Management — 4castplus](https://4castplus.com/earned-value-management-in-a-nutshell/)
