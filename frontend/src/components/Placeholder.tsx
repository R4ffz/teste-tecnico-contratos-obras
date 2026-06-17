import { EmptyState } from './ui';
import { RecordHeader } from './RecordHeader';

export function Placeholder({ title, description }: { title: string; description?: string }) {
  return (
    <div className="space-y-6">
      <RecordHeader eyebrow="Módulo" title={title} />
      <EmptyState
        title="Tela em construção"
        description={description ?? 'Será implementada nas próximas etapas do roadmap.'}
      />
    </div>
  );
}
