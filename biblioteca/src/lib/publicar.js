import crypto from 'node:crypto';
import { q, one, tx } from '@/lib/db';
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

/**
 * Cria ou atualiza um produto de venda (ex.: Kiwify) e troca a lista de títulos que ele libera.
 * Nunca liga a liberação automática: isso é feito pelo José no painel (Produtos).
 * Devolve { status, body }.
 */
export async function ligarProduto(b) {
  if (!b || typeof b !== 'object') return { status: 400, body: { error: 'corpo JSON inválido' } };
  const app = process.env.APP_URL || 'https://biblioteca.institutoformare.com.br';
  const platform = String(b.platform || 'kiwify').toLowerCase().trim() || 'kiwify';
  const kid = String(b.kiwify_product_id || '').trim();
  const offer = String(b.kiwify_offer_id || '').trim();
  const name = String(b.name || '').trim();
  if (!kid || !name) return { status: 400, body: { error: 'kiwify_product_id e name são obrigatórios' } };

  const titlesIn = Array.isArray(b.titles) ? b.titles : [];
  if (!titlesIn.length) return { status: 400, body: { error: 'informe titles: lista de { slug, release_days } (veja listar_catalogo para os slugs)' } };

  const resolved = [];
  for (const t of titlesIn) {
    const slug = String(t?.slug || '').trim();
    if (!slug) return { status: 400, body: { error: 'cada item de titles precisa de slug' } };
    const row = await one('SELECT id, name, vol_label FROM titles WHERE slug = ?', [slug]);
    if (!row) return { status: 400, body: { error: `título "${slug}" não encontrado (veja listar_catalogo)` } };
    resolved.push({ id: row.id, slug, label: `${row.vol_label}: ${row.name}`, release_days: Math.max(0, parseInt(t.release_days, 10) || 0) });
  }

  let lang;
  if (b.lang !== undefined) {
    lang = idiomaValido(String(b.lang));
    if (!lang) return { status: 400, body: { error: 'lang deve ser: pt-BR, es ou en' } };
  }
  const checkout_url = b.checkout_url !== undefined ? (String(b.checkout_url).trim() || null) : undefined;
  const access_days = b.access_days !== undefined ? Math.max(1, parseInt(b.access_days, 10) || 365) : undefined;

  let product = await one('SELECT * FROM products WHERE platform = ? AND kiwify_product_id = ? AND kiwify_offer_id = ?', [platform, kid, offer]);
  let created = false;
  if (!product) {
    const r = await q(
      'INSERT INTO products (platform, kiwify_product_id, kiwify_offer_id, name, checkout_url, access_days, lang) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [platform, kid, offer, name, checkout_url ?? null, access_days ?? 365, lang || 'pt-BR']
    );
    product = await one('SELECT * FROM products WHERE id = ?', [r.insertId]);
    created = true;
  } else {
    const sets = ['name = ?'], vals = [name];
    if (checkout_url !== undefined) { sets.push('checkout_url = ?'); vals.push(checkout_url); }
    if (access_days !== undefined) { sets.push('access_days = ?'); vals.push(access_days); }
    if (lang !== undefined) { sets.push('lang = ?'); vals.push(lang); }
    await q(`UPDATE products SET ${sets.join(', ')} WHERE id = ?`, [...vals, product.id]);
    product = await one('SELECT * FROM products WHERE id = ?', [product.id]);
  }

  await tx(async (c) => {
    await c.q('DELETE FROM product_titles WHERE product_id = ?', [product.id]);
    for (const t of resolved) await c.q('INSERT INTO product_titles (product_id, title_id, release_days) VALUES (?, ?, ?)', [product.id, t.id, t.release_days]);
  });

  return { status: 200, body: {
    ok: true, id: product.id, criado: created,
    libera: resolved.map((t) => `${t.label} em ${t.release_days} dia(s)`),
    liberacao_automatica: !!product.auto_release,
    painel: `${app}/admin/produtos`,
    proximo_passo: product.auto_release
      ? 'Já está tudo ligado no painel; confira e está pronto.'
      : 'Confira no painel e, quando quiser que as compras entrem sozinhas, marque "Liberação automática".',
  } };
}
