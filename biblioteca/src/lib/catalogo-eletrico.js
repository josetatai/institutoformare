import fs from 'node:fs/promises';
import path from 'node:path';
import { storageDir } from './storage';

/*
 * Coleção Elétrico sem Medo (Instituto Formare / ZT Soluções), vendida na Kiwify.
 * Idempotente: pode rodar de novo sem duplicar e sem apagar o que foi editado no painel.
 * Entra OCULTA (published = 0) e com a liberação automática DESLIGADA (auto_release = 0):
 * quem publica e liga é o administrador, depois da compra de teste.
 * Ids e links conferidos na Kiwify em 03/12/2026.
 */
const COL = { slug: 'eletrico-sem-medo', name: 'Coleção Elétrico sem Medo', sort: 4, colors: ['#1a1a1a', '#000000', '#f5b800'] };
const BASE = 'Baseado na Resolução Contran 996/2023 e no Código de Trânsito.';
const EB = ['Livro digital em flipbook, para ler no computador e no celular', 'Download em PDF'];
const GU = ['Guia Ilustrado em flipbook', 'Download em PDF'];

const TITLES = [
  { slug: 'eletrico-vol1-seu-filho-no-eletrico', vol: 'Volume 1', name: 'Seu Filho no Elétrico', sort: 1, sample: 8,
    desc: `O que comprar, o que a lei exige e como proteger seu filho. ${BASE}`,
    inc: [...EB, '5 bônus para baixar: checklists, acordo da família e cartão de carregamento seguro'] },
  { slug: 'eletrico-vol2-rodar-sem-multa', vol: 'Volume 2', name: 'Rodar sem Multa', sort: 2, sample: 8,
    desc: `Sem multa, sem apreensão, sem surpresa: regras, documentos e fiscalização. ${BASE}`, inc: EB },
  { slug: 'eletrico-vol3-independencia-com-seguranca', vol: 'Volume 3', name: 'Independência com Segurança', sort: 3, sample: 8,
    desc: `Para seus pais e avós rodarem com segurança: saúde, equipamento, rota segura e família. ${BASE}`, inc: EB },
  { slug: 'eletrico-guia-vol1', vol: 'Guia Ilustrado Vol. 1', name: 'Seu Filho no Elétrico', sort: 11, sample: 4,
    desc: `Guia Ilustrado do Volume 1: compra, lei, segurança e bateria, em imagens. ${BASE}`, inc: GU },
  { slug: 'eletrico-guia-vol2', vol: 'Guia Ilustrado Vol. 2', name: 'Rodar sem Multa', sort: 12, sample: 4,
    desc: `Guia Ilustrado do Volume 2: regras, documentos, fiscalização e multa, em imagens. ${BASE}`, inc: GU },
  { slug: 'eletrico-guia-vol3', vol: 'Guia Ilustrado Vol. 3', name: 'Independência com Segurança', sort: 13, sample: 4,
    desc: `Guia Ilustrado do Volume 3: saúde, equipamento, rota segura e família, em imagens. ${BASE}`, inc: GU },
];

const V1 = 'eletrico-vol1-seu-filho-no-eletrico', V2 = 'eletrico-vol2-rodar-sem-multa', V3 = 'eletrico-vol3-independencia-com-seguranca';
const G1 = 'eletrico-guia-vol1', G2 = 'eletrico-guia-vol2', G3 = 'eletrico-guia-vol3';

