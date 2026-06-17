import { api } from '../lib/api';

export type SignatureChannel = 'email' | 'whatsapp' | 'both';

export type SignatureRequest = {
  id: string;
  contractId: string;
  signerName: string;
  signerEmail: string | null;
  signerPhone: string | null;
  channel: string;
  status: string;
  attemptsCount: number;
  expiresAt: string | null;
  sentAt: string | null;
  signedAt: string | null;
  createdAt: string;
  contract?: { id: string; title: string; counterpartyName: string };
};

export type PublicSignData = {
  signer: { name: string };
  channel: string;
  status: string;
  expiresAt: string | null;
  contract: {
    title: string;
    type: string;
    counterpartyName: string;
    value: string | null;
    valueType: string;
    startDate: string | null;
    endDate: string | null;
  };
};

export async function listSignatures(params: { status?: string; contractId?: string }) {
  const { data } = await api.get<{ signatureRequests: SignatureRequest[] }>('/signatures', { params });
  return data.signatureRequests;
}

type Signer = { name: string; email?: string; phone?: string };

export async function sendForSignature(contractId: string, channel: SignatureChannel, signers?: Signer[]) {
  const { data } = await api.post(`/signatures/contracts/${contractId}/${channel}`, { signers });
  return data;
}

export async function resendSignature(id: string) {
  const { data } = await api.post(`/signatures/${id}/resend`);
  return data;
}

export async function expireOverdue() {
  const { data } = await api.post('/signatures/expire-overdue');
  return data;
}

export async function getPublicSign(token: string): Promise<PublicSignData> {
  const { data } = await api.get<PublicSignData>(`/public/sign/${token}`);
  return data;
}

export async function submitPublicSign(token: string, signerName?: string) {
  const { data } = await api.post(`/public/sign/${token}`, { signerName });
  return data;
}
