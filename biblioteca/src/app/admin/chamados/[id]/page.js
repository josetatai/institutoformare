import { notFound } from 'next/navigation';
import { q, one } from '@/lib/db';
import { br } from '@/lib/dates';
import { REASONS, STATUS_LABEL } from '@/lib/tickets';
import { ActionForm } from '@/components/admin/AdminClient';
import { replyTicketAction, closeTicketAction, reopenTicketAction } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function Chamado({ params }) {
  const { id } = await params;
  const t = await one(
    `SELECT t.*, u.email, u.name FROM tickets t JOIN users u ON u.id = t.user_id WHERE t.id = ?`,
    [id]
  );
  if (!t) notFound();
  const msgs = await q('SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY id', [id]);
  return (
    <>
      <p><a href="/admin/chamados">&larr; Todos os chamados</a></p>
      <h1>Chamado #{t.id} · {t.name || t.email}</h1>
      <p className="adm-help">{t.email} · {REASONS[t.reason] || t.reason} · aberto em {br(t.created_at)} · situação: <b>{STATUS_LABEL[t.status] || t.status}</b></p>

      <div className="msgs" style={{ marginBottom: 20 }}>
        {msgs.map((m) => (
          <div key={m.id} className={`msg ${m.author}`}>
            <div className="who">{m.author === 'suporte' ? 'Instituto Formare' : (t.name || t.email)} · {br(m.created_at)}</div>
            {m.body}
          </div>
        ))}
      </div>

      {t.status !== 'encerrado' && (
        <>
          <h2>Responder</h2>
          <ActionForm action={replyTicketAction} submit="Enviar resposta">
            <input type="hidden" name="ticket_id" value={t.id} />
            <div className="fld"><label htmlFor="body">Mensagem para o cliente</label><textarea id="body" name="body" rows={5} required /></div>
          </ActionForm>
        </>
      )}

      <div className="adm-inline" style={{ marginTop: 14 }}>
        {t.status !== 'encerrado'
          ? <form action={closeTicketAction}><input type="hidden" name="id" value={t.id} /><button className="btn sec" type="submit">Encerrar chamado</button></form>
          : <form action={reopenTicketAction}><input type="hidden" name="id" value={t.id} /><button className="btn sec" type="submit">Reabrir chamado</button></form>}
      </div>
    </>
  );
}
