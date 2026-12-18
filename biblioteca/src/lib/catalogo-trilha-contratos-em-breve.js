/*
 * Trilha Contratos Públicos (Vol. 1 "Fiscal sem Medo", Vol. 2 "Gestor sem Medo",
 * Vol. 3 "Sanção sem Medo"), dentro da Coleção "Gestão Pública na Era da IA".
 * Entra "Em breve" (published = 1, coming_soon = 1): sem conteúdo (livro/PDF) nem
 * produto de compra ligado ainda. José vai terminar os guias ilustrados e depois
 * publicar o conteúdo completo de cada volume.
 * Idempotente.
 */
const COL_SLUG = 'gestao-publica-era-ia';

const TITLES = [
  {
    slug: 'contratos-vol1-fiscal-sem-medo', vol: 'Trilha Contratos Públicos — Vol. 1', name: 'Fiscal sem Medo', sort: 60,
    desc: 'Da designação ao encerramento do contrato: o que o fiscal de contrato precisa fazer, registrar e assinar, explicado em linguagem simples, com e sem inteligência artificial.',
    inc: ['Kit de 18 Modelos editáveis', 'Pacote de 126 Comandos de IA', 'Biblioteca de Anexos: 8 modelos + 3 planilhas'],
    hasCover: true,
  },
  {
    slug: 'contratos-vol2-gestor-sem-medo', vol: 'Trilha Contratos Públicos — Vol. 2', name: 'Gestor sem Medo', sort: 61,
    desc: 'Do contrato assinado ao aditivo bem instruído: a gestão do contrato público na prática, explicada em linguagem simples, com e sem inteligência artificial.',
    inc: ['Kit de 24 Modelos editáveis', 'Pacote de 94 Comandos de IA', 'Biblioteca de Anexos: 8 modelos + 3 planilhas'],
    hasCover: true,
  },
  {
    slug: 'contratos-vol3-sancao-sem-medo', vol: 'Trilha Contratos Públicos — Vol. 3', name: 'Sanção sem Medo', sort: 62,
    desc: 'Da falha apurada à decisão que se sustenta: o processo sancionador no contrato público, explicado em linguagem simples, com e sem inteligência artificial.',
    inc: ['Kit de 33 Modelos editáveis', 'Pacote de 86 Comandos de IA', 'Calendário de Prazos do Processo Sancionador', 'Biblioteca de Anexos: 8 modelos + 3 planilhas'],
    hasCover: true,
  },
];

export async function aplicarTrilhaContratosEmBreve(db) {
  const log = [];
  const one = async (sql, p) => (await db.execute(sql, p))[0][0];
  const colId = (await one('SELECT id FROM collections WHERE slug = ?', [COL_SLUG])).id;
  for (const t of TITLES) {
    await db.execute(
      `INSERT INTO titles (slug, collection_id, vol_label, name, description, includes_json, cover_path, sort, published, coming_soon, sample_pages, pdf_enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 0, 1)
       ON DUPLICATE KEY UPDATE vol_label = VALUES(vol_label), name = VALUES(name), description = VALUES(description),
         includes_json = VALUES(includes_json), collection_id = VALUES(collection_id), sort = VALUES(sort),
         published = 1, coming_soon = 1`,
      [t.slug, colId, t.vol, t.name, t.desc, JSON.stringify(t.inc), t.hasCover ? `/api/capas/${t.slug}.webp?v=20261214` : null, t.sort]
    );
    if (t.hasCover) await db.execute('UPDATE titles SET cover_path = ? WHERE slug = ?', [`/api/capas/${t.slug}.webp?v=20261214`, t.slug]);
    log.push(`${t.slug}: "Em breve" (published=1, coming_soon=1)${t.hasCover ? ', capa gravada' : ' — SEM CAPA (ainda não recebida)'}`);
  }
  return log;
}
