import { CustoCategoria, ObraStatus, ObraStepPhase, ObraStepStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { recordAudit } from '../../lib/audit';
import { AppError } from '../../utils/AppError';
import {
  costSummaryByCategory,
  financialProgress,
  nextMilestones,
  physicalProgress,
} from './obra.calc';
import {
  CreateCustoInput,
  CreateMaintenanceInput,
  CreateObraInput,
  CreateStepInput,
  CreateVistoriaInput,
  ListObrasQueryInput,
  UpdateObraInput,
  UpdateStepInput,
} from './obras.schema';

const DEFAULT_ROTEIRO: { phase: ObraStepPhase; title: string; order: number }[] = [
  { phase: ObraStepPhase.PLANEJAMENTO, title: 'Levantamento e definição de escopo', order: 1 },
  { phase: ObraStepPhase.PLANEJAMENTO, title: 'Orçamento e cronograma aprovados', order: 2 },
  { phase: ObraStepPhase.PLANEJAMENTO, title: 'Licenças e alvará', order: 3 },
  { phase: ObraStepPhase.PLANEJAMENTO, title: 'Vistoria inicial registrada', order: 4 },
  { phase: ObraStepPhase.EXECUCAO, title: 'Mobilização e canteiro de obras', order: 5 },
  { phase: ObraStepPhase.EXECUCAO, title: 'Fundação', order: 6 },
  { phase: ObraStepPhase.EXECUCAO, title: 'Estrutura', order: 7 },
  { phase: ObraStepPhase.EXECUCAO, title: 'Instalações elétricas e hidráulicas', order: 8 },
  { phase: ObraStepPhase.EXECUCAO, title: 'Acabamentos', order: 9 },
  { phase: ObraStepPhase.ENTREGA, title: 'Vistoria final e punch list', order: 10 },
  { phase: ObraStepPhase.ENTREGA, title: 'Entrega e documentação (as-built)', order: 11 },
  { phase: ObraStepPhase.POS_ENTREGA, title: 'Acompanhamento de garantia/manutenção', order: 12 },
];

type PhotoInput = NonNullable<CreateVistoriaInput['photos']>;

async function findObraOrThrow(companyId: string, id: string) {
  const obra = await prisma.obra.findFirst({ where: { id, companyId } });
  if (!obra) throw new AppError(404, 'Obra não encontrada');
  return obra;
}

async function attachPhotos(
  companyId: string,
  actorId: string,
  entityType: string,
  entityId: string,
  photos?: PhotoInput,
) {
  if (!photos || photos.length === 0) return;
  await prisma.upload.createMany({
    data: photos.map((photo) => ({
      companyId,
      entityType,
      entityId,
      filename: photo.filename,
      originalName: photo.originalName,
      path: photo.path,
      mimeType: photo.mimeType,
      size: photo.size,
      uploadedById: actorId,
    })),
  });
}

function buildSummary(obra: {
  budgetPlanned: Prisma.Decimal | null;
  steps: { phase: ObraStepPhase; status: ObraStepStatus }[];
  custos: { categoria: CustoCategoria; amount: Prisma.Decimal }[];
}) {
  const custos = obra.custos.map((c) => ({ categoria: c.categoria, amount: Number(c.amount) }));
  return {
    physical: physicalProgress(obra.steps),
    financial: financialProgress(
      obra.budgetPlanned === null ? null : Number(obra.budgetPlanned),
      custos,
    ),
    costSummary: costSummaryByCategory(custos),
  };
}

export async function createObra(companyId: string, actorId: string, input: CreateObraInput) {
  if (input.contractId) {
    const contract = await prisma.contract.findFirst({
      where: { id: input.contractId, companyId },
      select: { id: true },
    });
    if (!contract) throw new AppError(400, 'Contrato inválido para esta empresa');
  }

  const obra = await prisma.obra.create({
    data: {
      companyId,
      contractId: input.contractId,
      name: input.name,
      description: input.description,
      status: input.status ?? ObraStatus.PLANEJAMENTO,
      address: input.address,
      cnpjPagador: input.cnpjPagador,
      budgetPlanned: input.budgetPlanned,
      startDate: input.startDate,
      endDate: input.endDate,
    },
  });

  if (input.seedRoteiro) {
    await prisma.obraStep.createMany({
      data: DEFAULT_ROTEIRO.map((step) => ({
        obraId: obra.id,
        phase: step.phase,
        title: step.title,
        order: step.order,
      })),
    });
  }

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'obra.created',
    entityType: 'obra',
    entityId: obra.id,
    payload: { name: obra.name, contractId: obra.contractId },
  });

  return obra;
}

