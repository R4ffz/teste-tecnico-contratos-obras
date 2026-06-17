type Props = { title: string; description?: string };

export function Placeholder({ title, description }: Props) {
  return (
    <section>
      <div className="flex items-center gap-3">
        <span className="h-6 w-1.5 rounded-full bg-signature" />
        <h1 className="text-2xl font-semibold text-ink-900">{title}</h1>
      </div>
      {description ? <p className="mt-2 pl-4 text-ink-500">{description}</p> : null}
      <div className="mt-8 rounded-xl2 border border-ink-200 bg-white/60 px-8 py-14 text-center shadow-card">
        <p className="font-display text-sm font-medium text-ink-500">Em construção</p>
        <p className="mt-1 text-sm text-ink-400">
          Esta tela é implementada nas próximas etapas do roadmap.
        </p>
      </div>
    </section>
  );
}
