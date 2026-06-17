import { useState } from 'react';
import { downloadReportCsv, fetchReport, ReportResource } from '../api/reports';
import { RecordHeader } from '../components/RecordHeader';
import { Button, Card, EmptyState, ErrorState, FilterBar, Input, Loading, Table } from '../components/ui';
import { cn } from '../lib/cn';
import { useAsync } from '../lib/useAsync';

const RESOURCES: [ReportResource, string][] = [
  ['contracts', 'Contratos'],
  ['obras', 'Obras'],
  ['custos', 'Custos'],
  ['purchase-orders', 'Ordens de compra'],
];

export function Reports() {
  const [resource, setResource] = useState<ReportResource>('contracts');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [applied, setApplied] = useState<{ from?: string; to?: string }>({});

  const { data, loading, error, reload } = useAsync(
    () => fetchReport(resource, { from: applied.from, to: applied.to }),
    [resource, applied.from, applied.to],
  );

  const columns = data && data.items.length > 0 ? Object.keys(data.items[0]) : [];

  return (
    <div className="space-y-6">
      <RecordHeader eyebrow="Obras & Configurações" title="Relatórios" />

      <div className="flex flex-wrap gap-1 border-b border-ink-200">
        {RESOURCES.map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setResource(value)}
            className={cn(
              'border-b-2 px-3 py-2 text-sm font-medium transition',
              resource === value ? 'border-signature-500 text-ink-900' : 'border-transparent text-ink-500 hover:text-ink-800',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <FilterBar>
        <Input label="De" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        <Input label="Até" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        <Button variant="secondary" size="sm" onClick={() => setApplied({ from: from || undefined, to: to || undefined })}>
          Consultar
        </Button>
        <Button
          size="sm"
          onClick={() =>
            downloadReportCsv(resource, { from: from || undefined, to: to || undefined }, `relatorio-${resource}`)
          }
        >
          Baixar CSV
        </Button>
      </FilterBar>

      {loading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.items.length === 0 ? (
        <EmptyState title="Sem dados" description="Ajuste o período da consulta." />
      ) : (
        <Card className="p-0">
          <div className="px-5 py-3 text-sm text-ink-500">{data.total} registros</div>
          <Table>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column}>{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.items.map((row, index) => (
                <tr key={index}>
                  {columns.map((column) => (
                    <td key={column}>{String(row[column] ?? '')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
    </div>
  );
}
