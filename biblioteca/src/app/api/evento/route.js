import { currentUser } from '@/lib/auth';
import { one } from '@/lib/db';
import { logEvent } from '@/lib/events';

export const dynamic = 'force-dynamic';

// Eventos da tela: abrir a janela de um título e clicar em "Adquirir".
export async function POST(req) {
  const user = await currentUser();
  if (!user) return Response.json({ error: 'login' }, { status: 401 });
  const { tipo, slug, owned } = await req.json().catch(() => ({}));
  if (!['abrir', 'checkout'].includes(tipo)) return Response.json({ error: 'tipo inválido' }, { status: 400 });
  const t = await one('SELECT id FROM titles WHERE slug = ? AND published = 1', [String(slug || '')]);
  if (!t) return Response.json({ error: 'título não encontrado' }, { status: 404 });
  await logEvent(user.id, tipo, t.id, !!owned, tipo === 'abrir' ? 10 : 1);
  return Response.json({ ok: true });
}
