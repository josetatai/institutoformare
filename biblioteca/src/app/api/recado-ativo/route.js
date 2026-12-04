import { currentUser } from '@/lib/auth';
import { q } from '@/lib/db';

// GET: o próximo recado ativo que esse cliente ainda não viu (todos ou dirigido a ele).
export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ recado: null });
  const rows = await q(
    `SELECT r.id, r.body, r.image_file
       FROM recados r
       LEFT JOIN recado_vistos v ON v.recado_id = r.id AND v.user_id = ?
      WHERE r.active = 1
        AND (r.target_type = 'todos' OR r.target_user_id = ?)
        AND v.recado_id IS NULL
      ORDER BY r.created_at ASC
      LIMIT 1`,
    [user.id, user.id]
  );
  const r = rows[0];
  if (!r) return Response.json({ recado: null });
  return Response.json({
    recado: { id: r.id, body: r.body, image_url: r.image_file ? `/api/recado-imagens/${r.image_file}` : null },
  });
}

// POST { id }: marca esse recado como visto pro cliente logado, pra nunca mais aparecer.
export async function POST(req) {
  const user = await currentUser();
  if (!user) return Response.json({ error: 'não autenticado' }, { status: 401 });
  const { id } = await req.json().catch(() => ({}));
  if (!Number.isFinite(Number(id))) return Response.json({ error: 'id inválido' }, { status: 400 });
  await q('INSERT IGNORE INTO recado_vistos (recado_id, user_id) VALUES (?, ?)', [Number(id), user.id]);
  return Response.json({ ok: true });
}
