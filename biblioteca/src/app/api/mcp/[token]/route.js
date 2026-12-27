import { rateLimited, reqIp } from '@/lib/ratelimit';
import { tokenValido, catalogo, cadastrar, ligarProduto, KINDS } from '@/lib/publicar';
import { iniciarConversao, statusConversao } from '@/lib/converter-pdf';
import { conferirLigacoes } from '@/lib/conferir';

export const dynamic = 'force-dynamic';

/*
 * Conector MCP (HTTP, sem estado) para o Claude cadastrar títulos como RASCUNHO.
 * O token de publicação vai no próprio endereço: /api/mcp/<token>  (fica só na configuração do conector).
 */
const TOOLS = [
  {
    name: 'listar_catalogo',
    description: 'Lista as coleções, os produtos (para o botão Adquirir) e os títulos já cadastrados na Biblioteca Formare. Use antes de cadastrar, para escolher coleção e produto existentes.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'cadastrar_titulo',
    description: 'Cria ou atualiza um título como RASCUNHO (nunca publica). Chave: slug. Depois o José anexa o PDF no painel (o flip é gerado lá) e publica. Atualizar só altera os campos enviados.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Identificador único. Se existir, atualiza; se omitir, gera a partir de coleção/rótulo/nome.' },
        collection: { type: 'string', description: 'Slug de uma coleção existente (veja listar_catalogo). Obrigatório para título novo.' },
        collection_name: { type: 'string', description: 'Só para criar coleção nova: o nome dela (collection vira o slug).' },
        kind: { type: 'string', enum: KINDS, description: 'livro, apostila ou bonus. Bônus não é vendido à parte e não aparece na vitrine de quem não tem.' },
        vol: { type: 'string', description: 'Rótulo curto, ex.: "Apostila Vol. 5". Obrigatório em título novo.' },
        name: { type: 'string', description: 'Nome do título. Obrigatório em título novo.' },
        description: { type: 'string', description: 'Descrição do título.' },
        includes: { type: 'array', items: { type: 'string' }, description: 'Itens de "O que vem no produto", um por linha.' },
        toc: { type: 'array', items: { type: 'string' }, description: 'Sumário, um capítulo por item.' },
        sample_pages: { type: 'integer', description: 'Quantas primeiras páginas qualquer leitor logado pode folhear antes de comprar.' },
        buy_product: { type: 'string', description: 'Id ou parte do nome do produto que o botão Adquirir abre (veja listar_catalogo).' },
        coming_soon: { type: 'boolean', description: 'true para aparecer em "Próximos lançamentos" (sem venda).' },
        sort: { type: 'integer', description: 'Ordem na fileira.' },
        lang: { type: 'string', enum: ['pt-BR', 'es', 'en'], description: 'Idioma do título (padrão pt-BR). O cliente só vê títulos do idioma dele.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'ligar_produto_kiwify',
    description: 'Cria ou atualiza um produto de venda (Kiwify ou outra plataforma) e troca a lista de títulos que ele libera na compra, com os dias de liberação de cada um. Equivale à tela Produtos do painel. NUNCA liga a liberação automática (isso o José faz no painel, depois de conferir).',
    inputSchema: {
      type: 'object',
      properties: {
        platform: { type: 'string', description: 'Plataforma de venda (padrão kiwify).' },
        kiwify_product_id: { type: 'string', description: 'ID do produto na plataforma.' },
        kiwify_offer_id: { type: 'string', description: 'ID da oferta, só se ela entregar algo diferente do produto padrão.' },
        name: { type: 'string', description: 'Nome do produto.' },
        checkout_url: { type: 'string', description: 'Link do checkout (botão Adquirir).' },
        access_days: { type: 'integer', description: 'Por quantos dias o acesso fica liberado (padrão 365).' },
        lang: { type: 'string', enum: ['pt-BR', 'es', 'en'], description: 'Idioma do produto (define o idioma de quem compra).' },
        titles: {
          type: 'array',
          description: 'Títulos que este produto libera. Substitui a lista inteira a cada chamada.',
          items: {
            type: 'object',
            properties: {
              slug: { type: 'string', description: 'Slug do título (veja listar_catalogo).' },
              release_days: { type: 'integer', description: 'Dias após a compra até liberar (0 = na hora).' },
            },
            required: ['slug'],
            additionalProperties: false,
          },
        },
      },
      required: ['kiwify_product_id', 'name', 'titles'],
      additionalProperties: false,
    },
  },
  {
    name: 'converter_pdf',
    description: 'Converte no servidor um PDF já enviado (por TUS, para a pasta do site) em flipbook, PDF de download e índice do assistente, para um título já cadastrado. Roda em segundo plano; acompanhe com status_conversao. Nunca publica nem muda a situação do título.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Slug do título (veja listar_catalogo).' },
        arquivo: { type: 'string', description: 'Nome do arquivo .pdf já enviado ao servidor.' },
      },
      required: ['slug', 'arquivo'],
      additionalProperties: false,
    },
  },
  {
    name: 'status_conversao',
    description: 'Mostra o andamento da última conversão de PDF de um título (convertendo, pronto ou erro).',
    inputSchema: { type: 'object', properties: { slug: { type: 'string' } }, required: ['slug'], additionalProperties: false },
  },
  {
    name: 'conferir_ligacoes',
    description: 'Só leitura. Confere se cada produto de venda entrega: ligação com os títulos, liberação automática, publicação, capa, páginas, PDF, anexos, e se os avisos de venda da plataforma estão chegando e sendo processados. Não devolve dados de clientes. Use na varredura de produto.',
    inputSchema: {
      type: 'object',
      properties: {
        kiwify_product_ids: { type: 'array', items: { type: 'string' }, description: 'Ids de produto na Kiwify. Os que não estiverem cadastrados voltam em ids_sem_cadastro. Vazio = todos os produtos da biblioteca.' },
        pedidos: { type: 'array', items: { type: 'string' }, description: 'Opcional: order_id de vendas pagas (até 100), para saber se cada uma liberou títulos.' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
];

const rpc = (id, result) => Response.json({ jsonrpc: '2.0', id, result });
const rpcErr = (id, code, message) => Response.json({ jsonrpc: '2.0', id, error: { code, message } });
const text = (obj, isError = false) => ({ content: [{ type: 'text', text: JSON.stringify(obj, null, 2) }], isError });

async function handle(msg) {
  const { id, method, params } = msg;
  if (method === 'initialize') {
    return rpc(id, {
      protocolVersion: params?.protocolVersion || '2025-03-26',
      capabilities: { tools: {} },
      serverInfo: { name: 'biblioteca-formare', version: '1.0.0' },
    });
  }
  if (method === 'ping') return rpc(id, {});
  if (method === 'tools/list') return rpc(id, { tools: TOOLS });
  if (method === 'tools/call') {
    const name = params?.name, args = params?.arguments || {};
    try {
      if (name === 'listar_catalogo') return rpc(id, text(await catalogo()));
      if (name === 'conferir_ligacoes') return rpc(id, text(await conferirLigacoes(args)));
      if (name === 'converter_pdf') {
        const r = await iniciarConversao(args.slug, args.arquivo);
        return rpc(id, text(r.body, r.status >= 400));
      }
      if (name === 'status_conversao') return rpc(id, text(await statusConversao(args.slug)));
      if (name === 'cadastrar_titulo') {
        const r = await cadastrar(args);
        return rpc(id, text(r.body, r.status >= 400));
      }
      if (name === 'ligar_produto_kiwify') {
        const r = await ligarProduto(args);
        return rpc(id, text(r.body, r.status >= 400));
      }
    } catch (e) {
      return rpc(id, text({ error: `falha interna: ${e.message}` }, true));
    }
    return rpcErr(id, -32602, `ferramenta desconhecida: ${name}`);
  }
  return rpcErr(id, -32601, `método não suportado: ${method}`);
}

export async function POST(req, { params }) {
  const { token } = await params;
  const ip = reqIp(req) || 'x';
  if (rateLimited(`mcp:${ip}`, { limit: 120, windowMs: 10 * 60_000 })) return new Response('muitas chamadas', { status: 429 });
  if (!(await tokenValido(token))) return new Response('não autorizado', { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body) return rpcErr(null, -32700, 'JSON inválido');
  if (Array.isArray(body)) {
    const out = [];
    for (const m of body) if (m.id !== undefined) out.push(await (await handle(m)).json());
    return out.length ? Response.json(out) : new Response(null, { status: 202 });
  }
  if (body.id === undefined) return new Response(null, { status: 202 }); // notificação
  return handle(body);
}

export async function GET() { return new Response('use POST', { status: 405 }); }
export async function DELETE() { return new Response(null, { status: 200 }); }