export async function listObras(companyId: string, filters: ListObrasQueryInput) {
  return prisma.obra.findMany({
    where: {
      companyId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.contractId ? { contractId: filters.contractId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: {
      contract: { select: { id: true, title: true } },
      _count: { select: { steps: true, custos: true, vistorias: true, maintenances: true } },
    },
  });
}

export async function getObra(companyId: string, id: string, ref: Date = new Date()) {
  const obra = await prisma.obra.findFirst({
    where: { id, companyId },
    include: {
      contract: { select: { id: true, title: true, type: true, status: true } },
      steps: { orderBy: { order: 'asc' } },
      vistorias: { orderBy: { createdAt: 'asc' } },
      custos: { orderBy: { date: 'desc' } },
      maintenances: { orderBy: { performedAt: 'desc' } },
      purchaseOrders: { select: { id: true, number: true, status: true, total: true } },
    },
  });
  if (!obra) throw new AppError(404, 'Obra não encontrada');

  const entityIds = [...obra.vistorias.map((v) => v.id), ...obra.maintenances.map((m) => m.id)];
  const uploads =
    entityIds.length > 0
      ? await prisma.upload.findMany({
          where: {
            companyId,
            entityType: { in: ['obra_vistoria', 'obra_maintenance'] },
            entityId: { in: entityIds },
          },
        })
      : [];
  const uploadsFor = (entityId: string) => uploads.filter((u) => u.entityId === entityId);

  const summary = {
    ...buildSummary(obra),
    nextMilestones: nextMilestones(
      obra.steps.map((s) => ({ title: s.title, phase: s.phase, dueDate: s.dueDate, status: s.status })),
      ref,
    ),
  };

  return {
    ...obra,
    vistorias: obra.vistorias.map((v) => ({ ...v, uploads: uploadsFor(v.id) })),
    maintenances: obra.maintenances.map((m) => ({ ...m, uploads: uploadsFor(m.id) })),
    summary,
  };
}

export async function getSummary(companyId: string, id: string, ref: Date = new Date()) {
  const obra = await prisma.obra.findFirst({
    where: { id, companyId },
    include: { steps: true, custos: true },
  });
  if (!obra) throw new AppError(404, 'Obra não encontrada');

  return {
    obraId: obra.id,
    status: obra.status,
    ...buildSummary(obra),
    nextMilestones: nextMilestones(
      obra.steps.map((s) => ({ title: s.title, phase: s.phase, dueDate: s.dueDate, status: s.status })),
      ref,
    ),
  };
}

export async function updateObra(
  companyId: string,
  actorId: string,
  id: string,
  input: UpdateObraInput,
) {
  const current = await findObraOrThrow(companyId, id);

  if (input.contractId) {
    const contract = await prisma.contract.findFirst({
      where: { id: input.contractId, companyId },
      select: { id: true },
    });
    if (!contract) throw new AppError(400, 'Contrato inválido para esta empresa');
  }

  const obra = await prisma.obra.update({
    where: { id: current.id },
    data: {
      name: input.name,
      description: input.description,
      contractId: input.contractId,
      status: input.status,
      address: input.address,
      cnpjPagador: input.cnpjPagador,
      budgetPlanned: input.budgetPlanned,
      startDate: input.startDate,
      endDate: input.endDate,
    },
  });

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'obra.updated',
    entityType: 'obra',
    entityId: id,
    payload: input as Prisma.InputJsonValue,
  });
  if (input.status && input.status !== current.status) {
    await recordAudit({
      companyId,
      userId: actorId,
      action: 'obra.status.changed',
      entityType: 'obra',
      entityId: id,
      payload: { from: current.status, to: input.status },
    });
  }

  return obra;
}

