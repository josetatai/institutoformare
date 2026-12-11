import { rateLimited } from '@/lib/ratelimit';
import { tokenValido, catalogo, cadastrar } from '@/lib/publicar';

export const dynamic = 'force-dynamic';

/*
 * API de cadastro de títulos (rascunho). Autenticação: Authorization: Bearer <token de Painel → Configurações>.
 *   GET  -> coleções, produtos e títulos     POST -> cria/atualiza o título (chave: slug)
 */
const bearer = (req) => (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
const limit = (req) => rateLimited(`publicar:${req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'x'}`, { limit: 60, windowMs: 10 * 60_000 });

export async function GET(req) {
  if (limit(req)) return Response.json({ error: 'muitas chamadas' }, { status: 429 });
  if (!(await tokenValido(bearer(req)))) return Response.json({ error: 'não autorizado' }, { status: 401 });
  return Response.json(await catalogo());
}

export async function POST(req) {
  if (limit(req)) return Response.json({ error: 'muitas chamadas' }, { status: 429 });
  if (!(await tokenValido(bearer(req)))) return Response.json({ error: 'não autorizado' }, { status: 401 });
  const r = await cadastrar(await req.json().catch(() => null));
  return Response.json(r.body, { status: r.status });
}
