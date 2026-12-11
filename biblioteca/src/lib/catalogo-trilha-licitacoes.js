import fs from 'node:fs/promises';
import path from 'node:path';
import { storageDir } from './storage';

/*
 * Trilha Licitações (Lei 14.133/2021), dentro da Coleção "Gestão Pública na Era da IA"
 * (coleção já existente na Biblioteca, com outras trilhas: DP Público, Contabilidade, Controle Interno).
 * Idempotente: pode rodar de novo sem duplicar e sem apagar o que foi editado no painel.
 * Entra OCULTA (published = 0) e com a liberação automática DESLIGADA (auto_release = 0):
 * quem publica e liga é o administrador, depois da compra de teste.
 * Ids e links conferidos na Kiwify em 10/12/2026.
 */
const COL_SLUG = 'gestao-publica-era-ia';
const BASE = 'Material de apoio sob a Lei 14.133/2021, com e sem IA. Não substitui assessoria jurídica.';
const LIVRO = ['Livro digital em flipbook, para ler no computador e no celular', 'Download em PDF'];
const GUIA = ['Guia Ilustrado em flipbook', 'Download em PDF'];

const TITLES = [
  { slug: 'trilha-vol1-fase-preparatoria', vol: 'Trilha Licitações — Vol. 1', name: 'Fase Preparatória', sort: 4, sample: 8,
    desc: `DFD, ETP, Análise de Riscos e Termo de Referência na fase preparatória da licitação. ${BASE}`,
    inc: [...LIVRO, 'Kit de Modelos editáveis em Word', 'Pacote de Comandos de IA'] },
  { slug: 'trilha-vol2-contratacao-direta', vol: 'Trilha Licitações — Vol. 2', name: 'Contratação Direta', sort: 5, sample: 8,
    desc: `Dispensa, inexigibilidade e credenciamento na contratação direta. ${BASE}`,
    inc: [...LIVRO, 'Kit de Modelos editáveis em Word', 'Pacote de Comandos de IA'] },
  { slug: 'trilha-vol3-adesao-ata', vol: 'Trilha Licitações — Vol. 3', name: 'Adesão a Ata de Registro de Preços', sort: 6, sample: 8,
    desc: `Carona, órgão gerenciador e fornecedor na adesão a ata de registro de preços. ${BASE}`,
    inc: [...LIVRO, 'Kit de Modelos editáveis em Word', 'Planilha de controle de adesões', 'Pacote de Comandos de IA'] },
  { slug: 'trilha-guia-vol1', vol: 'Guia Ilustrado — Vol. 1', name: 'Fase Preparatória', sort: 24, sample: 4,
    desc: `Guia Ilustrado do Volume 1: a fase preparatória da licitação, em imagens. ${BASE}`, inc: GUIA },
  { slug: 'trilha-guia-vol2', vol: 'Guia Ilustrado — Vol. 2', name: 'Contratação Direta', sort: 25, sample: 4,
    desc: `Guia Ilustrado do Volume 2: a contratação direta, em imagens. ${BASE}`, inc: GUIA },
  { slug: 'trilha-guia-vol3', vol: 'Guia Ilustrado — Vol. 3', name: 'Adesão a Ata de Registro de Preços', sort: 26, sample: 4,
    desc: `Guia Ilustrado do Volume 3: a adesão a ata de registro de preços, em imagens. ${BASE}`, inc: GUIA },
  { slug: 'trilha-guia-vol4', vol: 'Guia Ilustrado — Vol. 4', name: 'Pregão com Inteligência Artificial', sort: 27, sample: 4,
    desc: `Guia Ilustrado extra: pregão com inteligência artificial — prompts, verificação, registro e política de uso, em imagens. ${BASE}`, inc: GUIA },
];

const V1 = 'trilha-vol1-fase-preparatoria', V2 = 'trilha-vol2-contratacao-direta', V3 = 'trilha-vol3-adesao-ata';
const G1 = 'trilha-guia-vol1', G2 = 'trilha-guia-vol2', G3 = 'trilha-guia-vol3', G4 = 'trilha-guia-vol4';

