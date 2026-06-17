import { api } from '../lib/api';

export type ReportResource = 'contracts' | 'obras' | 'custos' | 'purchase-orders';

export type ReportResult = { total: number; items: Record<string, unknown>[] };

export async function fetchReport(
  resource: ReportResource,
  params: Record<string, string | undefined>,
): Promise<ReportResult> {
  const { data } = await api.get<ReportResult>(`/reports/${resource}`, {
    params: { ...params, format: 'json' },
  });
  return data;
}

export async function downloadReportCsv(
  resource: ReportResource,
  params: Record<string, string | undefined>,
  filename: string,
): Promise<void> {
  const response = await api.get(`/reports/${resource}`, {
    params: { ...params, format: 'csv' },
    responseType: 'blob',
  });
  const url = URL.createObjectURL(response.data as Blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
