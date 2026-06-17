import { useState } from 'react';
import { addendumContract, renewContract, terminateContract } from '../api/contracts';
import { apiError } from '../lib/format';
import { Button, Input, Modal, Textarea } from './ui';

type ActiveModal = 'renew' | 'terminate' | 'addendum' | null;

export function ContractActions({
  contractId,
  actions,
  onDone,
  size = 'sm',
}: {
  contractId: string;
  actions: string[];
  onDone: () => void;
  size?: 'sm' | 'md';
}) {
  const [modal, setModal] = useState<ActiveModal>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [months, setMonths] = useState('12');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');

  function close() {
    setModal(null);
    setError(undefined);
  }

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(undefined);
    try {
      await action();
      close();
      onDone();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {actions.includes('renew') ? (
          <Button size={size} variant="secondary" onClick={() => setModal('renew')}>
            Renovar
          </Button>
        ) : null}
        {actions.includes('terminate') ? (
          <Button size={size} variant="secondary" onClick={() => setModal('terminate')}>
            Encerrar
          </Button>
        ) : null}
        {actions.includes('addendum') ? (
          <Button size={size} variant="secondary" onClick={() => setModal('addendum')}>
            Gerar aditivo
          </Button>
        ) : null}
      </div>

      <Modal
        open={modal === 'renew'}
        onClose={close}
        title="Renovar contrato"
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancelar
            </Button>
            <Button disabled={busy} onClick={() => run(() => renewContract(contractId, { months: Number(months) }))}>
              Confirmar renovação
            </Button>
          </>
        }
      >
        <Input
          label="Meses de vigência da renovação"
          type="number"
          min={1}
          value={months}
          onChange={(event) => setMonths(event.target.value)}
        />
        {error ? <p className="mt-2 text-sm text-vencido">{error}</p> : null}
      </Modal>

      <Modal
        open={modal === 'terminate'}
        onClose={close}
        title="Encerrar contrato"
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              disabled={busy || reason.trim().length < 3}
              onClick={() => run(() => terminateContract(contractId, reason))}
            >
              Encerrar
            </Button>
          </>
        }
      >
        <Textarea
          label="Motivo do encerramento"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          required
        />
        {error ? <p className="mt-2 text-sm text-vencido">{error}</p> : null}
      </Modal>

      <Modal
        open={modal === 'addendum'}
        onClose={close}
        title="Gerar aditivo"
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancelar
            </Button>
            <Button disabled={busy} onClick={() => run(() => addendumContract(contractId, { note }))}>
              Criar aditivo
            </Button>
          </>
        }
      >
        <Textarea
          label="Observação do aditivo"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        {error ? <p className="mt-2 text-sm text-vencido">{error}</p> : null}
      </Modal>
    </>
  );
}
