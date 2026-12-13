/*
 * Trilha do Pregoeiro (Vol. 1 "Edital sem Medo", Vol. 2 "Sessão sem Medo"), dentro da
 * Coleção "Gestão Pública na Era da IA". Entra "Em breve" (published = 1, coming_soon = 1):
 * sem conteúdo (livro/PDF) nem produto de compra ligado ainda. Idempotente.
 */
import fs from 'node:fs';
import path from 'node:path';
import { storageDir } from '@/lib/storage';

const COL_SLUG = 'gestao-publica-era-ia';

const TITLES = [
  {
    slug: 'pregoeiro-vol1-edital-sem-medo', vol: 'Trilha do Pregoeiro — Vol. 1', name: 'Edital sem Medo', sort: 70,
    desc: 'Como responder, corrigir e adiar sem comprometer a licitação: esclarecimentos e impugnações no prazo, erratas e alterações sem nulidade, adiamento e republicação corretos, explicado em linguagem simples, com e sem inteligência artificial.',
    inc: ['Kit de 16 Modelos editáveis', 'Pacote de 41 Comandos de IA'],
  },
  {
    slug: 'pregoeiro-vol2-sessao-sem-medo', vol: 'Trilha do Pregoeiro — Vol. 2', name: 'Sessão sem Medo', sort: 71,
    desc: 'Como conduzir lances, negociar e habilitar sem comprometer o pregão: lances e disputa sem erro, negociação e exequibilidade, habilitação e diligência, explicado em linguagem simples, com e sem inteligência artificial.',
    inc: ['Kit de 16 Modelos editáveis', 'Pacote de 40 Comandos de IA'],
  },
  {
    slug: 'pregoeiro-vol3-recurso-sem-medo', vol: 'Trilha do Pregoeiro — Vol. 3', name: 'Recurso sem Medo', sort: 72,
    desc: 'Como julgar recursos, adjudicar e homologar sem comprometer o pregão: intenção e razões no prazo, reconsiderar ou manter, adjudicação e homologação, explicado em linguagem simples, com e sem inteligência artificial.',
    inc: ['Kit de 16 Modelos editáveis', 'Pacote de 32 Comandos de IA'],
  },
];

export async function aplicarTrilhaPregoeiroEmBreve(db) {
  const log = [];
  const colId = (await db.execute('SELECT id FROM collections WHERE slug = ?', [COL_SLUG]))[0][0].id;
  for (const t of TITLES) {
    t.hasCover = fs.existsSync(path.join(storageDir(), 'capas', `${t.slug}.webp`));
    await db.execute(
      `INSERT INTO titles (slug, collection_id, vol_label, name, description, includes_json, cover_path, sort, published, coming_soon, sample_pages, pdf_enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 0, 1)
       ON DUPLICATE KEY UPDATE vol_label = VALUES(vol_label), name = VALUES(name), description = VALUES(description),
         includes_json = VALUES(includes_json), collection_id = VALUES(collection_id), sort = VALUES(sort),
         published = 1, coming_soon = 1`,
      [t.slug, colId, t.vol, t.name, t.desc, JSON.stringify(t.inc), t.hasCover ? `/api/capas/${t.slug}.webp?v=20261213` : null, t.sort]
    );
    if (t.hasCover) await db.execute('UPDATE titles SET cover_path = ? WHERE slug = ?', [`/api/capas/${t.slug}.webp?v=20261213`, t.slug]);
    log.push(`${t.slug}: "Em breve" (published=1, coming_soon=1)${t.hasCover ? ', capa gravada' : ' — SEM CAPA (ainda não recebida)'}`);
  }
  return log;
}
