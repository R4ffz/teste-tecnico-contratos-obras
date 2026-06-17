import { env } from '../config/env';
import { recordAudit } from './audit';

type ContractSignedEvent = {
  companyId: string;
  contractId: string;
  title: string;
};

export async function emitContractSigned(event: ContractSignedEvent): Promise<void> {
  if (env.NODE_ENV === 'development') {
    console.log(`[event] contract.signed -> ${event.contractId} (${event.title})`);
  }

  await recordAudit({
    companyId: event.companyId,
    action: 'contract.signed',
    entityType: 'contract',
    entityId: event.contractId,
    payload: { title: event.title, notifiedAt: new Date().toISOString() },
  });

  if (env.SIGNATURE_WEBHOOK_URL) {
    try {
      await fetch(env.SIGNATURE_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'contract.signed', ...event }),
      });
    } catch (error) {
      console.error('[event] webhook de assinatura falhou', error);
    }
  }
}
