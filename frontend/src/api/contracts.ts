import { api } from '../lib/api';

export type Vigencia = { days: number; months: number; expired: boolean };

export type ContractRow = {
  id: string;
  title: string;
  counterpartyName: string;
  type: string;
  value: string | null;
  valueType: string;
  startDate: string | null;
  endDate: string | null;
  status: string;
  managerStatus: string;
  vigencia: Vigencia | null;
  origin: string;
  actions: string[];
};

export type ContractList = { total: number; page: number; pageSize: number; items: ContractRow[] };

export type ContractDetail = {
  id: string;
  title: string;
  type: string;
  status: string;
  counterpartyName: string;
  counterpartyDoc: string | null;
  counterpartyEmail: string | null;
  counterpartyPhone: string | null;
  value: string | null;
  valueType: string;
  startDate: string | null;
  endDate: string | null;
  signedAt: string | null;
  terminatedAt: string | null;
  terminationReason: string | null;
  origin: string;
  fieldValues: Record<string, unknown> | null;
  template: { id: string; name: string } | null;
  originalContract: { id: string; title: string; origin: string } | null;
  derivedContracts: { id: string; origin: string; status: string; createdAt: string }[];
  managerStatus: string;
  vigencia: Vigencia | null;
  actions: string[];
};

export type ContractListParams = {
  status?: string;
  type?: string;
  q?: string;
  page?: number;
  pageSize?: number;
};

export type CreateContractPayload = {
  templateId?: string;
  title: string;
  type: string;
  counterpartyName: string;
  counterpartyDoc?: string;
  counterpartyEmail?: string;
  counterpartyPhone?: string;
  value?: number;
  valueType?: string;
  startDate?: string;
  endDate?: string;
  fieldValues?: Record<string, unknown>;
};

export async function listContracts(params: ContractListParams): Promise<ContractList> {
  const { data } = await api.get<ContractList>('/contracts', { params });
  return data;
}

export async function getContract(id: string): Promise<ContractDetail> {
  const { data } = await api.get<{ contract: ContractDetail }>(`/contracts/${id}`);
  return data.contract;
}

export async function createContract(payload: CreateContractPayload): Promise<{ id: string }> {
  const { data } = await api.post<{ contract: { id: string } }>('/contracts', payload);
  return data.contract;
}

export async function listManager(params: { status?: string; type?: string; counterparty?: string; expiringInDays?: number }) {
  const { data } = await api.get<{ total: number; contracts: ContractRow[] }>('/contracts/manager', {
    params,
  });
  return data;
}

export async function renewContract(id: string, body: { months?: number }) {
  const { data } = await api.post(`/contracts/${id}/renew`, body);
  return data;
}

export async function terminateContract(id: string, reason: string) {
  const { data } = await api.post(`/contracts/${id}/terminate`, { reason });
  return data;
}

export async function addendumContract(id: string, body: { title?: string; note?: string }) {
  const { data } = await api.post(`/contracts/${id}/addendum`, body);
  return data;
}
