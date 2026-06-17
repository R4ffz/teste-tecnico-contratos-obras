import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getObra } from '../api/obras';
import { CustosTab } from '../components/obra/CustosTab';
import { MaintenancesTab } from '../components/obra/MaintenancesTab';
import { RoteiroTab } from '../components/obra/RoteiroTab';
import { VistoriasTab } from '../components/obra/VistoriasTab';
import { RecordHeader } from '../components/RecordHeader';
import {
  BudgetBar,
  Card,
  CardHeader,
  ErrorState,
  Loading,
  StatusBadge,
  Table,
} from '../components/ui';
import { cn } from '../lib/cn';
import { formatCurrency, formatDate } from '../lib/format';
import { useAsync } from '../lib/useAsync';

const TABS: [string, string][] = [
  ['roteiro', 'Roteiro'],
  ['custos', 'Custos'],
  ['vistorias', 'Vistorias'],
  ['manutencoes', 'Manutenções'],
  ['oc', 'Ordens de compra'],
];

export function ObraDetail() {
  const { id = '' } = useParams();
  const { data: obra, loading, error, reload } = useAsync(() => getObra(id), [id]);
  const [tab, setTab] = useState('roteiro');

  if (loading) return <Loading />;
  if (error || !obra) return <ErrorState message={error} onRetry={reload} />;

  const physical = obra.summary.physical;

  return (
    <div className="space-y-6">
      <RecordHeader
        eyebrow="Central operacional da obra"
        title={obra.name}
        status={<StatusBadge status={obra.status} />}
        meta={[
          { label: 'Contrato', value: obra.contract ? obra.contract.title : '—' },
          { label: 'CNPJ pagador', value: obra.cnpjPagador ?? '—' },
          { label: 'Endereço', value: obra.address ?? '—' },
          { label: 'Prazo', value: `${formatDate(obra.startDate)} → ${formatDate(obra.endDate)}` },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="eyebrow mb-2">Progresso físico</div>
          <div className="flex items-baseline gap-2">
            <span className="ui-num text-2xl font-semibold text-ink-900">{physical.percent}%</span>
            <span className="text-sm text-ink-500">
              {physical.done}/{physical.total} etapas
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-100">
            <div className="h-2 rounded-full bg-signature-500" style={{ width: `${physical.percent}%` }} />
          </div>
        </Card>

        <Card className="p-5">
          <div className="eyebrow mb-2">Progresso financeiro</div>
          <BudgetBar planned={obra.summary.financial.planned} realized={obra.summary.financial.realized} />
        </Card>

        <Card className="p-5">
          <div className="eyebrow mb-2">Próximos marcos</div>
          {obra.summary.nextMilestones.length === 0 ? (
            <p className="text-sm text-ink-400">Sem marcos futuros.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {obra.summary.nextMilestones.map((milestone, index) => (
                <li key={index} className="flex justify-between gap-2">
                  <span className="truncate text-ink-800">{milestone.title}</span>
                  <span className="ui-num shrink-0 text-xs text-ink-400">{milestone.daysUntil}d</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-ink-200">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              'border-b-2 px-3 py-2 text-sm font-medium transition',
              tab === key ? 'border-signature-500 text-ink-900' : 'border-transparent text-ink-500 hover:text-ink-800',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'roteiro' ? (
        <RoteiroTab obra={obra} onChange={reload} />
      ) : tab === 'custos' ? (
        <CustosTab obra={obra} onChange={reload} />
      ) : tab === 'vistorias' ? (
        <VistoriasTab obra={obra} onChange={reload} />
      ) : tab === 'manutencoes' ? (
        <MaintenancesTab obra={obra} onChange={reload} />
      ) : (
        <Card>
          <CardHeader title="Ordens de compra" subtitle="Vinculadas à obra" />
          <div className="p-5">
            {obra.purchaseOrders.length === 0 ? (
              <p className="text-sm text-ink-500">Nenhuma ordem de compra vinculada.</p>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <th>Número</th>
                    <th>Status</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {obra.purchaseOrders.map((po) => (
                    <tr key={po.id}>
                      <td className="ui-num">{po.number}</td>
                      <td>
                        <StatusBadge status={po.status} />
                      </td>
                      <td className="ui-num text-right">{formatCurrency(po.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
            <div className="mt-3">
              <Link to="/ordens-compra" className="text-sm font-medium text-signature-600 hover:underline">
                Gerenciar ordens de compra →
              </Link>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
