import { Prisma } from '@prisma/client';

export const userSelect = {
  id: true,
  companyId: true,
  name: true,
  email: true,
  role: true,
  active: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;
