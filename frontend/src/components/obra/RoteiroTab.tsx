import { useState } from 'react';
import { addStep, deleteStep, ObraDetail, updateStep } from '../../api/obras';
import { formatDate } from '../../lib/format';
import { Button, Card, Input, Modal, Select } from '../ui';
import { IconCheck, IconX } from '../ui/icons';

const PHASES = ['PLANEJAMENTO', 'EXECUCAO', 'ENTREGA', 'POS_ENTREGA', 'OUTROS'];
const PHASE_LABEL: Record<string, string> = {
  PLANEJAMENTO: 'Planejamento',
  EXECUCAO: 'Execução',
  ENTREGA: 'Entrega',
  POS_ENTREGA: 'Pós-entrega',
  OUTROS: 'Outros',
};

export function RoteiroTab({ obra, onChange }: { obra: ObraDetail; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState('EXECUCAO');
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const [busy, setBusy] = useState(false);

  async function toggle(stepId: string, status: string) {
    await updateStep(obra.id, stepId, { status: status === 'CONCLUIDA' ? 'PENDENTE' : 'CONCLUIDA' });
    onChange();
  }

  async function add() {
    setBusy(true);
    try {
      await addStep(obra.id, { phase, title, dueDate: due || undefined });
      setOpen(false);
      setTitle('');
      setDue('');
      onChange();
    } finally {
      setBusy(false);
    }
  }

  const phasesPresent = PHASES.filter((item) => obra.steps.some((step) => step.phase === item));

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setOpen(true)}>
          Adicionar etapa
        </Button>
      </div>

      {phasesPresent.length === 0 ? (
        <p className="text-sm text-ink-500">Roteiro vazio. Adicione etapas por fase.</p>
      ) : (
        phasesPresent.map((item) => (
          <Card key={item} className="p-5">
            <div className="eyebrow mb-3">{PHASE_LABEL[item]}</div>
            <ul className="space-y-2">
              {obra.steps
                .filter((step) => step.phase === item)
                .sort((a, b) => a.order - b.order)
                .map((step) => (
                  <li key={step.id} className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggle(step.id, step.status)}
                      aria-label="Alternar conclusão"
                      className={`flex h-5 w-5 items-center justify-center rounded-[6px] border ${
                        step.status === 'CONCLUIDA'
                          ? 'border-vigente bg-vigente text-paper'
                          : step.status === 'EM_ANDAMENTO'
                            ? 'border-vencendo bg-vencendo-tint'
                            : 'border-ink-300 bg-paper'
                      }`}
                    >
                      {step.status === 'CONCLUIDA' ? <IconCheck className="h-3 w-3" /> : null}
                    </button>
                    <span className={`flex-1 text-sm ${step.status === 'CONCLUIDA' ? 'text-ink-500' : 'text-ink-800'}`}>
                      {step.title}
                    </span>
                    {step.dueDate ? <span className="ui-num text-xs text-ink-400">{formatDate(step.dueDate)}</span> : null}
                    <button
                      type="button"
                      onClick={() => deleteStep(obra.id, step.id).then(onChange)}
                      aria-label="Remover etapa"
                      className="rounded p-0.5 text-ink-400 hover:text-vencido"
                    >
                      <IconX className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
            </ul>
          </Card>
        ))
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Adicionar etapa"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={busy || !title.trim()} onClick={add}>
              Adicionar
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Fase" value={phase} onChange={(event) => setPhase(event.target.value)}>
            {PHASES.map((item) => (
              <option key={item} value={item}>
                {PHASE_LABEL[item]}
              </option>
            ))}
          </Select>
          <Input label="Título" value={title} onChange={(event) => setTitle(event.target.value)} />
          <Input label="Prazo" type="date" value={due} onChange={(event) => setDue(event.target.value)} />
        </div>
      </Modal>
    </div>
  );
}
