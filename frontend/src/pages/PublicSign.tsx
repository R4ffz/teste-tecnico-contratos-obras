import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { getPublicSign, submitPublicSign } from '../api/signatures';
import { Button, ErrorState, Loading, StatusBadge } from '../components/ui';
import { apiError, formatCurrency, formatDate } from '../lib/format';
import { useAsync } from '../lib/useAsync';

export function PublicSign() {
  const { token = '' } = useParams();
  const { data, loading, error, reload } = useAsync(() => getPublicSign(token), [token]);
  const [signing, setSigning] = useState(false);
  const [done, setDone] = useState(false);
  const [signError, setSignError] = useState<string>();

  async function sign() {
    setSigning(true);
    setSignError(undefined);
    try {
      await submitPublicSign(token);
      setDone(true);
      reload();
    } catch (err) {
      setSignError(apiError(err));
    } finally {
      setSigning(false);
    }
  }

  return (
    <div className="flex min-h-screen items-start justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-2xl">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-signature-500 font-display text-lg font-bold text-paper">
            C
          </span>
          <div className="font-display font-semibold">Assinatura de contrato</div>
        </div>

        {loading ? (
          <Loading />
        ) : error || !data ? (
          <ErrorState title="Link inválido" message={error} />
        ) : (
          <div className="rounded-xl border border-ink-200 bg-surface shadow-card">
            <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
              <span className="eyebrow">Documento</span>
              <StatusBadge status={data.status} />
            </div>
            <div className="space-y-3 px-7 py-6 font-serif text-[15px] leading-relaxed text-ink-900">
              <h1 className="font-serif text-xl font-semibold">{data.contract.title}</h1>
              <p>
                {data.contract.type} · {data.contract.counterpartyName}
              </p>
              <p>
                Valor: <strong>{formatCurrency(data.contract.value)}</strong> (
                {data.contract.valueType.toLowerCase()}). Vigência {formatDate(data.contract.startDate)} a{' '}
                {formatDate(data.contract.endDate)}.
              </p>
              <p>
                Signatário: <strong>{data.signer.name}</strong>
              </p>
            </div>
            <div className="border-t border-ink-100 px-6 py-4">
              {done || data.status === 'ASSINADO' ? (
                <p className="text-sm font-medium text-vigente">Contrato assinado. Obrigado!</p>
              ) : data.status === 'EXPIRADO' ? (
                <p className="text-sm text-vencido">Este link de assinatura expirou.</p>
              ) : (
                <div className="flex items-center gap-3">
                  <Button disabled={signing} onClick={sign}>
                    {signing ? 'Assinando...' : 'Aceitar e assinar'}
                  </Button>
                  {signError ? <span className="text-sm text-vencido">{signError}</span> : null}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
