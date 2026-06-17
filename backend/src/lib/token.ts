import { randomBytes } from 'node:crypto';

export function generateSignatureToken(): string {
  return randomBytes(32).toString('base64url');
}
