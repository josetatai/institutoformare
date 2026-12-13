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

/** IP de origem informado pelo proxy reverso. Usa o X-Real-IP (que o proxy preenche); sem ele, o primeiro de X-Forwarded-For. */
export function pickIp(xRealIp, xff) {
  return String(xRealIp || '').trim() || String(xff || '').split(',')[0].trim() || '';
}

/** Para rotas com acesso ao Request. */
export function reqIp(req) {
  return pickIp(req.headers.get('x-real-ip'), req.headers.get('x-forwarded-for'));
}

export async function clientIp() {
  const h = await headers();
  return pickIp(h.get('x-real-ip'), h.get('x-forwarded-for')) || 'desconhecido';
}
