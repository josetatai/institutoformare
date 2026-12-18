import { q } from './db';

const TYPES = new Set(['instalou', 'recusou', 'dispensou', 'abriu', 'abriu_sem_login']);

/** iOS, Android ou outro. Só isso é guardado: nem o user agent nem o IP vão para o banco. */
export function platformOf(ua) {
  const s = String(ua || '');
  if (/iPhone|iPad|iPod/i.test(s)) return 'ios';
  if (/Android/i.test(s)) return 'android';
  return 'outro';
}

/** Registra um evento do app instalável. Nunca derruba a página. 'abriu' conta uma vez a cada 10 minutos por pessoa. */
export async function logPwa(userId, type, platform = null) {
  try {
    if (!TYPES.has(type)) return;
    if (type === 'abriu' && userId) {
      const dup = await q("SELECT id FROM pwa_events WHERE user_id = ? AND type = 'abriu' AND created_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL 10 MINUTE) LIMIT 1", [userId]);
      if (dup.length) return;
    }
    await q('INSERT INTO pwa_events (user_id, type, platform, created_at) VALUES (?, ?, ?, UTC_TIMESTAMP())', [userId || null, type, platform]);
  } catch { /* métrica não pode quebrar a biblioteca */ }
}
