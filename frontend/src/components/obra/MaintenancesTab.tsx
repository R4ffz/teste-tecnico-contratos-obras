import { useState } from 'react';
import { addMaintenance, ObraDetail } from '../../api/obras';
import { apiError, formatDate } from '../../lib/format';
import { Button, Input, Modal, Textarea, Timeline } from '../ui';

const emptyForm = { title: '', description: '', performedAt: '', responsible: '' };

export function MaintenancesTab({ obra, onChange }: { obra: ObraDetail; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function add() {
    setBusy(true);
    setError(undefined);
    try {
      await addMaintenance(obra.id, {
        title: form.title,
        description: form.description || undefined,
        performedAt: form.performedAt,
        responsible: form.responsible || undefined,
      });
      setOpen(false);
      setForm(emptyForm);
      onChange();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setOpen(true)}>
          Registrar manutenção
        </Button>
      </div>

      {obra.maintenances.length === 0 ? (
        <p className="text-sm text-ink-500">Nenhuma manutenção registrada.</p>
      ) : (
        <Timeline
          items={obra.maintenances.map((item) => ({
            title: item.title,
            meta: formatDate(item.performedAt),
            description: [item.description, item.responsible ? `Responsável: ${item.responsible}` : null]
              .filter(Boolean)
              .join(' · '),
          }))}
        />
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Registrar manutenção"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={busy || !form.title.trim() || !form.performedAt} onClick={add}>
              Registrar
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Título" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          <Textarea label="Descrição" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Data" type="date" value={form.performedAt} onChange={(e) => setForm((f) => ({ ...f, performedAt: e.target.value }))} />
            <Input label="Responsável" value={form.responsible} onChange={(e) => setForm((f) => ({ ...f, responsible: e.target.value }))} />
          </div>
          {error ? <p className="text-sm text-vencido">{error}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
