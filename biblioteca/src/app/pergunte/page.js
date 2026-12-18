import { requireUser } from '@/lib/auth';
import { restantesHoje, limiteDia, EM_PREPARACAO } from '@/lib/pergunte';
import { temChave } from '@/lib/anthropic';
import Pergunte from '@/components/Pergunte';
import Footer from '@/components/Footer';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pergunte à Biblioteca · Biblioteca Formare' };

export default async function Page() {
  const user = await requireUser();
  const ligado = temChave();
  const restantes = ligado ? await restantesHoje(user.id) : 0;
  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <a href="/"><img className="logo logo-big" src="/logo-biblioteca-branca.webp" alt="Biblioteca Formare" /></a>
          <div className="sp" />
          <a className="btn sec" href="/">Voltar à biblioteca</a>
        </div>
      </header>
      <main className="wrap acct">
        <h1>Pergunte à Biblioteca</h1>
        <p style={{ color: 'var(--muted)', marginTop: -10 }}>
          Escreva sua dúvida com as suas palavras. A resposta sai dos livros que você já tem, com o nome do livro e a página.
        </p>
        {ligado
          ? <Pergunte restantes={restantes} limite={limiteDia()} />
          : <div className="box"><p style={{ margin: 0 }}>{EM_PREPARACAO}</p></div>}
      </main>
      <Footer />
    </>
  );
}
