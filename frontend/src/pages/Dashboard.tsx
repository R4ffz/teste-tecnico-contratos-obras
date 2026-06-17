import { ReactNode } from 'react';
import { getMetrics } from '../api/dashboard';
import { BudgetBar, ErrorState, Loading } from '../components/ui';
import { cn } from '../lib/cn';
import { formatCurrency, formatDate } from '../lib/format';
import { resolveStatus, StatusTone } from '../lib/status';
import { useAsync } from '../lib/useAsync';

const TONE_FILL: Record<StatusTone, string> = {
  vigente: 'bg-vigente',
  vencendo: 'bg-vencendo',
  vencido: 'bg-vencido',
  info: 'bg-info',
  neutral: 'bg-ink-300',
};

function Leader() {
  return <span className="h-3 min-w-0 flex-1 border-b border-dotted border-ink-300" aria-hidden="true" />;
}

function LedgerLine({
  label,
  value,
  tone,
  strong,
}: {
  label: string;
  value: string;
  tone?: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-baseline gap-2">
      <span className={cn('shrink-0 py-1.5 text-sm', strong ? 'font-medium text-ink-800' : 'text-ink-600')}>
        {label}
      </span>
      <Leader />
      <span
        className={cn(
          'ui-num shrink-0 py-1.5 text-right',
          strong ? 'text-base font-semibold' : 'text-sm',
          tone ?? 'text-ink-900',
        )}
      >
        {value}
      </span>
    </div>
  );
}

function Ledger({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section>
      <div className="flex items-baseline justify-between border-b-2 border-ink-900 pb-1.5">
        <h2 className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-ink-900">{title}</h2>
        {note ? <span className="eyebrow text-ink-400">{note}</span> : null}
      </div>
      <div className="pt-1.5">{children}</div>
    </section>
  );
}

