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
  { slug: 'servidor40-apostila-vol2', desc: 'Cartilha ilustrada do Volume 2 (A máquina administrativa): o resumo visual das dez tarefas, dos documentos oficiais, do atendimento, da fazenda e das compras.' },
  { slug: 'servidor40-apostila-vol3', desc: 'Cartilha ilustrada do Volume 3 (Saúde, educação e assistência social): o resumo visual das três camadas de proteção, do semáforo do atendimento direto e do plano contra as faltas.' },
  { slug: 'servidor40-apostila-vol4', desc: 'Cartilha ilustrada do Volume 4 (A cidade e a região): o resumo visual de meio ambiente, defesa civil, obras, trânsito e câmeras.' },
  { slug: 'servidor40-bonus1-modelos', desc: 'Bônus 1: seis modelos prontos e editáveis em Word para as rotinas do setor público: ofício, parecer técnico, termo de referência, resposta de ouvidoria, ata de reunião e plano de trabalho.' },
  { slug: 'servidor40-bonus2-mapa-ia', desc: 'Bônus 2: o mapa "Qual IA para qual tarefa", para escolher a ferramenta certa em cada atividade da prefeitura.' },
  { slug: 'servidor40-bonus3-minuta-decreto', desc: 'Bônus 3: minuta de decreto de uso de inteligência artificial na prefeitura, editável em Word, para adaptar ao seu município.' },
];

// arquivos para baixar (já em STORAGE_DIR/anexos/<slug>/); dias de liberação iguais aos do próprio título
const ANEXOS = [
  ['servidor40-livro-vol1', 'Kit de Modelos do Volume 1 (termo de uso, checklists, autodiagnóstico e planilha)', 'Kit-Volume-1.zip', 0],
  ['servidor40-livro-vol2', 'Kit de Modelos do Volume 2', 'Kit-Volume-2.zip', 0],
  ['servidor40-livro-vol3', 'Kit de Modelos do Volume 3', 'Kit-Volume-3.zip', 8],
  ['servidor40-livro-vol4', 'Kit de Modelos do Volume 4', 'Kit-Volume-4.zip', 8],
  ['servidor40-bonus1-modelos', 'Pacote de 6 modelos em Word (editáveis)', 'B1-Pacote-de-modelos-prontos.zip', 8],
  ['servidor40-bonus3-minuta-decreto', 'Minuta de decreto em Word (editável)', 'B3-Minuta-decreto-uso-IA-na-prefeitura.docx', 8],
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
  // bônus só é citado na página dos livros (texto, sem capa): vem junto com o Livro Digital Completo
  const INC_BONUS = ['Bônus 1: pacote de 6 modelos prontos em Word', 'Bônus 2: mapa "Qual IA para qual tarefa"', 'Bônus 3: minuta de decreto de uso de IA na prefeitura'];
  for (const slug of ['servidor40-livro-vol1', 'servidor40-livro-vol2', 'servidor40-livro-vol3', 'servidor40-livro-vol4']) {
    const r = (await db.execute('SELECT includes_json FROM titles WHERE slug = ?', [slug]))[0][0];
    if (!r) continue;
    let inc = []; try { inc = JSON.parse(r.includes_json || '[]'); } catch {}
    if (inc.some((x) => /^bônus 1/i.test(x))) continue;
    await db.execute('UPDATE titles SET includes_json = ? WHERE slug = ?', [JSON.stringify([...inc, ...INC_BONUS]), slug]);
    log.push(`${slug}: bônus citados na página`);
  }
  let n = 0;
  for (const [slug, name, file, days] of ANEXOS) {
    const t = (await db.execute('SELECT id FROM titles WHERE slug = ?', [slug]))[0][0];
    const st = await fs.stat(path.join(storageDir(), 'anexos', slug, file)).catch(() => null);
    if (!t || !st) continue;
    if ((await db.execute('SELECT id FROM attachments WHERE title_id = ? AND file_name = ?', [t.id, file]))[0][0]) continue;
    const mime = file.endsWith('.zip') ? 'application/zip' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    await db.execute('INSERT INTO attachments (title_id, name, file_name, mime, size_bytes, release_days, sort) VALUES (?, ?, ?, ?, ?, ?, 1)', [t.id, name, file, mime, st.size, days]);
    n++;
  }
  log.push(`${n} anexo(s) novo(s)`);
  return log;
}
