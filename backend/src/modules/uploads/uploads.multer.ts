import multer from 'multer';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';

const ALLOWED_MIME = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
];

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      cb(new AppError(400, `Tipo de arquivo não permitido: ${file.mimetype}`));
      return;
    }
    cb(null, true);
  },
});
