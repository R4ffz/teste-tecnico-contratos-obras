# Direção Visual — Contratos & Gestão de Obras

Direção objetiva para o frontend, fundamentada em pesquisa de referências reais. Não copia marcas
nem telas; extrai padrões de UX e linguagem visual. Antecede a implementação das telas.

## Padrões extraídos da pesquisa

- **CLM (Docusign CLM, Ironclad, LinkSquares, Concord):** biblioteca de templates e cláusulas,
  montagem guiada por campos, linha do tempo de status, visibilidade de datas-chave e obrigações,
  busca forte. Pós-assinatura é tão importante quanto a criação.
- **Jurídico/documental:** serifa para corpo de documento (formalidade + leitura em tela), números
  tabulares para tabelas/relatórios, alta densidade para escanear e comparar, busca dentro do documento.
- **Construtech (Autodesk, Procore, FOUNDATION):** custo do trabalho em tempo real, WIP, variação de
  orçamento, cronograma e progresso visual por canteiro; painéis por papel/contexto.
- **Procurement (Coupa, Precoro, Tipalti):** itens de linha, workflow de aprovação por etapas
  (rascunho → emitida → aprovada), visibilidade de orçamento na decisão, comentários inline,
  roteamento por limite de valor.
- **Dashboards operacionais:** pills de status (verde/âmbar/vermelho), prazos sempre visíveis, orçado
  vs realizado + variância, barras de progresso com contexto de prazo (60% feito significa coisas
  diferentes a 50% vs 80% do tempo), divulgação progressiva (resumo → detalhe sob demanda),
  indicadores grandes e responsabilidade clara.
- **Identidade visual:** Inter foi acessado 414 bi de vezes/ano e virou "não-diferenciador";
  marcas migram para grotescas com caráter e injetam tons quentes contra o minimalismo plano.

## 1. Conceito visual do produto

**"Mesa de trabalho documental".** O produto se parece com uma mesa de cartório/obra: papel quente,
tinta, carimbo de assinatura e razão de custos — não com um dashboard SaaS lustroso. Três sensações
combinadas: **jurídico** (documento sério, serifa, carimbo), **financeiro** (razão/ledger, números
monoespaçados alinhados) e **canteiro** (cronograma, fases, vistoria antes/depois). Tom: denso,
confiável, tátil. Prioriza informação e rastreabilidade sobre ornamento.

Princípios: documento em primeiro plano; densidade legível; cor a serviço de status (não decoração);
cada ícone com significado de domínio; estética de "arquivo/processo", não de "landing page".

## 2. Paleta e motivo

Base **papel & tinta** quente (reação ao minimalismo plano frio), acento **argila/carimbo** e status
**terrosos** (não neon). Roxo é banido; azul só como informação discreta.

| Token | Hex | Uso |
| --- | --- | --- |
| `paper` | `#faf8f4` | fundo da aplicação (papel quente) |
| `surface` | `#fffdf9` | cartões/painéis |
| `ink-900` | `#1c1b18` | texto principal (quase preto quente) |
| `ink-700` | `#4b443a` | títulos secundários |
| `ink-500` | `#766c5b` | texto auxiliar/labels |
| `ink-300` | `#b8b1a3` | linhas/bordas |
| `ink-100` | `#edebe6` | preenchimentos sutis/zebra |
| `signature-600` | `#a44e16` | ação primária (tinta de carimbo) |
| `signature-500` | `#c2611d` | acento/realce |
| `signature-100` | `#f9e3cf` | tint de seleção/ativo |
| `vigente` | `#2f7d5b` / tint `#e3f0e9` | status OK / ativo / assinado |
| `vencendo` | `#b8791b` / tint `#f7e9cf` | atenção / vencendo / aguardando |
| `vencido` | `#a8331f` / tint `#f6ddd6` | crítico / vencido / estouro / expirado |
| `info` | `#3f5a73` / tint `#e2e8ef` | neutro / rascunho (uso comedido) |

Motivo: a paleta quente + argila dá identidade própria e remete a documento/obra; os status terrosos
mantêm semântica (verde/âmbar/vermelho) sem o visual "néon de BI". Evolui os tokens já existentes do
scaffold (`paper`/`ink`/`signature`) formalizando status e superfícies.

## 3. Tipografia e hierarquia

**Três vozes com intenção** (não uma sans genérica para tudo):

- **Display/UI — `Space Grotesk`:** títulos, navegação, botões. Grotesca técnica, com caráter.
- **Corpo/UI — `Hanken Grotesk`:** texto de interface e formulários. Grotesca humanista, quente e
  legível, evita a ubiquidade do Inter.
