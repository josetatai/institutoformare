import { q } from './db';
import { addDays } from './dates';

const parse = (v) => (v == null ? [] : typeof v === 'string' ? JSON.parse(v) : v);

/**
 * Situação de um título para o usuário, a partir das liberações (grants).
 * ok: pode ler · wait: liberação programada · expired: acesso venceu · lock: não comprou
 */
export function titleStatus(grants, now = new Date()) {
  const active = grants.filter((g) => !g.revoked_at && new Date(g.expires_at) > now);
  const released = active.filter((g) => new Date(g.release_at) <= now);
  if (released.length) {
    return { status: 'ok', expiresAt: max(active.map((g) => g.expires_at)), grants: released };
  }
  if (active.length) {
    return { status: 'wait', releaseAt: min(active.map((g) => g.release_at)), expiresAt: max(active.map((g) => g.expires_at)), grants: active };
  }
  if (grants.some((g) => !g.revoked_at)) return { status: 'expired', expiredAt: max(grants.filter((g) => !g.revoked_at).map((g) => g.expires_at)) };
  return { status: 'lock' };
}

const max = (a) => new Date(Math.max(...a.map((d) => +new Date(d))));
const min = (a) => new Date(Math.min(...a.map((d) => +new Date(d))));

/** Catálogo completo com a situação de cada título para o usuário. */
export async function catalogFor(userId, { asCustomer = false } = {}) {
  const now = new Date();
  const u = (await q('SELECT is_admin, is_guest, guest_collections_json, lang FROM users WHERE id = ?', [userId]))[0] || {};
  // administrador vê e lê tudo, para conferir o conteúdo
  const isAdmin = !asCustomer && !!u.is_admin;
  const isGuest = !!u.is_guest;
  const guestCollections = isGuest ? parse(u.guest_collections_json) : null;
  const allTitles = await q(
    `SELECT t.*, c.slug AS col_slug, c.name AS col_name, c.sort AS col_sort, c.is_new AS col_new,
            c.color1, c.color2, c.color3, p.checkout_url
       FROM titles t
       JOIN collections c ON c.id = t.collection_id
       LEFT JOIN products p ON p.id = t.buy_product_id
      WHERE t.published = 1
      ORDER BY c.sort, t.sort, t.id`
  );
  // convidada só vê as coleções liberadas no código de convite que ela usou
  // cada cliente só vê os títulos do idioma dele; o administrador vê todos (a menos que esteja "vendo como cliente")
  const idioma = u.lang || 'pt-BR';
  const doIdioma = isAdmin ? allTitles : allTitles.filter((t) => (t.lang || 'pt-BR') === idioma);
  const titles = isGuest ? doIdioma.filter((t) => guestCollections.includes(t.collection_id)) : doIdioma;
  const grants = await q('SELECT * FROM grants WHERE user_id = ?', [userId]);
  const progress = await q('SELECT title_id, page, updated_at FROM reading_progress WHERE user_id = ?', [userId]);
  const atts = await q('SELECT * FROM attachments ORDER BY sort, id');
  const mine = new Set((await q('SELECT title_id FROM interests WHERE user_id = ?', [userId])).map((r) => r.title_id));

  return titles.map((t) => {
    const st = t.coming_soon
      ? { status: 'soon' }
      : isAdmin
      ? { status: 'ok', expiresAt: null, grants: [{ release_at: now, starts_at: new Date(0) }] }
      : isGuest
      // convidada tem acesso livre (sem compra) aos títulos das coleções liberadas para ela
      ? { status: 'ok', expiresAt: null, grants: [{ release_at: now, starts_at: new Date(0) }] }
      : titleStatus(grants.filter((g) => g.title_id === t.id), now);
    const pr = progress.find((p) => p.title_id === t.id);
    const anexos = atts
      .filter((a) => a.title_id === t.id)
      .map((a) => {
        let availableAt = null;
        if (st.status === 'ok' || st.status === 'wait') {
          // libera quando o título libera e os dias do anexo passam, pela compra mais favorável
          availableAt = min(st.grants.map((g) => Math.max(+new Date(g.release_at), +addDays(g.starts_at, a.release_days))));
        }
        return {
          id: a.id, name: a.name, mime: a.mime, size: a.size_bytes,
          ext: (a.file_name.split('.').pop() || '').toLowerCase(),
          availableAt, available: !!availableAt && availableAt <= now && st.status === 'ok',
        };
      });
    return {
      id: t.id, slug: t.slug, vol: t.vol_label, name: t.name, description: t.description,
      includes: parse(t.includes_json), toc: parse(t.toc_json),
      cover: t.cover_path, pageCount: t.page_count, pdfAvailable: !!(t.pdf_file && t.pdf_enabled),
      samplePages: Math.min(Number(t.sample_pages) || 0, Number(t.page_count) || 0), interested: mine.has(t.id),
      collection: { slug: t.col_slug, name: t.col_name, isNew: !!t.col_new, colors: [t.color1, t.color2, t.color3] },
      checkoutUrl: t.checkout_url,
      // bônus não é vendido à parte: vem junto com o produto principal
      bonus: t.kind === 'bonus',
      // guia/título que é bônus de outro livro (não é bônus na taxonomia de kind, mas não se vende à parte)
      bonusDoLivro: !!t.bonus_do_livro,
      status: st.status, expiresAt: st.expiresAt || null, releaseAt: st.releaseAt || null, expiredAt: st.expiredAt || null,
      progressPage: pr?.page || 0, progressAt: pr?.updated_at || null,
      anexos,
    };
  })
    // bônus não aparece na vitrine de quem não tem: só é citado na página do produto principal
    .filter((t) => !(t.bonus && (t.status === 'lock' || t.status === 'expired')));
}

