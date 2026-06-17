import {
  ContractStatus,
  ContractType,
  ContractValueType,
  CustoCategoria,
  ObraStatus,
  ObraStepPhase,
  ObraStepStatus,
  PrismaClient,
  PurchaseOrderStatus,
  SignatureChannel,
  SignatureStatus,
  TemplateFieldType,
  UserRole,
  VistoriaTipo,
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { embed, toVector } from '../src/lib/embeddings';

const prisma = new PrismaClient();

function daysFromNow(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

async function setEmbedding(table: 'contract_templates' | 'contracts', id: string, text: string) {
  const vector = toVector(await embed(text));
  await prisma.$executeRawUnsafe(
    `UPDATE ${table} SET embedding = $1::vector WHERE id = $2`,
    vector,
    id,
  );
}

async function main() {
  await prisma.company.deleteMany();

  const company = await prisma.company.create({
    data: {
      name: 'Construtora Aurora Ltda',
      cnpj: '12.345.678/0001-90',
      email: 'contato@aurora.local',
      phone: '+55 51 3200-1000',
    },
  });

  const passwordHash = await bcrypt.hash('senha123', 10);

  const [admin, gestor, operador] = await Promise.all([
    prisma.user.create({
      data: {
        companyId: company.id,
        name: 'Helena Prado',
        email: 'admin@aurora.local',
        passwordHash,
        role: UserRole.ADMIN,
      },
    }),
    prisma.user.create({
      data: {
        companyId: company.id,
        name: 'Rafael Nunes',
        email: 'gestor@aurora.local',
        passwordHash,
        role: UserRole.GESTOR,
      },
    }),
    prisma.user.create({
      data: {
        companyId: company.id,
        name: 'Camila Souza',
        email: 'operador@aurora.local',
        passwordHash,
        role: UserRole.OPERADOR,
      },
    }),
  ]);

  const servicoTemplate = await prisma.contractTemplate.create({
    data: {
      companyId: company.id,
      name: 'Prestação de Serviço',
      type: ContractType.SERVICO,
      description: 'Contrato padrão de prestação de serviços técnicos.',
      body: 'CONTRATO DE PRESTAÇÃO DE SERVIÇOS firmado entre {{contratante}} e {{contratado}}.',
      fields: {
        create: [
          { key: 'contratante', label: 'Contratante', type: TemplateFieldType.PARTY, required: true, order: 1 },
          { key: 'contratado', label: 'Contratado', type: TemplateFieldType.PARTY, required: true, order: 2 },
          { key: 'objeto', label: 'Objeto do serviço', type: TemplateFieldType.TEXTAREA, required: true, order: 3 },
          { key: 'valor_mensal', label: 'Valor mensal', type: TemplateFieldType.CURRENCY, required: true, order: 4 },
          { key: 'inicio', label: 'Início da vigência', type: TemplateFieldType.DATE, required: true, order: 5 },
          { key: 'assinatura_contratado', label: 'Assinatura do contratado', type: TemplateFieldType.SIGNATURE, required: true, order: 6 },
        ],
      },
    },
  });

  const obraTemplate = await prisma.contractTemplate.create({
    data: {
      companyId: company.id,
      name: 'Contrato de Obra',
      type: ContractType.OBRA,
      description: 'Contrato de empreitada para execução de obra civil.',
      body: 'CONTRATO DE EMPREITADA para execução da obra {{obra}} no endereço {{endereco}}.',
      fields: {
        create: [
          { key: 'contratante', label: 'Contratante', type: TemplateFieldType.PARTY, required: true, order: 1 },
          { key: 'empreiteira', label: 'Empreiteira', type: TemplateFieldType.PARTY, required: true, order: 2 },
          { key: 'obra', label: 'Descrição da obra', type: TemplateFieldType.TEXTAREA, required: true, order: 3 },
          { key: 'endereco', label: 'Endereço da obra', type: TemplateFieldType.ADDRESS, required: true, order: 4 },
          { key: 'valor_total', label: 'Valor total', type: TemplateFieldType.CURRENCY, required: true, order: 5 },
          { key: 'prazo', label: 'Prazo de entrega', type: TemplateFieldType.DATE, required: true, order: 6 },
        ],
      },
    },
  });

  const locacaoTemplate = await prisma.contractTemplate.create({
    data: {
      companyId: company.id,
      name: 'Contrato de Locação',
      type: ContractType.LOCACAO,
      description: 'Contrato de locação de imóvel comercial.',
      body: 'CONTRATO DE LOCAÇÃO do imóvel {{endereco}} entre {{locador}} e {{locatario}}.',
      fields: {
        create: [
          { key: 'locador', label: 'Locador', type: TemplateFieldType.PARTY, required: true, order: 1 },
          { key: 'locatario', label: 'Locatário', type: TemplateFieldType.PARTY, required: true, order: 2 },
          { key: 'endereco', label: 'Endereço do imóvel', type: TemplateFieldType.ADDRESS, required: true, order: 3 },
          { key: 'valor_mensal', label: 'Aluguel mensal', type: TemplateFieldType.CURRENCY, required: true, order: 4 },
          { key: 'inicio', label: 'Início', type: TemplateFieldType.DATE, required: true, order: 5 },
          { key: 'fim', label: 'Término', type: TemplateFieldType.DATE, required: true, order: 6 },
        ],
      },
    },
  });

  for (const template of [servicoTemplate, obraTemplate, locacaoTemplate]) {
    await setEmbedding(
      'contract_templates',
      template.id,
      `${template.name} ${template.description ?? ''} ${template.type}`,
    );
  }

  const contratoVigente = await prisma.contract.create({
    data: {
      companyId: company.id,
      templateId: locacaoTemplate.id,
      createdById: gestor.id,
      title: 'Locação Galpão Industrial - Zona Norte',
      type: ContractType.LOCACAO,
      status: ContractStatus.VIGENTE,
      counterpartyName: 'Imobiliária Horizonte S.A.',
      counterpartyDoc: '98.765.432/0001-10',
      counterpartyEmail: 'contratos@horizonte.local',
      counterpartyPhone: '+55 51 99888-7777',
      value: 18500,
      valueType: ContractValueType.MENSAL,
      startDate: daysFromNow(-120),
      endDate: daysFromNow(610),
      signedAt: daysFromNow(-118),
      fieldValues: {
        locador: 'Imobiliária Horizonte S.A.',
        locatario: 'Construtora Aurora Ltda',
        endereco: 'Av. das Indústrias, 4500 - Porto Alegre/RS',
        valor_mensal: 18500,
        inicio: daysFromNow(-120).toISOString(),
        fim: daysFromNow(610).toISOString(),
      },
    },
  });

  const contratoAssinatura = await prisma.contract.create({
    data: {
      companyId: company.id,
      templateId: obraTemplate.id,
      createdById: gestor.id,
      title: 'Empreitada Reforma Sede Administrativa',
      type: ContractType.OBRA,
      status: ContractStatus.AGUARDANDO_ASSINATURA,
      counterpartyName: 'Edificar Engenharia ME',
      counterpartyDoc: '11.222.333/0001-44',
      counterpartyEmail: 'comercial@edificar.local',
      counterpartyPhone: '+55 51 99777-6666',
      value: 240000,
      valueType: ContractValueType.TOTAL,
      startDate: daysFromNow(7),
      endDate: daysFromNow(187),
      fieldValues: {
        contratante: 'Construtora Aurora Ltda',
        empreiteira: 'Edificar Engenharia ME',
        obra: 'Reforma completa da sede administrativa, 3 pavimentos',
        endereco: 'Rua Marechal Floriano, 120 - Porto Alegre/RS',
        valor_total: 240000,
        prazo: daysFromNow(187).toISOString(),
      },
    },
  });

  const contratoRascunho = await prisma.contract.create({
    data: {
      companyId: company.id,
      templateId: servicoTemplate.id,
      createdById: operador.id,
      title: 'Manutenção Predial Preventiva',
      type: ContractType.SERVICO,
      status: ContractStatus.RASCUNHO,
      counterpartyName: 'FacilityTec Serviços Ltda',
      counterpartyDoc: '22.333.444/0001-55',
      value: 6200,
      valueType: ContractValueType.MENSAL,
      fieldValues: {
        contratante: 'Construtora Aurora Ltda',
        contratado: 'FacilityTec Serviços Ltda',
        objeto: 'Manutenção preventiva de instalações elétricas e hidráulicas',
        valor_mensal: 6200,
      },
    },
  });

  for (const contract of [contratoVigente, contratoAssinatura, contratoRascunho]) {
    await setEmbedding(
      'contracts',
      contract.id,
      `${contract.title} ${contract.counterpartyName} ${contract.type}`,
    );
  }

  await prisma.signatureRequest.create({
    data: {
      companyId: company.id,
      contractId: contratoAssinatura.id,
      signerName: 'Edificar Engenharia ME',
      signerEmail: 'comercial@edificar.local',
      signerPhone: '+5551997776666',
      channel: SignatureChannel.AMBOS,
      status: SignatureStatus.AGUARDANDO,
      token: randomUUID(),
      expiresAt: daysFromNow(3),
      sentAt: new Date(),
      attemptsCount: 1,
      attempts: [
        {
          channel: SignatureChannel.AMBOS,
          at: new Date().toISOString(),
          ok: true,
          detail: 'Link enviado por e-mail e WhatsApp (adapter local).',
        },
      ],
    },
  });

  const obra = await prisma.obra.create({
    data: {
      companyId: company.id,
      contractId: contratoAssinatura.id,
      name: 'Reforma Sede Administrativa',
      description: 'Reforma estrutural e de acabamentos da sede em 3 pavimentos.',
      status: ObraStatus.EXECUCAO,
      address: 'Rua Marechal Floriano, 120 - Porto Alegre/RS',
      cnpjPagador: '12.345.678/0001-90',
      budgetPlanned: 240000,
      startDate: daysFromNow(-20),
      endDate: daysFromNow(160),
    },
  });

  await prisma.obraStep.createMany({
    data: [
      {
        obraId: obra.id,
        phase: ObraStepPhase.PLANEJAMENTO,
        title: 'Levantamento e projeto executivo',
        status: ObraStepStatus.CONCLUIDA,
        order: 1,
        dueDate: daysFromNow(-15),
        completedAt: daysFromNow(-16),
      },
      {
        obraId: obra.id,
        phase: ObraStepPhase.PLANEJAMENTO,
        title: 'Aprovação de orçamento e cronograma',
        status: ObraStepStatus.CONCLUIDA,
        order: 2,
        dueDate: daysFromNow(-10),
        completedAt: daysFromNow(-11),
      },
      {
        obraId: obra.id,
        phase: ObraStepPhase.EXECUCAO,
        title: 'Demolição e remoção de entulho',
        status: ObraStepStatus.CONCLUIDA,
        order: 3,
        dueDate: daysFromNow(-2),
        completedAt: daysFromNow(-3),
      },
      {
        obraId: obra.id,
        phase: ObraStepPhase.EXECUCAO,
        title: 'Instalações elétricas e hidráulicas',
        status: ObraStepStatus.EM_ANDAMENTO,
        order: 4,
        dueDate: daysFromNow(25),
      },
      {
        obraId: obra.id,
        phase: ObraStepPhase.ENTREGA,
        title: 'Acabamentos e vistoria final',
        status: ObraStepStatus.PENDENTE,
        order: 5,
        dueDate: daysFromNow(150),
      },
    ],
  });

  await prisma.obraCusto.createMany({
    data: [
      {
        obraId: obra.id,
        categoria: CustoCategoria.MATERIAL,
        description: 'Cimento, areia e brita',
        amount: 18400,
        date: daysFromNow(-12),
        supplierName: 'Depósito Construir',
        supplierDoc: '33.444.555/0001-66',
      },
      {
        obraId: obra.id,
        categoria: CustoCategoria.MAO_DE_OBRA,
        description: 'Equipe de pedreiros - 1ª medição',
        amount: 32000,
        date: daysFromNow(-5),
        supplierName: 'Edificar Engenharia ME',
        supplierDoc: '11.222.333/0001-44',
      },
      {
        obraId: obra.id,
        categoria: CustoCategoria.EQUIPAMENTO,
        description: 'Locação de andaimes',
        amount: 4800,
        date: daysFromNow(-4),
        supplierName: 'Loca Equip',
        supplierDoc: '44.555.666/0001-77',
      },
    ],
  });

  const vistoriaInicial = await prisma.obraVistoria.create({
    data: {
      obraId: obra.id,
      tipo: VistoriaTipo.INICIAL,
      description: 'Estado inicial: paredes com infiltração, instalações antigas, piso danificado.',
      notes: 'Registro fotográfico anexado antes do início da obra.',
      createdById: gestor.id,
    },
  });

  await prisma.obraVistoria.create({
    data: {
      obraId: obra.id,
      tipo: VistoriaTipo.FINAL,
      description: 'Vistoria final pendente de conclusão da fase de acabamentos.',
      createdById: gestor.id,
      compareToId: vistoriaInicial.id,
    },
  });

  await prisma.upload.create({
    data: {
      companyId: company.id,
      entityType: 'obra_vistoria',
      entityId: vistoriaInicial.id,
      filename: `${randomUUID()}.jpg`,
      originalName: 'fachada-antes.jpg',
      path: 'uploads/demo/fachada-antes.jpg',
      mimeType: 'image/jpeg',
      size: 482311,
      uploadedById: gestor.id,
    },
  });

  const purchaseOrder = await prisma.purchaseOrder.create({
    data: {
      companyId: company.id,
      obraId: obra.id,
      number: 'OC-2026-0001',
      cnpjPagador: '12.345.678/0001-90',
      supplierName: 'Depósito Construir',
      supplierDoc: '33.444.555/0001-66',
      status: PurchaseOrderStatus.APROVADA,
      issuedAt: daysFromNow(-6),
      items: [
        { description: 'Cimento CP-II 50kg', quantity: 200, unitPrice: 38.5, total: 7700 },
        { description: 'Areia média (m³)', quantity: 30, unitPrice: 120, total: 3600 },
        { description: 'Brita 1 (m³)', quantity: 25, unitPrice: 140, total: 3500 },
      ],
      total: 14800,
    },
  });

  await prisma.auditLog.createMany({
    data: [
      {
        companyId: company.id,
        userId: gestor.id,
        action: 'contract.created',
        entityType: 'contract',
        entityId: contratoAssinatura.id,
        payload: { title: contratoAssinatura.title, status: contratoAssinatura.status },
      },
      {
        companyId: company.id,
        userId: gestor.id,
        action: 'signature.sent',
        entityType: 'contract',
        entityId: contratoAssinatura.id,
        payload: { channel: SignatureChannel.AMBOS },
      },
      {
        companyId: company.id,
        userId: admin.id,
        action: 'obra.created',
        entityType: 'obra',
        entityId: obra.id,
        payload: { name: obra.name, budgetPlanned: 240000 },
      },
      {
        companyId: company.id,
        userId: admin.id,
        action: 'purchase_order.approved',
        entityType: 'purchase_order',
        entityId: purchaseOrder.id,
        payload: { number: purchaseOrder.number, total: 14800 },
      },
    ],
  });

  console.log('Seed concluído.');
  console.log(`Empresa: ${company.name} (${company.id})`);
  console.log('Usuários (senha: senha123):');
  console.log('  admin@aurora.local | gestor@aurora.local | operador@aurora.local');
  console.log(`Templates: 3 | Contratos: 3 | Assinatura pendente: 1 | Obra: 1 | O.C.: 1`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
