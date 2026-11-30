import { verifySignature, signatureReport, normalize as kNormalize, redact as kRedact, parseKiwifyDate } from '../kiwify';
import { hotmart } from './hotmart';

/*
 * Plataformas de venda. Cada uma é um adaptador com a mesma forma:
 *   authenticate({ req, raw, payload, settings }) -> { ok, received }   confere se o aviso é mesmo da plataforma
 *   report({ raw, received, settings }) -> texto para o painel          explica por que o aviso foi recusado
 *   normalize(payload) -> evento único (kind: approved | revoked | ignored, orderId, productId, offerId, email...)
 *   redact(payload)    -> cópia sem dados pessoais para guardar
 *   parseDate(valor)   -> Date
 * Para acrescentar uma plataforma nova: criar o adaptador e registrá-lo aqui. O resto do sistema não muda.
 */

const kiwify = {
  key: 'kiwify',
  label: 'Kiwify',
  tokenKey: 'kiwify_token',
  tokenLabel: 'Token do webhook',
  tokenPlaceholder: 'Cole o token que a Kiwify mostra',
  authenticate({ req, raw, settings }) {
    const signature = new URL(req.url).searchParams.get('signature');
    return { ok: verifySignature(raw, signature, settings.kiwify_token), received: signature ? String(signature).slice(0, 100) : null };
  },
  report({ raw, received, settings }) { return signatureReport(raw, received, settings.kiwify_token); },
  normalize: (payload) => ({ platform: 'kiwify', ...kNormalize(payload) }),
  redact: kRedact,
  parseDate: parseKiwifyDate,
};

export const PLATFORMS = { kiwify, hotmart };
export const platformList = Object.values(PLATFORMS);
export const getPlatform = (key) => PLATFORMS[String(key || 'kiwify').toLowerCase()] || null;
