import { cn } from '../../lib/cn';

export type LifecycleStep = { label: string; state: 'done' | 'current' | 'todo' };

const STATE: Record<LifecycleStep['state'], string> = {
  done: 'bg-vigente-tint text-vigente',
  current: 'bg-signature-600 text-paper',
  todo: 'bg-ink-100 text-ink-500',
};

export function LifecycleStepper({ steps }: { steps: LifecycleStep[] }) {
  return (
    <ol className="flex flex-wrap items-center gap-2">
      {steps.map((step, index) => (
        <li key={step.label} className="flex items-center gap-2">
          <span className={cn('flex h-6 items-center rounded-full px-3 text-xs font-medium', STATE[step.state])}>
            {step.label}
          </span>
          {index < steps.length - 1 ? <span className="h-px w-4 bg-ink-300" /> : null}
        </li>
      ))}
    </ol>
  );
}