// produto da Kiwify -> títulos liberados na hora da compra (release_days 0) e títulos que o botão "Adquirir" abre
const PRODUCTS = [
  { kid: '1dacfa60-ef25-11f1-8563-35aa0f361fa0', name: 'Vol. 1: Seu Filho no Elétrico (com Guia Ilustrado de bônus)', checkout: 'https://pay.kiwify.com.br/ZGDT6nO', titles: [V1, G1], buyFor: [V1] },
  { kid: '23a59a80-ef25-11f1-b022-6b4c1809c72b', name: 'Vol. 2: Rodar sem Multa', checkout: 'https://pay.kiwify.com.br/t84YncX', titles: [V2], buyFor: [V2] },
  { kid: '249d40f0-ef25-11f1-8f92-5fe217051708', name: 'Vol. 3: Independência com Segurança', checkout: 'https://pay.kiwify.com.br/oneA5n2', titles: [V3], buyFor: [V3] },
  { kid: '257f8aa0-ef25-11f1-8f92-5fe217051708', name: 'Combo Volumes 2 e 3', checkout: 'https://pay.kiwify.com.br/eUXLoQS', titles: [V2, V3] },
  { kid: '26615f20-ef25-11f1-b022-6b4c1809c72b', name: 'Guia Ilustrado: Vol. 1 (avulso)', checkout: 'https://pay.kiwify.com.br/EEMOJdy', titles: [G1], buyFor: [G1] },
  { kid: '273d6740-ef25-11f1-b022-6b4c1809c72b', name: 'Combo Guias Ilustrados 2 e 3', checkout: 'https://pay.kiwify.com.br/afQSyIz', titles: [G2, G3], buyFor: [G2, G3] },
  // avulsos (quem já tem o combo e falta só um guia): ids conferidos na Kiwify em 11/12/2026
  { kid: '0a551880-f56f-11f1-a6b7-930472feef1a', name: 'Guia Ilustrado: Vol. 2 (avulso)', checkout: 'https://pay.kiwify.com.br/70q7mZc', titles: [G2], like: '273d6740-ef25-11f1-b022-6b4c1809c72b' },
  { kid: '0b15d070-f56f-11f1-a6b7-930472feef1a', name: 'Guia Ilustrado: Vol. 3 (avulso)', checkout: 'https://pay.kiwify.com.br/DVK5q5u', titles: [G3], like: '273d6740-ef25-11f1-b022-6b4c1809c72b' },
];

const ANEXOS = [
  ['Bônus 1: Checklist antes de comprar', 'Bonus1-Checklist-Antes-de-Comprar.pdf'],
  ['Bônus 2: Acordo da família', 'Bonus2-Acordo-da-Familia.pdf'],
  ['Bônus 3: Checklist de 1 minuto', 'Bonus3-Checklist-1-Minuto.pdf'],
  ['Bônus 4: Cartão de carregamento seguro', 'Bonus4-Cartao-Carregamento-Seguro.pdf'],
  ['Bônus 5: Fiscalização ou acidente', 'Bonus5-Fiscalizacao-ou-Acidente.pdf'],
];

