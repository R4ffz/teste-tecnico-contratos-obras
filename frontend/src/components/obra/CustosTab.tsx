import { useState } from 'react';
import { addCusto, deleteCusto, ObraDetail } from '../../api/obras';
import { apiError, formatCurrency, formatDate } from '../../lib/format';
import { BudgetBar, Button, Card, Input, Modal, Select, Table, Textarea } from '../ui';
import { IconX } from '../ui/icons';

const CATEGORIES = [
  'MATERIAL',
  'MAO_DE_OBRA',
  'SERVICO_TERCEIROS',
  'EQUIPAMENTO',
  'TAXA',
  'IMPREVISTO',
  'MANUTENCAO',
  'OUTROS',
];

const emptyForm = { categoria: 'MATERIAL', description: '', amount: '', date: '', supplierName: '' };

export function CustosTab({ obra, onChange }: { obra: ObraDetail; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const financial = obra.summary.financial;

  async function add() {
    setBusy(true);
    setError(undefined);
    try {
      await addCusto(obra.id, {
        categoria: form.categoria,
        description: form.description,
        amount: Number(form.amount),
        date: form.date,
        supplierName: form.supplierName || undefined,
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
      <Card className="p-5">
        <BudgetBar planned={financial.planned} realized={financial.realized} />
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.entries(obra.summary.costSummary.byCategory).map(([key, value]) => (
            <span key={key} className="rounded-full bg-ink-100 px-2.5 py-0.5 text-xs text-ink-600">
              {key}: <span className="ui-num">{formatCurrency(value)}</span>
            </span>
          ))}
        </div>
      </Card>

      <div className="flex justify-end">
        <Button size="sm" onClick={() => setOpen(true)}>
          Lançar custo
        </Button>
      </div>

      {obra.custos.length === 0 ? (
        <p className="text-sm text-ink-500">Nenhum custo lançado.</p>
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Categoria</th>
              <th>Descrição</th>
              <th>Fornecedor</th>
              <th>Data</th>
              <th className="text-right">Valor</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {obra.custos.map((custo) => (
              <tr key={custo.id}>
                <td>{custo.categoria}</td>
                <td>{custo.description}</td>
                <td>{custo.supplierName ?? '—'}</td>
                <td className="ui-num">{formatDate(custo.date)}</td>
                <td className="ui-num text-right">{formatCurrency(custo.amount)}</td>
                <td className="text-right">
                  <button
                    type="button"
                    onClick={() => deleteCusto(obra.id, custo.id).then(onChange)}
                    aria-label="Remover custo"
                    className="text-ink-400 hover:text-vencido"
                  >
                    <IconX className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Lançar custo"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={busy || !form.description.trim() || !form.amount || !form.date} onClick={add}>
              Lançar
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Categoria" value={form.categoria} onChange={(e) => setForm((f) => ({ ...f, categoria: e.target.value }))}>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Textarea label="Descrição" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Valor" type="number" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
            <Input label="Data" type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
          </div>
          <Input label="Fornecedor" value={form.supplierName} onChange={(e) => setForm((f) => ({ ...f, supplierName: e.target.value }))} />
          {error ? <p className="text-sm text-vencido">{error}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
