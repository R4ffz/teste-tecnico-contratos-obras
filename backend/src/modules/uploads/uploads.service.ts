import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { recordAudit } from '../../lib/audit';
import { AppError } from '../../utils/AppError';
import { UploadEntityType } from './uploads.schema';

const MIME_EXTENSION: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
};

async function assertEntityOwnership(
  companyId: string,
  entityType: UploadEntityType,
  entityId: string,
) {
  let owner: { id: string } | null = null;

  if (entityType === 'contract') {
    owner = await prisma.contract.findFirst({ where: { id: entityId, companyId }, select: { id: true } });
  } else if (entityType === 'obra') {
    owner = await prisma.obra.findFirst({ where: { id: entityId, companyId }, select: { id: true } });
  } else if (entityType === 'obra_vistoria') {
    owner = await prisma.obraVistoria.findFirst({ where: { id: entityId, obra: { companyId } }, select: { id: true } });
  } else if (entityType === 'obra_maintenance') {
    owner = await prisma.obraMaintenance.findFirst({ where: { id: entityId, companyId }, select: { id: true } });
  } else if (entityType === 'purchase_order') {
    owner = await prisma.purchaseOrder.findFirst({ where: { id: entityId, companyId }, select: { id: true } });
  }

  if (!owner) throw new AppError(404, 'Entidade não encontrada para esta empresa');
}

export async function createUpload(
  companyId: string,
  actorId: string,
  entityType: UploadEntityType,
  entityId: string,
  file: Express.Multer.File,
) {
  await assertEntityOwnership(companyId, entityType, entityId);

  const dir = path.join(env.UPLOAD_DIR, companyId);
  if (!existsSync(dir)) await mkdir(dir, { recursive: true });

  const ext = MIME_EXTENSION[file.mimetype] ?? '';
  const filename = `${randomUUID()}${ext}`;
  const storedPath = path.join(dir, filename);
  await writeFile(storedPath, file.buffer);

  try {
    return await prisma.$transaction(async (tx) => {
      const upload = await tx.upload.create({
        data: {
          companyId,
          entityType,
          entityId,
          filename,
          originalName: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          path: storedPath,
          uploadedById: actorId,
        },
      });

      await tx.auditLog.create({
        data: {
          companyId,
          userId: actorId,
          action: 'upload.created',
          entityType: 'upload',
          entityId: upload.id,
          payload: { target: entityType, targetId: entityId, filename, size: file.size },
        },
      });

      return upload;
    });
  } catch (error) {
    await unlink(storedPath).catch(() => undefined);
    throw error;
  }
}

export async function listUploads(
  companyId: string,
  entityType: UploadEntityType,
  entityId: string,
) {
  await assertEntityOwnership(companyId, entityType, entityId);
  return prisma.upload.findMany({
    where: { companyId, entityType, entityId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getUploadForDownload(companyId: string, id: string) {
  const upload = await prisma.upload.findFirst({ where: { id, companyId } });
  if (!upload) throw new AppError(404, 'Arquivo não encontrado');
  return upload;
}

export async function deleteUpload(companyId: string, actorId: string, id: string) {
  const upload = await prisma.upload.findFirst({ where: { id, companyId } });
  if (!upload) throw new AppError(404, 'Arquivo não encontrado');

  await prisma.upload.delete({ where: { id: upload.id } });
  await unlink(upload.path).catch(() => undefined);

  await recordAudit({
    companyId,
    userId: actorId,
    action: 'upload.deleted',
    entityType: 'upload',
    entityId: id,
  });
}
