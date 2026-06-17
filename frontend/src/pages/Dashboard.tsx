import { getMetrics } from '../api/dashboard';
import { RecordHeader } from '../components/RecordHeader';
import { Card, CardHeader, ErrorState, Loading, StatCard, StatusBadge } from '../components/ui';
import { formatCurrency, formatDate } from '../lib/format';
import { useAsync } from '../lib/useAsync';

export function Dashboard() {
  const { data, loading, error, reload } = useAsync(getMetrics, []);

  if (loading) return <Loading />;
  if (error || !data) return <ErrorState message={error} onRetry={reload} />;

  const { contracts, obras, purchaseOrders, alerts } = data;

  return (
    <div className="space-y-7">
      <RecordHeader eyebrow="Visão geral" title="Dashboard" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Contratos" value={String(contracts.total)} />
        <StatCard label="Vencendo" value={String(contracts.vencendo)} />
        <StatCard label="Valor mensal" value={formatCurrency(contracts.valueMensal)} />
        <StatCard label="Valor total" value={formatCurrency(contracts.valueTotal)} />
        <StatCard label="Obras" value={String(obras.total)} />
        <StatCard label="Orçado" value={formatCurrency(obras.budgetPlanned)} />
        <StatCard
          label="Realizado"
          value={formatCurrency(obras.realized)}
          delta={{ value: `desvio ${formatCurrency(obras.variance)}`, positive: obras.variance >= 0 }}
        />
        <StatCard label="O.C. total" value={formatCurrency(purchaseOrders.grandTotal)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Contratos por status" />
          <div className="flex flex-wrap gap-3 p-5">
            {Object.entries(contracts.byStatus)
              .filter(([, count]) => count > 0)
              .map(([key, count]) => (
                <span key={key} className="inline-flex items-center gap-2">
                  <StatusBadge status={key} />
                  <span className="ui-num text-sm text-ink-600">{count}</span>
                </span>
              ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Alertas" subtitle="Vigência e orçamento" />
          <div className="space-y-5 p-5">
            <div>
              <div className="eyebrow mb-2">Contratos vencendo</div>
              {alerts.contractsExpiring.length === 0 ? (
                <p className="text-sm text-ink-400">Nenhum contrato vencendo no período.</p>
              ) : (
                <ul className="space-y-1.5">
                  {alerts.contractsExpiring.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate text-ink-800">{item.title}</span>
                      <span className="ui-num shrink-0 text-vencendo">{formatDate(item.endDate)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <div className="eyebrow mb-2">Estouro de orçamento</div>
              {alerts.budgetOverruns.length === 0 ? (
                <p className="text-sm text-ink-400">Nenhuma obra com estouro.</p>
              ) : (
                <ul className="space-y-1.5">
                  {alerts.budgetOverruns.map((item) => (
                    <li key={item.obraId} className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate text-ink-800">{item.name}</span>
                      <span className="ui-num shrink-0 text-vencido">+{formatCurrency(item.overBy)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
