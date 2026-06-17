import { createReadStream, existsSync } from 'node:fs';
import { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { ListUploadsQueryInput } from './uploads.schema';
import * as service from './uploads.service';

export async function attachController(req: Request, res: Response) {
  if (!req.file) throw new AppError(400, 'Arquivo é obrigatório (campo "file")');
  const upload = await service.createUpload(
    req.companyId!,
    req.user!.id,
    req.body.entityType,
    req.body.entityId,
    req.file,
  );
  res.status(201).json({ upload });
}

export async function listController(req: Request, res: Response) {
  const query = req.query as unknown as ListUploadsQueryInput;
  const uploads = await service.listUploads(req.companyId!, query.entityType, query.entityId);
  res.json({ uploads });
}

export async function downloadController(req: Request, res: Response) {
  const upload = await service.getUploadForDownload(req.companyId!, req.params.id);
  if (!existsSync(upload.path)) throw new AppError(404, 'Arquivo ausente no armazenamento');
  const safeName = (upload.originalName ?? upload.filename).replace(/[^\w.\- ]+/g, '_');
  res.setHeader('Content-Type', upload.mimeType ?? 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  createReadStream(upload.path).pipe(res);
}

export async function deleteController(req: Request, res: Response) {
  await service.deleteUpload(req.companyId!, req.user!.id, req.params.id);
  res.status(204).send();
}
