import { ContractStatus, Prisma, SignatureChannel, SignatureStatus } from '@prisma/client';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { recordAudit } from '../../lib/audit';
import { emitContractSigned } from '../../lib/events';
import { sendEmail } from '../../lib/notifications/mailer';
import { NotificationResult } from '../../lib/notifications/types';
import { sendWhatsApp } from '../../lib/notifications/whatsapp';
import { generateSignatureToken } from '../../lib/token';
import { AppError } from '../../utils/AppError';
import {
  ListSignaturesQueryInput,
  SendSignatureInput,
  SignContractInput,
} from './signatures.schema';

type SignerInput = { name: string; email?: string; phone?: string };

function buildLink(token: string): string {
  return `${env.FRONTEND_URL}/sign/${token}`;
}

function nextExpiry(): Date {
  return new Date(Date.now() + env.SIGNATURE_TOKEN_TTL_HOURS * 3600 * 1000);
}

async function dispatch(
  channel: SignatureChannel,
  signer: SignerInput,
  link: string,
): Promise<NotificationResult[]> {
  const message = `Olá ${signer.name}, você tem um contrato para assinar.`;
  const results: NotificationResult[] = [];

  if (channel === SignatureChannel.EMAIL || channel === SignatureChannel.AMBOS) {
    results.push(await sendEmail({ to: signer.email ?? '', subject: 'Assinatura de contrato', message, link }));
  }
  if (channel === SignatureChannel.WHATSAPP || channel === SignatureChannel.AMBOS) {
    results.push(await sendWhatsApp({ to: signer.phone ?? '', message, link }));
  }

  return results;
}

function assertContact(channel: SignatureChannel, signer: SignerInput) {
  if (channel === SignatureChannel.EMAIL && !signer.email) {
    throw new AppError(400, `Signatário ${signer.name} sem e-mail para envio`);
  }
  if (channel === SignatureChannel.WHATSAPP && !signer.phone) {
    throw new AppError(400, `Signatário ${signer.name} sem telefone para envio`);
  }
  if (channel === SignatureChannel.AMBOS && !signer.email && !signer.phone) {
    throw new AppError(400, `Signatário ${signer.name} sem e-mail e sem telefone`);
  }
}

export async function sendForSignature(
  companyId: string,
  actorId: string,
  contractId: string,
  channel: SignatureChannel,
  input: SendSignatureInput,
) {
  const contract = await prisma.contract.findFirst({ where: { id: contractId, companyId } });
  if (!contract) throw new AppError(404, 'Contrato não encontrado');
  if (contract.status === ContractStatus.ENCERRADO) {
    throw new AppError(409, 'Contrato encerrado não pode ser enviado para assinatura');
  }

  const signers: SignerInput[] = input.signers ?? [
    {
      name: contract.counterpartyName,
      email: contract.counterpartyEmail ?? undefined,
      phone: contract.counterpartyPhone ?? undefined,
    },
  ];

  const created = [];

  for (const signer of signers) {
    assertContact(channel, signer);

    const token = generateSignatureToken();
    const link = buildLink(token);
    const results = await dispatch(channel, signer, link);

    const request = await prisma.signatureRequest.create({
      data: {
        companyId,
        contractId,
        signerName: signer.name,
        signerEmail: signer.email,
        signerPhone: signer.phone,
        channel,
        status: SignatureStatus.AGUARDANDO,
        token,
        expiresAt: nextExpiry(),
        sentAt: new Date(),
        attemptsCount: results.length,
        attempts: results as unknown as Prisma.InputJsonValue,
      },
    });

    await recordAudit({
      companyId,
      userId: actorId,
      action: 'signature.sent',
      entityType: 'signature_request',
      entityId: request.id,
      payload: {
        channel,
        destino: { email: signer.email ?? null, phone: signer.phone ?? null },
        results,
      } as Prisma.InputJsonValue,
    });

    created.push({
      id: request.id,
      signerName: request.signerName,
      channel: request.channel,
      status: request.status,
      link,
      expiresAt: request.expiresAt,
      attempts: results,
    });
  }

  if (
    contract.status === ContractStatus.RASCUNHO ||
    contract.status === ContractStatus.AGUARDANDO_ASSINATURA
  ) {
    await prisma.contract.update({
      where: { id: contract.id },
      data: { status: ContractStatus.AGUARDANDO_ASSINATURA },
    });
  }

  return { contractId, channel, requests: created };
}

export async function resend(companyId: string, actorId: string, id: string) {
  const request = await prisma.signatureRequest.findFirst({ where: { id, companyId } });
  if (!request) throw new AppError(404, 'Solicitação de assinatura não encontrada');
  if (request.status === SignatureStatus.ASSINADO) {
    throw new AppError(409, 'Solicitação já assinada');
  }

  const token = generateSignatureToken();
  const link = buildLink(token);
  const signer: SignerInput = {
    name: request.signerName,
    email: request.signerEmail ?? undefined,
    phone: request.signerPhone ?? undefined,
  };
  const results = await dispatch(request.channel, signer, link);
  const previous = Array.isArray(request.attempts) ? (request.attempts as unknown[]) : [];

  const updated = await prisma.signatureRequest.update({
    where: { id: request.id },
    data: {
      token,
      status: SignatureStatus.AGUARDANDO,
      expiresAt: nextExpiry(),
      sentAt: new Date(),
      attemptsCount: request.attemptsCount + results.length,
      attempts: [...previous, ...results] as unknown as Prisma.InputJsonValue,
    },
  });

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'signature.resent',
    entityType: 'signature_request',
    entityId: id,
    payload: { results } as Prisma.InputJsonValue,
  });

  return { id: updated.id, status: updated.status, link, expiresAt: updated.expiresAt };
}

