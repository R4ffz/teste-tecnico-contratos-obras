import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { getContract } from '../api/contracts';
import { listSignatures, resendSignature, sendForSignature, SignatureChannel } from '../api/signatures';
import { ContractActions } from '../components/ContractActions';
import { RecordHeader } from '../components/RecordHeader';
import {
  Button,
  Card,
  CardHeader,
  ErrorState,
  Input,
  LifecycleStepper,
  Loading,
  Modal,
  Select,
  StatusBadge,
  Table,
  VigenciaMeter,
} from '../components/ui';
import { apiError, formatCurrency, formatDate, formatDateTime } from '../lib/format';
import { useAsync } from '../lib/useAsync';

const LIFECYCLE = ['RASCUNHO', 'AGUARDANDO_ASSINATURA', 'ASSINADO', 'ENCERRADO'];
const LIFECYCLE_LABEL = ['Rascunho', 'Assinatura', 'Assinado', 'Encerrado'];

function statusIndex(status: string): number {
  if (status === 'VIGENTE' || status === 'VENCENDO') return 2;
  const index = LIFECYCLE.indexOf(status);
  return index === -1 ? 0 : index;
}

function vigenciaPercent(start: string | null, end: string | null): number {
  if (!start || !end) return 0;
  const from = new Date(start).getTime();
  const to = new Date(end).getTime();
  if (to <= from) return 100;
  return Math.max(0, Math.min(100, ((Date.now() - from) / (to - from)) * 100));
}

export function ContractDetail() {
  const { id = '' } = useParams();
  const detail = useAsync(() => getContract(id), [id]);
  const signatures = useAsync(() => listSignatures({ contractId: id }), [id]);

  const [sendOpen, setSendOpen] = useState(false);
  const [channel, setChannel] = useState<SignatureChannel>('both');
  const [signerName, setSignerName] = useState('');
  const [signerEmail, setSignerEmail] = useState('');
  const [signerPhone, setSignerPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState<string>();

  function reloadAll() {
    detail.reload();
    signatures.reload();
  }

  if (detail.loading) return <Loading />;
  if (detail.error || !detail.data) return <ErrorState message={detail.error} onRetry={detail.reload} />;

  const contract = detail.data;
  const current = statusIndex(contract.status);
  const steps = LIFECYCLE.map((_, index) => ({
    label: LIFECYCLE_LABEL[index],
    state: index < current ? ('done' as const) : index === current ? ('current' as const) : ('todo' as const),
  }));
  const canSend = contract.status === 'RASCUNHO' || contract.status === 'AGUARDANDO_ASSINATURA';

  function openSend() {
    setSignerName(contract.counterpartyName);
    setSignerEmail(contract.counterpartyEmail ?? '');
    setSignerPhone(contract.counterpartyPhone ?? '');
    setSendError(undefined);
    setSendOpen(true);
  }

  async function submitSend() {
    setBusy(true);
    setSendError(undefined);
    try {
      await sendForSignature(id, channel, [
        { name: signerName, email: signerEmail || undefined, phone: signerPhone || undefined },
      ]);
      setSendOpen(false);
      reloadAll();
    } catch (err) {
      setSendError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <RecordHeader
        eyebrow={`Contrato · ${contract.type}`}
        title={contract.title}
        status={<StatusBadge status={contract.managerStatus} />}
        meta={[
          { label: 'Parte relacionada', value: contract.counterpartyName },
          { label: 'Valor', value: `${formatCurrency(contract.value)} (${contract.valueType.toLowerCase()})` },
          { label: 'Início', value: formatDate(contract.startDate) },
          { label: 'Encerramento', value: formatDate(contract.endDate) },
        ]}
        actions={
          <>
            {canSend ? <Button onClick={openSend}>Enviar para assinatura</Button> : null}
            <ContractActions contractId={contract.id} actions={contract.actions} onDone={reloadAll} />
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-4 p-5 lg:col-span-2">
          <LifecycleStepper steps={steps} />
          {contract.endDate ? (
            <VigenciaMeter
              percent={vigenciaPercent(contract.startDate, contract.endDate)}
              days={contract.vigencia?.days ?? 0}
            />
          ) : null}
          {contract.terminationReason ? (
            <p className="text-sm text-ink-600">
              Encerrado em {formatDate(contract.terminatedAt)} · motivo: {contract.terminationReason}
            </p>
          ) : null}
        </Card>

        <Card className="p-5">
          <div className="eyebrow mb-2">Vínculos</div>
          {contract.originalContract ? (
            <p className="text-sm text-ink-700">
              Origem: {contract.originalContract.origin} de “{contract.originalContract.title}”
            </p>
          ) : (
            <p className="text-sm text-ink-500">Contrato de origem.</p>
          )}
          {contract.derivedContracts.length > 0 ? (
            <p className="mt-2 text-sm text-ink-700">{contract.derivedContracts.length} contrato(s) derivado(s)</p>
          ) : null}
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Assinaturas"
          subtitle="Histórico de envios, tentativas e status"
          action={canSend ? <Button size="sm" variant="secondary" onClick={openSend}>Encaminhar</Button> : undefined}
        />
        <div className="p-5">
          {signatures.loading ? (
            <Loading />
          ) : signatures.error ? (
            <ErrorState message={signatures.error} onRetry={signatures.reload} />
          ) : !signatures.data || signatures.data.length === 0 ? (
            <p className="text-sm text-ink-500">Nenhuma solicitação de assinatura enviada.</p>
          ) : (
            <Table>
              <thead>
                <tr>
                  <th>Signatário</th>
                  <th>Canal</th>
                  <th>Status</th>
                  <th>Tentativas</th>
                  <th>Expira</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {signatures.data.map((request) => (
                  <tr key={request.id}>
                    <td>{request.signerName}</td>
                    <td>{request.channel}</td>
                    <td>
                      <StatusBadge status={request.status} />
                    </td>
                    <td className="ui-num">{request.attemptsCount}</td>
                    <td className="ui-num">{formatDateTime(request.expiresAt)}</td>
                    <td className="text-right">
                      {request.status !== 'ASSINADO' ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => resendSignature(request.id).then(reloadAll)}
                        >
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
      </Card>

      <Modal
        open={sendOpen}
        onClose={() => setSendOpen(false)}
        title="Encaminhar para assinatura"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSendOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={busy || !signerName.trim()} onClick={submitSend}>
              Enviar
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Canal" value={channel} onChange={(event) => setChannel(event.target.value as SignatureChannel)}>
            <option value="email">E-mail</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="both">Ambos</option>
          </Select>
          <Input label="Signatário" value={signerName} onChange={(event) => setSignerName(event.target.value)} />
          <Input label="E-mail" type="email" value={signerEmail} onChange={(event) => setSignerEmail(event.target.value)} />
          <Input label="WhatsApp" value={signerPhone} onChange={(event) => setSignerPhone(event.target.value)} />
          {sendError ? <p className="text-sm text-vencido">{sendError}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
