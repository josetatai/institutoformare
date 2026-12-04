import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { currentUser } from '@/lib/auth';
import { storageDir } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const FILE = () => path.join(storageDir(), 'videos', 'boas-vindas.mp4');

// Vídeo de boas-vindas (explica como a plataforma funciona), com suporte a Range para permitir avançar/voltar.
export async function GET(req) {
  const user = await currentUser();
  if (!user) return new Response('Faça login', { status: 401 });
  let size;
  try { size = (await fsp.stat(FILE())).size; }
  catch { return new Response('Vídeo não encontrado no servidor', { status: 404 }); }

  const range = req.headers.get('range');
  const base = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600' };
  if (!range) {
    return new Response(fs.createReadStream(FILE()), { headers: { ...base, 'Content-Length': String(size) } });
  }
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const start = m?.[1] ? parseInt(m[1], 10) : 0;
  const end = m?.[2] ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
  if (!(start <= end) || start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(fs.createReadStream(FILE(), { start, end }), {
    status: 206,
    headers: { ...base, 'Content-Length': String(end - start + 1), 'Content-Range': `bytes ${start}-${end}/${size}` },
  });
}
