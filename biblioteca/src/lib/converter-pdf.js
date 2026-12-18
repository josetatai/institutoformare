import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { one, q } from '@/lib/db';
import { storageDir } from '@/lib/storage';

/*
 * Conversão de PDF no servidor (mesmo resultado do "Enviar PDF" do painel):
 * páginas WebP de 1240 px para o flipbook, PDF original para download e texto de cada
 * página para o assistente "Pergunte à Biblioteca". Nunca publica nem muda a situação do título.
 * O PDF chega por TUS em public_html (como os pacotes de conteúdo) e é movido para a pasta privada.
 * Roda em segundo plano; o andamento fica em STORAGE_DIR/conversoes/<slug>.json.
 */
const LARGURA = 1240;
const QUALIDADE = 82;
const emAndamento = new Set();

const statusFile = (slug) => path.join(storageDir(), 'conversoes', `${slug}.json`);
async function gravarStatus(slug, dados) {
  await fs.mkdir(path.dirname(statusFile(slug)), { recursive: true });
  await fs.writeFile(statusFile(slug), JSON.stringify({ ...dados, atualizado: new Date().toISOString() }));
}
export async function statusConversao(slug) {
  try { return JSON.parse(await fs.readFile(statusFile(String(slug).replace(/[^\w.-]/g, '')), 'utf8')); }
  catch { return { estado: 'nenhuma' }; }
}

function textoDaPagina(tc) {
  const linhas = new Map();
  for (const it of tc.items || []) {
    if (typeof it.str !== 'string' || !it.str.trim()) continue;
    const y = Math.round(it.transform?.[5] ?? 0);
    const altura = Math.abs(it.transform?.[3] ?? 0) || it.height || 0;
    const chave = Math.round(y / 3);
    const l = linhas.get(chave) || { y, altura: 0, partes: [] };
    l.partes.push(it.str);
    l.altura = Math.max(l.altura, altura);
    linhas.set(chave, l);
  }
  const ord = [...linhas.values()].sort((a, b) => b.y - a.y)
    .map((l) => ({ t: l.partes.join(' ').replace(/\s+/g, ' ').trim(), altura: l.altura })).filter((l) => l.t);
  const alturas = ord.map((l) => l.altura).filter(Boolean).sort((a, b) => a - b);
  const mediana = alturas.length ? alturas[Math.floor(alturas.length / 2)] : 0;
  const titulo = ord.find((l) => mediana && l.altura > mediana * 1.35 && l.t.length >= 3 && l.t.length <= 90);
  return { texto: ord.map((l) => l.t).join('\n'), secao: titulo?.t || '' };
}

