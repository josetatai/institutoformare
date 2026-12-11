/*
 * Servidor 4.0: conteúdo dos títulos (páginas do flipbook, PDF, capa e descrição).
 * Os arquivos entram antes, via pacote .tar.gz (extract). Aqui só se registra o que já está em disco.
 * Idempotente. Só publica (published = 1) o título que tem páginas; os demais seguem ocultos.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { storageDir } from '@/lib/storage';

const TITLES = [
  { slug: 'servidor40-livro-vol1', desc: 'Volume 1 da coleção Servidor 4.0: do primeiro comando ao uso profissional da inteligência artificial na prefeitura, sem expor dados e conferindo cada resposta. Casos reais de municípios, termo de uso, checklists, autodiagnóstico e planilha de registro.' },
  { slug: 'servidor40-livro-vol2', desc: 'Volume 2 da coleção Servidor 4.0: a máquina administrativa. IA nos documentos oficiais, no atendimento ao cidadão, na fazenda e nas compras, com prompts prontos e os cuidados de cada área.' },
  { slug: 'servidor40-livro-vol3', desc: 'Volume 3 da coleção Servidor 4.0: saúde, educação e assistência social. Como usar IA com proteção de dados sensíveis, sigilo profissional e atenção a crianças e adolescentes.' },
  { slug: 'servidor40-livro-vol4', desc: 'Volume 4 da coleção Servidor 4.0: a cidade e a região. Meio ambiente, defesa civil, obras, mobilidade, câmeras, saneamento, consórcios públicos e o seu plano de ação de 90 dias.' },
  { slug: 'servidor40-apostila-vol1', desc: 'Cartilha ilustrada do Volume 1 (Comece com segurança): o resumo visual para consulta rápida, com os selos Lei, Como fazer, Guarde isto, Alerta e Confira.' },
];

export async function aplicarServidor40Conteudo(db, { publicar = false } = {}) {
  const log = [];
  for (const t of TITLES) {
    const row = (await db.execute('SELECT id FROM titles WHERE slug = ?', [t.slug]))[0][0];
    if (!row) { log.push(`${t.slug}: título não encontrado`); continue; }
    const dir = path.join(storageDir(), 'livros', t.slug);
    const pages = (await fs.readdir(dir).catch(() => [])).filter((f) => /^\d{3}\.webp$/.test(f)).length;
    const hasPdf = await fs.stat(path.join(storageDir(), 'pdfs', `${t.slug}.pdf`)).then(() => true, () => false);
    const hasCover = await fs.stat(path.join(storageDir(), 'capas', `${t.slug}.webp`)).then(() => true, () => false);
    if (!pages) { log.push(`${t.slug}: sem páginas em disco, nada alterado`); continue; }
    await db.execute('UPDATE titles SET page_count = ?, description = COALESCE(description, ?) WHERE slug = ?', [pages, t.desc, t.slug]);
    if (hasPdf) await db.execute('UPDATE titles SET pdf_file = ? WHERE slug = ? AND pdf_file IS NULL', [`${t.slug}.pdf`, t.slug]);
    if (hasCover) await db.execute('UPDATE titles SET cover_path = ? WHERE slug = ?', [`/api/capas/${t.slug}.webp`, t.slug]);
    if (publicar) await db.execute('UPDATE titles SET published = 1 WHERE slug = ?', [t.slug]);
    log.push(`${t.slug}: ${pages} páginas${hasPdf ? ', PDF' : ''}${hasCover ? ', capa' : ''}${publicar ? ', publicado' : ', não publicado'}`);
  }
  return log;
}
