import 'dotenv/config';
import { z } from 'zod';

const WEAK_SECRETS = [
  'dev-secret-change-me',
  'dev-refresh-secret-change-me',
  'troque-este-segredo-em-producao',
  'troque-este-refresh-em-producao',
];

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().default(3333),
    APP_URL: z.string().url().default('http://localhost:3333'),
    FRONTEND_URL: z.string().url().default('http://localhost:5173'),
    DATABASE_URL: z
      .string()
      .min(1)
      .default('postgresql://saas:saas@localhost:5432/contratos?schema=public'),
    JWT_SECRET: z.string().min(1).default('dev-secret-change-me'),
    JWT_EXPIRES_IN: z.string().default('1d'),
    JWT_REFRESH_SECRET: z.string().min(1).default('dev-refresh-secret-change-me'),
    JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
    UPLOAD_DIR: z.string().default('uploads'),
    MAX_UPLOAD_MB: z.coerce.number().default(10),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().optional(),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    MAIL_FROM: z.string().default('Contratos SaaS <no-reply@contratos.local>'),
    WHATSAPP_MODE: z.enum(['link', 'mock']).default('link'),
    SIGNATURE_TOKEN_TTL_HOURS: z.coerce.number().default(72),
    SIGNATURE_WEBHOOK_URL: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().url().optional(),
    ),
    EMBEDDING_PROVIDER: z.string().optional(),
    EMBEDDING_API_KEY: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV !== 'production') return;
    for (const key of ['JWT_SECRET', 'JWT_REFRESH_SECRET'] as const) {
      const value = data[key];
      if (value.length < 32 || WEAK_SECRETS.includes(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} deve ter ao menos 32 caracteres e não pode usar o valor de exemplo em produção`,
        });
      }
    }
  });

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Variáveis de ambiente inválidas:', parsed.error.flatten().fieldErrors);
  throw new Error('Configuração de ambiente inválida');
}

export const env = parsed.data;
