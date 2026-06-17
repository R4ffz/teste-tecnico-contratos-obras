import { createHash } from 'node:crypto';
import { env } from '../config/env';

export const EMBEDDING_DIM = 1536;

function internalEmbedding(text: string): number[] {
  const vec = new Array<number>(EMBEDDING_DIM).fill(0);
  const tokens = text
    .toLowerCase()
    .split(/[^a-z0-9áàâãéèêíïóôõöúüç]+/i)
    .filter(Boolean);

  for (const token of tokens) {
    const digest = createHash('sha256').update(token).digest();
    for (let i = 0; i < digest.length; i += 1) {
      const idx = (digest[i] * 7 + i * 131) % EMBEDDING_DIM;
      vec[idx] += (digest[i] - 127) / 128;
    }
  }

  const norm = Math.sqrt(vec.reduce((acc, value) => acc + value * value, 0)) || 1;
  return vec.map((value) => Number((value / norm).toFixed(6)));
}

type EmbeddingProvider = (text: string) => Promise<number[]>;

const providers: Record<string, EmbeddingProvider> = {
  internal: async (text) => internalEmbedding(text),
};

export async function embed(text: string): Promise<number[]> {
  const key = env.EMBEDDING_PROVIDER ?? 'internal';
  const provider = providers[key] ?? providers.internal;
  return provider(text);
}

export function toVector(values: number[]): string {
  return `[${values.join(',')}]`;
}
