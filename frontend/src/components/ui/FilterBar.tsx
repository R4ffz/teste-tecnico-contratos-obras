import { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export function FilterBar({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('flex flex-wrap items-end gap-3 rounded-lg border border-ink-200 bg-surface p-3', className)}>
      {children}
    </div>
  );
}
