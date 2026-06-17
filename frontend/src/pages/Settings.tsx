import { useEffect, useState } from 'react';
import { getSettings, updateSettings } from '../api/settings';
import { RecordHeader } from '../components/RecordHeader';
import { Button, Card, ErrorState, Input, Loading, Textarea } from '../components/ui';
import { apiError } from '../lib/format';
import { useAsync } from '../lib/useAsync';

function RefList({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <div className="eyebrow mb-2">{label}</div>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <span key={item} className="rounded-full bg-ink-100 px-2.5 py-0.5 text-xs text-ink-600">
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Settings() {
  const { data, loading, error, reload } = useAsync(getSettings, []);
  const [alertDays, setAlertDays] = useState('');
  const [validity, setValidity] = useState('');
  const [cnpjs, setCnpjs] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) {
      setAlertDays(String(data.params.contractExpiryAlertDays));
      setValidity(String(data.params.signatureValidityHours));
      setCnpjs(data.params.payerCnpjs.join('\n'));
    }
  }, [data]);

  async function save() {
    setSaving(true);
    setSaveError(undefined);
    setSaved(false);
    try {
      await updateSettings({
        contractExpiryAlertDays: Number(alertDays),
        signatureValidityHours: Number(validity),
        payerCnpjs: cnpjs
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
      });
      setSaved(true);
      reload();
    } catch (err) {
      setSaveError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading />;
  if (error || !data) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <RecordHeader
        eyebrow="Obras & Configurações"
        title="Parametrização"
        actions={
          <Button disabled={saving} onClick={save}>
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-500">Parâmetros</h3>
          <Input
            label="Prazo de alerta de vencimento (dias)"
            type="number"
            value={alertDays}
            onChange={(event) => setAlertDays(event.target.value)}
          />
          <Input
            label="Validade padrão de assinatura (horas)"
            type="number"
            value={validity}
            onChange={(event) => setValidity(event.target.value)}
          />
          <Textarea
            label="CNPJs pagadores (um por linha)"
            value={cnpjs}
            onChange={(event) => setCnpjs(event.target.value)}
          />
          {saveError ? (
            <p className="text-sm text-vencido">{saveError}</p>
          ) : saved ? (
            <p className="text-sm text-vigente">Parametrização salva.</p>
          ) : null}
        </Card>

        <Card className="space-y-4 p-5">
          <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink-500">Referência</h3>
          <RefList label="Tipos de contrato" items={data.reference.contractTypes} />
          <RefList label="Categorias de custo" items={data.reference.costCategories} />
          <RefList label="Status de obra" items={data.reference.obraStatuses} />
          <RefList label="Status de O.C." items={data.reference.purchaseOrderStatuses} />
        </Card>
      </div>
    </div>
  );
}
