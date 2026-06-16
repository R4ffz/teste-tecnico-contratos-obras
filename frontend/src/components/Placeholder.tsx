type Props = { title: string; description?: string };

export function Placeholder({ title, description }: Props) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 text-slate-500">
        {description ?? 'Tela em construção — será implementada nas próximas etapas.'}
      </p>
      <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-slate-400">
        Conteúdo desta etapa entra no roadmap (ver docs/PLAN.md).
      </div>
    </div>
  );
}
