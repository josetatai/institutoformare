import { handleWebhook } from '@/lib/webhook';

export const dynamic = 'force-dynamic';

// /api/webhooks/kiwify, /api/webhooks/hotmart, ... uma rota para todas as plataformas
export async function POST(req, { params }) {
  const { platform } = await params;
  return handleWebhook(req, platform);
}
