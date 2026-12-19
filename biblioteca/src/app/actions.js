'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { q, one, tx } from '@/lib/db';
import { createSession, destroySession, destroyAllSessions, renewSessionsAfterPasswordChange, checkPassword, hashPassword, currentUser } from '@/lib/auth';
import { sha256, randomToken } from '@/lib/crypto';
import { sendPasswordReset, sendTicketToSupport } from '@/lib/mail';
import { REASONS } from '@/lib/tickets';
import { rateLimited, clientIp } from '@/lib/ratelimit';

const MIN = 8;
const TOO_MANY = 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.';

export async function loginAction(_prev, form) {
  const email = String(form.get('email') || '').trim().toLowerCase();
  const password = String(form.get('password') || '');
  const manter = form.get('manter') === 'on'; // "Manter conectado neste aparelho"
  const ip = await clientIp();
  if (rateLimited(`login:${ip}`, { limit: 20, windowMs: 10 * 60_000 }) || (email && rateLimited(`login:${email}`, { limit: 8, windowMs: 10 * 60_000 }))) {
    return { email, manter, error: TOO_MANY };
  }
  const user = email && (await one('SELECT id, password_hash, must_change_password FROM users WHERE email = ?', [email]));
  // copiar a senha do e-mail pode trazer espaço/caractere invisível nas pontas: tenta como veio e limpa
  const limpa = password.replace(/^[\s\u200B-\u200D\uFEFF\u00A0]+|[\s\u200B-\u200D\uFEFF\u00A0]+$/g, '');
  const ok = user && ((await checkPassword(password, user.password_hash)) || (limpa !== password && (await checkPassword(limpa, user.password_hash))));
  if (!ok) {
    return { email, manter, error: 'E-mail ou senha não conferem. Confira a senha do e-mail de boas-vindas ou use "Esqueci minha senha".' };
  }
  await createSession(user.id, { persistent: manter });
  redirect(user.must_change_password ? '/primeiro-acesso' : '/');
}

export async function setPasswordAction(_prev, form) {
  const user = await currentUser();
  if (!user) redirect('/entrar');
  const a = String(form.get('password') || ''), b = String(form.get('password2') || '');
  if (a.length < MIN) return { error: `A senha precisa ter pelo menos ${MIN} caracteres.` };
  if (a !== b) return { error: 'As duas senhas não são iguais.' };
  await q('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?', [await hashPassword(a), user.id]);
  await renewSessionsAfterPasswordChange(user); // a senha mudou: sessões de outros aparelhos deixam de valer
  redirect('/');
}

export async function changePasswordAction(_prev, form) {
  const user = await currentUser();
  if (!user) redirect('/entrar');
  const row = await one('SELECT password_hash FROM users WHERE id = ?', [user.id]);
  if (!(await checkPassword(String(form.get('current') || ''), row.password_hash))) return { error: 'A senha atual não confere.' };
  const a = String(form.get('password') || ''), b = String(form.get('password2') || '');
  if (a.length < MIN) return { error: `A nova senha precisa ter pelo menos ${MIN} caracteres.` };
  if (a !== b) return { error: 'As duas senhas novas não são iguais.' };
  await q('UPDATE users SET password_hash = ? WHERE id = ?', [await hashPassword(a), user.id]);
  await renewSessionsAfterPasswordChange(user); // a senha mudou: sessões de outros aparelhos deixam de valer
  return { ok: 'Senha alterada. Os outros aparelhos conectados foram desconectados.' };
}

export async function forgotAction(_prev, form) {
  const email = String(form.get('email') || '').trim().toLowerCase();
  const ip = await clientIp();
  if (rateLimited(`forgot:${ip}`, { limit: 10, windowMs: 60 * 60_000 }) || (email && rateLimited(`forgot:${email}`, { limit: 4, windowMs: 60 * 60_000 }))) {
    return { error: TOO_MANY };
  }
  const user = email && (await one('SELECT id FROM users WHERE email = ?', [email]));
  if (user) {
    const token = randomToken();
    await q('INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 HOUR))', [sha256(token), user.id]);
    try { await sendPasswordReset({ to: email, token }); } catch { return { error: 'Não conseguimos enviar o e-mail agora. Tente de novo em alguns minutos.' }; }
  }
  // mesma resposta exista ou não a conta
  return { ok: 'Se este e-mail tem conta na biblioteca, enviamos um link para criar nova senha. Ele vale por 1 hora.' };
}

export async function resetAction(_prev, form) {
  const token = String(form.get('token') || '');
  const row = await one('SELECT user_id FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()', [sha256(token)]);
  if (!row) return { error: 'Este link expirou ou já foi usado. Peça um novo em "Esqueci minha senha".' };
  const a = String(form.get('password') || ''), b = String(form.get('password2') || '');
  if (a.length < MIN) return { error: `A senha precisa ter pelo menos ${MIN} caracteres.` };
  if (a !== b) return { error: 'As duas senhas não são iguais.' };
  await q('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?', [await hashPassword(a), row.user_id]);
  await q('UPDATE password_resets SET used_at = UTC_TIMESTAMP() WHERE token_hash = ?', [sha256(token)]);
  await q('DELETE FROM sessions WHERE user_id = ?', [row.user_id]);
  await createSession(row.user_id);
  redirect('/');
}