export function listSignatures(companyId: string, filters: ListSignaturesQueryInput) {
  return prisma.signatureRequest.findMany({
    where: {
      companyId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.contractId ? { contractId: filters.contractId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: { contract: { select: { id: true, title: true, counterpartyName: true } } },
  });
}

export async function listByContract(companyId: string, contractId: string) {
  const contract = await prisma.contract.findFirst({
    where: { id: contractId, companyId },
    select: { id: true },
  });
  if (!contract) throw new AppError(404, 'Contrato não encontrado');

  return prisma.signatureRequest.findMany({
    where: { companyId, contractId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getRequest(companyId: string, id: string) {
  const request = await prisma.signatureRequest.findFirst({ where: { id, companyId } });
  if (!request) throw new AppError(404, 'Solicitação de assinatura não encontrada');
  return request;
}

export async function expireOverdue(companyId: string, actorId: string) {
  const result = await prisma.signatureRequest.updateMany({
    where: { companyId, status: SignatureStatus.AGUARDANDO, expiresAt: { lt: new Date() } },
    data: { status: SignatureStatus.EXPIRADO },
  });

  if (result.count > 0) {
    await recordAudit({
      companyId,
      userId: actorId,
      action: 'signature.expired.batch',
      entityType: 'signature_request',
      payload: { count: result.count },
    });
  }

  return { expired: result.count };
}

export async function getPublicByToken(token: string) {
  const request = await prisma.signatureRequest.findUnique({
    where: { token },
    include: {
      contract: {
        select: {
          title: true,
          type: true,
          counterpartyName: true,
          value: true,
          valueType: true,
          startDate: true,
          endDate: true,
        },
      },
    },
  });
  if (!request) throw new AppError(404, 'Solicitação de assinatura não encontrada');

  let status = request.status;
  if (status === SignatureStatus.AGUARDANDO && request.expiresAt && request.expiresAt < new Date()) {
    await prisma.signatureRequest.update({
      where: { id: request.id },
      data: { status: SignatureStatus.EXPIRADO },
    });
    await recordAudit({
      companyId: request.companyId,
      action: 'signature.expired',
      entityType: 'signature_request',
      entityId: request.id,
    });
    status = SignatureStatus.EXPIRADO;
  }

  if (!request.viewedAt) {
    await prisma.signatureRequest.update({
      where: { id: request.id },
      data: { viewedAt: new Date() },
    });
  }

  return {
    signer: { name: request.signerName },
    channel: request.channel,
    status,
    expiresAt: request.expiresAt,
    contract: request.contract,
  };
}

export async function signByToken(token: string, input: SignContractInput) {
  const request = await prisma.signatureRequest.findUnique({ where: { token } });
  if (!request) throw new AppError(404, 'Solicitação de assinatura não encontrada');
  if (request.status === SignatureStatus.ASSINADO) {
    throw new AppError(409, 'Contrato já assinado');
  }
  if (
    request.status === SignatureStatus.EXPIRADO ||
    (request.expiresAt && request.expiresAt < new Date())
  ) {
    if (request.status !== SignatureStatus.EXPIRADO) {
      await prisma.signatureRequest.update({
        where: { id: request.id },
        data: { status: SignatureStatus.EXPIRADO },
      });
      await recordAudit({
        companyId: request.companyId,
        action: 'signature.expired',
        entityType: 'signature_request',
        entityId: request.id,
      });
    }
    throw new AppError(410, 'Link de assinatura expirado');
  }

  const now = new Date();
  const previous = Array.isArray(request.attempts) ? (request.attempts as unknown[]) : [];
  const signerName = input.signerName ?? request.signerName;

  const claim = await prisma.signatureRequest.updateMany({
    where: { id: request.id, status: SignatureStatus.AGUARDANDO },
    data: {
      status: SignatureStatus.ASSINADO,
      signedAt: now,
      attempts: [
        ...previous,
        { type: 'signed', at: now.toISOString(), signerName },
      ] as unknown as Prisma.InputJsonValue,
    },
  });
  if (claim.count !== 1) throw new AppError(409, 'Contrato já assinado');

  await recordAudit({
    companyId: request.companyId,
    action: 'signature.signed',
    entityType: 'signature_request',
    entityId: request.id,
    payload: { signerName },
  });

  const remaining = await prisma.signatureRequest.count({
    where: { contractId: request.contractId, status: { not: SignatureStatus.ASSINADO } },
  });

  let contractSigned = false;
  if (remaining === 0) {
    const completion = await prisma.contract.updateMany({
      where: { id: request.contractId, status: { not: ContractStatus.ASSINADO } },
      data: { status: ContractStatus.ASSINADO, signedAt: now },
    });
    if (completion.count === 1) {
      const contract = await prisma.contract.findUnique({
        where: { id: request.contractId },
        select: { companyId: true, title: true },
      });
      if (contract) {
        await emitContractSigned({
          companyId: contract.companyId,
          contractId: request.contractId,
          title: contract.title,
        });
      }
      contractSigned = true;
    }
  }

  return { status: SignatureStatus.ASSINADO, contractSigned };
}
