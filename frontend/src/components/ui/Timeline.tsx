import { ReactNode } from 'react';

export type TimelineItem = { title: string; meta?: string; description?: ReactNode };

export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="relative space-y-5 border-l border-ink-200 pl-5">
      {items.map((item, index) => (
        <li key={index} className="relative">
          <span className="absolute -left-[1.42rem] top-1 h-2.5 w-2.5 rounded-full border-2 border-paper bg-signature-500" />
          <div className="flex items-center justify-between gap-3">
            <p className="font-medium text-ink-800">{item.title}</p>
            {item.meta ? <span className="ui-num text-xs text-ink-400">{item.meta}</span> : null}
          </div>
          {item.description ? <div className="mt-0.5 text-sm text-ink-500">{item.description}</div> : null}
        </li>
      ))}
    </ol>
  );
}