export async function openTicketAction(_prev, form) {
  const user = await currentUser();
  if (!user) redirect('/entrar');
  if (rateLimited(`ticket:${user.id}`, { limit: 10, windowMs: 60 * 60_000 })) return { error: TOO_MANY };
  const reason = String(form.get('reason') || '');
  const body = String(form.get('body') || '').trim();
  if (!REASONS[reason]) return { error: 'Escolha o motivo do contato.' };
  if (body.length < 5) return { error: 'Escreva sua mensagem.' };
  const ticketId = await tx(async (c) => {
    const r = await c.q('INSERT INTO tickets (user_id, reason) VALUES (?, ?)', [user.id, reason]);
    await c.q('INSERT INTO ticket_messages (ticket_id, author, body) VALUES (?, "cliente", ?)', [r.insertId, body]);
    return r.insertId;
  });
  try { await sendTicketToSupport({ ticketId, reason, body, customerEmail: user.email, customerName: user.name }); } catch {} // o chamado já foi salvo mesmo se o e-mail falhar
  revalidatePath('/suporte');
  return { ok: 'Chamado enviado. Acompanhe a resposta aqui mesmo, em "Meus chamados".' };
}

export async function checkInviteCodeAction(_prev, form) {
  const code = String(form.get('code') || '').trim();
  const ip = await clientIp();
  if (rateLimited(`convite:${ip}`, { limit: 15, windowMs: 60 * 60_000 })) return { error: TOO_MANY };
  if (!/^\d{6,10}$/.test(code)) return { error: 'Código inválido.' };
  const row = await one('SELECT id FROM invite_codes WHERE code = ? AND revoked_at IS NULL AND used_at IS NULL', [code]);
  if (!row) return { error: 'Código inválido, já usado ou cancelado.' };
  redirect(`/cadastro/${code}`);
}

export async function signupGuestAction(_prev, form) {
  const code = String(form.get('code') || '').trim();
  const name = String(form.get('name') || '').trim();
  const phone = String(form.get('phone') || '').trim() || null;
  const address = String(form.get('address') || '').trim() || null;
  const cpf = String(form.get('cpf') || '').trim() || null;
  const email = String(form.get('email') || '').trim().toLowerCase();
  const password = String(form.get('password') || '');
  const password2 = String(form.get('password2') || '');
  const ip = await clientIp();
  if (rateLimited(`cadastro:${ip}`, { limit: 10, windowMs: 60 * 60_000 })) return { error: TOO_MANY, code, name, phone, address, cpf, email };
  if (!name) return { error: 'Informe seu nome.', code, name, phone, address, cpf, email };
  if (!email.includes('@')) return { error: 'Informe um e-mail válido.', code, name, phone, address, cpf, email };
  if (password.length < MIN) return { error: `A senha precisa ter pelo menos ${MIN} caracteres.`, code, name, phone, address, cpf, email };
  if (password !== password2) return { error: 'As duas senhas não são iguais.', code, name, phone, address, cpf, email };
  if (await one('SELECT id FROM users WHERE email = ?', [email])) {
    return { error: 'Já existe uma conta com este e-mail. Se for sua conta, use "Esqueci minha senha".', code, name, phone, address, cpf, email };
  }
  const userId = await tx(async (c) => {
    const claimed = await c.q('UPDATE invite_codes SET used_at = UTC_TIMESTAMP() WHERE code = ? AND revoked_at IS NULL AND used_at IS NULL', [code]);
    if (!claimed.affectedRows) return null;
    const invite = (await c.q('SELECT collections_json FROM invite_codes WHERE code = ?', [code]))[0];
    const ins = await c.q(
      `INSERT INTO users (email, name, phone, cpf, address, password_hash, must_change_password, is_guest, guest_collections_json)
       VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?)`,
      [email, name, phone, cpf, address, await hashPassword(password), invite.collections_json]
    );
    await c.q('UPDATE invite_codes SET used_by_user_id = ? WHERE code = ?', [ins.insertId, code]);
    return ins.insertId;
  });
  if (!userId) return { error: 'Este código já foi usado ou não é mais válido.', code, name, phone, address, cpf, email };
  await createSession(userId);
  redirect('/');
}

export async function logoutAction() {
  await destroySession();
  redirect('/entrar');
}

export async function logoutAllAction() {
  const user = await currentUser();
  if (user) await destroyAllSessions(user.id);
  redirect('/entrar');
}

/** Troca o idioma ativo da biblioteca, só entre os idiomas que o cliente já tem liberados. */
export async function trocarIdiomaAction(form) {
  const user = await currentUser();
  if (!user) redirect('/entrar');
  const lang = String(form.get('lang') || '');
  const ok = await one('SELECT 1 AS ok FROM user_langs WHERE user_id = ? AND lang = ?', [user.id, lang]);
  if (ok) await q('UPDATE users SET lang = ? WHERE id = ?', [lang, user.id]);
  revalidatePath('/');
  redirect('/');
}
