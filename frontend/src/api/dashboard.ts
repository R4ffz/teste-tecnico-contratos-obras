import { api } from '../lib/api';

export type DashboardMetrics = {
  generatedAt: string;
  contracts: {
    total: number;
    byStatus: Record<string, number>;
    vencendo: number;
    valueTotal: number;
    valueMensal: number;
  };
  obras: {
    total: number;
    byStatus: Record<string, number>;
    budgetPlanned: number;
    realized: number;
    variance: number;
  };
  purchaseOrders: {
    total: number;
    byStatus: Record<string, number>;
    grandTotal: number;
    byObra: { obraId: string; name: string | null; total: number; count: number }[];
  };
  alerts: {
    contractsExpiring: { id: string; title: string; counterpartyName: string; endDate: string }[];
    budgetOverruns: {
      obraId: string;
      name: string;
      budgetPlanned: number;
      realized: number;
      overBy: number;
    }[];
  };
};

export async function getMetrics(): Promise<DashboardMetrics> {
  const { data } = await api.get<DashboardMetrics>('/dashboard/metrics');
  return data;
}
