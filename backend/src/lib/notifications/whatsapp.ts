import { env } from '../../config/env';
import { NotificationRequest, NotificationResult } from './types';

export async function sendWhatsApp(request: NotificationRequest): Promise<NotificationResult> {
  const digits = request.to.replace(/\D/g, '');
  const ok = digits.length >= 8;
  const provider = env.WHATSAPP_MODE === 'mock' ? 'mock' : 'wa.me-link';
  const waLink = `https://wa.me/${digits}?text=${encodeURIComponent(`${request.message} ${request.link}`)}`;

  if (env.NODE_ENV === 'development') {
    console.log(`[whatsapp:${provider}] para ${request.to || '(sem destino)'} | ${ok ? waLink : 'destino inválido'}`);
  }

  return {
    channel: 'WHATSAPP',
    to: request.to,
    provider,
    ok,
    detail: ok ? waLink : 'Telefone de WhatsApp ausente ou inválido',
    link: request.link,
    at: new Date().toISOString(),
  };
}
