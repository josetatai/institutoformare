import { q } from './db';

const TYPES = new Set(['login', 'visita', 'abrir', 'amostra', 'leitura', 'checkout']);

/** Registra um evento de uso. Nunca derruba a página: se falhar, segue sem registrar. */
export async function logEvent(userId, type, titleId = null, owned = null, dedupeMinutes = 0) {
  try {
    if (!TYPES.has(type)) return;
    if (dedupeMinutes > 0) {
      const dup = await q(
        'SELECT id FROM events WHERE user_id = ? AND type = ? AND title_id <=> ? AND created_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? MINUTE) LIMIT 1',
        [userId, type, titleId, dedupeMinutes]
      );
      if (dup.length) return;
    }
    await q('INSERT INTO events (user_id, title_id, type, owned, created_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())', [userId, titleId, type, owned == null ? null : owned ? 1 : 0]);
  } catch { /* métricas não podem quebrar a biblioteca */ }
}
