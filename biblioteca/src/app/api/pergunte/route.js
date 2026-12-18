import { currentUser } from '@/lib/auth';
import { rateLimited, clientIp } from '@/lib/ratelimit';
import { responder, registrarFeedback, MIN_PERGUNTA, MAX_PERGUNTA } from '@/lib/pergunte';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MUITAS = 'Você fez muitas perguntas em pouco tempo. Aguarde alguns minutos.';

// Pergunta ao assistente. A chave da API e os detalhes de erro ficam só no servidor.
export async function POST(req) {
  const user = await currentUser();
  if (!user) return Response.json({ error: 'login' }, { status: 401 });

  const { pergunta } = await req.json().catch(() => ({}));
  const texto = String(pergunta || '').trim();
  if (texto.length < MIN_PERGUNTA || texto.length > MAX_PERGUNTA) {
    return Response.json({ tipo: 'invalida_pergunta', mensagem: `Escreva uma pergunta entre ${MIN_PERGUNTA} e ${MAX_PERGUNTA} caracteres.` }, { status: 400 });
  }

  // limite por IP, além do limite diário por pessoa (dentro de responder)
  if (rateLimited(`pergunte:${await clientIp()}`, { limit: 10, windowMs: 60 * 60_000 })) {
    return Response.json({ tipo: 'limite', mensagem: MUITAS }, { status: 429 });
  }

  try {
    return Response.json(await responder({ userId: user.id, pergunta: texto }));
  } catch (e) {
    console.error('[pergunte] falha inesperada:', e?.message);
    return Response.json({ tipo: 'erro', mensagem: 'O assistente está indisponível agora, tente em alguns minutos.' }, { status: 200 });
  }
}

// Marca a resposta como útil ou não útil.
export async function PATCH(req) {
  const user = await currentUser();
  if (!user) return Response.json({ error: 'login' }, { status: 401 });
  const { id, feedback } = await req.json().catch(() => ({}));
  const ok = await registrarFeedback(user.id, id, String(feedback || ''));
  return Response.json({ ok });
}
