export type NotificationChannel = 'EMAIL' | 'WHATSAPP';

export type NotificationRequest = {
  to: string;
  message: string;
  link: string;
  subject?: string;
};

export type NotificationResult = {
  channel: NotificationChannel;
  to: string;
  provider: string;
  ok: boolean;
  detail: string;
  link: string;
  at: string;
};
