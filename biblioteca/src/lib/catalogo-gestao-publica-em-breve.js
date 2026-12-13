/*
 * Marca os 3 volumes da coleção "Gestão Pública na Era da IA" (DP Público, Contabilidade
 * e Controle Interno) como "Em breve" na vitrine: published = 1 e coming_soon = 1, com
 * capa e descrição, mas sem conteúdo (page_count = 0) e sem produto de compra ligado.
 * Conteúdo completo (livro, anexos, kit de modelos) é adicionado depois, quando José decidir
 * publicar cada volume de verdade (aí o admin desmarca "Próximo lançamento" no painel).
 * Idempotente: só atualiza description/includes_json/cover_path se ainda não tiverem conteúdo.
 */
const BASE = 'Explicado em linguagem simples, com e sem inteligência artificial.';

const TITLES = [
  {
    slug: 'gestao-ia-vol1-dp-publico',
    desc: `Folha, eSocial, previdência e LRF na rotina de DP do setor público, do ingresso ao desligamento do servidor. ${BASE}`,
    inc: ['Glossário', 'Fontes citadas', 'Mapa', 'Kit de Modelos editáveis em Word', 'Pacote de Comandos de IA'],
  },
  {
    slug: 'gestao-ia-vol2-contabilidade',
    desc: `Execução orçamentária, relatórios fiscais, encerramento do exercício, bens, almoxarifado e frota, do orçamento ao inventário. ${BASE}`,
    inc: ['Glossário', 'Fontes citadas', 'Mapa', 'Kit de Modelos editáveis em Word', 'Planilhas Excel', 'Pacote de Comandos de IA', 'Biblioteca de Prompts', 'Guia da Transição 2028'],
  },
  {
    slug: 'gestao-ia-vol3-controle-interno',
    desc: `Gestão de riscos, transferências, emendas parlamentares e parcerias, do risco à prestação de contas. ${BASE}`,
    inc: ['Glossário', 'Fontes citadas', 'Mapa', 'Kit de Modelos editáveis em Word', 'Planilhas Excel', 'Pacote de Comandos de IA', 'Biblioteca de Prompts', 'Guia do Ano Eleitoral 2028'],
  },
];

export async function aplicarGestaoPublicaEmBreve(db) {
  const log = [];
  for (const t of TITLES) {
    await db.execute(
      `UPDATE titles SET description = ?, includes_json = ?, cover_path = ?, published = 1, coming_soon = 1 WHERE slug = ?`,
      [t.desc, JSON.stringify(t.inc), `/api/capas/${t.slug}.webp?v=20261213`, t.slug]
    );
    log.push(`${t.slug}: marcado "Em breve" (published=1, coming_soon=1), capa e descrição gravadas`);
  }
  return log;
}
