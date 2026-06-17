import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listContracts } from '../api/contracts';
import { createObra, listObras } from '../api/obras';
import { RecordHeader } from '../components/RecordHeader';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  FilterBar,
  Input,
  Loading,
  Modal,
  Select,
  StatusBadge,
} from '../components/ui';
import { apiError, formatCurrency, formatDate } from '../lib/format';
import { useAsync } from '../lib/useAsync';

const STATUSES = ['PLANEJAMENTO', 'EXECUCAO', 'PAUSADA', 'CONCLUIDA', 'CANCELADA'];

const emptyForm = {
  name: '',
  contractId: '',
  budgetPlanned: '',
  address: '',
  startDate: '',
  endDate: '',
  seedRoteiro: true,
};

export function Obras() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useAsync(() => listObras({ status: status || undefined }), [status]);
  const contracts = useAsync(() => listContracts({ pageSize: 100 }), []);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string>();

  async function submit() {
    setBusy(true);
    setFormError(undefined);
    try {
      const obra = await createObra({
        name: form.name,
        contractId: form.contractId || undefined,
        budgetPlanned: form.budgetPlanned ? Number(form.budgetPlanned) : undefined,
        address: form.address || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        seedRoteiro: form.seedRoteiro,
      });
      setOpen(false);
      navigate(`/obras/${obra.id}`);
    } catch (err) {
      setFormError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <RecordHeader
        eyebrow="Obras & Configurações"
        title="Obras"
        actions={<Button onClick={() => setOpen(true)}>Nova obra</Button>}
      />

      <FilterBar>
        <Select label="Status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Todos</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </Select>
      </FilterBar>

      {loading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <EmptyState
          title="Nenhuma obra"
          description="Cadastre a primeira obra e gere o roteiro padrão."
          action={<Button onClick={() => setOpen(true)}>Nova obra</Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((obra) => (
            <Card key={obra.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  className="text-left font-display text-base font-semibold text-ink-900 hover:text-signature-700"
                  onClick={() => navigate(`/obras/${obra.id}`)}
                >
                  {obra.name}
                </button>
                <StatusBadge status={obra.status} />
              </div>
              <div className="mt-1 text-sm text-ink-500">
                {obra.contract ? obra.contract.title : 'Sem contrato vinculado'}
              </div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-ink-500">Orçamento previsto</span>
                <span className="ui-num font-medium text-ink-900">{formatCurrency(obra.budgetPlanned)}</span>
              </div>
              <div className="ui-num mt-2 text-xs text-ink-400">
                {obra._count.steps} etapas · {obra._count.custos} custos · {obra._count.vistorias} vistorias
              </div>
              <div className="mt-1 text-xs text-ink-400">
                {formatDate(obra.startDate)} → {formatDate(obra.endDate)}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Nova obra"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={busy || !form.name.trim()} onClick={submit}>
              Criar
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Nome" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <Select
            label="Contrato vinculado (opcional)"
            value={form.contractId}
            onChange={(e) => setForm((f) => ({ ...f, contractId: e.target.value }))}
          >
            <option value="">Nenhum</option>
            {(contracts.data?.items ?? []).map((contract) => (
              <option key={contract.id} value={contract.id}>
                {contract.title}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Orçamento previsto"
              type="number"
              value={form.budgetPlanned}
              onChange={(e) => setForm((f) => ({ ...f, budgetPlanned: e.target.value }))}
            />
            <Input label="Endereço" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Início" type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} />
            <Input label="Encerramento" type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} />
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input
              type="checkbox"
              checked={form.seedRoteiro}
              onChange={(e) => setForm((f) => ({ ...f, seedRoteiro: e.target.checked }))}
            />
            Gerar roteiro padrão por fase
          </label>
          {formError ? <p className="text-sm text-vencido">{formError}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
