import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import mysql from 'mysql2/promise';
import { storageDir } from '@/lib/storage';
import { hashPassword } from '@/lib/auth';
import { tempPassword } from '@/lib/crypto';
import { sendWelcome } from '@/lib/mail';
import { aplicarEletrico } from '@/lib/catalogo-eletrico';
import { aplicarTrilhaLicitacoes } from '@/lib/catalogo-trilha-licitacoes';
import { aplicarServidor40Avulsas } from '@/lib/catalogo-servidor40-avulsas';
import { aplicarContratacaoCartilhasAvulsas } from '@/lib/catalogo-contratacao-cartilhas-avulsas';
import { aplicarGestaoPublicaEmBreve } from '@/lib/catalogo-gestao-publica-em-breve';
import { aplicarTrilhaContratosEmBreve } from '@/lib/catalogo-trilha-contratos-em-breve';
import { aplicarTrilhaPregoeiroEmBreve } from '@/lib/catalogo-trilha-pregoeiro-em-breve';
import { aplicarTrilhaContratosAnexos, aplicarGestaoPublicaAnexos } from '@/lib/catalogo-trilha-contratos-anexos';
import { aplicarServidor40Conteudo } from '@/lib/catalogo-servidor40-conteudo';
import { applyEvent } from '@/lib/grants';
import { iniciarConversao, statusConversao } from '@/lib/converter-pdf';

export const dynamic = 'force-dynamic';

/*
 * Instalação no servidor (uma vez): cria as tabelas, carrega o catálogo de
 * STORAGE_DIR/instalacao/catalogo.sql (se o banco ainda estiver vazio) e cria o administrador.
 * POST /api/instalar  com cabeçalho x-setup-token = SETUP_TOKEN e corpo { "adminEmail": "...", "adminName": "..." }
 * Sem SETUP_TOKEN no ambiente, a rota fica desligada.
 */
