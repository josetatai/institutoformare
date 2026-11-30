import crypto from 'node:crypto';

/*
 * Adaptador da Hotmart (webhook versão 2).
 * O formato abaixo segue o que conheço da documentação da Hotmart e PRECISA ser conferido com um aviso
 * real (a Hotmart permite enviar um evento de teste). Todo aviso fica guardado em webhook_events, então
 * um ajuste aqui permite reprocessar o que já chegou.
 *
 * Autenticação: a Hotmart manda o "hottok" (token de verificação) no cabeçalho X-HOTMART-HOTTOK
 * (e, em versões antigas, dentro do corpo). Comparamos com o token salvo em Configurações.
 */

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const pick = (...v) => v.find((x) => x !== undefined && x !== null && x !== '');

function hottokOf(req, payload) {
  return req.headers.get('x-hotmart-hottok') || payload?.hottok || null;
}

const APPROVED = new Set(['PURCHASE_APPROVED']);
// PURCHASE_COMPLETE (garantia encerrada) não muda o acesso. PURCHASE_PROTEST (disputa) fica para decisão manual.
const REVOKED = new Set(['PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK', 'PURCHASE_CANCELED']);

export const hotmart = {
  key: 'hotmart',
  label: 'Hotmart',
  tokenKey: 'hotmart_token',
  tokenLabel: 'Hottok (token de verificação do webhook)',
  tokenPlaceholder: 'Cole o hottok que a Hotmart mostra',

  authenticate({ req, payload, settings }) {
    const received = hottokOf(req, payload);
    const token = settings.hotmart_token;
    return {
      ok: !!(token && received && same(received, token)),
      received: received ? `hottok (${String(received).length} caracteres)` : null,
    };
  },

  report({ received, settings }) {
    if (!received) return 'o aviso veio sem hottok';
    if (!settings.hotmart_token) return 'hottok não salvo em Configurações';
    return 'o hottok enviado não confere com o salvo em Configurações: copie de novo o hottok da Hotmart';
  },

  normalize(payload) {
    const d = payload?.data || {};
    const purchase = d.purchase || {};
    const product = d.product || {};
    const buyer = d.buyer || {};
    const type = String(payload?.event || '').toUpperCase();
    const kind = REVOKED.has(type) ? 'revoked' : APPROVED.has(type) ? 'approved' : 'ignored';
    const value = pick(purchase.original_offer_price?.value, purchase.price?.value, purchase.full_price?.value);
    const full = String(pick(buyer.name, [buyer.first_name, buyer.last_name].filter(Boolean).join(' ')) || '').trim();
    return {
      platform: 'hotmart',
      kind,
      rawType: type || null,
      orderId: purchase.transaction ? String(purchase.transaction) : null,
      productId: product.id != null ? String(product.id) : null,
      productName: product.name || null,
      offerId: purchase.offer?.code ? String(purchase.offer.code) : null,
      email: String(buyer.email || '').trim().toLowerCase() || null,
      name: full || null,
      priceCents: value != null && Number(value) > 0 ? Math.round(Number(value) * 100) : null,
      approvedAt: pick(purchase.approved_date, payload?.creation_date, null),
    };
  },

  /** A Hotmart manda datas em milissegundos desde 1970. Nunca no futuro: no máximo agora. */
  parseDate(v) {
    const now = new Date();
    if (v == null || v === '') return now;
    let d;
    if (typeof v === 'number' || /^\d+$/.test(String(v))) { const n = Number(v); d = new Date(n < 1e12 ? n * 1000 : n); }
    else d = new Date(v);
    if (isNaN(d)) return now;
    return d > now ? now : d;
  },

  /** Cópia do aviso sem dados pessoais desnecessários e sem o próprio hottok. */
  redact(payload) {
    const H = '[oculto]';
    const c = JSON.parse(JSON.stringify(payload ?? {}));
    if (c.hottok) c.hottok = H;
    const d = c.data || {};
    if (d.buyer) for (const k of ['document', 'document_type', 'phone', 'checkout_phone', 'address']) if (d.buyer[k]) d.buyer[k] = H;
    for (const k of ['commissions', 'affiliates', 'producer']) if (d[k]) d[k] = H;
    const pay = d.purchase?.payment;
    if (pay) for (const k of ['pix_code', 'pix_qrcode', 'pix_expiration_date', 'billet_barcode', 'billet_url']) if (pay[k]) pay[k] = H;
    return c;
  },
};
