/*
 * Servidor 4.0: as 4 apostilas avulsas (R$ 17 cada), para quem já tem o combo e falta um volume.
 * Os títulos já existem na Biblioteca; aqui só entram as regras de produto.
 * Idempotente. A liberação automática segue a do Combo das 4 Apostilas (se estiver ligada lá, liga aqui).
 * Ids e links conferidos na Kiwify em 11/12/2026.
 */
const COMBO_APOSTILAS = '060f1d20-d7f1-11f1-826a-61d1ef573c05';

const PRODUCTS = [
  { kid: 'a5925910-f570-11f1-b3f7-7b8e5f454853', name: 'Servidor 4.0: Apostila Vol. 1 — Comece com Segurança (avulsa)', checkout: 'https://pay.kiwify.com.br/VXi5kC8', slug: 'servidor40-apostila-vol1' },
  { kid: '9bb66ed0-f571-11f1-ab95-bf6aab6ba85d', name: 'Servidor 4.0: Apostila Vol. 2 — A Máquina Administrativa (avulsa)', checkout: 'https://pay.kiwify.com.br/ur0gGfj', slug: 'servidor40-apostila-vol2' },
  { kid: '7b16e190-f572-11f1-a1fb-654e9cb6b93c', name: 'Servidor 4.0: Apostila Vol. 3 — Saúde, Educação e Assistência Social (avulsa)', checkout: 'https://pay.kiwify.com.br/gn6omMG', slug: 'servidor40-apostila-vol3' },
  { kid: 'f9a011d0-f572-11f1-a1fb-654e9cb6b93c', name: 'Servidor 4.0: Apostila Vol. 4 — A Cidade e a Região (avulsa)', checkout: 'https://pay.kiwify.com.br/ERmeukk', slug: 'servidor40-apostila-vol4' },
];

export async function aplicarServidor40Avulsas(db) {
  const log = [];
  const one = async (sql, p) => (await db.execute(sql, p))[0][0];
  const ref = await one("SELECT auto_release FROM products WHERE platform = 'kiwify' AND kiwify_offer_id = '' AND kiwify_product_id = ?", [COMBO_APOSTILAS]);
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
    log.push(`${p.name}: liberação automática ${ref?.auto_release ? 'ligada' : 'desligada'} (igual ao combo das apostilas)`);
  }
  return log;
}
