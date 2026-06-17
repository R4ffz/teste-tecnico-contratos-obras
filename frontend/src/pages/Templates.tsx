import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTemplate, listTemplates } from '../api/templates';
import { RecordHeader } from '../components/RecordHeader';
import { Button, Card, Drawer, EmptyState, ErrorState, Loading } from '../components/ui';
import { useAsync } from '../lib/useAsync';

function TypeChip({ type }: { type: string }) {
  return (
    <span className="rounded-full bg-ink-100 px-2.5 py-0.5 text-xs font-medium text-ink-600">{type}</span>
  );
}

function TemplateDrawer({
  id,
  onClose,
  onUse,
}: {
  id: string | null;
  onClose: () => void;
  onUse: (id: string) => void;
}) {
  const { data } = useAsync(() => (id ? getTemplate(id) : Promise.resolve(null)), [id]);
  return (
    <Drawer
      open={Boolean(id)}
      onClose={onClose}
      title={data?.name ?? 'Template'}
      footer={id ? <Button onClick={() => onUse(id)}>Usar este template</Button> : null}
    >
      {!data ? (
        <Loading />
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-ink-600">{data.description ?? 'Sem descrição.'}</p>
          <div className="eyebrow">Campos parametrizáveis</div>
          <ul className="space-y-1.5">
            {data.fields.map((field) => (
              <li
                key={field.id}
                className="flex items-center justify-between rounded-md border border-ink-200 px-3 py-1.5 text-sm"
              >
                <span className="text-ink-800">{field.label}</span>
                <span className="ui-num text-xs text-ink-400">
                  {field.type}
                  {field.required ? ' · obrigatório' : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Drawer>
  );
}

export function Templates() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(listTemplates, []);
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <RecordHeader eyebrow="Contratos & Assinaturas" title="Templates" />

      {loading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <EmptyState title="Nenhum template" description="Cadastre modelos de contrato para agilizar a criação." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((template) => (
            <Card key={template.id} className="flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-base font-semibold">{template.name}</h3>
                <TypeChip type={template.type} />
              </div>
              <p className="flex-1 text-sm text-ink-500">{template.description ?? 'Sem descrição.'}</p>
              <div className="ui-num text-xs text-ink-400">
                {template._count.fields} campos · {template._count.contracts} contratos
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setSelected(template.id)}>
                  Ver campos
                </Button>
                <Button size="sm" onClick={() => navigate(`/contratos/novo?template=${template.id}`)}>
                  Usar
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <TemplateDrawer
        id={selected}
        onClose={() => setSelected(null)}
        onUse={(id) => navigate(`/contratos/novo?template=${id}`)}
      />
    </div>
  );
}
