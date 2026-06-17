import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listContracts } from '../api/contracts';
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
  Table,
} from '../components/ui';
import { formatCurrency, formatDate } from '../lib/format';
import { useAsync } from '../lib/useAsync';

const STATUSES = ['RASCUNHO', 'AGUARDANDO_ASSINATURA', 'ASSINADO', 'VIGENTE', 'VENCENDO', 'ENCERRADO'];
const TYPES = ['SERVICO', 'TRABALHO', 'OBRA', 'LOCACAO', 'OUTRO'];

export function Contracts() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, loading, error, reload } = useAsync(
    () =>
      listContracts({
        status: status || undefined,
        type: type || undefined,
        q: search || undefined,
        page,
        pageSize: 10,
      }),
    [status, type, search, page],
  );

  function applySearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(q);
  }

  return (
    <div className="space-y-6">
      <RecordHeader
        eyebrow="Contratos & Assinaturas"
        title="Contratos"
        actions={<Button onClick={() => navigate('/contratos/novo')}>Novo contrato</Button>}
      />

      <form onSubmit={applySearch}>
        <FilterBar>
          <Input label="Busca" placeholder="Título ou parte" value={q} onChange={(event) => setQ(event.target.value)} />
          <Select
            label="Status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Select
            label="Tipo"
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos</option>
            {TYPES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="secondary" size="sm">
            Buscar
          </Button>
        </FilterBar>
      </form>

      {loading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.items.length === 0 ? (
        <EmptyState
          title="Nenhum contrato"
          description="Ajuste os filtros ou crie um novo contrato."
          action={<Button onClick={() => navigate('/contratos/novo')}>Novo contrato</Button>}
        />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <th>Contrato</th>
                <th>Parte relacionada</th>
                <th>Tipo</th>
                <th>Status</th>
                <th>Encerramento</th>
                <th className="text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((contract) => (
                <tr
                  key={contract.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/contratos/${contract.id}`)}
                >
                  <td className="font-medium text-ink-900">{contract.title}</td>
                  <td>{contract.counterpartyName}</td>
                  <td>{contract.type}</td>
                  <td>
                    <StatusBadge status={contract.managerStatus} />
                  </td>
                  <td className="ui-num">{formatDate(contract.endDate)}</td>
                  <td className="ui-num text-right">{formatCurrency(contract.value)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="flex items-center justify-between text-sm text-ink-500">
            <span>{data.total} contratos</span>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
                Anterior
              </Button>
              <span className="ui-num">{data.page}</span>
              <Button
                size="sm"
                variant="ghost"
                disabled={page * data.pageSize >= data.total}
                onClick={() => setPage((value) => value + 1)}
              >
                Próxima
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