export async function aplicarEletrico(db, { publicar = false } = {}) {
  const log = [];
  const one = async (sql, p) => (await db.execute(sql, p))[0][0];
  await db.execute(
    `INSERT INTO collections (slug, name, sort, is_new, color1, color2, color3) VALUES (?, ?, ?, 1, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), sort = VALUES(sort), color1 = VALUES(color1), color2 = VALUES(color2), color3 = VALUES(color3)`,
    [COL.slug, COL.name, COL.sort, ...COL.colors]
  );
  const colId = (await one('SELECT id FROM collections WHERE slug = ?', [COL.slug])).id;

  for (const t of TITLES) {
    // título novo entra oculto; texto, capa e amostra só entram se ainda estiverem vazios (o painel manda)
    await db.execute(
      `INSERT INTO titles (slug, collection_id, vol_label, name, description, includes_json, cover_path, sort, published, sample_pages, pdf_enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1)
       ON DUPLICATE KEY UPDATE collection_id = VALUES(collection_id), vol_label = VALUES(vol_label), name = VALUES(name), sort = VALUES(sort),
         description = COALESCE(description, VALUES(description)), includes_json = COALESCE(includes_json, VALUES(includes_json)),
         cover_path = COALESCE(cover_path, VALUES(cover_path))`,
      [t.slug, colId, t.vol, t.name, t.desc, JSON.stringify(t.inc), `/api/capas/${t.slug}.webp`, t.sort, t.sample]
    );
    const dir = path.join(storageDir(), 'livros', t.slug);
    const pages = (await fs.readdir(dir).catch(() => [])).filter((f) => /^\d{3}\.webp$/.test(f)).length;
    if (pages) await db.execute('UPDATE titles SET page_count = ? WHERE slug = ?', [pages, t.slug]);
    const hasPdf = await fs.stat(path.join(storageDir(), 'pdfs', `${t.slug}.pdf`)).then(() => true, () => false);
    if (hasPdf) await db.execute('UPDATE titles SET pdf_file = ? WHERE slug = ? AND pdf_file IS NULL', [`${t.slug}.pdf`, t.slug]);
    // correção de texto: "e-book" virou "livro digital" (só mexe se o texto antigo ainda estiver lá)
    await db.execute("UPDATE titles SET includes_json = REPLACE(includes_json, 'E-book em flipbook', 'Livro digital em flipbook') WHERE slug = ?", [t.slug]);
    log.push(`${t.slug}: ${pages} página(s)${hasPdf ? ', PDF' : ', sem PDF'}`);
  }

  for (const p of PRODUCTS) {
    await db.execute(
      `INSERT INTO products (platform, kiwify_product_id, kiwify_offer_id, name, checkout_url, auto_release) VALUES ('kiwify', ?, '', ?, ?, 0)
       ON DUPLICATE KEY UPDATE name = VALUES(name), checkout_url = COALESCE(checkout_url, VALUES(checkout_url))`,
      [p.kid, p.name, p.checkout]
    );
    const pid = (await one("SELECT id FROM products WHERE platform = 'kiwify' AND kiwify_product_id = ? AND kiwify_offer_id = ''", [p.kid])).id;
    for (const slug of p.titles) {
      const tid = (await one('SELECT id FROM titles WHERE slug = ?', [slug])).id;
      await db.execute('INSERT INTO product_titles (product_id, title_id, release_days) VALUES (?, ?, 0) ON DUPLICATE KEY UPDATE release_days = VALUES(release_days)', [pid, tid]);
    }
    for (const slug of p.buyFor || []) await db.execute('UPDATE titles SET buy_product_id = ? WHERE slug = ? AND buy_product_id IS NULL', [pid, slug]);
    // avulso segue o combo de referência: se o combo já libera acesso, o avulso também libera
    if (p.like) {
      const ref = await one("SELECT auto_release FROM products WHERE platform = 'kiwify' AND kiwify_offer_id = '' AND kiwify_product_id = ?", [p.like]);
      if (ref?.auto_release) await db.execute('UPDATE products SET auto_release = 1 WHERE id = ?', [pid]);
      log.push(`${p.name}: liberação automática ${ref?.auto_release ? 'ligada' : 'desligada'} (igual ao combo)`);
    }
  }
  if (publicar) {
    // só quando o administrador pede: publica os 6 títulos e liga a liberação automática dos 6 produtos
    const slugs = TITLES.map((t) => t.slug);
    const [a] = await db.query('UPDATE titles SET published = 1 WHERE slug IN (?)', [slugs]);
    const [b] = await db.query("UPDATE products SET auto_release = 1 WHERE platform = 'kiwify' AND kiwify_offer_id = '' AND kiwify_product_id IN (?)", [PRODUCTS.map((p) => p.kid)]);
    log.push(`${a.affectedRows} título(s) publicados; liberação automática ligada em ${b.affectedRows} produto(s)`);
  } else log.push(`${PRODUCTS.length} regra(s) de produto (liberação automática desligada)`);

  // anexos do Volume 1 (arquivos já extraídos em STORAGE_DIR/anexos/<slug>/)
  const v1 = (await one('SELECT id FROM titles WHERE slug = ?', [V1])).id;
  let n = 0;
  for (const [i, [name, file]] of ANEXOS.entries()) {
    const st = await fs.stat(path.join(storageDir(), 'anexos', V1, file)).catch(() => null);
    if (!st) continue;
    const has = await one('SELECT id FROM attachments WHERE title_id = ? AND file_name = ?', [v1, file]);
    if (has) continue;
    await db.execute('INSERT INTO attachments (title_id, name, file_name, mime, size_bytes, release_days, sort) VALUES (?, ?, ?, ?, ?, 0, ?)', [v1, name, file, 'application/pdf', st.size, i + 1]);
    n++;
  }
  log.push(`${n} anexo(s) novo(s) no Volume 1`);
  return log;
}
