import { Prisma, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { recordAudit } from '../../lib/audit';
import { hashPassword } from '../../lib/password';
import { userSelect } from '../../lib/userSelect';
import { AppError } from '../../utils/AppError';
import { CreateUserInput, UpdateUserInput } from './users.schema';

export function listUsers(companyId: string) {
  return prisma.user.findMany({
    where: { companyId },
    select: userSelect,
    orderBy: { createdAt: 'asc' },
  });
}

export async function getUser(companyId: string, id: string) {
  const user = await prisma.user.findFirst({ where: { id, companyId }, select: userSelect });
  if (!user) throw new AppError(404, 'Usuário não encontrado');
  return user;
}

export async function createUser(companyId: string, actorId: string, input: CreateUserInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new AppError(409, 'E-mail já cadastrado');

  const user = await prisma.user.create({
    data: {
      companyId,
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: input.role ?? UserRole.OPERADOR,
    },
    select: userSelect,
  });

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'user.created',
    entityType: 'user',
    entityId: user.id,
    payload: { email: user.email, role: user.role },
  });

  return user;
}

export async function updateUser(
  companyId: string,
  actorId: string,
  id: string,
  input: UpdateUserInput,
) {
  const current = await prisma.user.findFirst({ where: { id, companyId }, select: userSelect });
  if (!current) throw new AppError(404, 'Usuário não encontrado');

  const roleChanged = Boolean(input.role && input.role !== current.role);

  if (id === actorId && (input.active === false || roleChanged)) {
    throw new AppError(400, 'Não é possível alterar o próprio status ou permissão');
  }

  const user = await prisma.user.update({
    where: { id: current.id },
    data: { name: input.name, role: input.role, active: input.active },
    select: userSelect,
  });

  const profileChanges: Record<string, unknown> = {};
  if (input.name !== undefined && input.name !== current.name) profileChanges.name = input.name;
  if (input.active !== undefined && input.active !== current.active) {
    profileChanges.active = input.active;
  }

  if (Object.keys(profileChanges).length > 0) {
    await recordAudit({
      companyId,
      userId: actorId,
      action: 'user.updated',
      entityType: 'user',
      entityId: id,
      payload: profileChanges as Prisma.InputJsonValue,
    });
  }

  if (roleChanged) {
    await recordAudit({
      companyId,
      userId: actorId,
      action: 'user.permissions.changed',
      entityType: 'user',
      entityId: id,
      payload: { from: current.role, to: input.role },
    });
  }

  return user;
}

export async function deactivateUser(companyId: string, actorId: string, id: string) {
  if (id === actorId) throw new AppError(400, 'Não é possível desativar o próprio usuário');

  const current = await prisma.user.findFirst({ where: { id, companyId } });
  if (!current) throw new AppError(404, 'Usuário não encontrado');

  await prisma.user.update({ where: { id: current.id }, data: { active: false } });

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'user.deactivated',
    entityType: 'user',
    entityId: id,
  });
}
