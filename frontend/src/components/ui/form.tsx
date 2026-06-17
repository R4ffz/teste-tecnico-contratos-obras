import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, useId } from 'react';
import { cn } from '../../lib/cn';

const control =
  'w-full rounded-md border border-ink-300 bg-surface px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus-visible:border-signature-500 disabled:bg-ink-50';

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label?: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={htmlFor} className="block text-sm font-medium text-ink-700">
          {label}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="text-xs text-vencido">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-400">{hint}</p>
      ) : null}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string; hint?: string };

export function Input({ label, error, hint, id, className, ...props }: InputProps) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Field label={label} htmlFor={fieldId} error={error} hint={hint}>
      <input
        id={fieldId}
        className={cn(control, error && 'border-vencido', className)}
        aria-invalid={Boolean(error)}
        {...props}
      />
    </Field>
  );
}

export function DateField({ label, error, hint, id, className, ...props }: InputProps) {
  return <Input type="date" label={label} error={error} hint={hint} id={id} className={className} {...props} />;
}

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  error?: string;
  hint?: string;
};

export function Textarea({ label, error, hint, id, className, ...props }: TextareaProps) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Field label={label} htmlFor={fieldId} error={error} hint={hint}>
      <textarea
        id={fieldId}
        className={cn(control, 'min-h-[88px] resize-y', error && 'border-vencido', className)}
        aria-invalid={Boolean(error)}
        {...props}
      />
    </Field>
  );
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
};

export function Select({ label, error, hint, id, className, children, ...props }: SelectProps) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Field label={label} htmlFor={fieldId} error={error} hint={hint}>
      <select
        id={fieldId}
        className={cn(control, 'pr-8', error && 'border-vencido', className)}
        aria-invalid={Boolean(error)}
        {...props}
      >
        {children}
      </select>
    </Field>
  );
}
