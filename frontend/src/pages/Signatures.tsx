import { useState } from 'react';
import { Link } from 'react-router-dom';
import { expireOverdue, listSignatures, resendSignature } from '../api/signatures';
import { RecordHeader } from '../components/RecordHeader';
import {
  Button,
  EmptyState,
  ErrorState,
  FilterBar,
  Loading,
  Select,
  StatusBadge,
  Table,
} from '../components/ui';
import { formatDateTime } from '../lib/format';
import { useAsync } from '../lib/useAsync';

const STATUSES = ['AGUARDANDO', 'ASSINADO', 'EXPIRADO', 'CANCELADO'];

export function Signatures() {
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useAsync(
    () => listSignatures({ status: status || undefined }),
    [status],
  );

  return (
    <div className="space-y-6">
      <RecordHeader
        eyebrow="Contratos & Assinaturas"
        title="Assinaturas"
        actions={
          <Button variant="secondary" onClick={() => expireOverdue().then(reload)}>
            Marcar expiradas
          </Button>
        }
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
        <EmptyState title="Sem assinaturas" description="Nenhuma solicitação encontrada para o filtro." />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Contrato</th>
              <th>Signatário</th>
              <th>Canal</th>
              <th>Status</th>
              <th>Tentativas</th>
              <th>Expira</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((request) => (
              <tr key={request.id}>
                <td>
                  {request.contract ? (
                    <Link className="font-medium text-signature-600 hover:underline" to={`/contratos/${request.contract.id}`}>
                      {request.contract.title}
                    </Link>
                  ) : (
                    '—'
                  )}
                </td>
                <td>{request.signerName}</td>
                <td>{request.channel}</td>
                <td>
                  <StatusBadge status={request.status} />
                </td>
                <td className="ui-num">{request.attemptsCount}</td>
                <td className="ui-num">{formatDateTime(request.expiresAt)}</td>
                <td className="text-right">
                  {request.status !== 'ASSINADO' ? (
                    <Button size="sm" variant="ghost" onClick={() => resendSignature(request.id).then(reload)}>
                      Reenviar
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
