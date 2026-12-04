import { q } from '@/lib/db';
import { br } from '@/lib/dates';
import { REASONS, STATUS_LABEL } from '@/lib/tickets';

export const dynamic = 'force-dynamic';

export default async function Chamados({ searchParams }) {
  const { status = '' } = await searchParams;
  const where = status ? 'WHERE t.status = ?' : '';
  const params = status ? [status] : [];
  const rows = await q(
    `SELECT t.id, t.reason, t.status, t.updated_at, u.email, u.name,
            (SELECT body FROM ticket_messages m WHERE m.ticket_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_body,
            (SELECT COUNT(*) FROM ticket_messages m WHERE m.ticket_id = t.id) AS n_msgs
       FROM tickets t JOIN users u ON u.id = t.user_id
       ${where}
       ORDER BY t.status = 'aberto' DESC, t.updated_at DESC
       LIMIT 200`,
    params
  );
  const abertos = rows.filter((r) => r.status === 'aberto').length;
  const tabs = [['', 'Todos'], ['aberto', 'Aguardando resposta'], ['respondido', 'Respondidos'], ['encerrado', 'Encerrados']];
  return (
    <>
      <h1>Chamados</h1>
      <p className="adm-help">{abertos ? <b>{abertos} aguardando resposta.</b> : 'Nenhum chamado aguardando resposta.'} Os clientes abrem pelo "Fale conosco" da Biblioteca; a resposta sai daqui.</p>
      <div className="adm-inline" style={{ marginBottom: 14 }}>
        {tabs.map(([k, l]) => (
          <a key={k} className={`btn sec${status === k ? ' on' : ''}`} href={k ? `/admin/chamados?status=${k}` : '/admin/chamados'}>{l}</a>
        ))}
      </div>
      <div className="adm-table">
        <table>
          <thead><tr><th>Nº</th><th>Cliente</th><th>Motivo</th><th>Última mensagem</th><th>Situação</th><th>Atualizado</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><a href={`/admin/chamados/${r.id}`}>#{r.id}</a></td>
                <td><a href={`/admin/chamados/${r.id}`}><b>{r.name || r.email}</b></a>{r.name ? <><br /><small className="adm-help">{r.email}</small></> : null}</td>
                <td>{REASONS[r.reason] || r.reason}</td>
                <td style={{ maxWidth: 360 }}><a href={`/admin/chamados/${r.id}`}>{(r.last_body || '').slice(0, 120)}{(r.last_body || '').length > 120 ? '…' : ''}</a> <small className="adm-help">({r.n_msgs})</small></td>
                <td>{r.status === 'aberto' ? <span className="adm-warn">{STATUS_LABEL[r.status]}</span> : STATUS_LABEL[r.status] || r.status}</td>
                <td>{br(r.updated_at)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="adm-help">Nenhum chamado aqui.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
