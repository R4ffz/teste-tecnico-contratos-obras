import { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Carregando"
      className={cn(
        'inline-block h-4 w-4 animate-spin rounded-full border-2 border-ink-300 border-t-signature-500',
        className,
      )}
    />
  );
}

export function Loading({ label = 'Carregando...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-500">
      <Spinner />
      {label}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-ink-300 bg-surface px-8 py-14 text-center">
      <div className="mx-auto mb-3 h-7 w-1.5 rounded-full bg-signature-500/70" />
      <p className="font-display text-base font-semibold text-ink-800">{title}</p>
      {description ? <p className="mx-auto mt-1 max-w-sm text-sm text-ink-500">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = 'Algo deu errado',
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-xl border border-vencido/30 bg-vencido-tint px-8 py-12 text-center">
      <p className="font-display text-base font-semibold text-vencido">{title}</p>
      {message ? <p className="mx-auto mt-1 max-w-sm text-sm text-ink-600">{message}</p> : null}
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 text-sm font-medium text-signature-600 hover:text-signature-700"
        >
          Tentar novamente
        </button>
      ) : null}
    </div>
  );
}
