import { adminOrNull } from '@/lib/admin';
import { q } from '@/lib/db';

// GET ?q=termo — busca clientes por nome ou e-mail, pra escolher o destinatário de um recado.
export async function GET(req) {
  if (!(await adminOrNull())) return Response.json({ error: 'só administrador' }, { status: 403 });
  const term = (new URL(req.url).searchParams.get('q') || '').trim();
  if (term.length < 2) return Response.json({ items: [] });
  const like = `%${term}%`;
  const items = await q(
    'SELECT id, email, name FROM users WHERE email LIKE ? OR name LIKE ? ORDER BY email LIMIT 20',
    [like, like]
  );
  return Response.json({ items });
}
