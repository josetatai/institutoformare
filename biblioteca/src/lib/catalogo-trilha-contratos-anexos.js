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

const TITULOS_CONTRATOS = {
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

async function aplicar(db, TITULOS) {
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

export const aplicarTrilhaContratosAnexos = (db) => aplicar(db, TITULOS_CONTRATOS);

/*
 * Bônus da Coleção "Gestão Pública na Era da IA" (DP Público, Contabilidade e Patrimônio, Controle Interno).
 * Falta, a pedido de José (18/12/2026): Pacote de Comandos e parte das planilhas de Contabilidade e Controle Interno
 * ainda não foram recebidos; entram quando ele mandar os arquivos.
 */
const GLOS = ['Glossário', 'Fontes citadas', 'Mapa'];
const TITULOS_GESTAO = {
  'gestao-ia-vol1-dp-publico': {
    inc: [...GLOS, 'Kit de 9 Modelos editáveis em Word', '4 Planilhas Excel', 'Pacote de 88 Comandos de IA', 'Biblioteca de 108 Prompts', 'Checklists do DP', 'Guia de Pessoal na Transição de Mandato 2028'],
    anexos: [
      ['Kit de 9 Modelos editáveis em Word (DP Público)', 'Kit-de-Modelos-DP-Publico.zip'],
      ['4 Planilhas Excel do DP (calendário, férias e licenças, despesa com pessoal e LRF, calculadora de verbas)', 'Planilhas-Excel-DP-Publico.zip'],
      ['Pacote de 88 Comandos de IA (DP Público)', 'Pacote-de-Comandos-DP-Publico.docx'],
      ['Biblioteca de 108 Prompts (DP Público)', 'Biblioteca-de-Prompts-DP-Publico.docx'],
      ['Checklists do DP', 'Checklists-do-DP.docx'],
      ['Guia de Pessoal na Transição de Mandato 2028', 'Guia-de-Pessoal-na-Transicao-de-Mandato-2028.pdf'],
    ],
  },
  'gestao-ia-vol2-contabilidade': {
    inc: [...GLOS, 'Kit de 13 Modelos editáveis em Word', '6 Planilhas Excel', 'Pacote de 135 Comandos de IA', 'Biblioteca de 182 Prompts', 'Checklist do encerramento do exercício', 'Guia da Transição 2028'],
    anexos: [
      ['Kit de 13 Modelos editáveis em Word (Contabilidade e Patrimônio Público)', 'Kit-de-Modelos-Contabilidade-e-Patrimonio.zip'],
      ['Biblioteca de 182 Prompts (Contabilidade e Patrimônio Público)', 'Biblioteca-de-Prompts-Contabilidade-e-Patrimonio.docx'],
      ['Planilha: calendário fiscal e de prestação de contas', 'Planilha-Contabilidade-Calendario-fiscal-e-de-prestacao-de-contas.xlsx'],
      ['Checklist do encerramento do exercício', 'Checklist-Contabilidade-Encerramento-do-exercicio.docx'],
      ['Guia da Transição de Mandato 2028', 'Guia-da-Transicao-de-Mandato-2028.pdf'],
      ['Pacote de 135 Comandos de IA (Contabilidade e Patrimônio Público)', 'Pacote-de-Comandos-Contabilidade-e-Patrimonio.docx'],
      ['5 Planilhas Excel (depreciação, conciliação patrimônio x contabilidade, estoque, frota, mínimos de saúde e educação)', 'Planilhas-Excel-Contabilidade-e-Patrimonio.zip'],
    ],
  },
  'gestao-ia-vol3-controle-interno': {
    inc: [...GLOS, 'Kit de 13 Modelos editáveis em Word', '5 Planilhas Excel', 'Pacote de 143 Comandos de IA', 'Biblioteca de 182 Prompts', 'Checklist da execução do convênio', 'Guia das transferências e convênios no ano eleitoral de 2028'],
    anexos: [
      ['Kit de 13 Modelos editáveis em Word (Controle Interno, Convênios e Emendas)', 'Kit-de-Modelos-Controle-Interno.zip'],
      ['Biblioteca de 182 Prompts (Controle Interno, Convênios e Emendas)', 'Biblioteca-de-Prompts-Controle-Interno.docx'],
      ['Planilha: amostra reproduzível', 'Planilha-Controle-Interno-Amostra-reproduzivel.xlsx'],
      ['Checklist da execução do convênio', 'Checklist-Controle-Interno-Execucao-do-convenio.docx'],
      ['Guia das transferências e convênios no ano eleitoral de 2028', 'Guia-das-transferencias-e-convenios-no-ano-eleitoral-de-2028.pdf'],
      ['Pacote de 143 Comandos de IA (Controle Interno, Convênios e Emendas)', 'Pacote-de-Comandos-Controle-Interno.docx'],
      ['4 Planilhas Excel (matriz de risco, convênios, emendas, recomendações)', 'Planilhas-Excel-Controle-Interno.zip'],
    ],
  },
};
export const aplicarGestaoPublicaAnexos = (db) => aplicar(db, TITULOS_GESTAO);
