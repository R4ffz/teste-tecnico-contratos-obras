import { cn } from '../../lib/cn';

function money(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export function BudgetBar({ planned, realized }: { planned: number; realized: number }) {
  const safePlanned = planned > 0 ? planned : 0;
  const over = safePlanned > 0 && realized > safePlanned;
  const fill = safePlanned > 0 ? Math.min(100, (realized / safePlanned) * 100) : realized > 0 ? 100 : 0;
  const variance = safePlanned - realized;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-ink-500">Orçado × realizado</span>
        <span className={cn('ui-num font-medium', over ? 'text-vencido' : 'text-vigente')}>
          {over ? `estouro ${money(-variance)}` : `saldo ${money(variance)}`}
        </span>
      </div>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-ink-100">
        <div className={cn('h-2.5 rounded-full', over ? 'bg-vencido' : 'bg-vigente')} style={{ width: `${fill}%` }} />
      </div>
      <div className="ui-num flex items-center justify-between text-xs text-ink-500">
        <span>{money(realized)}</span>
        <span>{money(safePlanned)}</span>
      </div>
    </div>
  );
}
