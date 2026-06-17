import { cn } from '../../lib/cn';

type Tone = 'vigente' | 'vencendo' | 'vencido';

const BAR: Record<Tone, string> = {
  vigente: 'bg-vigente',
  vencendo: 'bg-vencendo',
  vencido: 'bg-vencido',
};

const TEXT: Record<Tone, string> = {
  vigente: 'text-vigente',
  vencendo: 'text-vencendo',
  vencido: 'text-vencido',
};

export function VigenciaMeter({
  percent,
  days,
  label = 'Vigência',
  alertDays = 30,
}: {
  percent: number;
  days: number;
  label?: string;
  alertDays?: number;
}) {
  const tone: Tone = days < 0 ? 'vencido' : days <= alertDays ? 'vencendo' : 'vigente';
  const fill = Math.max(0, Math.min(100, percent));
  const text = days < 0 ? `vencido há ${Math.abs(days)} d` : `${days} dias restantes`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-ink-500">{label}</span>
        <span className={cn('ui-num font-medium', TEXT[tone])}>{text}</span>
      </div>
      <div
        className="relative h-2 overflow-hidden rounded-full bg-ink-100"
        role="progressbar"
        aria-valuenow={fill}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={cn('h-2 rounded-full', BAR[tone])} style={{ width: `${fill}%` }} />
      </div>
    </div>
  );
}