export async function deleteObra(companyId: string, actorId: string, id: string) {
  const obra = await findObraOrThrow(companyId, id);

  const [vistorias, maintenances] = await Promise.all([
    prisma.obraVistoria.findMany({ where: { obraId: obra.id }, select: { id: true } }),
    prisma.obraMaintenance.findMany({ where: { obraId: obra.id }, select: { id: true } }),
  ]);
  const entityIds = [...vistorias.map((v) => v.id), ...maintenances.map((m) => m.id)];

  await prisma.$transaction([
    ...(entityIds.length > 0
      ? [
          prisma.upload.deleteMany({
            where: {
              companyId,
              entityType: { in: ['obra_vistoria', 'obra_maintenance'] },
              entityId: { in: entityIds },
            },
          }),
        ]
      : []),
    prisma.obra.delete({ where: { id: obra.id } }),
  ]);

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'obra.deleted',
    entityType: 'obra',
    entityId: id,
  });
}

export async function addStep(
  companyId: string,
  actorId: string,
  obraId: string,
  input: CreateStepInput,
) {
  await findObraOrThrow(companyId, obraId);
  const step = await prisma.obraStep.create({
    data: {
      obraId,
      phase: input.phase,
      title: input.title,
      description: input.description,
      order: input.order ?? 0,
      dueDate: input.dueDate,
    },
  });
  await recordAudit({
    companyId,
    userId: actorId,
    action: 'obra.step.created',
    entityType: 'obra_step',
    entityId: step.id,
    payload: { obraId, title: step.title },
  });
  return step;
}

export async function updateStep(
  companyId: string,
  actorId: string,
  obraId: string,
  stepId: string,
  input: UpdateStepInput,
) {
  await findObraOrThrow(companyId, obraId);
  const current = await prisma.obraStep.findFirst({ where: { id: stepId, obraId } });
  if (!current) throw new AppError(404, 'Etapa não encontrada');

  const completedAt =
    input.status === 'CONCLUIDA' && !current.completedAt
      ? new Date()
      : input.status && input.status !== 'CONCLUIDA'
        ? null
        : undefined;

  const step = await prisma.obraStep.update({
    where: { id: current.id },
    data: {
      title: input.title,
      description: input.description,
      phase: input.phase,
      status: input.status,
      order: input.order,
      dueDate: input.dueDate,
      completedAt,
    },
  });
  await recordAudit({
    companyId,
    userId: actorId,
    action: 'obra.step.updated',
    entityType: 'obra_step',
    entityId: stepId,
    payload: input as Prisma.InputJsonValue,
  });
  return step;
}

export async function deleteStep(companyId: string, actorId: string, obraId: string, stepId: string) {
  await findObraOrThrow(companyId, obraId);
  const current = await prisma.obraStep.findFirst({ where: { id: stepId, obraId } });
  if (!current) throw new AppError(404, 'Etapa não encontrada');
  await prisma.obraStep.delete({ where: { id: current.id } });
  await recordAudit({
    companyId,
    userId: actorId,
    action: 'obra.step.deleted',
    entityType: 'obra_step',
    entityId: stepId,
  });
}

export async function addVistoria(
  companyId: string,
  actorId: string,
  obraId: string,
  input: CreateVistoriaInput,
) {
  await findObraOrThrow(companyId, obraId);

  if (input.compareToId) {
    const reference = await prisma.obraVistoria.findFirst({
      where: { id: input.compareToId, obraId },
      select: { id: true },
    });
    if (!reference) throw new AppError(400, 'Vistoria de comparação inválida');
  }

  const vistoria = await prisma.obraVistoria.create({
    data: {
      obraId,
      tipo: input.tipo,
      description: input.description,
      checklist: input.checklist as Prisma.InputJsonValue,
      responsible: input.responsible,
      conclusion: input.conclusion,
      notes: input.notes,
      inspectedAt: input.inspectedAt ?? new Date(),
      compareToId: input.compareToId,
      createdById: actorId,
    },
  });

  await attachPhotos(companyId, actorId, 'obra_vistoria', vistoria.id, input.photos);

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'obra.vistoria.created',
    entityType: 'obra_vistoria',
    entityId: vistoria.id,
    payload: { obraId, tipo: vistoria.tipo },
  });

  return vistoria;
}

