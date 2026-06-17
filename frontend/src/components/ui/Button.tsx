import { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-signature-600 text-paper border border-signature-700 hover:bg-signature-700',
  secondary: 'bg-surface text-ink-800 border border-ink-300 hover:bg-ink-50',
  ghost: 'bg-transparent text-ink-700 border border-transparent hover:bg-ink-100',
  danger: 'bg-vencido text-paper border border-vencido hover:opacity-90',
};

const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
};

export function Button({ variant = 'primary', size = 'md', className, type = 'button', ...props }: Props) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
