import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { createContract } from '../api/contracts';
import { getTemplate } from '../api/templates';
import { RecordHeader } from '../components/RecordHeader';
import { Button, Card, Input, Loading, Select, Textarea } from '../components/ui';
import { apiError, formatCurrency, formatDate } from '../lib/format';
import { useAsync } from '../lib/useAsync';

const TYPES = ['SERVICO', 'TRABALHO', 'OBRA', 'LOCACAO', 'OUTRO'];

const emptyForm = {
  title: '',
  type: 'OUTRO',
  counterpartyName: '',
  counterpartyDoc: '',
  counterpartyEmail: '',
  counterpartyPhone: '',
  value: '',
  valueType: 'TOTAL',
  startDate: '',
  endDate: '',
};

export function NewContract() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const templateId = params.get('template') ?? undefined;

  const { data: template, loading: loadingTemplate } = useAsync(
    () => (templateId ? getTemplate(templateId) : Promise.resolve(null)),
    [templateId],
  );

  const [form, setForm] = useState(emptyForm);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (template) {
      setForm((current) => ({ ...current, type: template.type, title: current.title || template.name }));
    }
  }, [template]);

  function setField(key: keyof typeof emptyForm, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const requiredTemplateMissing = (template?.fields ?? [])
    .filter((field) => field.required && field.type !== 'SIGNATURE')
    .some((field) => !(fieldValues[field.key]?.trim()));
  const invalid = !form.title.trim() || !form.counterpartyName.trim() || requiredTemplateMissing;

  async function submit() {
    setSubmitting(true);
    setError(undefined);
    try {
      const created = await createContract({
        templateId,
        title: form.title,
        type: form.type,
        counterpartyName: form.counterpartyName,
        counterpartyDoc: form.counterpartyDoc || undefined,
        counterpartyEmail: form.counterpartyEmail || undefined,
        counterpartyPhone: form.counterpartyPhone || undefined,
        value: form.value ? Number(form.value) : undefined,
        valueType: form.valueType,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        fieldValues: Object.keys(fieldValues).length > 0 ? fieldValues : undefined,
      });
      navigate(`/contratos/${created.id}`);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingTemplate) return <Loading />;

  const previewBody = template?.body
    ? template.body.replace(/\{\{(\w+)\}\}/g, (_match, key) => fieldValues[key] || `[${key}]`)
    : null;

  return (
    <div className="space-y-6">
      <RecordHeader
        eyebrow={template ? `Template · ${template.name}` : 'Do zero'}
        title="Novo contrato"
        actions={
          <Button disabled={invalid || submitting} onClick={submit}>
            {submitting ? 'Salvando...' : 'Salvar rascunho'}
          </Button>
        }
      />

      {error ? <p className="text-sm text-vencido">{error}</p> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <Card className="space-y-4 p-5">
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-500">
              Dados do contrato
            </h3>
            <Input label="Título" value={form.title} onChange={(e) => setField('title', e.target.value)} />
            <Select label="Tipo" value={form.type} onChange={(e) => setField('type', e.target.value)}>
              {TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
            <Input
              label="Parte relacionada"
              value={form.counterpartyName}
              onChange={(e) => setField('counterpartyName', e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input label="CNPJ/CPF" value={form.counterpartyDoc} onChange={(e) => setField('counterpartyDoc', e.target.value)} />
              <Input label="E-mail" type="email" value={form.counterpartyEmail} onChange={(e) => setField('counterpartyEmail', e.target.value)} />
            </div>
            <Input label="WhatsApp" value={form.counterpartyPhone} onChange={(e) => setField('counterpartyPhone', e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Valor" type="number" value={form.value} onChange={(e) => setField('value', e.target.value)} />
              <Select label="Tipo de valor" value={form.valueType} onChange={(e) => setField('valueType', e.target.value)}>
                <option value="TOTAL">Total</option>
                <option value="MENSAL">Mensal</option>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Início" type="date" value={form.startDate} onChange={(e) => setField('startDate', e.target.value)} />
              <Input label="Encerramento" type="date" value={form.endDate} onChange={(e) => setField('endDate', e.target.value)} />
            </div>
          </Card>

          {template && template.fields.length > 0 ? (
            <Card className="space-y-4 p-5">
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-500">
                Campos do template
              </h3>
              {template.fields.map((field) =>
                field.type === 'SIGNATURE' ? (
                  <div key={field.id} className="rounded-md border border-dashed border-signature-300 bg-signature-50 px-3 py-2 text-sm text-signature-700">
                    {field.label}: capturada no envio para assinatura
                  </div>
                ) : field.type === 'TEXTAREA' ? (
                  <Textarea
                    key={field.id}
                    label={`${field.label}${field.required ? ' *' : ''}`}
                    value={fieldValues[field.key] ?? ''}
                    onChange={(e) => setFieldValues((current) => ({ ...current, [field.key]: e.target.value }))}
                  />
                ) : (
                  <Input
                    key={field.id}
                    label={`${field.label}${field.required ? ' *' : ''}`}
                    type={field.type === 'DATE' ? 'date' : field.type === 'NUMBER' || field.type === 'CURRENCY' ? 'number' : 'text'}
                    value={fieldValues[field.key] ?? ''}
                    onChange={(e) => setFieldValues((current) => ({ ...current, [field.key]: e.target.value }))}
                  />
                ),
              )}
            </Card>
          ) : null}
        </div>

        <Card className="p-0">
          <div className="border-b border-ink-100 px-5 py-3">
            <span className="eyebrow">Pré-visualização do documento</span>
          </div>
          <div className="space-y-4 px-7 py-6 font-serif text-[15px] leading-relaxed text-ink-900">
            <h2 className="font-serif text-xl font-semibold">{form.title || 'Contrato sem título'}</h2>
            <p>
              {form.type} · parte relacionada <strong>{form.counterpartyName || '—'}</strong>
              {form.counterpartyDoc ? ` (${form.counterpartyDoc})` : ''}.
            </p>
            <p>
              Valor: <strong>{formatCurrency(form.value)}</strong> ({form.valueType.toLowerCase()}). Vigência de{' '}
              {formatDate(form.startDate || null)} a {formatDate(form.endDate || null)}.
            </p>
            {previewBody ? <p className="whitespace-pre-line">{previewBody}</p> : null}
            <div className="mt-8 border-t border-dashed border-ink-300 pt-6">
              <p className="text-sm text-ink-500">Assinatura</p>
              <p className="mt-6 border-t border-ink-400 pt-1 text-sm">{form.counterpartyName || '—'}</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