async function executar(t, origem) {
  const slug = t.slug;
  const base = path.join(storageDir(), 'livros');
  const tmp = path.join(base, `${slug}.novo`);
  try {
    await gravarStatus(slug, { estado: 'convertendo', pagina: 0, total: 0 });
    const { createCanvas } = await import('@napi-rs/canvas');
    globalThis.pdfjsWorker = await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const dados = new Uint8Array(await fs.readFile(origem));
    const doc = await pdfjs.getDocument({ data: dados, disableFontFace: true, useSystemFonts: false }).promise;
    const total = doc.numPages;
    await fs.rm(tmp, { recursive: true, force: true });
    await fs.mkdir(tmp, { recursive: true });
    let comTexto = 0;
    await q('DELETE FROM conteudo_paginas WHERE volume_id = ? AND pagina > ?', [t.id, total]).catch(() => {});
    for (let i = 1; i <= total; i++) {
      const page = await doc.getPage(i);
      const vp1 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: LARGURA / vp1.width });
      const canvas = createCanvas(Math.round(vp.width), Math.round(vp.height));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, canvas, viewport: vp }).promise;
      await fs.writeFile(path.join(tmp, `${String(i).padStart(3, '0')}.webp`), await canvas.encode('webp', QUALIDADE));
      try {
        const { texto, secao } = textoDaPagina(await page.getTextContent());
        const limpo = texto.replace(/\u0000/g, '').trim().slice(0, 20000);
        if (limpo) {
          await q(
            `INSERT INTO conteudo_paginas (produto_id, volume_id, pagina, titulo_secao, texto, origem)
             VALUES (?, ?, ?, ?, ?, 'pdf')
             ON DUPLICATE KEY UPDATE produto_id = VALUES(produto_id), titulo_secao = VALUES(titulo_secao), texto = VALUES(texto), origem = 'pdf'`,
            [t.buy_product_id || null, t.id, i, secao.slice(0, 255) || null, limpo]
          );
          comTexto++;
        }
      } catch { /* página sem texto */ }
      page.cleanup();
      if (i % 5 === 0 || i === total) await gravarStatus(slug, { estado: 'convertendo', pagina: i, total });
    }
    // troca a pasta do livro de uma vez só
    const final = path.join(base, slug);
    const antigo = path.join(base, `${slug}.antigo`);
    await fs.rm(antigo, { recursive: true, force: true });
    await fs.rename(final, antigo).catch(() => {});
    await fs.rename(tmp, final);
    await fs.rm(antigo, { recursive: true, force: true });
    await q('UPDATE titles SET page_count = ? WHERE id = ?', [total, t.id]);
    if (!t.cover_path) {
      const capas = path.join(storageDir(), 'capas');
      await fs.mkdir(capas, { recursive: true });
      const nome = `${slug}-${Date.now()}.webp`;
      await fs.copyFile(path.join(final, '001.webp'), path.join(capas, nome));
      await q('UPDATE titles SET cover_path = ? WHERE id = ?', [`/api/capas/${nome}`, t.id]);
    }
    // PDF original para download
    const pdfs = path.join(storageDir(), 'pdfs');
    await fs.mkdir(pdfs, { recursive: true });
    await fs.copyFile(origem, path.join(pdfs, `${slug}.pdf`));
    await q('UPDATE titles SET pdf_file = ? WHERE id = ?', [`${slug}.pdf`, t.id]);
    await fs.rm(origem, { force: true });
    await gravarStatus(slug, { estado: 'pronto', pagina: total, total, comTexto, memoriaMB: Math.round(process.memoryUsage().rss / 1048576) });
  } catch (e) {
    await fs.rm(tmp, { recursive: true, force: true }).catch(() => {});
    await gravarStatus(slug, { estado: 'erro', erro: String(e?.message || e).slice(0, 300) }).catch(() => {});
  } finally {
    emAndamento.delete(slug);
  }
}

/** Valida e dispara a conversão em segundo plano. Devolve { status, body }. */
export async function iniciarConversao(slugIn, arquivo) {
  const slug = String(slugIn || '');
  if (!/^[\w.-]+\.pdf$/.test(String(arquivo || ''))) return { status: 400, body: { error: 'arquivo deve ser um .pdf (só o nome, sem pasta)' } };
  const t = await one('SELECT id, slug, cover_path, buy_product_id FROM titles WHERE slug = ?', [slug]);
  if (!t) return { status: 404, body: { error: 'título não encontrado (cadastre antes)' } };
  if (emAndamento.has(slug)) return { status: 409, body: { error: 'já há uma conversão deste título em andamento' } };
  const host = new URL(process.env.APP_URL || 'https://biblioteca.institutoformare.com.br').hostname;
  const origem = path.join(process.env.PUBLIC_HTML_DIR || path.join(os.homedir(), 'domains', host, 'public_html'), arquivo);
  const head = await fs.open(origem, 'r').then(async (fh) => { const b = Buffer.alloc(5); await fh.read(b, 0, 5, 0); await fh.close(); return b.toString('latin1'); }).catch(() => null);
  if (head === null) return { status: 404, body: { error: `arquivo ${arquivo} não encontrado no servidor` } };
  if (head !== '%PDF-') return { status: 400, body: { error: 'o arquivo não é um PDF' } };
  emAndamento.add(slug);
  executar(t, origem); // segundo plano de propósito
  return { status: 202, body: { ok: true, slug, mensagem: 'conversão iniciada; consulte status_conversao' } };
}
