/*
 * Conversa com a API da Anthropic.
 * A chave vem SÓ da variável de ambiente ANTHROPIC_API_KEY, só no servidor.
 * Nada daqui (chave, corpo do erro da API) pode chegar ao navegador.
 */

// endereço fixo da API; a variável só existe para testar com um servidor local
const URL_API = process.env.ANTHROPIC_API_URL || 'https://api.anthropic.com/v1/messages';
const VERSAO = '2023-06-01';
const TIMEOUT_MS = 30_000;

export const temChave = () => !!(process.env.ANTHROPIC_API_KEY || '').trim();

export const modeloBusca = () => process.env.ANTHROPIC_MODEL_BUSCA || 'claude-haiku-5-5';
export const modeloResposta = () => process.env.ANTHROPIC_MODEL_RESPOSTA || 'claude-sonnet-5-5';

/** Erro que o chamador trata como "assistente indisponível". A mensagem nunca vai ao navegador. */
export class ErroApi extends Error {
  constructor(mensagem, { status = null } = {}) {
    super(mensagem);
    this.name = 'ErroApi';
    this.status = status;
  }
}

/**
 * Uma chamada à API. Devolve { texto, tokensEntrada, tokensSaida }.
 * Lança ErroApi em falha, tempo esgotado ou resposta fora do formato.
 */
export async function pedirAoClaude({ modelo, system, pergunta, maxTokens = 1024, temperature = 0 }) {
  const chave = (process.env.ANTHROPIC_API_KEY || '').trim();
  if (!chave) throw new ErroApi('ANTHROPIC_API_KEY não configurada');

  const corte = new AbortController();
  const relogio = setTimeout(() => corte.abort(), TIMEOUT_MS);
  let r;
  try {
    r = await fetch(URL_API, {
      method: 'POST',
      signal: corte.signal,
      headers: {
        'x-api-key': chave,
        'anthropic-version': VERSAO,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: modelo,
        max_tokens: maxTokens,
        temperature,
        system,
        messages: [{ role: 'user', content: pergunta }],
      }),
    });
  } catch (e) {
    throw new ErroApi(e?.name === 'AbortError' ? 'tempo esgotado (30s)' : `falha de rede: ${e?.message || 'desconhecida'}`);
  } finally {
    clearTimeout(relogio);
  }

  if (!r.ok) {
    // o corpo pode trazer detalhes internos: fica só no log do servidor, resumido
    const corpo = await r.text().catch(() => '');
    throw new ErroApi(`HTTP ${r.status}: ${corpo.slice(0, 300)}`, { status: r.status });
  }

  const j = await r.json().catch(() => null);
  const texto = (j?.content || [])
    .filter((b) => b?.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim();
  if (!texto) throw new ErroApi('resposta vazia da API');
  return {
    texto,
    tokensEntrada: Number(j?.usage?.input_tokens) || 0,
    tokensSaida: Number(j?.usage?.output_tokens) || 0,
  };
}
