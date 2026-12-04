import { headers } from 'next/headers';

const hits = new Map(); // key -> timestamps (ms) of recent attempts

/** Janela deslizante em memória. Suficiente para um único processo Node.js; não coordena entre instâncias. */
export function rateLimited(key, { limit, windowMs }) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > windowMs) hits.delete(k);
  return arr.length > limit;
}

export async function clientIp() {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'desconhecido';
}
