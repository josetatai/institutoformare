import { KIWIFY_BLOCK } from '@/lib/upsell-vol1';

// Página de obrigado do Vol. 1 com upsell de 1 clique (Combo Guias Ilustrados 2 e 3).
// HTML puro de propósito: o script da Kiwify mexe na página e não pode conflitar com React.
// A URL não é reescrita: a Kiwify manda nela o token da compra.
export const dynamic = 'force-dynamic';

const capa = (s) => `/api/capas/${s}.webp`;

function pagina(botao) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Sua compra foi confirmada | Instituto Formare</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#0b0b0b;color:#f3f3f3;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;line-height:1.55}
.top{background:#f5b800;color:#111;text-align:center;padding:.7rem 1rem;font-weight:700;font-size:.95rem}
main{max-width:720px;margin:0 auto;padding:1.5rem 1.1rem 3rem}
h1{font-size:1.65rem;line-height:1.2;margin:.4rem 0 .8rem}
h1 span{color:#f5b800}
p{margin:.6rem 0}
.mut{color:#bdbdbd}
.capas{display:flex;gap:1rem;justify-content:center;margin:1.4rem 0}
.capas img{width:44%;max-width:260px;height:auto;border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.6)}
.card{background:#161616;border:1px solid #2a2a2a;border-radius:14px;padding:1.2rem;margin:1.4rem 0}
.preco{text-align:center;font-size:2.4rem;font-weight:800;color:#f5b800;margin:.2rem 0}
.tab{width:100%;border-collapse:collapse;margin:0 0 1rem;color:#d6d6d6}.tab td{padding:.4rem 0;border-bottom:1px solid #2a2a2a}.tab td:last-child{text-align:right}.tab .tot td{font-weight:700;border-bottom:0}.aviso{text-align:center;color:#ffd66b;font-weight:600;margin:.2rem 0 .6rem}
.preco small{display:block;font-size:.9rem;font-weight:500;color:#bdbdbd}
ul{padding-left:1.2rem}li{margin:.4rem 0}
.btn{margin:1rem 0}
.btn [id^="kiwify-upsell-trigger"]{display:block!important;width:100%!important;background-image:linear-gradient(180deg,#ffd66b 0%,#f5b800 100%)!important;color:#111!important;font-weight:800!important;border-radius:9999px!important;padding:1.1rem 1.4rem!important;border:0!important;font-size:1.05rem!important;cursor:pointer}
.btn [id^="kiwify-upsell-cancel-trigger"]{margin-top:.9rem!important;text-align:center!important;color:rgba(255,255,255,.6)!important;text-decoration:underline;background:none!important;cursor:pointer}
.btn .kiwify-upsell-inline-label{color:#d6d6d6!important;display:block;margin-bottom:.4rem;text-align:center}
details{border-top:1px solid #2a2a2a;padding:.7rem 0}summary{cursor:pointer;font-weight:600}
.fim{text-align:center;color:#8a8a8a;font-size:.8rem;margin-top:2rem}
</style>
</head>
<body>
<div class="top">Sua compra foi confirmada. Não feche esta página: falta um passo.</div>
<main>
<h1>Complete a coleção com os <span>Guias Ilustrados dos Volumes 2 e 3</span></h1>
<p class="mut">Você já garantiu o Vol. 1 e o Guia Ilustrado do Vol. 1. Os Guias Ilustrados dos Volumes 2 e 3 acompanham os livros digitais <strong>Rodar sem Multa</strong> e <strong>Independência com Segurança</strong>.</p>

<div class="capas">
<img src="${capa('eletrico-guia-vol2')}" alt="Guia Ilustrado do Vol. 2">
<img src="${capa('eletrico-guia-vol3')}" alt="Guia Ilustrado do Vol. 3">
</div>

<div class="card">
<table class="tab">
<tr><td>Guia Ilustrado Vol. 2</td><td>R$ 37</td></tr>
<tr><td>Guia Ilustrado Vol. 3</td><td>R$ 37</td></tr>
<tr class="tot"><td>Os dois</td><td><s>R$ 74</s></td></tr>
</table>
<div class="preco"><small>Somente nesta página: os 2 Guias Ilustrados por</small>R$ 27</div>
<p class="aviso">Ao fechar esta página, esta condição não estará mais disponível.</p>
<p class="mut" style="text-align:center">Usa a mesma forma de pagamento que você acabou de usar. Sem digitar de novo. No cartão, escolha abaixo: R$ 27 à vista ou parcelado, com os juros do parcelamento.</p>
<div class="btn">${botao}</div>
</div>

<h2>O que você leva</h2>
<ul>
<li>Guia Ilustrado do Vol. 2</li>
<li>Guia Ilustrado do Vol. 3</li>
<li>Acesso pela Biblioteca Formare, pelo computador ou pelo celular, por 12 meses para cada título</li>
</ul>
<p class="mut">Baseado na Resolução Contran 996/2023 e no Código de Trânsito.</p>


<h2>Perguntas</h2>
<details><summary>Como eu recebo?</summary><p class="mut">Por e-mail, na Biblioteca Formare, junto com o acesso ao Vol. 1. Se aceitar agora, os Guias entram no mesmo acesso.</p></details>
<details><summary>E se eu não gostar?</summary><p class="mut">A compra tem a garantia de 7 dias prevista pela Kiwify, plataforma que processa o pagamento.</p></details>

<p class="fim">Instituto Formare · Pagamento processado pela Kiwify</p>
</main>
<script src="https://snippets.kiwify.com/upsell-v2/upsell.min.js"></script>
</body>
</html>`;
}

export async function GET() {
  if (!KIWIFY_BLOCK.trim()) return new Response('Não encontrado', { status: 404 });
  return new Response(pagina(KIWIFY_BLOCK), {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}
