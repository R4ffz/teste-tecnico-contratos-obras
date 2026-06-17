import { useState } from 'react';
import { addVistoria, ObraDetail, ObraVistoria } from '../../api/obras';
import { downloadUpload, uploadFile } from '../../api/uploads';
import { apiError, formatDate } from '../../lib/format';
import { Button, Card, Input, Modal, Select, Textarea, Upload } from '../ui';

function VistoriaCard({ vistoria }: { vistoria: ObraVistoria }) {
  return (
    <Card className="space-y-2 p-5">
      <div className="flex items-center justify-between">
        <span className="eyebrow">{vistoria.tipo === 'INICIAL' ? 'Vistoria inicial' : 'Vistoria final'}</span>
        <span className="ui-num text-xs text-ink-400">{formatDate(vistoria.inspectedAt)}</span>
      </div>
      <p className="text-sm text-ink-800">{vistoria.description}</p>
      {vistoria.responsible ? <p className="text-xs text-ink-500">Responsável: {vistoria.responsible}</p> : null}
      {vistoria.conclusion ? <p className="text-sm text-ink-700">Conclusão: {vistoria.conclusion}</p> : null}
      {vistoria.uploads.length > 0 ? (
        <div className="space-y-1">
          {vistoria.uploads.map((file) => (
            <button
              key={file.id}
              type="button"
              onClick={() => downloadUpload(file.id, file.originalName ?? file.filename)}
              className="block w-full truncate rounded-md border border-ink-200 bg-paper px-3 py-1.5 text-left text-sm hover:border-signature-300"
            >
              {file.originalName ?? file.filename}
            </button>
          ))}
        </div>
      ) : (
        <p className="text-xs text-ink-400">Sem fotos anexadas.</p>
      )}
    </Card>
  );
}

const emptyForm = { tipo: 'INICIAL', description: '', responsible: '', conclusion: '', inspectedAt: '' };

export function VistoriasTab({ obra, onChange }: { obra: ObraDetail; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const inicial = obra.vistorias.find((vistoria) => vistoria.tipo === 'INICIAL');

  async function add() {
    setBusy(true);
    setError(undefined);
    try {
      const vistoria = await addVistoria(obra.id, {
        tipo: form.tipo,
        description: form.description,
        responsible: form.responsible || undefined,
        conclusion: form.conclusion || undefined,
        inspectedAt: form.inspectedAt || undefined,
        compareToId: form.tipo === 'FINAL' && inicial ? inicial.id : undefined,
      });
      for (const file of files) {
        await uploadFile('obra_vistoria', vistoria.id, file);
      }
      setOpen(false);
      setForm(emptyForm);
      setFiles([]);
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
          Nova vistoria
        </Button>
      </div>

      {obra.vistorias.length === 0 ? (
        <p className="text-sm text-ink-500">Nenhuma vistoria registrada.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {obra.vistorias.map((vistoria) => (
            <VistoriaCard key={vistoria.id} vistoria={vistoria} />
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Registrar vistoria"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={busy || form.description.trim().length < 2} onClick={add}>
              Registrar
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Tipo" value={form.tipo} onChange={(e) => setForm((f) => ({ ...f, tipo: e.target.value }))}>
            <option value="INICIAL">Inicial</option>
            <option value="FINAL">Final (comparativo)</option>
          </Select>
          <Textarea
            label="Descrição do estado"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Responsável" value={form.responsible} onChange={(e) => setForm((f) => ({ ...f, responsible: e.target.value }))} />
            <Input label="Data" type="date" value={form.inspectedAt} onChange={(e) => setForm((f) => ({ ...f, inspectedAt: e.target.value }))} />
          </div>
          {form.tipo === 'FINAL' ? (
            <Textarea label="Conclusão" value={form.conclusion} onChange={(e) => setForm((f) => ({ ...f, conclusion: e.target.value }))} />
          ) : null}
          <Upload
            label="Fotos da vistoria"
            files={files.map((file) => ({ name: file.name, size: file.size }))}
            onFiles={(list) => setFiles((current) => [...current, ...Array.from(list)])}
            onRemove={(_, index) => setFiles((current) => current.filter((_, position) => position !== index))}
          />
          {error ? <p className="text-sm text-vencido">{error}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
