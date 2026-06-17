import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

export function listTemplates(companyId: string) {
  return prisma.contractTemplate.findMany({
    where: { companyId },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      type: true,
      description: true,
      active: true,
      _count: { select: { fields: true, contracts: true } },
    },
  });
}

export async function getTemplate(companyId: string, id: string) {
  const template = await prisma.contractTemplate.findFirst({
    where: { id, companyId },
    include: { fields: { orderBy: { order: 'asc' } } },
  });
  if (!template) throw new AppError(404, 'Template não encontrado');
  return template;
}
