import { q } from '@/lib/db';
import { br } from '@/lib/dates';
import { ActionForm, CopyButton } from '@/components/admin/AdminClient';
import { reprocessAction } from '../actions';
import { getSettings } from '@/lib/settings';
import { getPlatform } from '@/lib/platforms';

const pretty = (v) => { try { return JSON.stringify(typeof v === 'string' ? JSON.parse(v) : v, null, 2).slice(0, 8000); } catch { return String(v).slice(0, 8000); } };
const KIND = { approved: 'Compra aprovada', revoked: 'Reembolso / chargeback', ignored: 'Outro evento' };

export default async function Avisos() {
  let rows;
  try { rows = await q('SELECT id, received_at, event_kind, event_raw_type, order_id, signature_ok, processed_at, error, payload, raw_body, sig_received, platform, JSON_UNQUOTE(JSON_EXTRACT(payload, "$.Customer.email")) AS email FROM webhook_events ORDER BY id DESC LIMIT 200'); }
  catch { rows = await q('SELECT id, received_at, event_kind, event_raw_type, order_id, signature_ok, processed_at, error, JSON_UNQUOTE(JSON_EXTRACT(payload, "$.Customer.email")) AS email FROM webhook_events ORDER BY id DESC LIMIT 200'); }
  const settings = await getSettings();
  const pending = rows.filter((r) => !r.processed_at && r.signature_ok).length;
  return (
    <>
      <h1>Avisos de vendas</h1>
      <p className="adm-help">Toda venda, reembolso e chargeback que as plataformas (Kiwify, Hotmart...) avisam fica registrado aqui. Avisos pendentes (por exemplo, de um produto que ainda não libera títulos) podem ser reprocessados depois de corrigir o cadastro.</p>
      <ActionForm action={reprocessAction} className="adm-box" submit={`Reprocessar pendentes (${pending})`}>
        <label className="adm-check"><input type="checkbox" name="sem_email" /> Não enviar e-mails nesta vez</label>
      </ActionForm>
      <div className="adm-table"><table>
        <thead><tr><th>#</th><th>Recebido</th><th>Plataforma</th><th>Evento</th><th>Pedido</th><th>Cliente</th><th>Situação</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}>
            <td>{r.id}</td><td>{br(r.received_at)}</td><td>{getPlatform(r.platform)?.label || 'Kiwify'}</td>
            <td>{KIND[r.event_kind] || r.event_kind}<br /><small className="adm-help">{r.event_raw_type}</small></td>
            <td>{r.order_id}</td><td>{r.email}</td>
            <td>
              {r.payload && <details className="adm-help"><summary style={{ cursor: 'pointer' }}>ver dados</summary><CopyButton text={pretty(r.payload)} /><pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', maxHeight: 360, overflow: 'auto', fontSize: 12 }}>{pretty(r.payload)}</pre></details>}
              {!r.signature_ok ? <><span className="adm-warn">Assinatura inválida</span>{r.raw_body && <><br /><small className="adm-help">{(getPlatform(r.platform) || getPlatform('kiwify')).report({ raw: r.raw_body, received: r.sig_received, settings })}</small></>}</> : r.processed_at ? 'Processado' : <span className="adm-warn">Pendente: {r.error}</span>}</td>
          </tr>
        ))}</tbody>
      </table></div>
      {!rows.length && <p className="empty">Nenhum aviso recebido ainda.</p>}
    </>
  );
}
