import { api } from '../lib/api';

export type SettingsParams = {
  payerCnpjs: string[];
  contractExpiryAlertDays: number;
  signatureValidityHours: number;
};

export type SettingsResponse = {
  reference: {
    contractTypes: string[];
    contractStatuses: string[];
    costCategories: string[];
    obraStatuses: string[];
    purchaseOrderStatuses: string[];
  };
  params: SettingsParams;
};

export async function getSettings(): Promise<SettingsResponse> {
  const { data } = await api.get<SettingsResponse>('/settings');
  return data;
}

export async function updateSettings(payload: Partial<SettingsParams>): Promise<SettingsParams> {
  const { data } = await api.patch<{ params: SettingsParams }>('/settings', payload);
  return data.params;
}
