import { requireUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { br } from '@/lib/dates';
import { REASONS, STATUS_LABEL } from '@/lib/tickets';
import { OpenTicketForm } from '@/components/Forms';
import Footer from '@/components/Footer';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Fale conosco · Biblioteca Formare' };

export default async function Suporte() {
  const user = await requireUser();
  const tickets = await q('SELECT * FROM tickets WHERE user_id = ? ORDER BY updated_at DESC', [user.id]);
  const msgsByTicket = {};
  if (tickets.length) {
    const rows = await q(
      `SELECT * FROM ticket_messages WHERE ticket_id IN (${tickets.map(() => '?').join(',')}) ORDER BY id`,
      tickets.map((t) => t.id)
    );
    for (const m of rows) (msgsByTicket[m.ticket_id] ||= []).push(m);
  }
  return (
    <>
      <header className="top"><div className="wrap bar"><a href="/" className="logo-chip"><img className="logo" src="/logo-biblioteca.webp" alt="Biblioteca Formare" /></a><div className="sp" /><a className="btn sec" href="/">Voltar à biblioteca</a></div></header>
      <main className="wrap acct">
        <h1>Fale conosco</h1>
        <p style={{ color: 'var(--muted)', marginTop: -10, marginBottom: 24 }}>Abra um chamado e acompanhe a resposta aqui mesmo. Você recebe um e-mail assim que respondermos.</p>

        <div className="box">
          <OpenTicketForm />
        </div>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19, marginTop: 36 }}>Meus chamados</h2>
        {tickets.length ? (
          <div className="tickets">
            {tickets.map((t) => (
              <div key={t.id} className="ticket">
                <span className={`tk-badge ${t.status}`}>{STATUS_LABEL[t.status] || t.status}</span>
                <div className="meta">Chamado #{t.id} · {REASONS[t.reason] || t.reason} · aberto em {br(t.created_at)}</div>
                <div className="msgs">
                  {(msgsByTicket[t.id] || []).map((m) => (
                    <div key={m.id} className={`msg ${m.author}`}>
                      <div className="who">{m.author === 'suporte' ? 'Instituto Formare' : 'Você'} · {br(m.created_at)}</div>
                      {m.body}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : <p className="empty">Você ainda não abriu nenhum chamado.</p>}
      </main>
      <Footer />
    </>
  );
}
