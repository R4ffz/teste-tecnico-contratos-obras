import { ReactNode } from 'react';

type Meta = { label: string; value: ReactNode };

export function RecordHeader({
  eyebrow,
  title,
  status,
  meta,
  actions,
}: {
  eyebrow?: string;
  title: string;
  status?: ReactNode;
  meta?: Meta[];
  actions?: ReactNode;
}) {
  return (
    <header className="border-b border-ink-200 pb-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold">{title}</h1>
            {status}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      {meta && meta.length > 0 ? (
        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
          {meta.map((item, index) => (
            <div key={index}>
              <dt className="eyebrow">{item.label}</dt>
              <dd className="mt-0.5 text-sm text-ink-800">{item.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </header>
  );
}
