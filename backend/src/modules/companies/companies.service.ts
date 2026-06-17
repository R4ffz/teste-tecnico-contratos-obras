import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { recordAudit } from '../../lib/audit';
import { AppError } from '../../utils/AppError';
import { UpdateCompanyInput } from './companies.schema';

const companySelect = {
  id: true,
  name: true,
  cnpj: true,
  email: true,
  phone: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CompanySelect;

export async function getCompany(companyId: string) {
  const company = await prisma.company.findUnique({ where: { id: companyId }, select: companySelect });
  if (!company) throw new AppError(404, 'Empresa não encontrada');
  return company;
}

export async function updateCompany(companyId: string, actorId: string, input: UpdateCompanyInput) {
  const company = await prisma.company.update({
    where: { id: companyId },
    data: input,
    select: companySelect,
  });

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'company.updated',
    entityType: 'company',
    entityId: companyId,
    payload: input as Prisma.InputJsonValue,
  });

  return company;
}
