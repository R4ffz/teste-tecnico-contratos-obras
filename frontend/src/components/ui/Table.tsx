import { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export function Table({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-ink-200">
      <table className={cn('ui-table', className)}>{children}</table>
    </div>
  );
}
