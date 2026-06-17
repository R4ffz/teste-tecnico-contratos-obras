import { cn } from '../../lib/cn';
import { IconCheck } from './icons';

export type ChecklistStatus = 'done' | 'in_progress' | 'pending';
export type ChecklistItem = { label: string; status?: ChecklistStatus; meta?: string };

const MARK: Record<ChecklistStatus, string> = {
  done: 'border-vigente bg-vigente text-paper',
  in_progress: 'border-vencendo bg-vencendo-tint text-vencendo',
  pending: 'border-ink-300 bg-paper text-transparent',
};

export function Checklist({ items }: { items: ChecklistItem[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, index) => {
        const status = item.status ?? 'pending';
        return (
          <li key={index} className="flex items-center gap-3">
            <span
              className={cn(
                'flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border',
                MARK[status],
              )}
            >
              {status === 'done' ? <IconCheck className="h-3 w-3" /> : null}
            </span>
            <span className={cn('flex-1 text-sm', status === 'done' ? 'text-ink-500' : 'text-ink-800')}>
              {item.label}
            </span>
            {item.meta ? <span className="ui-num text-xs text-ink-400">{item.meta}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}
