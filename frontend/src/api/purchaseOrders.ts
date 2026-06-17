import { api } from '../lib/api';

export type PurchaseOrderItem = {
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  total: number;
};

export type PurchaseOrder = {
  id: string;
  number: string;
  cnpjPagador: string;
  supplierName: string | null;
  items: PurchaseOrderItem[];
  total: string;
  status: string;
  issuedAt: string | null;
  createdAt: string;
  obraId: string;
  obra?: { id: string; name: string };
};

export async function listPurchaseOrders(params: { obraId?: string; status?: string }): Promise<PurchaseOrder[]> {
  const { data } = await api.get<{ purchaseOrders: PurchaseOrder[] }>('/purchase-orders', { params });
  return data.purchaseOrders;
}

export async function createPurchaseOrder(payload: {
  obraId: string;
  cnpjPagador?: string;
  supplierName?: string;
  items: { description: string; quantity: number; unit?: string; unitPrice: number }[];
}): Promise<{ id: string }> {
  const { data } = await api.post<{ purchaseOrder: { id: string } }>('/purchase-orders', payload);
  return data.purchaseOrder;
}

export async function emitPurchaseOrder(id: string) {
  const { data } = await api.post(`/purchase-orders/${id}/emit`);
  return data;
}

export async function changePurchaseOrderStatus(id: string, status: string) {
  const { data } = await api.post(`/purchase-orders/${id}/status`, { status });
  return data;
}

export async function deletePurchaseOrder(id: string) {
  await api.delete(`/purchase-orders/${id}`);
}
