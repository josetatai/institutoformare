import crypto from 'node:crypto';
import { q, one } from '@/lib/db';
import { slugify } from '@/lib/admin';
import { idiomaValido } from '@/lib/idiomas';

export const KINDS = ['livro', 'apostila', 'bonus'];
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const arr = (v) => (Array.isArray(v) ? v : String(v || '').split('\n')).map((x) => String(x).trim()).filter(Boolean);

export async function tokenValido(got) {
  got = String(got || '').trim();
  if (!got) return false;
  const row = await one("SELECT v FROM settings WHERE k = 'publish_token_hash'").catch(() => null);
  if (!row?.v) return false;
  const a = Buffer.from(sha(got)), b = Buffer.from(row.v);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function catalogo() {
  const collections = await q('SELECT slug, name FROM collections ORDER BY sort, id');
  const products = await q('SELECT id, name FROM products ORDER BY name');
  const titles = await q(`SELECT t.id, t.slug, t.vol_label, t.name, t.kind, t.published, t.coming_soon, t.buy_product_id, p.name AS buy_product, c.slug AS collection
                            FROM titles t JOIN collections c ON c.id = t.collection_id
                            LEFT JOIN products p ON p.id = t.buy_product_id
                           ORDER BY c.sort, t.sort, t.id`);
  return { kinds: KINDS, collections, products, titles };
}

/** Cria ou atualiza um título como rascunho. Devolve { status, body }. */
export async function cadastrar(b) {
  if (!b || typeof b !== 'object') return { status: 400, body: { error: 'corpo JSON inválido' } };
  const app = process.env.APP_URL || 'https://biblioteca.institutoformare.com.br';
  const kind = b.kind === undefined ? undefined : String(b.kind);
  if (kind !== undefined && !KINDS.includes(kind)) return { status: 400, body: { error: `kind deve ser: ${KINDS.join(', ')}` } };

  let existing = b.slug ? await one('SELECT * FROM titles WHERE slug = ?', [String(b.slug)]) : null;

  // coleção: pelo slug; se não existir e vier collection_name, cria
  let col = null;
  if (b.collection) {
    col = await one('SELECT id, slug FROM collections WHERE slug = ?', [String(b.collection)]);
    if (!col && b.collection_name) {
      const sort = ((await one('SELECT COALESCE(MAX(sort), 0) + 1 AS n FROM collections')) || {}).n || 1;
      const r = await q('INSERT INTO collections (slug, name, sort, is_new) VALUES (?, ?, ?, 1)', [slugify(String(b.collection)), String(b.collection_name).trim(), sort]);
      col = { id: r.insertId, slug: slugify(String(b.collection)) };
    }
  }
  if (!existing && !col) return { status: 400, body: { error: 'informe collection (slug existente) ou collection + collection_name para criar' } };

  // produto do botão Adquirir: id ou parte do nome
  let buy;
  if (b.buy_product !== undefined && b.buy_product !== null && b.buy_product !== '') {
    const p = Number.isInteger(b.buy_product)
      ? await one('SELECT id FROM products WHERE id = ?', [b.buy_product])
      : await one('SELECT id FROM products WHERE name LIKE ? ORDER BY id LIMIT 1', [`%${String(b.buy_product)}%`]);
    if (!p) return { status: 400, body: { error: `produto "${b.buy_product}" não encontrado (liste os produtos antes)` } };
    buy = p.id;
  }

  if (!existing) {
    const vol = String(b.vol || '').trim(), name = String(b.name || '').trim();
    if (!vol || !name) return { status: 400, body: { error: 'vol (rótulo, ex.: "Apostila Vol. 5") e name são obrigatórios' } };
    let slug = slugify(String(b.slug || `${col.slug}-${vol}-${name}`));
    if (await one('SELECT id FROM titles WHERE slug = ?', [slug])) slug = `${slug}-${Date.now().toString(36)}`;
    const sort = ((await one('SELECT COALESCE(MAX(sort), 0) + 1 AS n FROM titles WHERE collection_id = ?', [col.id])) || {}).n || 1;
    const r = await q('INSERT INTO titles (slug, collection_id, vol_label, name, kind, sort, published) VALUES (?, ?, ?, ?, ?, ?, 0)', [slug, col.id, vol, name, kind || 'livro', sort]);
    existing = await one('SELECT * FROM titles WHERE id = ?', [r.insertId]);
  }

  // atualiza só o que veio; nunca mexe em publicado, páginas, PDF ou capa
  const sets = [], vals = [];
  const put = (c, v) => { sets.push(`${c} = ?`); vals.push(v); };
  if (b.vol !== undefined) put('vol_label', String(b.vol).trim());
  if (b.name !== undefined) put('name', String(b.name).trim());
  if (b.description !== undefined) put('description', String(b.description).trim() || null);
  if (b.includes !== undefined) put('includes_json', JSON.stringify(arr(b.includes)));
  if (b.toc !== undefined) put('toc_json', JSON.stringify(arr(b.toc)));
  if (kind !== undefined) put('kind', kind);
  if (col && existing.collection_id !== col.id) put('collection_id', col.id);
  if (buy !== undefined) put('buy_product_id', buy);
  if (b.sample_pages !== undefined) put('sample_pages', Math.max(0, parseInt(b.sample_pages, 10) || 0));
  if (b.coming_soon !== undefined) put('coming_soon', b.coming_soon ? 1 : 0);
  if (b.sort !== undefined) put('sort', parseInt(b.sort, 10) || 0);
  if (b.lang !== undefined) { const l = idiomaValido(String(b.lang)); if (!l) return { status: 400, body: { error: 'lang deve ser: pt-BR, es ou en' } }; put('lang', l); }
  if (sets.length) await q(`UPDATE titles SET ${sets.join(', ')} WHERE id = ?`, [...vals, existing.id]);

  return { status: 200, body: {
    ok: true, id: existing.id, slug: existing.slug, publicado: !!existing.published,
    painel: `${app}/admin/titulos/${existing.id}`,
    proximo_passo: 'Abra o link do painel, anexe o PDF (o flip é gerado no navegador), confira e marque Publicado.',
  } };
}
