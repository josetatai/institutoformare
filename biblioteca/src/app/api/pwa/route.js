import { headers } from 'next/headers';
import { currentUser } from '@/lib/auth';
import { logPwa, platformOf } from '@/lib/pwa';
import { rateLimited, clientIp } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

// Escolhas do convite de instalação: instalou, recusou (prompt nativo) ou dispensou (fechou o aviso).
export async function POST(req) {
  const user = await currentUser();
  if (!user) return Response.json({ error: 'login' }, { status: 401 });
  if (rateLimited(`pwa:${await clientIp()}`, { limit: 30, windowMs: 60 * 60_000 })) return Response.json({ error: 'muitas tentativas' }, { status: 429 });
  const { tipo } = await req.json().catch(() => ({}));
  if (!['instalou', 'recusou', 'dispensou'].includes(tipo)) return Response.json({ error: 'tipo inválido' }, { status: 400 });
  await logPwa(user.id, tipo, platformOf((await headers()).get('user-agent')));
  return Response.json({ ok: true });
}
