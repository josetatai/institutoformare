import { q } from './db';
import { applyEvent } from './grants';
import { getSettings } from './settings';
import { getPlatform } from './platforms';

/** Recebe o aviso de qualquer plataforma: confere, guarda tudo e só então decide. */
export async function handleWebhook(req, key) {
  const platform = getPlatform(key);
  if (!platform) return Response.json({ error: 'plataforma desconhecida' }, { status: 404 });

  const raw = await req.text();
  let payload;
  try { payload = JSON.parse(raw); } catch { return Response.json({ error: 'corpo inválido' }, { status: 400 }); }

  const settings = await getSettings();
  const auth = platform.authenticate({ req, raw, payload, settings });
  const ev = platform.normalize(payload);

  // guarda tudo antes de qualquer decisão: nenhuma venda se perde
  const common = [ev.kind, ev.rawType, ev.orderId, auth.ok ? 1 : 0, JSON.stringify(platform.redact(payload))];
  let ins;
  try {
    ins = await q(
      'INSERT INTO webhook_events (event_kind, event_raw_type, order_id, signature_ok, payload, raw_body, sig_received, platform) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [...common, auth.ok ? null : raw, auth.received, platform.key]
    );
  } catch {
    // banco ainda sem as colunas novas: grava o essencial
    ins = await q('INSERT INTO webhook_events (event_kind, event_raw_type, order_id, signature_ok, payload) VALUES (?, ?, ?, ?, ?)', common);
  }
  const eventId = ins.insertId;

  if (!auth.ok) {
    await q('UPDATE webhook_events SET error = ? WHERE id = ?', ['autenticação não confere', eventId]);
    return Response.json({ error: 'não autorizado' }, { status: 401 });
  }

  try {
    const r = await applyEvent(ev);
    await q('UPDATE webhook_events SET processed_at = IF(?, UTC_TIMESTAMP(), NULL), error = ? WHERE id = ?', [r.ok ? 1 : 0, r.ok ? null : r.note, eventId]);
    // 200 mesmo quando falta ligar o produto: o aviso está guardado e é reprocessado depois
    return Response.json({ ok: true });
  } catch (e) {
    await q('UPDATE webhook_events SET error = ? WHERE id = ?', [String(e.message).slice(0, 500), eventId]);
    return Response.json({ error: 'falha ao processar' }, { status: 500 });
  }
}
