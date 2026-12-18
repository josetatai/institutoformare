import fs from 'node:fs/promises';
import path from 'node:path';
import { storageDir } from './storage';

/*
 * Bônus da Trilha Contratos Públicos (Fiscal sem Medo, Gestor sem Medo, Sanção sem Medo).
 * Arquivos já extraídos em STORAGE_DIR/anexos/<slug>/. Idempotente: não repete anexo que já existe
 * (mesmo título e mesmo nome de arquivo) e só acrescenta; nunca apaga nem muda título publicado/"Em breve".
 * Também atualiza a lista "O que inclui" para citar a Biblioteca de Anexos que as capas novas anunciam.
 */
const MIME = {
  zip: 'application/zip',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pdf: 'application/pdf',
};

const BIB = 'Biblioteca de Anexos: 8 modelos + 3 planilhas';

const TITULOS = {
  'contratos-vol1-fiscal-sem-medo': {
    inc: ['Kit de 18 Modelos editáveis', 'Pacote de 126 Comandos de IA', BIB],
    anexos: [
      ['Kit de 18 Modelos editáveis em Word (Fiscal sem Medo)', 'Kit-de-Modelos-Fiscal-sem-Medo.zip'],
      ['Pacote de 126 Comandos de IA (Fiscal sem Medo)', 'Pacote-de-Comandos-Fiscal-sem-Medo.docx'],
      ['Biblioteca de Anexos: 8 modelos + 3 planilhas (Fiscal sem Medo)', 'Biblioteca-de-Anexos-Fiscal-sem-Medo.zip'],
    ],
  },
  'contratos-vol2-gestor-sem-medo': {
    inc: ['Kit de 24 Modelos editáveis', 'Pacote de 94 Comandos de IA', BIB],
    anexos: [
      ['Kit de 24 Modelos editáveis em Word (Gestor sem Medo)', 'Kit-de-Modelos-Gestor-sem-Medo.zip'],
      ['Pacote de 94 Comandos de IA (Gestor sem Medo)', 'Pacote-de-Comandos-Gestor-sem-Medo.docx'],
      ['Biblioteca de Anexos: 8 modelos + 3 planilhas (Gestor sem Medo)', 'Biblioteca-de-Anexos-Gestor-sem-Medo.zip'],
    ],
  },
  'contratos-vol3-sancao-sem-medo': {
    inc: ['Kit de 33 Modelos editáveis', 'Pacote de 86 Comandos de IA', 'Calendário de Prazos do Processo Sancionador', BIB],
    anexos: [
      ['Kit de 33 Modelos editáveis em Word (Sanção sem Medo)', 'Kit-de-Modelos-Sancao-sem-Medo.zip'],
      ['Pacote de 86 Comandos de IA (Sanção sem Medo)', 'Pacote-de-Comandos-Sancao-sem-Medo.docx'],
      ['Calendário de Prazos do Processo Sancionador', 'Calendario-de-Prazos-do-Processo-Sancionador.xlsx'],
      ['Biblioteca de Anexos: 8 modelos + 3 planilhas (Sanção sem Medo)', 'Biblioteca-de-Anexos-Sancao-sem-Medo.zip'],
    ],
  },
};

export async function aplicarTrilhaContratosAnexos(db) {
  const log = [];
  for (const [slug, cfg] of Object.entries(TITULOS)) {
    const [[t]] = await db.execute('SELECT id FROM titles WHERE slug = ?', [slug]);
    if (!t) { log.push(`${slug}: título não encontrado`); continue; }
    await db.execute('UPDATE titles SET includes_json = ? WHERE id = ?', [JSON.stringify(cfg.inc), t.id]);
    let novos = 0;
    for (const [i, [name, file]] of cfg.anexos.entries()) {
      const st = await fs.stat(path.join(storageDir(), 'anexos', slug, file)).catch(() => null);
      if (!st) { log.push(`${slug}: arquivo ausente ${file}`); continue; }
      const [[has]] = await db.execute('SELECT id FROM attachments WHERE title_id = ? AND file_name = ?', [t.id, file]);
      if (has) continue;
      const mime = MIME[file.split('.').pop().toLowerCase()] || 'application/octet-stream';
      await db.execute(
        'INSERT INTO attachments (title_id, name, file_name, mime, size_bytes, release_days, sort) VALUES (?, ?, ?, ?, ?, 0, ?)',
        [t.id, name, file, mime, st.size, i + 1]
      );
      novos++;
    }
    log.push(`${slug}: ${novos} anexo(s) novo(s)`);
  }
  return log;
}
