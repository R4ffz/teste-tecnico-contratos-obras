import { api } from '../lib/api';

export type TemplateField = {
  id: string;
  key: string;
  label: string;
  type: string;
  required: boolean;
  order: number;
  options: unknown;
};

export type TemplateListItem = {
  id: string;
  name: string;
  type: string;
  description: string | null;
  active: boolean;
  _count: { fields: number; contracts: number };
};

export type TemplateDetail = {
  id: string;
  name: string;
  type: string;
  description: string | null;
  body: string | null;
  active: boolean;
  fields: TemplateField[];
};

export async function listTemplates(): Promise<TemplateListItem[]> {
  const { data } = await api.get<{ templates: TemplateListItem[] }>('/templates');
  return data.templates;
}

export async function getTemplate(id: string): Promise<TemplateDetail> {
  const { data } = await api.get<{ template: TemplateDetail }>(`/templates/${id}`);
  return data.template;
}
