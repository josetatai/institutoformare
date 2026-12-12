/*
 * Biblioteca da Contratação Pública: as 4 cartilhas avulsas (R$ 17,90 cada), para quem
 * quer comprar só um volume, mesmo já tendo parte da coleção.
 * Os títulos já existem na Biblioteca; aqui só entram as regras de produto.
 * Idempotente. A liberação automática segue a do Combo das 4 Cartilhas - Entrada
 * (se estiver ligada lá, liga aqui); release_days 0: cada volume libera na hora da compra.
 * Ids, links e preço (17,90) conferidos/alinhados na Kiwify em 12/12/2026.
 */
const COMBO_ENTRADA = '90c2e510-db7e-11f1-bce4-add2aefaed80';

const PRODUCTS = [
  { kid: 'a3b42eb0-cf1a-11f1-99bb-8d94649e99fb', name: 'Cartilha Vol. 1: Fase Preparatória na Lei 14.133 (avulsa)', checkout: 'https://pay.kiwify.com.br/DEL1CYy', slug: 'contratacao-vol1-fase-preparatoria' },
  { kid: '05621030-cf1d-11f1-8d7f-1b267b2cef8d', name: 'Cartilha Vol. 2: Contratação Direta na Lei 14.133 (avulsa)', checkout: 'https://pay.kiwify.com.br/yo4gule', slug: 'contratacao-vol2-contratacao-direta' },
  { kid: '3583b020-cf1d-11f1-99bb-8d94649e99fb', name: 'Cartilha Vol. 3: Adesão a Ata de Registro de Preços na Lei 14.133 (avulsa)', checkout: 'https://pay.kiwify.com.br/6qT8Y91', slug: 'contratacao-vol3-adesao-ata' },
  { kid: '6a65be50-cf1d-11f1-8d7f-1b267b2cef8d', name: 'Cartilha Vol. 4: Pregão com Inteligência Artificial na Lei 14.133 (avulsa)', checkout: 'https://pay.kiwify.com.br/H8YzYuE', slug: 'contratacao-vol4-pregao-ia' },
];

export async function aplicarContratacaoCartilhasAvulsas(db) {
  const log = [];
  const one = async (sql, p) => (await db.execute(sql, p))[0][0];
  const refRows = (await db.execute("SELECT id, kiwify_offer_id, auto_release FROM products WHERE platform = 'kiwify' AND kiwify_product_id = ?", [COMBO_ENTRADA]))[0];
  log.push(`debug combo entrada: ${JSON.stringify(refRows)}`);
  const ref = refRows.find((r) => r.auto_release) || refRows[0];
  for (const p of PRODUCTS) {
    const title = await one('SELECT id FROM titles WHERE slug = ?', [p.slug]);
    if (!title) { log.push(`${p.slug}: título não encontrado, produto não cadastrado`); continue; }
    await db.execute(
      `INSERT INTO products (platform, kiwify_product_id, kiwify_offer_id, name, checkout_url, auto_release) VALUES ('kiwify', ?, '', ?, ?, 0)
       ON DUPLICATE KEY UPDATE name = VALUES(name), checkout_url = COALESCE(checkout_url, VALUES(checkout_url))`,
      [p.kid, p.name, p.checkout]
    );
    const pid = (await one("SELECT id FROM products WHERE platform = 'kiwify' AND kiwify_product_id = ? AND kiwify_offer_id = ''", [p.kid])).id;
    await db.execute('INSERT INTO product_titles (product_id, title_id, release_days) VALUES (?, ?, 0) ON DUPLICATE KEY UPDATE release_days = VALUES(release_days)', [pid, title.id]);
    if (ref?.auto_release) await db.execute('UPDATE products SET auto_release = 1 WHERE id = ?', [pid]);
    log.push(`${p.name}: liberação automática ${ref?.auto_release ? 'ligada' : 'desligada'} (igual ao combo das cartilhas - entrada)`);
  }
  return log;
}