// produto da Kiwify -> títulos liberados, cada um com seus próprios dias de liberação após a compra
const PRODUCTS = [
  { kid: '6cdd88c0-f443-11f1-9425-377a6c8ae82d', name: 'Trilha Licitações: Livro Digital Completo + Bônus',
    checkout: 'https://pay.kiwify.com.br/eugvjav',
    titles: [[V1, 0], [V2, 0], [V3, 8]], buyFor: [V1, V2, V3] },
  { kid: '6c1a11b0-f443-11f1-bf1d-4fa18adb2c8b', name: 'Trilha Licitações: Combo dos 4 Guias Ilustrados',
    checkout: 'https://pay.kiwify.com.br/fb31fV3',
    titles: [[G1, 0], [G2, 0], [G3, 8], [G4, 0]], buyFor: [G1, G2, G3, G4] },
  // avulsos (quem já tem o combo e falta só um volume): ids conferidos na Kiwify em 11/12/2026
  { kid: '04a87580-f56f-11f1-b65d-fb7f9378febc', name: 'Trilha Licitações — Vol. 1: Fase Preparatória (avulso)',
    checkout: 'https://pay.kiwify.com.br/jO4CVpL', titles: [[V1, 0]], like: '6cdd88c0-f443-11f1-9425-377a6c8ae82d' },
  { kid: '0598a1e0-f56f-11f1-abec-83fd194779a6', name: 'Trilha Licitações — Vol. 2: Contratação Direta (avulso)',
    checkout: 'https://pay.kiwify.com.br/RsTxtCy', titles: [[V2, 0]], like: '6cdd88c0-f443-11f1-9425-377a6c8ae82d' },
  { kid: '06575e00-f56f-11f1-8377-3f51d1831555', name: 'Trilha Licitações — Vol. 3: Adesão a Ata de Registro de Preços (avulso)',
    checkout: 'https://pay.kiwify.com.br/dEFuZdN', titles: [[V3, 0]], like: '6cdd88c0-f443-11f1-9425-377a6c8ae82d' },
  { kid: '073efee0-f56f-11f1-abec-83fd194779a6', name: 'Guia Ilustrado — Vol. 1: Fase Preparatória (avulso)',
    checkout: 'https://pay.kiwify.com.br/84mfnKx', titles: [[G1, 0]], like: '6c1a11b0-f443-11f1-bf1d-4fa18adb2c8b' },
  { kid: '08089070-f56f-11f1-a6b7-930472feef1a', name: 'Guia Ilustrado — Vol. 2: Contratação Direta (avulso)',
    checkout: 'https://pay.kiwify.com.br/NRnxFA7', titles: [[G2, 0]], like: '6c1a11b0-f443-11f1-bf1d-4fa18adb2c8b' },
  { kid: '08dcd060-f56f-11f1-abec-83fd194779a6', name: 'Guia Ilustrado — Vol. 3: Adesão a Ata de Registro de Preços (avulso)',
    checkout: 'https://pay.kiwify.com.br/nmmRnqX', titles: [[G3, 0]], like: '6c1a11b0-f443-11f1-bf1d-4fa18adb2c8b' },
  { kid: '09957200-f56f-11f1-b3e5-c92406cfc9dc', name: 'Guia Ilustrado — Vol. 4: Pregão com Inteligência Artificial (avulso)',
    checkout: 'https://pay.kiwify.com.br/MdTKaYX', titles: [[G4, 0]], like: '6c1a11b0-f443-11f1-bf1d-4fa18adb2c8b' },
];

// bônus de cada volume principal (arquivos já extraídos em STORAGE_DIR/anexos/<slug>/)
const ANEXOS = {
  [V1]: [['Kit de Modelos editáveis em Word (Vol. 1)', 'Kit-de-Modelos-Vol1.zip'], ['Pacote de Comandos de IA (Vol. 1)', 'Pacote-de-Comandos-Vol1.docx']],
  [V2]: [['Kit de Modelos editáveis em Word (Vol. 2)', 'Kit-de-Modelos-Vol2.zip'], ['Pacote de Comandos de IA (Vol. 2)', 'Pacote-de-Comandos-Vol2.pdf']],
  [V3]: [['Kit de Modelos editáveis em Word + planilha de controle de adesões (Vol. 3)', 'Kit-de-Modelos-Vol3.zip'], ['Pacote de Comandos de IA (Vol. 3)', 'Pacote-de-Comandos-Vol3.docx']],
};
const RELEASE_BY_TITLE = { [V1]: 0, [V2]: 0, [V3]: 8 };

