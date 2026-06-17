import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listManager } from '../api/contracts';
import { ContractActions } from '../components/ContractActions';
import { RecordHeader } from '../components/RecordHeader';
import {
  Button,
  EmptyState,
  ErrorState,
  FilterBar,
  Input,
  Loading,
  Select,
  StatusBadge,
  VigenciaMeter,
} from '../components/ui';
import { formatCurrency, formatDate } from '../lib/format';
import { useAsync } from '../lib/useAsync';

const STATUSES = ['ATIVO', 'VENCENDO', 'ENCERRADO', 'AGUARDANDO_ASSINATURA'];
const TYPES = ['SERVICO', 'TRABALHO', 'OBRA', 'LOCACAO', 'OUTRO'];

function vigenciaPercent(start: string | null, end: string | null): number {
  if (!start || !end) return 0;
  const from = new Date(start).getTime();
  const to = new Date(end).getTime();
  if (to <= from) return 100;
  return Math.max(0, Math.min(100, ((Date.now() - from) / (to - from)) * 100));
}

export function ContractManager() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [counterparty, setCounterparty] = useState('');
  const [applied, setApplied] = useState('');

  const { data, loading, error, reload } = useAsync(
    () =>
      listManager({
        status: status || undefined,
        type: type || undefined,
        counterparty: applied || undefined,
      }),
    [status, type, applied],
  );

  function applyFilters(event: FormEvent) {
    event.preventDefault();
    setApplied(counterparty);
  }

  return (
    <div className="space-y-6">
      <RecordHeader eyebrow="Contratos & Assinaturas" title="Gerenciador de contratos" />

      <form onSubmit={applyFilters}>
        <FilterBar>
          <Input label="Parte relacionada" value={counterparty} onChange={(event) => setCounterparty(event.target.value)} />
          <Select label="Status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Todos</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Select label="Tipo" value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">Todos</option>
            {TYPES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="secondary" size="sm">
            Filtrar
          </Button>
        </FilterBar>
      </form>

      {loading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.contracts.length === 0 ? (
        <EmptyState title="Sem contratos ativos" description="Nenhum contrato no filtro atual." />
      ) : (
        <div className="space-y-3">
          {data.contracts.map((contract) => (
            <div key={contract.id} className="rounded-xl border border-ink-200 bg-surface p-4 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="font-display font-semibold text-ink-900 hover:text-signature-700"
                      onClick={() => navigate(`/contratos/${contract.id}`)}
                    >
                      {contract.title}
                    </button>
                    <StatusBadge status={contract.managerStatus} />
                  </div>
                  <div className="mt-1 text-sm text-ink-500">
                    {contract.counterpartyName} · {contract.type} · {formatCurrency(contract.value)} (
                    {contract.valueType.toLowerCase()})
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={() => navigate(`/contratos/${contract.id}`)}>
                    Visualizar
                  </Button>
                  <ContractActions contractId={contract.id} actions={contract.actions} onDone={reload} />
                </div>
              </div>
              <div className="mt-3 grid items-center gap-3 sm:grid-cols-2">
                <div className="text-xs text-ink-500">
                  Início {formatDate(contract.startDate)} · Encerramento {formatDate(contract.endDate)}
                </div>
                {contract.vigencia && contract.endDate ? (
                  <VigenciaMeter
                    percent={vigenciaPercent(contract.startDate, contract.endDate)}
                    days={contract.vigencia.days}
                  />
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
