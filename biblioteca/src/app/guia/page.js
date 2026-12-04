import { requireUser } from '@/lib/auth';
import Footer from '@/components/Footer';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Guia da Biblioteca · Biblioteca Formare' };

export default async function Guia() {
  await requireUser();
  return (
    <>
      <header className="top"><div className="wrap bar"><a href="/" className="logo-chip"><img className="logo" src="/logo-biblioteca.webp" alt="Biblioteca Formare" /></a><div className="sp" /><a className="btn sec" href="/">Voltar à biblioteca</a></div></header>
      <main className="wrap acct">
        <h1>Guia da Biblioteca</h1>
        <p style={{ color: 'var(--muted)', marginTop: -10, marginBottom: 28 }}>Tudo o que você pode fazer aqui dentro, explicado passo a passo. Se alguma coisa não estiver aqui, é só abrir um chamado lá embaixo.</p>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>O topo da tela</h2>
        <p>No topo, do lado esquerdo, fica a logo da Biblioteca Formare — clicando nela você sempre volta para a página inicial. Do lado direito fica o seu nome: clicando ali, abre um menu com "Minha conta", "Guia da Biblioteca" (esta página) e "Fale conosco". No rodapé de cada página fica a logo do Instituto Formare, a instituição responsável pela Biblioteca.</p>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>O destaque da página inicial</h2>
        <p>Logo abaixo do topo, a Biblioteca sempre destaca um título para você: o que você está lendo no momento, ou uma novidade, se ainda não começou nenhum. Dali você já pode continuar a leitura de onde parou, com um clique.</p>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>As abas: Todos, Meus livros, Explorar</h2>
        <p>Logo abaixo do destaque, três abas organizam todo o conteúdo. "Meus livros" mostra só o que você já tem liberado. "Explorar" mostra as outras coleções da Biblioteca, mesmo as que você ainda não comprou. "Todos" mostra os dois juntos. Do lado das abas tem também um campo de busca: digite o nome do livro ou o assunto que procura.</p>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>Como saber o que já é seu</h2>
        <p>Cada livro aparece num cartão com a capa. Preste atenção no que aparece embaixo do título: um cadeado aberto, com o texto "Acessar material", quer dizer que esse título já é seu — pode abrir na hora. Um cadeado fechado quer dizer que você ainda não tem esse título; nesse caso aparecem dois botões: "Conhecer conteúdo", para ver do que se trata antes de decidir, e "Adquirir", para comprar.</p>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>Abrindo e lendo um livro que já é seu</h2>
        <p>Clique na capa ou no cartão de um título liberado. Vai abrir uma tela com a descrição, o sumário e os botões de ação. Clique em "Começar a ler", ou "Continuar lendo" se já tiver começado, e o livro abre direto no leitor da Biblioteca, em formato de flipbook — folheando como um livro de verdade.</p>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>Usando o leitor (flipbook)</h2>
        <p>Dentro do leitor, você folheia as páginas clicando nas laterais ou arrastando. No topo, a lupa aumenta e diminui o zoom da página — e quando você aumenta, pode rolar a página para ver os detalhes. Ao lado, o ícone de som liga ou desliga o efeito de página virando. Embaixo, a barra de navegação mostra em que página você está e deixa pular direto para qualquer outra.</p>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>Baixando o PDF e os anexos</h2>
        <p>Se preferir guardar o conteúdo no computador ou celular, clique em "Baixar PDF" na mesma tela de detalhes do título. O arquivo sai com o seu e-mail e um código de licença, para proteger o conteúdo — ele é só seu. Alguns títulos também vêm com anexos: modelos, listas e outros materiais de apoio. Eles ficam numa aba própria, chamada "Anexos", e cada um pode ser baixado separadamente.</p>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>Conhecendo um título antes de comprar</h2>
        <p>Quer saber se vale a pena um título antes de decidir? Clique em "Conhecer conteúdo". Você vê a descrição completa e o sumário, capítulo por capítulo, sem precisar comprar nada.</p>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>Comprando um novo título</h2>
        <p>Quando decidir comprar, clique em "Adquirir". Isso abre o checkout seguro em uma nova aba, para você preencher seus dados e pagar. Depois que o pagamento é aprovado, volte para a aba da Biblioteca: o título aparece liberado automaticamente, sem precisar fazer mais nada.</p>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>Explorando outras coleções</h2>
        <p>Na aba "Explorar", a Biblioteca mostra as coleções organizadas, uma por uma. Se você já terminou um livro e quer continuar aprendendo, é ali que encontra o próximo passo.</p>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>Minha conta</h2>
        <p>Em "Minha conta" você vê a lista completa dos seus títulos, a situação de cada um e até quando o acesso vale. É também ali que você troca a sua senha, quando quiser.</p>

        <h2 style={{ fontFamily: 'var(--display)', fontSize: 19 }}>Fale conosco</h2>
        <p>Se tiver qualquer dúvida, problema técnico, sugestão ou reclamação, clique no seu nome, no topo, e depois em "Fale conosco". Escolha o motivo, escreva sua mensagem e envie. Em "Meus chamados" fica guardada toda a conversa, com um número para você localizar o seu chamado, e você recebe um e-mail assim que o Instituto Formare responder.</p>

        <div className="box" style={{ marginTop: 28, textAlign: 'center' }}>
          <p style={{ margin: '0 0 14px' }}>Não encontrou o que precisava aqui?</p>
          <a className="btn buy" href="/suporte">Abrir um chamado</a>
        </div>
      </main>
      <Footer />
    </>
  );
}
