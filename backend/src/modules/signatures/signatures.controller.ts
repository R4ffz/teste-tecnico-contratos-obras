import { SignatureChannel } from '@prisma/client';
import { Request, Response } from 'express';
import * as service from './signatures.service';
import { ListSignaturesQueryInput } from './signatures.schema';

export async function listAllController(req: Request, res: Response) {
  const signatureRequests = await service.listSignatures(
    req.companyId!,
    req.query as unknown as ListSignaturesQueryInput,
  );
  res.json({ signatureRequests });
}

export async function sendEmailController(req: Request, res: Response) {
  const result = await service.sendForSignature(
    req.companyId!,
    req.user!.id,
    req.params.contractId,
    SignatureChannel.EMAIL,
    req.body,
  );
  res.status(201).json(result);
}

export async function sendWhatsAppController(req: Request, res: Response) {
  const result = await service.sendForSignature(
    req.companyId!,
    req.user!.id,
    req.params.contractId,
    SignatureChannel.WHATSAPP,
    req.body,
  );
  res.status(201).json(result);
}

export async function sendBothController(req: Request, res: Response) {
  const result = await service.sendForSignature(
    req.companyId!,
    req.user!.id,
    req.params.contractId,
    SignatureChannel.AMBOS,
    req.body,
  );
  res.status(201).json(result);
}

export async function listController(req: Request, res: Response) {
  const signatureRequests = await service.listByContract(req.companyId!, req.params.contractId);
  res.json({ signatureRequests });
}

export async function getController(req: Request, res: Response) {
  const signatureRequest = await service.getRequest(req.companyId!, req.params.id);
  res.json({ signatureRequest });
}

export async function resendController(req: Request, res: Response) {
  const result = await service.resend(req.companyId!, req.user!.id, req.params.id);
  res.json(result);
}

export async function expireController(req: Request, res: Response) {
  const result = await service.expireOverdue(req.companyId!, req.user!.id);
  res.json(result);
}
