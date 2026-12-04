import { q } from '@/lib/db';
import { br } from '@/lib/dates';
import { ActionForm } from '@/components/admin/AdminClient';
import { createInviteCode, revokeInviteCode } from '../actions';

export default async function Convidados() {
  const collections = await q('SELECT id, name FROM collections ORDER BY sort');
  const codes = await q(
    `SELECT ic.*, u.email AS used_email, u.name AS used_name
       FROM invite_codes ic
       LEFT JOIN users u ON u.id = ic.used_by_user_id
      ORDER BY ic.created_at DESC`
  );
  const nameOf = new Map(collections.map((c) => [c.id, c.name]));

  return (
    <>
      <h1>Convidadas</h1>
      <p className="adm-help">
        Gere um código para dar acesso gratuito à biblioteca a alguém, sem passar pela compra. A pessoa vai em
        "Entrar" → "Privado", digita o código e faz o próprio cadastro (nome, telefone, endereço, CPF, e-mail e
        senha). Ela só vê as coleções marcadas abaixo e nunca vê o painel administrativo.
      </p>
      <ActionForm action={createInviteCode} className="adm-box" submit="Gerar código">
        <div className="fld"><label htmlFor="ic-note">Para quem é (opcional, só para você lembrar)</label><input id="ic-note" name="note" placeholder="Ex.: Minha esposa" /></div>
        <div className="fld">
          <label>Coleções que ela poderá ver</label>
          <div className="adm-inline" style={{ flexWrap: 'wrap' }}>
            {collections.map((c) => (
              <label key={c.id} className="adm-check"><input type="checkbox" name="collection_id" value={c.id} /> {c.name}</label>
            ))}
          </div>
        </div>
      </ActionForm>

      <h2>Códigos gerados</h2>
      <div className="adm-table"><table>
        <thead><tr><th>Código</th><th>Nota</th><th>Coleções liberadas</th><th>Criado em</th><th>Situação</th><th></th></tr></thead>
        <tbody>
          {codes.map((c) => {
            const cols = (JSON.parse(c.collections_json) || []).map((id) => nameOf.get(id)).filter(Boolean).join(', ');
            const situacao = c.used_at
              ? `Usado por ${c.used_name || c.used_email || 'conta removida'} em ${br(c.used_at)}`
              : c.revoked_at
              ? `Cancelado em ${br(c.revoked_at)}`
              : 'Disponível';
            return (
              <tr key={c.id}>
                <td><code>{c.code}</code></td>
                <td>{c.note || '—'}</td>
                <td>{cols || '—'}</td>
                <td>{br(c.created_at)}</td>
                <td>{situacao}</td>
                <td>{!c.used_at && !c.revoked_at && (
                  <form action={revokeInviteCode}><input type="hidden" name="id" value={c.id} /><button className="btn sec adm-del" type="submit">Cancelar</button></form>
                )}</td>
              </tr>
            );
          })}
        </tbody>
      </table></div>
      {!codes.length && <p className="empty">Nenhum código gerado ainda.</p>}
    </>
  );
}
