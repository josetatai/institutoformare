import { q } from '@/lib/db';
import { br } from '@/lib/dates';
import { toggleRecadoAction, deleteRecadoAction } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Recados() {
  const rows = await q(
    `SELECT r.id, r.target_type, r.body, r.image_file, r.active, r.created_at, u.email, u.name
       FROM recados r
       LEFT JOIN users u ON u.id = r.target_user_id
      ORDER BY r.created_at DESC
      LIMIT 200`
  );
  return (
    <>
      <h1>Recados</h1>
      <p className="adm-help">Mensagens que aparecem pro cliente ao entrar na Biblioteca (pop-up com imagem, ou tarja no topo se for só texto). Cada uma some pra sempre depois que o cliente a vê.</p>
      <p><a className="btn buy" href="/admin/recados/novo">Novo recado</a></p>
      <div className="adm-table">
        <table>
          <thead><tr><th>Para</th><th>Conteúdo</th><th>Situação</th><th>Criado</th><th></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.target_type === 'cliente' ? (r.name || r.email || 'cliente removido') : 'Todos os clientes'}</td>
                <td style={{ maxWidth: 360 }}>
                  {r.image_file && <span className="pill">imagem</span>}{' '}
                  {r.body ? `${r.body.slice(0, 100)}${r.body.length > 100 ? '…' : ''}` : (r.image_file ? '' : '(sem conteúdo)')}
                </td>
                <td>{r.active ? <span className="okmsg" style={{ padding: '2px 8px', margin: 0, display: 'inline-block' }}>Ativo</span> : <span className="adm-help">Inativo</span>}</td>
                <td>{br(r.created_at)}</td>
                <td className="adm-inline">
                  <form action={toggleRecadoAction}><input type="hidden" name="id" value={r.id} /><button className="btn sec" type="submit">{r.active ? 'Desativar' : 'Ativar'}</button></form>
                  <form action={deleteRecadoAction}><input type="hidden" name="id" value={r.id} /><button className="btn sec" type="submit">Excluir</button></form>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="adm-help">Nenhum recado ainda.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
