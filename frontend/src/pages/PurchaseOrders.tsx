import { useState } from 'react';
import { listObras } from '../api/obras';
import {
  changePurchaseOrderStatus,
  createPurchaseOrder,
  deletePurchaseOrder,
  emitPurchaseOrder,
  listPurchaseOrders,
} from '../api/purchaseOrders';
import { getSettings } from '../api/settings';
import { RecordHeader } from '../components/RecordHeader';
import {
  Button,
  EmptyState,
  ErrorState,
  FilterBar,
  Input,
  Loading,
  Modal,
  Select,
  StatusBadge,
  Table,
} from '../components/ui';
import { IconX } from '../components/ui/icons';
import { apiError, formatCurrency } from '../lib/format';
import { useAsync } from '../lib/useAsync';

const STATUSES = ['RASCUNHO', 'EMITIDA', 'APROVADA', 'CANCELADA', 'CONCLUIDA'];

type ItemRow = { description: string; quantity: string; unit: string; unitPrice: string };
const newItem = (): ItemRow => ({ description: '', quantity: '1', unit: 'un', unitPrice: '0' });

export function PurchaseOrders() {
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useAsync(
    () => listPurchaseOrders({ status: status || undefined }),
    [status],
  );
  const obras = useAsync(() => listObras({}), []);
  const settings = useAsync(getSettings, []);

  const [open, setOpen] = useState(false);
  const [obraId, setObraId] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [supplier, setSupplier] = useState('');
  const [items, setItems] = useState<ItemRow[]>([newItem()]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string>();

  const total = items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0);
  const valid = obraId && items.length > 0 && items.every((item) => item.description.trim().length > 0);

  function setItem(index: number, key: keyof ItemRow, value: string) {
    setItems((prev) => prev.map((item, position) => (position === index ? { ...item, [key]: value } : item)));
  }

  async function create() {
    setBusy(true);
    setFormError(undefined);
    try {
      await createPurchaseOrder({
        obraId,
        cnpjPagador: cnpj || undefined,
        supplierName: supplier || undefined,
        items: items.map((item) => ({
          description: item.description,
          quantity: Number(item.quantity),
          unit: item.unit || undefined,
          unitPrice: Number(item.unitPrice),
        })),
      });
      setOpen(false);
      setItems([newItem()]);
      setObraId('');
      setSupplier('');
      setCnpj('');
      reload();
    } catch (err) {
      setFormError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  function actions(id: string, current: string) {
    return (
      <div className="flex justify-end gap-1">
        {current === 'RASCUNHO' ? (
          <>
            <Button size="sm" onClick={() => emitPurchaseOrder(id).then(reload)}>
              Emitir
            </Button>
            <Button size="sm" variant="ghost" onClick={() => deletePurchaseOrder(id).then(reload)}>
              Excluir
            </Button>
          </>
        ) : null}
        {current === 'EMITIDA' ? (
          <Button size="sm" variant="secondary" onClick={() => changePurchaseOrderStatus(id, 'APROVADA').then(reload)}>
            Aprovar
          </Button>
        ) : null}
        {current === 'APROVADA' ? (
          <Button size="sm" variant="secondary" onClick={() => changePurchaseOrderStatus(id, 'CONCLUIDA').then(reload)}>
            Concluir
          </Button>
        ) : null}
        {current === 'EMITIDA' || current === 'APROVADA' ? (
          <Button size="sm" variant="ghost" onClick={() => changePurchaseOrderStatus(id, 'CANCELADA').then(reload)}>
            Cancelar
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <RecordHeader
        eyebrow="Obras & Configurações"
        title="Ordens de compra"
        actions={<Button onClick={() => setOpen(true)}>Nova O.C.</Button>}
      />

      <FilterBar>
        <Select label="Status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Todas</option>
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
        <EmptyState title="Nenhuma O.C." description="Emita ordens de compra vinculadas às obras." action={<Button onClick={() => setOpen(true)}>Nova O.C.</Button>} />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Número</th>
              <th>Obra</th>
              <th>CNPJ pagador</th>
              <th>Status</th>
              <th className="text-right">Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((po) => (
              <tr key={po.id}>
                <td className="ui-num">{po.number}</td>
                <td>{po.obra?.name ?? '—'}</td>
                <td className="ui-num">{po.cnpjPagador}</td>
                <td>
                  <StatusBadge status={po.status} />
                </td>
                <td className="ui-num text-right">{formatCurrency(po.total)}</td>
                <td>{actions(po.id, po.status)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Nova ordem de compra"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={busy || !valid} onClick={create}>
              Criar rascunho
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Obra" value={obraId} onChange={(event) => setObraId(event.target.value)}>
            <option value="">Selecione</option>
            {(obras.data ?? []).map((obra) => (
              <option key={obra.id} value={obra.id}>
                {obra.name}
              </option>
            ))}
          </Select>
          <Select label="CNPJ pagador" value={cnpj} onChange={(event) => setCnpj(event.target.value)}>
            <option value="">Padrão da empresa</option>
            {(settings.data?.params.payerCnpjs ?? []).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Input label="Fornecedor" value={supplier} onChange={(event) => setSupplier(event.target.value)} />

          <div className="space-y-2">
            <div className="eyebrow">Itens</div>
            {items.map((item, index) => (
              <div key={index} className="flex items-end gap-2">
                <Input label={index === 0 ? 'Descrição' : ''} value={item.description} onChange={(e) => setItem(index, 'description', e.target.value)} />
                <div className="w-16">
                  <Input label={index === 0 ? 'Qtd' : ''} type="number" value={item.quantity} onChange={(e) => setItem(index, 'quantity', e.target.value)} />
                </div>
                <div className="w-16">
                  <Input label={index === 0 ? 'Un' : ''} value={item.unit} onChange={(e) => setItem(index, 'unit', e.target.value)} />
                </div>
                <div className="w-24">
                  <Input label={index === 0 ? 'Valor' : ''} type="number" value={item.unitPrice} onChange={(e) => setItem(index, 'unitPrice', e.target.value)} />
                </div>
                <button
                  type="button"
                  onClick={() => setItems((prev) => (prev.length > 1 ? prev.filter((_, position) => position !== index) : prev))}
                  aria-label="Remover item"
                  className="mb-2 rounded p-1 text-ink-400 hover:text-vencido"
                >
                  <IconX className="h-4 w-4" />
                </button>
              </div>
            ))}
            <Button size="sm" variant="ghost" onClick={() => setItems((prev) => [...prev, newItem()])}>
              Adicionar item
            </Button>
          </div>

          <div className="flex justify-between border-t border-ink-100 pt-3 text-sm">
            <span className="text-ink-500">Total</span>
            <span className="ui-num font-semibold">{formatCurrency(total)}</span>
          </div>
          {formError ? <p className="text-sm text-vencido">{formError}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
