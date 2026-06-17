import { api } from '../lib/api';

export type UploadMeta = {
  id: string;
  filename: string;
  originalName: string | null;
  mimeType: string | null;
  size: number | null;
};

export type ObraStep = {
  id: string;
  phase: string;
  title: string;
  description: string | null;
  status: string;
  order: number;
  dueDate: string | null;
  completedAt: string | null;
};

export type ObraVistoria = {
  id: string;
  tipo: string;
  description: string;
  checklist: { item: string; ok: boolean; note?: string }[] | null;
  responsible: string | null;
  conclusion: string | null;
  inspectedAt: string;
  compareToId: string | null;
  uploads: UploadMeta[];
};

export type ObraCusto = {
  id: string;
  categoria: string;
  description: string;
  amount: string;
  date: string;
  supplierName: string | null;
};

export type ObraMaintenance = {
  id: string;
  title: string;
  description: string | null;
  performedAt: string;
  responsible: string | null;
  uploads: UploadMeta[];
};

export type ObraSummary = {
  physical: { total: number; done: number; inProgress: number; pending: number; percent: number; byPhase: { phase: string; total: number; done: number; percent: number }[] };
  financial: { planned: number; realized: number; variance: number; percentConsumed: number | null; overBudget: boolean };
  costSummary: { total: number; byCategory: Record<string, number> };
  nextMilestones: { title: string; phase: string; dueDate: string | null; daysUntil: number }[];
};

export type ObraListItem = {
  id: string;
  name: string;
  status: string;
  budgetPlanned: string | null;
  startDate: string | null;
  endDate: string | null;
  contractId: string | null;
  contract: { id: string; title: string } | null;
  _count: { steps: number; custos: number; vistorias: number; maintenances: number };
};

export type ObraDetail = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  address: string | null;
  cnpjPagador: string | null;
  budgetPlanned: string | null;
  startDate: string | null;
  endDate: string | null;
  contract: { id: string; title: string; type: string; status: string } | null;
  steps: ObraStep[];
  vistorias: ObraVistoria[];
  custos: ObraCusto[];
  maintenances: ObraMaintenance[];
  purchaseOrders: { id: string; number: string; status: string; total: string }[];
  summary: ObraSummary;
};

export async function listObras(params: { status?: string; contractId?: string }): Promise<ObraListItem[]> {
  const { data } = await api.get<{ obras: ObraListItem[] }>('/obras', { params });
  return data.obras;
}

export async function getObra(id: string): Promise<ObraDetail> {
  const { data } = await api.get<{ obra: ObraDetail }>(`/obras/${id}`);
  return data.obra;
}

export async function createObra(payload: {
  name: string;
  contractId?: string;
  budgetPlanned?: number;
  address?: string;
  startDate?: string;
  endDate?: string;
  seedRoteiro?: boolean;
}): Promise<{ id: string }> {
  const { data } = await api.post<{ obra: { id: string } }>('/obras', payload);
  return data.obra;
}

export async function updateObra(id: string, payload: { status?: string; budgetPlanned?: number; name?: string }) {
  const { data } = await api.patch(`/obras/${id}`, payload);
  return data;
}

export async function addStep(obraId: string, payload: { phase: string; title: string; dueDate?: string }) {
  const { data } = await api.post(`/obras/${obraId}/steps`, payload);
  return data;
}

export async function updateStep(obraId: string, stepId: string, payload: { status?: string }) {
  const { data } = await api.patch(`/obras/${obraId}/steps/${stepId}`, payload);
  return data;
}

export async function deleteStep(obraId: string, stepId: string) {
  await api.delete(`/obras/${obraId}/steps/${stepId}`);
}

export async function addVistoria(
  obraId: string,
  payload: {
    tipo: string;
    description: string;
    responsible?: string;
    conclusion?: string;
    inspectedAt?: string;
    compareToId?: string;
    checklist?: { item: string; ok: boolean }[];
  },
): Promise<{ id: string }> {
  const { data } = await api.post<{ vistoria: { id: string } }>(`/obras/${obraId}/vistorias`, payload);
  return data.vistoria;
}

export async function addCusto(
  obraId: string,
  payload: { categoria: string; description: string; amount: number; date: string; supplierName?: string },
) {
  const { data } = await api.post(`/obras/${obraId}/custos`, payload);
  return data;
}

export async function deleteCusto(obraId: string, custoId: string) {
  await api.delete(`/obras/${obraId}/custos/${custoId}`);
}

export async function addMaintenance(
  obraId: string,
  payload: { title: string; description?: string; performedAt: string; responsible?: string },
) {
  const { data } = await api.post(`/obras/${obraId}/maintenances`, payload);
  return data;
}
