import { adminOrNull } from '@/lib/admin';
import { one, q } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_CHARS = 20_000;   // uma página de livro cabe folgado
const MAX_PAGINAS = 40;     // por lote

/*
 * Guarda o texto do livro, página por página, para o assistente "Pergunte à Biblioteca".
 * O texto sai do próprio PDF, no navegador do administrador (nenhuma biblioteca nova no servidor).
 * POST json: { titleId, paginas: [{ pagina, texto, secao }], total? }
 * Com "total", apaga as páginas que sobraram de uma versão mais longa do livro.
 */
export async function POST(req) {
  if (!(await adminOrNull())) return Response.json({ error: 'só administrador' }, { status: 403 });
  const { titleId, paginas, total } = await req.json().catch(() => ({}));
  const t = await one('SELECT id, buy_product_id FROM titles WHERE id = ?', [Number(titleId)]);
  if (!t) return Response.json({ error: 'título não encontrado' }, { status: 404 });
  const lista = Array.isArray(paginas) ? paginas : [];
  if (lista.length > MAX_PAGINAS) return Response.json({ error: 'lote grande demais' }, { status: 400 });

  let gravadas = 0;
  try {
    for (const p of lista) {
      const n = Number(p?.pagina);
      const texto = String(p?.texto || '').replace(/\u0000/g, '').trim().slice(0, MAX_CHARS);
      if (!Number.isInteger(n) || n < 1 || n > 5000 || !texto) continue; // página sem texto (imagem) não entra
      const secao = String(p?.secao || '').replace(/\s+/g, ' ').trim().slice(0, 255) || null;
      await q(
        `INSERT INTO conteudo_paginas (produto_id, volume_id, pagina, titulo_secao, texto, origem)
         VALUES (?, ?, ?, ?, ?, 'pdf')
         ON DUPLICATE KEY UPDATE produto_id = VALUES(produto_id), titulo_secao = VALUES(titulo_secao), texto = VALUES(texto), origem = 'pdf'`,
        [t.buy_product_id || null, t.id, n, secao, texto]
      );
      gravadas++;
    }
    if (Number.isInteger(Number(total)) && Number(total) > 0) {
      await q('DELETE FROM conteudo_paginas WHERE volume_id = ? AND pagina > ?', [t.id, Number(total)]);
    }
  } catch (e) {
    if (e?.code === 'ER_NO_SUCH_TABLE') return Response.json({ error: 'a tabela do assistente ainda não existe no banco: rode a instalação' }, { status: 409 });
    console.error('[indexar] falha:', e?.message);
    return Response.json({ error: 'não foi possível gravar o texto' }, { status: 500 });
  }

  const r = await one('SELECT COUNT(*) AS c FROM conteudo_paginas WHERE volume_id = ?', [t.id]).catch(() => null);
  return Response.json({ ok: true, gravadas, indexadas: Number(r?.c) || 0 });
}
