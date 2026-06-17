import { UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { recordAudit } from '../../lib/audit';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../lib/jwt';
import { hashPassword, verifyPassword } from '../../lib/password';
import { userSelect } from '../../lib/userSelect';
import { AppError } from '../../utils/AppError';
import { LoginInput, RefreshInput, RegisterInput } from './auth.schema';

function tokensFor(user: { id: string; companyId: string; role: UserRole }) {
  return {
    accessToken: signAccessToken({ sub: user.id, companyId: user.companyId, role: user.role }),
    refreshToken: signRefreshToken({ sub: user.id }),
  };
}

export async function register(input: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new AppError(409, 'E-mail já cadastrado');

  const company = await prisma.company.create({
    data: {
      name: input.companyName,
      users: {
        create: {
          name: input.name,
          email: input.email,
          passwordHash: await hashPassword(input.password),
          role: UserRole.ADMIN,
        },
      },
    },
    include: { users: { select: userSelect } },
  });

  const user = company.users[0];

  await recordAudit({
    companyId: company.id,
    userId: user.id,
    action: 'company.registered',
    entityType: 'company',
    entityId: company.id,
    payload: { name: company.name },
  });
  await recordAudit({
    companyId: company.id,
    userId: user.id,
    action: 'auth.login',
    entityType: 'user',
    entityId: user.id,
  });

  return { user, ...tokensFor(user) };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { ...userSelect, passwordHash: true },
  });
  if (!user || !user.active) throw new AppError(401, 'Credenciais inválidas');

  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) throw new AppError(401, 'Credenciais inválidas');

  await recordAudit({
    companyId: user.companyId,
    userId: user.id,
    action: 'auth.login',
    entityType: 'user',
    entityId: user.id,
  });

  const { passwordHash: _passwordHash, ...safe } = user;
  return { user: safe, ...tokensFor(safe) };
}

export async function refresh(input: RefreshInput) {
  let sub: string;
  try {
    ({ sub } = verifyRefreshToken(input.refreshToken));
  } catch {
    throw new AppError(401, 'Refresh token inválido ou expirado');
  }

  const user = await prisma.user.findFirst({ where: { id: sub, active: true }, select: userSelect });
  if (!user) throw new AppError(401, 'Sessão inválida');

  return tokensFor(user);
}

export async function me(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: userSelect });
  if (!user) throw new AppError(404, 'Usuário não encontrado');
  return user;
}
