import fs from 'node:fs/promises';
import path from 'node:path';
import { adminOrNull } from '@/lib/admin';
import { storageDir } from '@/lib/storage';
import { sniffImageType } from '@/lib/filesig';

const TYPES = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

// POST form-data: file. Salva a imagem antes do recado existir; o filename volta pro form de criação.
export async function POST(req) {
  if (!(await adminOrNull())) return Response.json({ error: 'só administrador' }, { status: 403 });
  const form = await req.formData();
  const file = form.get('file');
  if (!file || typeof file === 'string') return Response.json({ error: 'dados inválidos' }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return Response.json({ error: 'Use imagem JPG, PNG ou WebP.' }, { status: 400 });
  if (file.size > 5 * 1048576) return Response.json({ error: 'Imagem acima de 5 MB.' }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  if (sniffImageType(bytes) !== file.type) return Response.json({ error: 'O arquivo não é uma imagem válida desse tipo.' }, { status: 400 });
  const dir = path.join(storageDir(), 'recados');
  await fs.mkdir(dir, { recursive: true });
  const name = `recado-${Date.now()}.${ext}`;
  await fs.writeFile(path.join(dir, name), bytes);
  return Response.json({ ok: true, file: name, url: `/api/recado-imagens/${name}` });
}