- **Documento — `Source Serif 4`:** corpo do contrato/aditivo e textos legais. Serifa formal, legível
  em tela — o documento "parece um documento".
- **Números/códigos — `IBM Plex Mono`:** valores monetários, nº de O.C., datas, vigência. Alinhamento
  tabular e estética de razão/ledger.

Todas Google Fonts (auto-hospedáveis; sem dependência externa de runtime).

Hierarquia (desktop):

| Nível | Fonte | Tamanho/peso |
| --- | --- | --- |
| Título de página | Space Grotesk | 24–28 / 600 |
| Cabeçalho de registro | Space Grotesk | 20 / 600 |
| Seção | Space Grotesk | 16 / 600 |
| Corpo UI | Hanken Grotesk | 14 / 400–500 |
| Label/eyebrow | Hanken Grotesk | 11 / 600 caixa-alta, tracking +0.08em |
| Documento | Source Serif 4 | 15–16 / 400, leading generoso |
| Métrica/valor | IBM Plex Mono | 13–28 / 500, `tabular-nums` |

## 4. Padrão de navegação

Evita "sidebar branca padrão com ícones aleatórios". Estrutura:

- **Trilho lateral escuro (`ink-900`)** agrupado por domínio conforme PDF §6 — *Contratos &
  Assinaturas* e *Obras & Configurações*. Rótulos de grupo em eyebrow (caixa-alta). Item ativo =
  borda-esquerda + tint `signature`. Colapsa para trilho de ícones em `< lg` e vira gaveta em mobile.
- **Barra de contexto superior:** empresa/tenant atual, busca global (atalho ⌘K, central no produto
  documental), usuário/perfil. Sem logo decorativo grande.
- **Cabeçalho de registro (record header)** em cada entidade (contrato, obra, O.C.): título +
  pills de status + linha de metadados-chave + ações. Padrão "ficha/processo", não cartão flutuante.
- **Abas** dentro de registros densos (ex.: obra → Roteiro / Custos / Vistorias / O.C. / Manutenções).
- Breadcrumb curto para aninhamento (Obras → Detalhe).

## 5. Componentes principais

- **StatusPill:** ponto + rótulo, cor semântica (vigente/vencendo/vencido/info). Sem ícone aleatório.
- **RecordHeader:** título (Space Grotesk) + pills + metadados (mono) + barra de ações.
- **DataTable densa:** cabeçalho fixo, zebra `ink-100` sutil, números em `IBM Plex Mono` à direita,
  ordenação, densidade alta; em mobile vira lista de cartões-linha.
- **LifecycleStepper:** etapas do ciclo (contrato: Rascunho → Assinatura → Vigente → Encerrado;
  O.C.: Rascunho → Emitida → Aprovada → Concluída). Estado atual destacado, passados em check.
- **StatCard de razão:** valor grande em mono + label eyebrow + variância com sinal e cor — sem
  círculo de ícone colorido nem sparkline decorativa.
- **VigenciaMeter:** barra início→fim com marcador "hoje"; cor por limiar de alerta; dias/meses em mono.
- **BudgetBar:** orçado vs realizado; preenche até 100%, excedente em `vencido`; variância numérica.
- **DocumentSurface:** superfície de papel (serifa) onde o contrato é renderizado/pré-visualizado.
- **SignerChip / ChannelTag:** signatário + canal (e-mail/WhatsApp) com ícones de domínio reais.
- **BeforeAfter (vistoria):** comparador de fotos inicial × final.
- **FileChip:** anexo com tipo/tamanho; ações baixar/remover.

## 6. Como o builder de contrato vai parecer

Layout **dois painéis** (≥ lg): à esquerda o **preenchimento guiado** (campos dinâmicos do template
agrupados — partes, valores, datas, campos de assinatura), à direita a **pré-visualização viva do
documento** em `DocumentSurface` (serifa, parecendo o contrato real) que atualiza conforme os campos.

- Campos de assinatura destacados com a cor `signature` e marca de carimbo.
- Seletor de template no topo (biblioteca) → carrega campos + corpo.
- Rodapé fixo com status (Rascunho) e ações: Salvar, Visualizar, Encaminhar para assinatura
  (escolha de canal e-mail/WhatsApp/ambos).
- Em telas menores: alterna entre "Editar" e "Pré-visualizar" (toggle), sem perder o conceito.

## 7. Como o detalhe de obra vai parecer

`RecordHeader` (nome, status da obra, contrato vinculado, CNPJ pagador, prazo) + **abas**:

- **Roteiro:** stepper vertical por fase (Planejamento → Execução → Entrega → Pós-entrega) com
  checklist; progresso físico (% etapas) com contexto de prazo.
