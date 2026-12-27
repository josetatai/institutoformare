import fs from 'node:fs/promises';
import path from 'node:path';
import { q } from '@/lib/db';
import { storageDir } from '@/lib/storage';

/*
 * Conferência só de leitura para a varredura de produto: o que cada produto de venda libera,
 * se está tudo pronto para entregar e se os avisos de venda estão chegando.
 * Nunca devolve nome, e-mail ou telefone de cliente.
 */
const semContato = (s) => String(s || '').replace(/[^\s@<>"']+@[^\s@<>"']+/g, '[e-mail]').slice(0, 200);
const iso = (d) => (d ? new Date(d).toISOString() : null);
const existe = (...p) => fs.access(path.join(storageDir(), ...p)).then(() => true, () => false);

async function conferirTitulo(t) {
  const paginas = await fs.readdir(path.join(storageDir(), 'livros', path.basename(t.slug)))
    .then((l) => l.filter((f) => /^\d+\.webp$/.test(f)).length, () => 0);
  const pdf = t.pdf_file ? await existe('pdfs', path.basename(t.pdf_file)) : false;
  const capaNoDisco = /^\/api\/capas\//.test(t.cover_path || '')
    ? await existe('capas', path.basename(t.cover_path.split('?')[0])) : !!t.cover_path;
  const anexos = await q('SELECT file_name FROM attachments WHERE title_id = ?', [t.id]);
  let anexosFaltando = 0;
  for (const a of anexos) if (!(await existe('anexos', path.basename(t.slug), path.basename(a.file_name)))) anexosFaltando++;

  const problemas = [];
  if (!t.published) problemas.push('título não publicado: não aparece na estante');
  if (t.coming_soon) problemas.push('marcado como "Em breve"');
  if (!paginas && !anexos.length && !pdf) problemas.push('sem conteúdo: nem páginas, nem PDF, nem anexos');
  if (t.page_count !== paginas) problemas.push(`páginas no cadastro (${t.page_count}) diferentes das gravadas (${paginas})`);
  if (t.pdf_enabled && t.pdf_file && !pdf) problemas.push('PDF cadastrado, mas o arquivo não existe');
  if (anexosFaltando) problemas.push(`${anexosFaltando} anexo(s) sem arquivo`);
  if (t.kind !== 'bonus' && !capaNoDisco) problemas.push('sem capa');
  return {
    slug: t.slug, rotulo: t.vol_label, nome: t.name, tipo: t.kind, idioma: t.lang, publicado: !!t.published, em_breve: !!t.coming_soon,
    capa: capaNoDisco, paginas_cadastro: t.page_count, paginas_gravadas: paginas,
    pdf_ligado: !!t.pdf_enabled, pdf_no_servidor: pdf, anexos: anexos.length, amostra: t.sample_pages, problemas,
  };
}

export async function conferirLigacoes({ kiwify_product_ids, pedidos } = {}) {
  const ids = (Array.isArray(kiwify_product_ids) ? kiwify_product_ids : []).map((x) => String(x).trim()).filter(Boolean).slice(0, 200);
  const peds = (Array.isArray(pedidos) ? pedidos : []).map((x) => String(x).trim()).filter(Boolean).slice(0, 100);
  const marcas = (l) => l.map(() => '?').join(',');

  const produtos = await q(
    `SELECT * FROM products ${ids.length ? `WHERE kiwify_product_id IN (${marcas(ids)})` : ''} ORDER BY id`, ids);
  const ligs = await q('SELECT product_id, title_id, release_days FROM product_titles');
  const usados = new Set(ligs.filter((l) => produtos.some((p) => p.id === l.product_id)).map((l) => l.title_id));
  const titulos = new Map();
  for (const t of await q('SELECT * FROM titles ORDER BY id')) if (usados.has(t.id)) titulos.set(t.id, await conferirTitulo(t));

  const saida = produtos.map((p) => {
    const libera = ligs.filter((l) => l.product_id === p.id).map((l) => ({ slug: titulos.get(l.title_id)?.slug, dias: l.release_days, titulo: titulos.get(l.title_id) }));
    const problemas = [];
    if (!libera.length) problemas.push('não libera nenhum título');
    if (!p.auto_release) problemas.push('liberação automática desligada: a compra não entrega sozinha');
    if (!p.checkout_url) problemas.push('sem link de checkout');
    if (p.access_days < 1) problemas.push('prazo de acesso inválido');
    for (const l of libera) {
      if (l.titulo?.idioma !== p.lang) problemas.push(`${l.slug}: idioma diferente do produto`);
      for (const x of l.titulo?.problemas || []) problemas.push(`${l.slug}: ${x}`);
    }
    return {
      id: p.id, plataforma: p.platform, kiwify_product_id: p.kiwify_product_id, kiwify_offer_id: p.kiwify_offer_id || null, nome: p.name, checkout_url: p.checkout_url,
      preco_que_identifica: p.kiwify_price_cents, dias_de_acesso: p.access_days, liberacao_automatica: !!p.auto_release,
      libera: libera.map(({ slug, dias }) => ({ slug, dias })), entrega_ok: problemas.length === 0, problemas,
    };
  });

  const [av] = await q(
    `SELECT MAX(CASE WHEN event_kind = 'approved' AND signature_ok = 1 THEN received_at END) AS ultima,
            SUM(event_kind = 'approved' AND signature_ok = 1) AS compras,
            SUM(signature_ok = 1 AND processed_at IS NULL) AS pendentes, SUM(signature_ok = 0) AS recusados
       FROM webhook_events WHERE received_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY`);
  const motivos = await q(
    `SELECT error, COUNT(*) AS n, MAX(received_at) AS ultimo FROM webhook_events
      WHERE received_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY AND signature_ok = 1 AND processed_at IS NULL
      GROUP BY error ORDER BY n DESC LIMIT 20`);

  const r = {
    conferido_em: new Date().toISOString(),
    ids_sem_cadastro: ids.filter((i) => !produtos.some((p) => p.kiwify_product_id === i)),
    produtos: saida,
    titulos: [...titulos.values()],
    avisos_30_dias: {
      ultima_compra_recebida: iso(av?.ultima), compras_recebidas: Number(av?.compras || 0), pendentes: Number(av?.pendentes || 0), assinatura_recusada: Number(av?.recusados || 0),
      motivos_pendentes: motivos.map((m) => ({ motivo: semContato(m.error), vezes: Number(m.n), ultimo: iso(m.ultimo) })),
    },
  };
  if (peds.length) {
    const ev = await q(`SELECT order_id, MAX(processed_at IS NOT NULL) AS ok FROM webhook_events WHERE event_kind = 'approved' AND signature_ok = 1 AND order_id IN (${marcas(peds)}) GROUP BY order_id`, peds);
    const gr = await q(`SELECT order_id, COUNT(*) AS n, SUM(revoked_at IS NOT NULL) AS bloqueados FROM grants WHERE order_id IN (${marcas(peds)}) GROUP BY order_id`, peds);
    r.pedidos = peds.map((o) => {
      const e = ev.find((x) => x.order_id === o), g = gr.find((x) => x.order_id === o);
      return { pedido: o, aviso_recebido: !!e, aviso_processado: !!Number(e?.ok || 0), titulos_liberados: Number(g?.n || 0), titulos_bloqueados: Number(g?.bloqueados || 0) };
    });
  }
  return r;
}
