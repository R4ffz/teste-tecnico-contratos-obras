import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import { router } from './routes';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));
  if (env.NODE_ENV === 'development') app.use(morgan('dev'));

  // Arquivos enviados (fotos de vistoria, documentos) servidos estaticamente.
  app.use('/uploads', express.static(env.UPLOAD_DIR));

  app.use('/api', router);

  app.use(errorHandler);

  return app;
}
