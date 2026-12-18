import crypto from 'node:crypto';
import { PDFDocument, StandardFonts } from 'pdf-lib';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Teste de viabilidade (temporário): gera um PDF pequeno, renderiza no servidor e codifica em WebP.
// Mesma autorização do /api/instalar (x-setup-token).
export async function POST(req) {
  const token = process.env.SETUP_TOKEN;
  const got = req.headers.get('x-setup-token') || '';
  if (!token || got.length !== token.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(token))) {
    return Response.json({ error: 'não autorizado' }, { status: 403 });
  }
  const out = { etapas: [] };
  try {
    const t0 = Date.now();
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (let i = 1; i <= 5; i++) {
      const p = doc.addPage([595, 842]);
      p.drawText(`Pagina de teste ${i}`, { x: 60, y: 760, size: 28, font });
    }
    const bytes = await doc.save();
    out.etapas.push(`pdf gerado: ${bytes.length} bytes`);
    const { createCanvas } = await import('@napi-rs/canvas');
    out.etapas.push('canvas carregou');
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    globalThis.pdfjsWorker = await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
    out.etapas.push('pdfjs carregou');
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes), disableFontFace: true, useSystemFonts: false }).promise;
    const tams = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const vp = page.getViewport({ scale: 1.5 });
      const canvas = createCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
      await page.render({ canvasContext: canvas.getContext('2d'), canvas, viewport: vp }).promise;
      const webp = await canvas.encode('webp', 82);
      tams.push(webp.length);
      page.cleanup();
    }
    out.etapas.push(`render+webp ok: ${tams.join(', ')} bytes`);
    out.ms = Date.now() - t0;
    out.memoriaMB = Math.round(process.memoryUsage().rss / 1048576);
    out.node = process.version;
    return Response.json({ ok: true, ...out });
  } catch (e) {
    return Response.json({ ok: false, ...out, erro: String(e.message || e).slice(0, 300) }, { status: 500 });
  }
}