export async function POST(req) {
  const token = process.env.SETUP_TOKEN;
  const got = req.headers.get('x-setup-token') || '';
  if (!token || got.length !== token.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(token))) {
    return Response.json({ error: 'não autorizado' }, { status: 403 });
  }
  const body0 = await req.clone().json().catch(() => ({}));
  const { adminEmail, adminName, extract, ocultarTodos, catalogo, publicar, autoRelease, testEvent, deleteTestUserEmail, versao } = await req.json().catch(() => ({}));
  const log = [];
  if (body0?.converterPdf) { const r = await iniciarConversao(body0.converterPdf.slug, body0.converterPdf.arquivo); return Response.json(r.body, { status: r.status }); }
  if (body0?.statusConversao) return Response.json(await statusConversao(body0.statusConversao));
  // Arquivos (livros, capas, anexos) enviados como .tar.gz para public_html: extrai para STORAGE_DIR e apaga o pacote.
  if (extract) {
    if (!/^[\w.-]+\.tar\.gz$/.test(extract)) return Response.json({ error: 'nome de pacote inválido' }, { status: 400 });
    const host = new URL(process.env.APP_URL || 'https://biblioteca.institutoformare.com.br').hostname;
    const src = path.join(process.env.PUBLIC_HTML_DIR || path.join(os.homedir(), 'domains', host, 'public_html'), extract);
    try {
      await fs.mkdir(storageDir(), { recursive: true });
      await promisify(execFile)('tar', ['-xzf', src, '-C', storageDir()], { maxBuffer: 1 << 20 });
      await fs.rm(src, { force: true });
      log.push(`pacote ${extract} extraído em ${storageDir()}`);
    } catch (e) {
      return Response.json({ ok: false, log, error: `falha ao extrair: ${e.message}` }, { status: 500 });
    }
  }
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME,
    multipleStatements: true, charset: 'utf8mb4', timezone: 'Z',
  });
  try {
    await db.query(await fs.readFile(path.join(process.cwd(), 'db', 'schema.sql'), 'utf8'));
    // bancos criados antes: acrescenta as colunas novas se faltarem
    for (const [table, col, ddl] of [
      ['webhook_events', 'raw_body', 'MEDIUMTEXT NULL'],
      ['webhook_events', 'sig_received', 'VARCHAR(100) NULL'],
      ['products', 'kiwify_price_cents', 'INT NULL'],
      ['products', 'auto_release', 'TINYINT(1) NOT NULL DEFAULT 0'],
      ['products', 'platform', "VARCHAR(20) NOT NULL DEFAULT 'kiwify'"],
      ['webhook_events', 'platform', "VARCHAR(20) NOT NULL DEFAULT 'kiwify'"],
      ['titles', 'pdf_file', 'VARCHAR(255) NULL'],
      ['titles', 'pdf_enabled', 'TINYINT(1) NOT NULL DEFAULT 1'],
      ['titles', 'sample_pages', 'INT NOT NULL DEFAULT 0'],
      ['titles', 'coming_soon', 'TINYINT(1) NOT NULL DEFAULT 0'],
      ['titles', 'kind', "VARCHAR(10) NOT NULL DEFAULT 'livro'"],
      ['users', 'is_guest', 'TINYINT(1) NOT NULL DEFAULT 0'],
      ['users', 'phone', 'VARCHAR(30) NULL'],
      ['users', 'cpf', 'VARCHAR(14) NULL'],
      ['users', 'address', 'VARCHAR(255) NULL'],
      ['users', 'lang', "VARCHAR(10) NOT NULL DEFAULT 'pt-BR'"],
      ['titles', 'lang', "VARCHAR(10) NOT NULL DEFAULT 'pt-BR'"],
      ['products', 'lang', "VARCHAR(10) NOT NULL DEFAULT 'pt-BR'"],
      ['users', 'guest_collections_json', 'JSON NULL'],
      ['sessions', 'persistent', 'TINYINT(1) NOT NULL DEFAULT 0'],
      ['sessions', 'last_used_at', 'DATETIME NULL'],
      ['sessions', 'user_agent', 'VARCHAR(255) NULL'],
      ['titles', 'bonus_do_livro', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ]) {
      const [[has]] = await db.query('SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?', [table, col]);
      if (!has.n) { await db.query(`ALTER TABLE ${table} ADD COLUMN ${col} ${ddl}`); log.push(`coluna ${table}.${col} criada`); }
    }
    // todo cliente tem ao menos o idioma ativo na lista de idiomas liberados (idempotente)
    await db.query('INSERT IGNORE INTO user_langs (user_id, lang) SELECT id, lang FROM users');
    // tipo do título: o que já era bônus (pelo nome) e apostilas ganham a categoria certa, uma vez
    const [kb] = await db.query("UPDATE titles SET kind = 'bonus' WHERE kind = 'livro' AND (slug LIKE '%bonus%' OR vol_label LIKE 'Bônus%')");
    if (kb.affectedRows) log.push(`${kb.affectedRows} título(s) marcado(s) como bônus`);
    const [ka] = await db.query("UPDATE titles SET kind = 'apostila' WHERE kind = 'livro' AND slug LIKE '%apostila%'");
    if (ka.affectedRows) log.push(`${ka.affectedRows} título(s) marcado(s) como apostila`);
    // guias ilustrados da Trilha Contratos Públicos são bônus do respectivo livro "sem Medo": sem venda avulsa
    const [kbdl] = await db.query("UPDATE titles SET bonus_do_livro = 1 WHERE slug IN ('contratos-guia-vol1-fiscal-sem-medo', 'contratos-guia-vol2-gestor-sem-medo', 'contratos-guia-vol3-sancao-sem-medo') AND bonus_do_livro = 0");
    if (kbdl.affectedRows) log.push(`${kbdl.affectedRows} guia(s) marcado(s) como bônus de outro livro`);
    // ajuste dos dados já carregados: upsell do Servidor 4.0 (R$ 67) identificado pelo valor
    const [pr] = await db.query("UPDATE products SET kiwify_price_cents = 6700 WHERE kiwify_product_id = 'ade05fe0-d7ed-11f1-94de-a55929c22af7' AND kiwify_offer_id = 'c26eba88-8376-4199-8e43-2bf0d8bea393' AND kiwify_price_cents IS NULL");
    if (pr.affectedRows) log.push('upsell do Servidor 4.0 ligado ao valor R$ 67');
    if (ocultarTodos) { const [h] = await db.query('UPDATE titles SET published = 0 WHERE published = 1'); log.push(`${h.affectedRows} título(s) ocultado(s); nada foi apagado`); }
    if (deleteTestUserEmail) {
      const [d] = await db.query('DELETE FROM users WHERE email = ? AND is_admin = 0', [String(deleteTestUserEmail).trim().toLowerCase()]);
      log.push(`${d.affectedRows} usuário(s) de teste removido(s) (grants em cascata)`);
    }
    // o mesmo id pode existir em plataformas diferentes: a chave única passa a incluir a plataforma
    const [[ix]] = await db.query("SELECT COUNT(*) AS n FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'products' AND index_name = 'uq_prod_offer' AND column_name = 'platform'");
    if (!ix.n) {
      try { await db.query('ALTER TABLE products DROP INDEX uq_prod_offer, ADD UNIQUE KEY uq_prod_offer (platform, kiwify_product_id, kiwify_offer_id)'); log.push('chave dos produtos agora inclui a plataforma'); }
      catch (e) { log.push(`chave dos produtos não alterada: ${e.message}`); }
    }
    log.push('tabelas ok');
    const [[{ n }]] = await db.query('SELECT COUNT(*) AS n FROM titles');
    if (n === 0) {
      const sql = await fs.readFile(path.join(storageDir(), 'instalacao', 'catalogo.sql'), 'utf8').catch(() => null);
      if (sql) { await db.query(sql); log.push('catálogo carregado'); } else log.push('catalogo.sql não encontrado');
    } else log.push(`catálogo já existia (${n} títulos)`);
    if (catalogo === 'eletrico') log.push(...(await aplicarEletrico(db, { publicar: !!publicar })));
    if (catalogo === 'trilha-licitacoes') log.push(...(await aplicarTrilhaLicitacoes(db, { publicar: !!publicar, autoRelease: !!autoRelease })));
    if (catalogo === 'servidor40-conteudo') log.push(...(await aplicarServidor40Conteudo(db, { publicar: !!publicar })));
    if (catalogo === 'servidor40-avulsas') log.push(...(await aplicarServidor40Avulsas(db)));
    if (catalogo === 'contratacao-cartilhas-avulsas') log.push(...(await aplicarContratacaoCartilhasAvulsas(db)));
    if (catalogo === 'gestao-publica-em-breve') log.push(...(await aplicarGestaoPublicaEmBreve(db)));
    if (catalogo === 'trilha-contratos-em-breve') log.push(...(await aplicarTrilhaContratosEmBreve(db)));
    if (catalogo === 'trilha-pregoeiro-em-breve') log.push(...(await aplicarTrilhaPregoeiroEmBreve(db)));
    if (catalogo === 'gestao-publica-anexos') log.push(...(await aplicarGestaoPublicaAnexos(db)));
    if (catalogo === 'trilha-contratos-anexos') log.push(...(await aplicarTrilhaContratosAnexos(db)));
    if (catalogo === 'capas-versao') {
      // Capa trocada: muda a versão na URL para o navegador e o CDN buscarem a imagem nova.
      const v = /^\d{8}$/.test(String(versao || '')) ? String(versao) : '20261214';
      const slugs = ['gestao-ia-vol1-dp-publico', 'gestao-ia-vol2-contabilidade', 'gestao-ia-vol3-controle-interno',
        'contratos-vol1-fiscal-sem-medo', 'contratos-vol2-gestor-sem-medo', 'contratos-vol3-sancao-sem-medo',
        'pregoeiro-vol1-edital-sem-medo', 'pregoeiro-vol2-sessao-sem-medo', 'pregoeiro-vol3-recurso-sem-medo',
        'trilha-vol1-fase-preparatoria', 'trilha-vol2-contratacao-direta', 'trilha-vol3-adesao-ata'];
      for (const s of slugs) {
        await db.execute('UPDATE titles SET cover_path = ? WHERE slug = ?', [`/api/capas/${s}.webp?v=${v}`, s]);
        log.push(`${s}: capa com versão nova`);
      }
    }
    if (testEvent) {
      const r = await applyEvent(testEvent, { sendEmail: false });
      log.push(`teste de evento: ${JSON.stringify(r)}`);
      const [grantRows] = await db.query(
        `SELECT t.slug, g.starts_at, g.release_at, g.expires_at FROM grants g JOIN titles t ON t.id = g.title_id WHERE g.order_id = ? ORDER BY g.release_at`,
        [testEvent.orderId]
      );
      log.push({ grants: grantRows });
    }
    if (adminEmail) {
      const email = String(adminEmail).trim().toLowerCase();
      const pw = tempPassword(10);
      await db.execute(
        `INSERT INTO users (email, name, password_hash, must_change_password, is_admin) VALUES (?, ?, ?, 1, 1)
         ON DUPLICATE KEY UPDATE is_admin = 1, password_hash = VALUES(password_hash), must_change_password = 1`,
        [email, adminName || null, await hashPassword(pw)]
      );
      try {
        await sendWelcome({ to: email, name: adminName, tempPassword: pw, productName: 'o painel administrativo da Biblioteca Formare' });
        log.push(`administrador ${email} criado; senha provisória enviada por e-mail`);
      } catch (e) {
        log.push(`administrador ${email} criado; e-mail não enviado (${e.message})`);
        // sem e-mail configurado ainda: devolve a senha provisória (troca obrigatória no primeiro acesso)
        log.push({ senhaProvisoria: pw });
      }
    }
    const [[c]] = await db.query('SELECT (SELECT COUNT(*) FROM titles) t, (SELECT COUNT(*) FROM products) p, (SELECT COUNT(*) FROM attachments) a');
    log.push(`títulos ${c.t}, regras de produto ${c.p}, anexos ${c.a}`);
    const ls = async (d) => (await fs.readdir(path.join(storageDir(), d)).catch(() => [])).length;
    log.push(`armazenamento ${storageDir()}: livros ${await ls('livros')}, capas ${await ls('capas')}, anexos ${await ls('anexos')}`);
    return Response.json({ ok: true, log });
  } catch (e) {
    return Response.json({ ok: false, log, error: e.message }, { status: 500 });
  } finally {
    await db.end();
  }
}