- **Custos:** `BudgetBar` orçado×realizado + variância; tabela densa por categoria (mono nos valores);
  mini-quebra por categoria.
- **Vistorias:** comparador `BeforeAfter` inicial×final, com galeria de fotos e responsável/data.
- **Ordens de Compra:** lista vinculada com status e total.
- **Manutenções:** linha do tempo de intervenções.

Cabeçalho mostra os dois progressos lado a lado (**físico** e **financeiro**) — separados de propósito
(gastar ≠ avançar), conforme prática de Earned Value.

## 8. Sinalizadores de assinatura / vigência / custos

- **Assinatura:** `StatusPill` — *Aguardando* (`vencendo`, ponto pulsante), *Assinado* (`vigente` +
  marca de carimbo), *Expirado* (`vencido`, esmaecido). Por signatário: `SignerChip` + `ChannelTag`
  (e-mail/WhatsApp) e histórico de tentativas/envios.
- **Vigência:** `VigenciaMeter` — barra do início ao encerramento com marcador "hoje"; verde quando
  folgado, **âmbar quando ≤ prazo de alerta parametrizado** (vencendo), vermelho quando vencido.
  Rótulo em mono "X dias / Y meses".
- **Custos:** `BudgetBar` — preenchimento verde até o orçado; **segmento vermelho do excedente** no
  estouro; variância com sinal (+ folga / − estouro). Alertas de estouro reaproveitam a cor `vencido`.

Cores e rótulos vêm do backend já pronto (managerStatus, vigência em dias/meses, orçado×realizado,
alertas do dashboard) — a UI apenas representa dados reais.

## 9. Regras de responsividade

- **Desktop-first** (ferramenta operacional), mas funcional até ~360px.
- Breakpoints Tailwind: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.
- Trilho lateral: completo em `≥ lg`; trilho de ícones em `md`; gaveta sobreposta em `< md`.
- Tabelas densas: rolagem horizontal contida ou colapso para **cartões-linha** em `< md`
  (mostrando os campos-chave: parte, status, vigência, valor).
- Builder de contrato: dois painéis em `≥ lg`; toggle Editar/Pré-visualizar abaixo disso.
- Cabeçalho de registro quebra em linhas; ações viram menu "kebab" em telas estreitas.
- Alvos de toque ≥ 44px; `tabular-nums` preserva alinhamento de valores em qualquer largura.

## 10. O que explicitamente NÃO será feito (anti-SaaS-genérico)

- Sidebar branca padrão com navegação plana e ícones aleatórios sem significado.
- Gradiente roxo/azul, herói com glassmorphism, excesso de roxo/azul.
- StatCards clichê com círculo de ícone colorido + sparkline decorativa sem dado.
- Inter em tudo; aparência shadcn/default intocada; tipografia sem intenção.
- Ícones decorativos aleatórios — ícone só com função de domínio (canal, status, tipo de arquivo).
- Cores neon/saturadas de BI; dark-mode "da moda" por padrão.
- `rounded-3xl` em tudo, sombras pesadas e "cartões flutuantes" por toda parte.
- Emojis como UI; carrosséis; seções estilo landing dentro do app.
- **Números mockados** no dashboard — somente dados reais do backend.

## Fontes

- [Docusign CLM](https://www.docusign.com/products/clm) · [Ironclad — best contract tools](https://ironcladapp.com/journal/contract-management/best-contract-management-tools) · [Concord CLM](https://www.concord.app/blog/contract-lifecycle-management-software)
- [LegalTech UX — Lazarev](https://www.lazarev.agency/articles/legaltech-design) · [Fonts for lawyers — Digital Silk](https://www.digitalsilk.com/digital-trends/best-fonts-for-lawyers/) · [Applying density — Material](https://m2.material.io/design/layout/applying-density.html)
- [Autodesk Construction Cloud](https://construction.autodesk.com/) · [Construction dashboard — Mastt](https://www.mastt.com/blogs/ultimate-construction-dashboard-capital-projects)
- [Procurement UX — Payhawk](https://payhawk.com/en-us/blog/procurement-software-ux) · [Precoro](https://precoro.com/)
- [Dashboard design best practices — 5of10](https://5of10.com/articles/dashboard-design-best-practices/) · [Dashboard principles — UXPin](https://www.uxpin.com/studio/blog/dashboard-design-principles/)
- [Tech brand fonts — No Boring Design](https://www.noboringdesign.com/blog/tech-brand-fonts) · [Type trends 2025 — Groteskly Yours](https://groteskly.xyz/blog/type-trends-2025) · [SaaS typography playbook — FullStop](https://fullstop360.com/blog/insights/branding/saas-typography-playbook-what-leading-companies-use)
