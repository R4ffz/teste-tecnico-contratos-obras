import { cn } from '../../lib/cn';
import { resolveStatus, StatusTone } from '../../lib/status';

const TONE: Record<StatusTone, string> = {
  vigente: 'bg-vigente-tint text-vigente',
  vencendo: 'bg-vencendo-tint text-vencendo',
  vencido: 'bg-vencido-tint text-vencido',
  info: 'bg-info-tint text-info',
  neutral: 'bg-ink-100 text-ink-600',
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const { label, tone } = resolveStatus(status);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        TONE[tone],
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
