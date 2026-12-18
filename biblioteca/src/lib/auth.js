import bcrypt from 'bcryptjs';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { q, one } from './db';
import { sha256, randomToken } from './crypto';
import { logEvent } from './events';

const COOKIE = 'bf_sessao';
const PERSISTENT_DAYS = 90;   // "manter conectado neste aparelho": o prazo recomeça a cada uso
const SHORT_HOURS = 12;       // sem marcar: sessão curta, e o cookie some ao fechar o navegador
const RENEW_EVERY_MIN = 60;   // renova no banco no máximo uma vez por hora (evita gravar a cada clique)
const MAX_DEVICES = 20;       // aparelhos guardados por pessoa; os mais antigos saem

export const hashPassword = (pw) => bcrypt.hash(pw, 10);
export const checkPassword = (pw, hash) => bcrypt.compare(pw, hash);

const isMissingColumn = (e) => e?.code === 'ER_BAD_FIELD_ERROR';

/**
 * Cria a sessão deste aparelho: um token aleatório vai no cookie e só o hash dele fica no banco
 * (uma linha por aparelho, com criação, último uso e user agent).
 * persistent=true: 90 dias deslizantes. persistent=false: 12 horas, cookie de sessão.
 * quiet=true: não conta como novo login (usado ao trocar a senha).
 */
export async function createSession(userId, { persistent = true, quiet = false } = {}) {
  const token = randomToken();
  const expires = persistent ? new Date(Date.now() + PERSISTENT_DAYS * 864e5) : new Date(Date.now() + SHORT_HOURS * 36e5);
  const ua = String((await headers()).get('user-agent') || '').slice(0, 255) || null;
  try {
    await q('INSERT INTO sessions (id, user_id, expires_at, persistent, last_used_at, user_agent) VALUES (?, ?, ?, ?, UTC_TIMESTAMP(), ?)',
      [sha256(token), userId, expires, persistent ? 1 : 0, ua]);
  } catch (e) {
    if (!isMissingColumn(e)) throw e;
    // banco ainda sem as colunas novas (janela entre publicar e rodar a instalação): segue como antes
    await q('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)', [sha256(token), userId, expires]);
  }
  try {
    await q('DELETE FROM sessions WHERE user_id = ? AND expires_at < UTC_TIMESTAMP()', [userId]);
    await q(`DELETE FROM sessions WHERE user_id = ? AND id NOT IN (SELECT id FROM (SELECT id FROM sessions WHERE user_id = ? ORDER BY created_at DESC, id LIMIT ${MAX_DEVICES}) keep)`, [userId, userId]);
  } catch { /* limpeza é só higiene */ }
  if (!quiet) {
    await q('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [userId]);
    await logEvent(userId, 'login');
  }
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    // Persistente: o navegador guarda o cookie pelo máximo que permite (~400 dias); quem manda no prazo
    // de verdade é o banco (90 dias desde o último uso). Sem marcar: sem "expires", some ao fechar o navegador.
    ...(persistent ? { maxAge: 400 * 864e2 } : {}),
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await q('DELETE FROM sessions WHERE id = ?', [sha256(token)]);
  jar.delete(COOKIE);
}

/** "Sair de todos os aparelhos": apaga todas as sessões da pessoa, inclusive esta. */
export async function destroyAllSessions(userId) {
  await q('DELETE FROM sessions WHERE user_id = ?', [userId]);
  (await cookies()).delete(COOKIE);
}

export async function currentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const id = sha256(token);
  let row;
  try {
    row = await one(
      `SELECT u.id, u.email, u.name, u.must_change_password, u.is_admin, u.is_guest, s.persistent,
              (s.persistent = 1 AND (s.last_used_at IS NULL OR s.last_used_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ${RENEW_EVERY_MIN} MINUTE))) AS renew
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.id = ? AND s.expires_at > UTC_TIMESTAMP()`,
      [id]
    );
  } catch (e) {
    if (!isMissingColumn(e)) throw e;
    return one(
      `SELECT u.id, u.email, u.name, u.must_change_password, u.is_admin, u.is_guest
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.id = ? AND s.expires_at > UTC_TIMESTAMP()`,
      [id]
    );
  }
  if (row?.renew) {
    // sessão deslizante: cada uso empurra o vencimento mais 90 dias
    q(`UPDATE sessions SET last_used_at = UTC_TIMESTAMP(), expires_at = DATE_ADD(UTC_TIMESTAMP(), INTERVAL ${PERSISTENT_DAYS} DAY) WHERE id = ?`, [id]).catch(() => {});
  }
  return row;
}

/** Troca de senha: derruba a sessão de todos os aparelhos e recria só a deste, para quem trocou não ser deslogado. */
export async function renewSessionsAfterPasswordChange(user) {
  await q('DELETE FROM sessions WHERE user_id = ?', [user.id]);
  await createSession(user.id, { persistent: user.persistent == null ? true : !!user.persistent, quiet: true });
}

/** Para páginas: exige login e, se a senha for provisória, manda trocar. */
export async function requireUser({ allowTempPassword = false } = {}) {
  const user = await currentUser();
  if (!user) redirect('/entrar');
  if (user.must_change_password && !allowTempPassword) redirect('/primeiro-acesso');
  return user;
}

export function firstName(user) {
  const n = (user?.name || '').trim().split(/\s+/)[0];
  return n || (user?.email || '').split('@')[0];
}