export async function listVistorias(companyId: string, obraId: string) {
  await findObraOrThrow(companyId, obraId);
  const vistorias = await prisma.obraVistoria.findMany({ where: { obraId }, orderBy: { createdAt: 'asc' } });
  const uploads = vistorias.length
    ? await prisma.upload.findMany({
        where: { companyId, entityType: 'obra_vistoria', entityId: { in: vistorias.map((v) => v.id) } },
      })
    : [];
  return vistorias.map((v) => ({ ...v, uploads: uploads.filter((u) => u.entityId === v.id) }));
}

export async function addCusto(
  companyId: string,
  actorId: string,
  obraId: string,
  input: CreateCustoInput,
) {
  await findObraOrThrow(companyId, obraId);
  const custo = await prisma.obraCusto.create({
    data: {
      obraId,
      categoria: input.categoria,
      description: input.description,
      amount: input.amount,
      date: input.date,
      supplierName: input.supplierName,
      supplierDoc: input.supplierDoc,
    },
  });
  await recordAudit({
    companyId,
    userId: actorId,
    action: 'obra.custo.created',
    entityType: 'obra_custo',
    entityId: custo.id,
    payload: { obraId, categoria: custo.categoria, amount: input.amount },
  });
  return custo;
}

export async function listCustos(companyId: string, obraId: string) {
  await findObraOrThrow(companyId, obraId);
  return prisma.obraCusto.findMany({ where: { obraId }, orderBy: { date: 'desc' } });
}

export async function deleteCusto(
  companyId: string,
  actorId: string,
  obraId: string,
  custoId: string,
) {
  await findObraOrThrow(companyId, obraId);
  const current = await prisma.obraCusto.findFirst({ where: { id: custoId, obraId } });
  if (!current) throw new AppError(404, 'Custo não encontrado');
  await prisma.obraCusto.delete({ where: { id: current.id } });
  await recordAudit({
    companyId,
    userId: actorId,
    action: 'obra.custo.deleted',
    entityType: 'obra_custo',
    entityId: custoId,
  });
}

export async function addMaintenance(
  companyId: string,
  actorId: string,
  obraId: string,
  input: CreateMaintenanceInput,
) {
  await findObraOrThrow(companyId, obraId);
  const maintenance = await prisma.obraMaintenance.create({
    data: {
      companyId,
      obraId,
      title: input.title,
      description: input.description,
      performedAt: input.performedAt,
      responsible: input.responsible,
      createdById: actorId,
    },
  });

  await attachPhotos(companyId, actorId, 'obra_maintenance', maintenance.id, input.photos);

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'obra.maintenance.created',
    entityType: 'obra_maintenance',
    entityId: maintenance.id,
    payload: { obraId, title: maintenance.title },
  });
  return maintenance;
}

export async function listMaintenances(companyId: string, obraId: string) {
  await findObraOrThrow(companyId, obraId);
  const maintenances = await prisma.obraMaintenance.findMany({
    where: { obraId },
    orderBy: { performedAt: 'desc' },
  });
  const uploads = maintenances.length
    ? await prisma.upload.findMany({
        where: { companyId, entityType: 'obra_maintenance', entityId: { in: maintenances.map((m) => m.id) } },
      })
    : [];
  return maintenances.map((m) => ({ ...m, uploads: uploads.filter((u) => u.entityId === m.id) }));
}

export async function deleteMaintenance(
  companyId: string,
  actorId: string,
  obraId: string,
  maintenanceId: string,
) {
  await findObraOrThrow(companyId, obraId);
  const current = await prisma.obraMaintenance.findFirst({ where: { id: maintenanceId, obraId } });
  if (!current) throw new AppError(404, 'Manutenção não encontrada');
  await prisma.$transaction([
    prisma.upload.deleteMany({
      where: { companyId, entityType: 'obra_maintenance', entityId: current.id },
    }),
    prisma.obraMaintenance.delete({ where: { id: current.id } }),
  ]);
  await recordAudit({
    companyId,
    userId: actorId,
    action: 'obra.maintenance.deleted',
    entityType: 'obra_maintenance',
    entityId: maintenanceId,
  });
}