/** Acesso de leitura a um título (para servir páginas e anexos). */
export async function canRead(userId, titleId) {
  const u = (await q('SELECT is_admin, is_guest, guest_collections_json, lang FROM users WHERE id = ?', [userId]))[0];
  if (!u) return false;
  if (u.is_admin) return true;
  const t = (await q('SELECT collection_id, lang FROM titles WHERE id = ?', [titleId]))[0];
  if (!t) return false;
  // idioma que o cliente nunca comprou: nunca (o idioma do título tem de estar na lista dele)
  const meus = (await q('SELECT lang FROM user_langs WHERE user_id = ?', [userId])).map((r) => r.lang);
  if (!meus.includes(t.lang || 'pt-BR') && (t.lang || 'pt-BR') !== (u.lang || 'pt-BR')) return false;
  if (u.is_guest) return parse(u.guest_collections_json).includes(t.collection_id);
  const grants = await q('SELECT * FROM grants WHERE user_id = ? AND title_id = ?', [userId, titleId]);
  return titleStatus(grants).status === 'ok';
}

/**
 * Ids dos títulos que o usuário pode LER agora — a mesma regra de canRead(), em lista.
 * Usado para filtrar no SQL o que o assistente pode consultar: o conteúdo de um livro
 * não liberado nunca sai do banco.
 */
export async function readableTitleIds(userId) {
  const u = (await q('SELECT is_admin, is_guest, guest_collections_json, lang FROM users WHERE id = ?', [userId]))[0];
  if (!u) return [];
  const idioma = u.lang || 'pt-BR';
  if (u.is_admin) return (await q('SELECT id FROM titles WHERE published = 1')).map((t) => t.id);
  if (u.is_guest) {
    const cols = parse(u.guest_collections_json);
    if (!cols.length) return [];
    const marks = cols.map(() => '?').join(',');
    return (await q(`SELECT id FROM titles WHERE published = 1 AND lang = ? AND collection_id IN (${marks})`, [idioma, ...cols])).map((t) => t.id);
  }
  const grants = await q('SELECT * FROM grants WHERE user_id = ?', [userId]);
  if (!grants.length) return [];
  const porTitulo = new Map();
  for (const g of grants) {
    if (!porTitulo.has(g.title_id)) porTitulo.set(g.title_id, []);
    porTitulo.get(g.title_id).push(g);
  }
  const liberados = [...porTitulo.entries()].filter(([, gs]) => titleStatus(gs).status === 'ok').map(([id]) => id);
  if (!liberados.length) return [];
  const marks = liberados.map(() => '?').join(',');
  return (await q(`SELECT id FROM titles WHERE published = 1 AND lang = ? AND id IN (${marks})`, [idioma, ...liberados])).map((t) => t.id);
}

/** Serializa datas para passar a componentes de cliente. */
export const toClient = (items) => JSON.parse(JSON.stringify(items));

/** Idiomas liberados do cliente e o ativo (o que a biblioteca mostra agora). */
export async function idiomasDoCliente(userId) {
  const u = (await q('SELECT lang FROM users WHERE id = ?', [userId]))[0];
  const ativo = u?.lang || 'pt-BR';
  const lista = (await q('SELECT lang FROM user_langs WHERE user_id = ?', [userId])).map((r) => r.lang);
  if (!lista.includes(ativo)) lista.push(ativo);
  return { ativo, lista };
}
