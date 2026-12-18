import { requireUser } from '@/lib/auth';
import { catalogFor } from '@/lib/access';
import { br } from '@/lib/dates';
import { ChangePasswordForm } from '@/components/Forms';
import { logoutAllAction } from '@/app/actions';
import Footer from '@/components/Footer';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Minha conta · Biblioteca Formare' };

const LABEL = { ok: 'Liberado', wait: 'Liberação programada', expired: 'Vencido' };

export default async function Conta() {
  const user = await requireUser();
  const mine = (await catalogFor(user.id)).filter((t) => t.status !== 'lock');
  return (
    <>
      <header className="top"><div className="wrap bar"><a href="/"><img className="logo logo-big" src="/logo-biblioteca-branca.webp" alt="Biblioteca Formare" /></a><div className="sp" /><a className="btn sec" href="/">Voltar à biblioteca</a></div></header>
      <main className="wrap acct">
        <h1>Minha conta</h1>
        <p style={{ color: 'var(--muted)', marginTop: -10 }}>{user.email}</p>
        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>Meus títulos</h2>
        {mine.length ? (
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead><tr><th>Título</th><th>Situação</th><th>Acesso até</th></tr></thead>
              <tbody>{mine.map((t) => (
                <tr key={t.id}><td>{t.vol}: {t.name}</td><td>{LABEL[t.status]}{t.status === 'wait' ? ` (${br(t.releaseAt)})` : ''}</td><td>{br(t.expiresAt || t.expiredAt)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="empty">Nenhum título na sua conta ainda.</p>}
        <p className="adm-help">Os PDFs baixados desta biblioteca são marcados com o seu e-mail e um código de licença, para proteger o conteúdo contra cópia e compartilhamento.</p>
        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>Trocar senha</h2>
        <div className="box"><ChangePasswordForm /></div>
        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>Aparelhos conectados</h2>
        <div className="box">
          <p style={{ marginTop: 0 }}>Se você marcou "Manter conectado neste aparelho", a biblioteca abre direto, sem pedir senha. Perdeu o celular ou entrou num aparelho de outra pessoa? Saia de todos de uma vez.</p>
          <form action={logoutAllAction}><button className="btn sec" type="submit">Sair de todos os aparelhos</button></form>
        </div>
      </main>
      <Footer />
    </>
  );
}
