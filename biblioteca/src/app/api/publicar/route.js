import crypto from 'node:crypto';
import { q, one } from '@/lib/db';
import { slugify } from '@/lib/admin';
import { rateLimited } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

/*
 * API de cadastro de títulos para a skill de publicação.
 * Autenticação: cabeçalho  Authorization: Bearer <token>  (gerado em Painel → Configurações; só o hash fica guardado).
 * O título SEMPRE entra como rascunho (não publicado). As páginas do flip e o PDF são enviados depois, pelo painel.
 *   GET  /api/publicar   -> coleções, produtos (para o botão Adquirir) e tipos aceitos
 *   POST /api/publicar   -> cria ou atualiza o título (chave: slug)
 */
const KINDS = ['livro', 'apostila', 'bonus'];
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const arr = (v) => (Array.isArray(v) ? v : String(v || '').split('\n')).map((x) => String(x).trim()).filter(Boolean);

async function autorizado(req) {
  const got = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!got) return false;
  const row = await one("SELECT v FROM settings WHERE k = 'publish_token_hash'").catch(() => null);
  if (!row?.v) return false;
  const a = Buffer.from(sha(got)), b = Buffer.from(row.v);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function guard(req) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'x';
  return rateLimited(`publicar:${ip}`, { limit: 60, windowMs: 10 * 60_000 });
}

export async function GET(req) {
  if (guard(req)) return Response.json({ error: 'muitas chamadas' }, { status: 429 });
  if (!(await autorizado(req))) return Response.json({ error: 'não autorizado' }, { status: 401 });
  const collections = await q('SELECT slug, name FROM collections ORDER BY sort, id');
  const products = await q('SELECT id, name FROM products ORDER BY name');
  const titles = await q('SELECT t.id, t.slug, t.vol_label, t.name, t.kind, t.published, c.slug AS collection FROM titles t JOIN collections c ON c.id = t.collection_id ORDER BY c.sort, t.sort, t.id');
  return Response.json({ kinds: KINDS, collections, products, titles });
}

export async function POST(req) {
  if (guard(req)) return Response.json({ error: 'muitas chamadas' }, { status: 429 });
  if (!(await autorizado(req))) return Response.json({ error: 'não autorizado' }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== 'object') return Response.json({ error: 'corpo JSON inválido' }, { status: 400 });

  const app = process.env.APP_URL || 'https://biblioteca.institutoformare.com.br';
  const kind = b.kind === undefined ? undefined : String(b.kind);
  if (kind !== undefined && !KINDS.includes(kind)) return Response.json({ error: `kind deve ser: ${KINDS.join(', ')}` }, { status: 400 });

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
  if (!existing && !col) return Response.json({ error: 'informe collection (slug existente) ou collection + collection_name para criar' }, { status: 400 });

  // produto do botão Adquirir: id ou parte do nome
  let buy;
  if (b.buy_product !== undefined && b.buy_product !== null && b.buy_product !== '') {
    const p = Number.isInteger(b.buy_product)
      ? await one('SELECT id FROM products WHERE id = ?', [b.buy_product])
      : await one('SELECT id FROM products WHERE name LIKE ? ORDER BY id LIMIT 1', [`%${String(b.buy_product)}%`]);
    if (!p) return Response.json({ error: `produto "${b.buy_product}" não encontrado (veja GET /api/publicar)` }, { status: 400 });
    buy = p.id;
  }

  if (!existing) {
    const vol = String(b.vol || '').trim(), name = String(b.name || '').trim();
    if (!vol || !name) return Response.json({ error: 'vol (rótulo, ex.: "Apostila Vol. 5") e name são obrigatórios' }, { status: 400 });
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
  if (sets.length) await q(`UPDATE titles SET ${sets.join(', ')} WHERE id = ?`, [...vals, existing.id]);

  return Response.json({
    ok: true, id: existing.id, slug: existing.slug, publicado: !!existing.published,
    painel: `${app}/admin/titulos/${existing.id}`,
    proximo_passo: 'Abra o link do painel, anexe o PDF (o flip é gerado no navegador), confira e marque Publicado.',
  });
}
