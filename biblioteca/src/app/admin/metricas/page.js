import { q, one } from '@/lib/db';
import { br } from '@/lib/dates';

export const dynamic = 'force-dynamic';

const pct = (a, b) => (Number(b) > 0 ? `${((Number(a) / Number(b)) * 100).toFixed(1).replace('.', ',')}%` : '—');
const n = (v) => Number(v) || 0;
const NOT_ADMIN = 'user_id IN (SELECT id FROM users WHERE is_admin = 0)';

function Kpi({ valor, rotulo, nota }) {
  return (
    <div className="kpi">
      <b>{valor}</b>
      <span>{rotulo}</span>
      {nota && <small>{nota}</small>}
    </div>
  );
}

export default async function Metricas({ searchParams }) {
  const sp = await searchParams;
  const dias = [7, 30, 90].includes(Number(sp?.dias)) ? Number(sp.dias) : 30;
  const P = `DATE_SUB(UTC_TIMESTAMP(), INTERVAL ${dias} DAY)`; // dias é um número validado acima
  const PL = `DATE_SUB(NOW(), INTERVAL ${dias} DAY)`;          // tabelas antigas gravam no horário do servidor

  const uniq = async (type, extra = '') =>
    n((await one(`SELECT COUNT(DISTINCT user_id) AS c FROM events WHERE type = ? AND created_at >= ${P} AND ${NOT_ADMIN} ${extra}`, [type]))?.c);

  const [cadastrados, compradores, ativados, desde] = await Promise.all([
    one('SELECT COUNT(*) AS c FROM users WHERE is_admin = 0'),
    one('SELECT COUNT(DISTINCT g.user_id) AS c FROM grants g JOIN users u ON u.id = g.user_id AND u.is_admin = 0 WHERE g.revoked_at IS NULL'),
    one('SELECT COUNT(DISTINCT g.user_id) AS c FROM grants g JOIN users u ON u.id = g.user_id AND u.is_admin = 0 WHERE g.revoked_at IS NULL AND u.last_login_at IS NOT NULL'),
    one('SELECT MIN(created_at) AS d FROM events'),
  ]);

  const ret = await one(`
    SELECT COUNT(*) AS base,
           COALESCE(SUM(EXISTS(SELECT 1 FROM events v WHERE v.user_id = a.user_id AND v.type = 'visita'
             AND v.created_at >= DATE_ADD(DATE(a.first_at), INTERVAL 1 DAY) AND v.created_at <= DATE_ADD(a.first_at, INTERVAL 30 DAY))), 0) AS voltaram
      FROM (SELECT e.user_id, MIN(e.created_at) AS first_at FROM events e
              JOIN users u ON u.id = e.user_id AND u.is_admin = 0 WHERE e.type = 'login' GROUP BY e.user_id) a
     WHERE a.first_at <= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 30 DAY)`);

  const rec = await one(`
    SELECT COUNT(*) AS base, COALESCE(SUM(t.pedidos > 1), 0) AS recompraram
      FROM (SELECT g.user_id, COUNT(DISTINCT g.order_id) AS pedidos FROM grants g
              JOIN users u ON u.id = g.user_id AND u.is_admin = 0
             WHERE g.order_id NOT LIKE 'manual-%' AND g.revoked_at IS NULL GROUP BY g.user_id) t`);

  const [visitaram, abriramBloq, amostra, checkout, leitores] = await Promise.all([
    uniq('visita'), uniq('abrir', 'AND owned = 0'), uniq('amostra'), uniq('checkout'), uniq('leitura'),
  ]);
  const compras = await one(`
    SELECT COUNT(DISTINCT CONCAT(g.user_id, '-', g.order_id)) AS total,
           COUNT(DISTINCT CASE WHEN EXISTS (SELECT 1 FROM events e WHERE e.user_id = g.user_id AND e.type = 'checkout' AND e.title_id = g.title_id
             AND e.created_at BETWEEN DATE_SUB(g.starts_at, INTERVAL 7 DAY) AND DATE_ADD(g.starts_at, INTERVAL 1 HOUR))
             THEN CONCAT(g.user_id, '-', g.order_id) END) AS vitrine
      FROM grants g JOIN users u ON u.id = g.user_id AND u.is_admin = 0
     WHERE g.starts_at >= ${P} AND g.order_id NOT LIKE 'manual-%' AND g.revoked_at IS NULL`);
  const pdfs = n((await one(`SELECT COUNT(*) AS c FROM pdf_downloads d JOIN users u ON u.id = d.user_id AND u.is_admin = 0 WHERE d.created_at >= ${PL}`))?.c);
  const anexos = n((await one(`SELECT COUNT(*) AS c FROM downloads d JOIN users u ON u.id = d.user_id AND u.is_admin = 0 WHERE d.created_at >= ${PL}`))?.c);

  const porTitulo = await q(`
    SELECT t.vol_label, t.name, t.coming_soon,
      (SELECT COUNT(DISTINCT e.user_id) FROM events e WHERE e.title_id = t.id AND e.type = 'abrir' AND e.owned = 0 AND e.created_at >= ${P} AND e.${NOT_ADMIN}) AS vis,
      (SELECT COUNT(DISTINCT e.user_id) FROM events e WHERE e.title_id = t.id AND e.type = 'amostra' AND e.created_at >= ${P} AND e.${NOT_ADMIN}) AS amo,
      (SELECT COUNT(DISTINCT e.user_id) FROM events e WHERE e.title_id = t.id AND e.type = 'checkout' AND e.created_at >= ${P} AND e.${NOT_ADMIN}) AS chk,
      (SELECT COUNT(*) FROM interests i WHERE i.title_id = t.id) AS interesse,
      (SELECT COUNT(DISTINCT g.user_id) FROM grants g JOIN users u ON u.id = g.user_id AND u.is_admin = 0 WHERE g.title_id = t.id AND g.revoked_at IS NULL) AS donos,
      (SELECT COUNT(DISTINCT e.user_id) FROM events e WHERE e.title_id = t.id AND e.type = 'leitura' AND e.created_at >= ${P} AND e.${NOT_ADMIN}) AS leitores
      FROM titles t WHERE t.published = 1 ORDER BY t.collection_id, t.sort, t.id`);

  const pequena = n(compradores?.c) < 100;

  // Assistente "Pergunte à Biblioteca". Sem a tabela (antes da instalação), a seção some.
  let assistente = null;
  try {
    assistente = await one(`SELECT COUNT(*) AS total, COUNT(DISTINCT usuario_id) AS pessoas,
        SUM(status = 'ok') AS ok, SUM(status = 'sem_resultado') AS sem_resultado,
        SUM(status = 'invalida_sem_citacao') AS invalida_sem_citacao, SUM(status = 'erro_api') AS erro_api,
        SUM(feedback = 'util') AS util, SUM(feedback = 'naoutil') AS naoutil,
        SUM(tokens_entrada) AS tokens_entrada, SUM(tokens_saida) AS tokens_saida
      FROM perguntas_log WHERE criado_em >= ${P} AND (usuario_id IS NULL OR ${NOT_ADMIN.replace('user_id', 'usuario_id')})`);
    if (!n(assistente?.total)) assistente = null;
  } catch { /* sem a tabela */ }

  // App instalável (PWA). Se a tabela ainda não existir (antes da instalação do banco), a seção some em vez de quebrar a página.
  let pwa = null;
  try {
    const rows = await q(`SELECT type, COUNT(*) AS total, COUNT(DISTINCT user_id) AS pessoas FROM pwa_events
                           WHERE created_at >= ${P} AND (user_id IS NULL OR user_id IN (SELECT id FROM users WHERE is_admin = 0)) GROUP BY type`);
    const by = Object.fromEntries(rows.map((r) => [r.type, r]));
    const inst = await one(`SELECT COUNT(DISTINCT user_id) AS c FROM pwa_events WHERE type IN ('instalou', 'abriu') AND ${NOT_ADMIN}`);
    pwa = { by, instalaram: n(inst?.c) };
  } catch { /* sem a tabela */ }

  return (
    <>
      <h1>Métricas</h1>
      <p className="adm-help">
        Uso e compra da biblioteca, contados por pessoa (sem repetir o mesmo leitor) e sem incluir administradores.
        {desde?.d ? ` Os eventos de uso começaram a ser registrados em ${br(desde.d)}.` : ' Os eventos de uso começam a ser registrados a partir da primeira visita de um leitor.'}
      </p>
      {pequena && <div className="okmsg" style={{ background: '#2a2208', borderColor: '#5a4a10', color: '#f3d48a' }}>Base pequena ({n(compradores?.c)} compradores). Trate os percentuais como indicação, não como conclusão: poucas pessoas mudam muito o resultado.</div>}

      <div className="filters" style={{ paddingBlock: '0 14px' }}>
        {[7, 30, 90].map((d) => <a key={d} href={`?dias=${d}`} className="btn sec" style={{ padding: '7px 14px', background: d === dias ? 'var(--fg)' : undefined, color: d === dias ? '#0a0d13' : undefined }}>Últimos {d} dias</a>)}
      </div>

      <h2>Base de clientes</h2>
      <div className="kpis">
        <Kpi valor={n(cadastrados?.c)} rotulo="Clientes cadastrados" />
        <Kpi valor={n(compradores?.c)} rotulo="Compradores com acesso" />
        <Kpi valor={pct(ativados?.c, compradores?.c)} rotulo="Ativação" nota={`${n(ativados?.c)} de ${n(compradores?.c)} já entraram na biblioteca`} />
        <Kpi valor={pct(ret?.voltaram, ret?.base)} rotulo="Retorno em 30 dias" nota={n(ret?.base) ? `${n(ret?.voltaram)} de ${n(ret?.base)} com janela completa` : 'ainda sem clientes com 30 dias de uso'} />
        <Kpi valor={pct(rec?.recompraram, rec?.base)} rotulo="Recompra" nota={`${n(rec?.recompraram)} de ${n(rec?.base)} clientes com compra`} />
      </div>

      <h2>Vitrine e compras (últimos {dias} dias)</h2>
      <div className="kpis">
        <Kpi valor={visitaram} rotulo="Leitores que visitaram" />
        <Kpi valor={abriramBloq} rotulo="Abriram um título bloqueado" />
        <Kpi valor={amostra} rotulo="Folhearam amostra" />
        <Kpi valor={checkout} rotulo="Clicaram em Adquirir" />
        <Kpi valor={n(compras?.total)} rotulo="Compras no período" nota={`${n(compras?.vitrine)} atribuídas à vitrine`} />
      </div>
      <p className="adm-help" style={{ marginTop: 10 }}>Compra atribuída à vitrine: o leitor clicou em "Adquirir" daquele título até 7 dias antes da compra. As demais vêm de fora (anúncios, link direto). O valor em reais fica na Kiwify.</p>

      <h2>Uso do conteúdo (últimos {dias} dias)</h2>
      <div className="kpis">
        <Kpi valor={leitores} rotulo="Leitores no flipbook" />
        <Kpi valor={pdfs} rotulo="PDFs baixados" />
        <Kpi valor={anexos} rotulo="Anexos baixados" />
      </div>

      {assistente && (
        <>
          <h2>Pergunte à Biblioteca (últimos {dias} dias)</h2>
          <div className="kpis">
            <Kpi valor={n(assistente.total)} rotulo="Perguntas feitas" nota={`${n(assistente.pessoas)} pessoa(s) diferente(s)`} />
            <Kpi valor={pct(assistente.ok, assistente.total)} rotulo="Responderam pelos livros" nota={`${n(assistente.ok)} com resposta e citação`} />
            <Kpi valor={n(assistente.sem_resultado)} rotulo="Sem resposta nos livros dele" nota="assunto não está no que ele comprou" />
            <Kpi valor={n(assistente.invalida_sem_citacao)} rotulo="Respostas descartadas" nota="sem citação válida; não foram mostradas" />
            <Kpi valor={n(assistente.erro_api)} rotulo="Falhas técnicas" nota="não consumiram o limite do leitor" />
            <Kpi valor={`${n(assistente.util)} / ${n(assistente.naoutil)}`} rotulo="Achou útil / não útil" nota="avaliação do próprio leitor" />
          </div>
          <p className="adm-help" style={{ marginTop: 10 }}>Tokens no período: {n(assistente.tokens_entrada)} de entrada e {n(assistente.tokens_saida)} de saída. O valor em reais fica no painel da Anthropic.</p>
        </>
      )}

      {pwa && (
        <>
          <h2>App no celular (últimos {dias} dias)</h2>
          <div className="kpis">
            <Kpi valor={pwa.instalaram} rotulo="Compradores com o app instalado" nota={`${pct(pwa.instalaram, compradores?.c)} dos ${n(compradores?.c)} compradores, desde o início`} />
            <Kpi valor={n(pwa.by.abriu?.total)} rotulo="Acessos pelo ícone" nota={`${n(pwa.by.abriu?.pessoas)} pessoa(s) diferente(s)`} />
            <Kpi valor={n(pwa.by.instalou?.total)} rotulo="Instalações aceitas" nota="pelo botão Instalar (Android)" />
            <Kpi valor={n(pwa.by.recusou?.total)} rotulo="Instalações recusadas" nota="fecharam a janela do sistema" />
            <Kpi valor={n(pwa.by.dispensou?.total)} rotulo="Avisos dispensados" nota="clicaram em Agora não / Entendi" />
            <Kpi valor={n(pwa.by.abriu_sem_login?.total)} rotulo="Ícone que caiu no login" nota="a sessão não estava mais ativa" />
          </div>
          <p className="adm-help" style={{ marginTop: 10 }}>Quem instalou é contado quando aceita o convite (Android) ou quando abre o app pelo ícone pela primeira vez (iPhone, que não avisa a instalação). Os acessos pelo ícone contam uma vez a cada 10 minutos por pessoa.</p>
        </>
      )}

      <h2>Por título (últimos {dias} dias)</h2>
      <div className="adm-table">
        <table>
          <thead><tr><th>Título</th><th>Abriram bloqueado</th><th>Amostra</th><th>Clicaram Adquirir</th><th>Pediram aviso</th><th>Já têm</th><th>Leram</th></tr></thead>
          <tbody>
            {porTitulo.map((t, i) => (
              <tr key={i}>
                <td>{t.vol_label}: {t.name}{t.coming_soon ? ' (em breve)' : ''}</td>
                <td>{n(t.vis)}</td><td>{n(t.amo)}</td><td>{n(t.chk)}</td><td>{n(t.interesse)}</td><td>{n(t.donos)}</td><td>{n(t.leitores)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!porTitulo.length && <p className="empty">Nenhum título publicado.</p>}
      </div>

      <details className="adm-box">
        <summary style={{ cursor: 'pointer' }}><b>Como cada número é calculado</b></summary>
        <ul className="adm-list">
          <li><b>Ativação:</b> compradores que já entraram na biblioteca ÷ compradores com acesso.</li>
          <li><b>Retorno em 30 dias:</b> entre quem entrou pela primeira vez há 30 dias ou mais, quem voltou em outro dia dentro dos 30 dias seguintes ÷ essas pessoas.</li>
          <li><b>Recompra:</b> clientes com mais de um pedido ÷ clientes com pelo menos um pedido (sem contar liberações manuais). Se a Kiwify mandar um pedido separado para o order bump, ele pode contar como recompra.</li>
          <li><b>Visitaram, abriram, amostra, Adquirir, leram:</b> pessoas diferentes que fizeram a ação no período.</li>
          <li><b>Compras no período:</b> pedidos aprovados (um pedido com vários títulos conta uma vez), sem liberações manuais.</li>
          <li><b>Privacidade:</b> os eventos guardam só o identificador interno do leitor, o título, o tipo e a hora. Não guardam IP nem outros dados pessoais.</li>
        </ul>
      </details>
    </>
  );
}