export async function aplicarTrilhaLicitacoes(db, { publicar = false, autoRelease = false } = {}) {
  const log = [];
  const one = async (sql, p) => (await db.execute(sql, p))[0][0];
  const colId = (await one('SELECT id FROM collections WHERE slug = ?', [COL_SLUG])).id;

  for (const t of TITLES) {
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
    log.push(`${t.slug}: ${pages} página(s)${hasPdf ? ', PDF' : ', sem PDF'}`);
  }
  // correção: o Guia 4 entrou com nome/descrição provisórios; força a atualização (título ainda não publicado)
  await db.execute('UPDATE titles SET description = ? WHERE slug = ?', ['Guia Ilustrado extra: pregão com inteligência artificial — prompts, verificação, registro e política de uso, em imagens. ' + BASE, 'trilha-guia-vol4']);

  for (const p of PRODUCTS) {
    await db.execute(
      `INSERT INTO products (platform, kiwify_product_id, kiwify_offer_id, name, checkout_url, auto_release) VALUES ('kiwify', ?, '', ?, ?, 0)
       ON DUPLICATE KEY UPDATE name = VALUES(name), checkout_url = COALESCE(checkout_url, VALUES(checkout_url))`,
      [p.kid, p.name, p.checkout]
    );
    const pid = (await one("SELECT id FROM products WHERE platform = 'kiwify' AND kiwify_product_id = ? AND kiwify_offer_id = ''", [p.kid])).id;
    for (const [slug, days] of p.titles) {
      const tid = (await one('SELECT id FROM titles WHERE slug = ?', [slug])).id;
      await db.execute('INSERT INTO product_titles (product_id, title_id, release_days) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE release_days = VALUES(release_days)', [pid, tid, days]);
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
    const slugs = TITLES.map((t) => t.slug);
    const [a] = await db.query('UPDATE titles SET published = 1 WHERE slug IN (?)', [slugs]);
    const [b] = await db.query("UPDATE products SET auto_release = 1 WHERE platform = 'kiwify' AND kiwify_offer_id = '' AND kiwify_product_id IN (?)", [PRODUCTS.map((p) => p.kid)]);
    log.push(`${a.affectedRows} título(s) publicados; liberação automática ligada em ${b.affectedRows} produto(s)`);
  } else if (autoRelease) {
    const [b] = await db.query("UPDATE products SET auto_release = 1 WHERE platform = 'kiwify' AND kiwify_offer_id = '' AND kiwify_product_id IN (?)", [PRODUCTS.map((p) => p.kid)]);
    log.push(`liberação automática ligada em ${b.affectedRows} produto(s) para teste (títulos continuam ocultos)`);
  } else log.push(`${PRODUCTS.length} regra(s) de produto (liberação automática desligada)`);

  let n = 0;
  for (const [slug, anexos] of Object.entries(ANEXOS)) {
    const tid = (await one('SELECT id FROM titles WHERE slug = ?', [slug])).id;
    const days = RELEASE_BY_TITLE[slug] || 0;
    for (const [i, [name, file]] of anexos.entries()) {
      const st = await fs.stat(path.join(storageDir(), 'anexos', slug, file)).catch(() => null);
      if (!st) continue;
      const has = await one('SELECT id FROM attachments WHERE title_id = ? AND file_name = ?', [tid, file]);
      if (has) continue;
      const mime = file.endsWith('.zip') ? 'application/zip' : file.endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf';
      await db.execute('INSERT INTO attachments (title_id, name, file_name, mime, size_bytes, release_days, sort) VALUES (?, ?, ?, ?, ?, ?, ?)', [tid, name, file, mime, st.size, days, i + 1]);
      n++;
    }
  }
  log.push(`${n} anexo(s) novo(s)`);
  return log;
}