export function Dashboard() {
  const { data, loading, error, reload } = useAsync(getMetrics, []);

  if (loading) return <Loading />;
  if (error || !data) return <ErrorState message={error} onRetry={reload} />;

  const { contracts, obras, purchaseOrders, alerts, generatedAt } = data;

  const statusSegments = Object.entries(contracts.byStatus)
    .filter(([, count]) => count > 0)
    .map(([key, count]) => {
      const { label, tone } = resolveStatus(key);
      return { key, label, tone, count, pct: contracts.total > 0 ? (count / contracts.total) * 100 : 0 };
    });

  return (
    <div className="space-y-9">
      <header>
        <div className="flex flex-wrap items-end justify-between gap-3 border-b-[3px] border-ink-900 pb-3">
          <div>
            <div className="eyebrow text-signature-600">Posição consolidada</div>
            <h1 className="mt-1 font-display text-[28px] font-semibold leading-none tracking-tight">
              Painel de controle
            </h1>
          </div>
          <div className="text-right leading-tight">
            <div className="eyebrow text-ink-400">apurado em</div>
            <div className="ui-num mt-0.5 text-sm text-ink-800">{formatDate(generatedAt)}</div>
          </div>
        </div>
        <div className="mt-1 border-b border-ink-300" aria-hidden="true" />
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.25fr]">
        <div className="flex flex-col justify-between rounded-lg bg-ink-900 p-6 text-paper">
          <div className="flex items-center justify-between">
            <span className="eyebrow text-signature-300">Valor em carteira</span>
            <span className="ui-num text-xs text-ink-300">{contracts.total} contratos</span>
          </div>
          <div className="ui-num mt-6 text-[40px] font-semibold leading-none tracking-tight">
            {formatCurrency(contracts.valueTotal)}
          </div>
          <div className="ui-num mt-4 border-t border-ink-700 pt-3 text-sm text-ink-300">
            receita mensal <span className="text-paper">{formatCurrency(contracts.valueMensal)}</span>
          </div>
        </div>

        <Ledger title="Contratos por situação" note={`${contracts.total} no total`}>
          {statusSegments.length === 0 ? (
            <p className="py-4 text-sm text-ink-400">Sem contratos registrados.</p>
          ) : (
            <>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-ink-100">
                {statusSegments.map((segment) => (
                  <div
                    key={segment.key}
                    className={cn('h-full', TONE_FILL[segment.tone])}
                    style={{ width: `${segment.pct}%` }}
                    title={`${segment.label}: ${segment.count}`}
                  />
                ))}
              </div>
              <ul className="mt-4 space-y-1">
                {statusSegments.map((segment) => (
                  <li key={segment.key} className="flex items-baseline gap-2 text-sm">
                    <span className={cn('h-2 w-2 shrink-0 translate-y-[-1px] rounded-full', TONE_FILL[segment.tone])} />
                    <span className="shrink-0 text-ink-700">{segment.label}</span>
                    <Leader />
                    <span className="ui-num shrink-0 text-ink-900">{segment.count}</span>
                    <span className="ui-num w-10 shrink-0 text-right text-xs text-ink-400">
                      {segment.pct.toFixed(0)}%
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Ledger>
      </div>

      <div className="grid gap-x-12 gap-y-9 lg:grid-cols-2">
        <Ledger title="Contratos" note="carteira">
          <LedgerLine label="Em carteira" value={String(contracts.total)} />
          <LedgerLine
            label="Vencendo em 30 dias"
            value={String(contracts.vencendo)}
            tone={contracts.vencendo > 0 ? 'text-vencendo' : undefined}
          />
          <LedgerLine label="Valor total" value={formatCurrency(contracts.valueTotal)} strong />
          <LedgerLine label="Receita mensal" value={formatCurrency(contracts.valueMensal)} />
        </Ledger>

        <Ledger title="Obras & Suprimentos" note="execução">
          <LedgerLine label="Obras ativas" value={String(obras.total)} />
          <LedgerLine label="Orçado" value={formatCurrency(obras.budgetPlanned)} />
          <LedgerLine label="Realizado" value={formatCurrency(obras.realized)} strong />
          <LedgerLine
            label="Desvio"
            value={`${obras.variance >= 0 ? '+' : ''}${formatCurrency(obras.variance)}`}
            tone={obras.variance >= 0 ? 'text-vigente' : 'text-vencido'}
          />
          <LedgerLine
            label="Ordens de compra"
            value={`${purchaseOrders.total} · ${formatCurrency(purchaseOrders.grandTotal)}`}
          />
          <div className="pt-4">
            <BudgetBar planned={obras.budgetPlanned} realized={obras.realized} />
          </div>
        </Ledger>
      </div>

      <Ledger title="Pauta de avisos" note="vigência & orçamento">
        <div className="grid gap-x-12 gap-y-6 pt-1 md:grid-cols-2">
          <div>
            <div className="eyebrow mb-1 text-ink-500">Contratos vencendo</div>
            {alerts.contractsExpiring.length === 0 ? (
              <p className="py-2 text-sm text-ink-400">Nenhum no período.</p>
            ) : (
              <ul>
                {alerts.contractsExpiring.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-baseline gap-2 border-b border-ink-100 py-2 last:border-0"
                  >
                    <span className="truncate text-sm text-ink-800">{item.title}</span>
                    <Leader />
                    <span className="ui-num shrink-0 text-sm text-vencendo">{formatDate(item.endDate)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <div className="eyebrow mb-1 text-ink-500">Estouro de orçamento</div>
            {alerts.budgetOverruns.length === 0 ? (
              <p className="py-2 text-sm text-ink-400">Nenhuma obra com estouro.</p>
            ) : (
              <ul>
                {alerts.budgetOverruns.map((item) => (
                  <li
                    key={item.obraId}
                    className="flex items-baseline gap-2 border-b border-ink-100 py-2 last:border-0"
                  >
                    <span className="truncate text-sm text-ink-800">{item.name}</span>
                    <Leader />
                    <span className="ui-num shrink-0 text-sm text-vencido">+{formatCurrency(item.overBy)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Ledger>
    </div>
  );
}
