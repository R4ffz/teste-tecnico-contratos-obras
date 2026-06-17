import { env } from '../../config/env';
import { NotificationRequest, NotificationResult } from './types';

export async function sendEmail(request: NotificationRequest): Promise<NotificationResult> {
  const provider = env.SMTP_HOST ? `smtp:${env.SMTP_HOST}` : 'local-log';
  const ok = Boolean(request.to);

  if (env.NODE_ENV === 'development') {
    console.log(`[mailer:${provider}] de ${env.MAIL_FROM} para ${request.to || '(sem destino)'} | ${request.link}`);
  }

  return {
    channel: 'EMAIL',
    to: request.to,
    provider,
    ok,
    detail: ok ? 'E-mail encaminhado pelo adapter local' : 'Destinatário de e-mail ausente',
    link: request.link,
    at: new Date().toISOString(),
  };
}
