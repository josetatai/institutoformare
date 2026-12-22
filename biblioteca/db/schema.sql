-- Biblioteca Formare: esquema do banco (MySQL 8 / MariaDB 10.6+)
-- Datas em UTC.

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  name VARCHAR(190) NULL,
  password_hash VARCHAR(100) NOT NULL,
  must_change_password TINYINT(1) NOT NULL DEFAULT 1,
  is_admin TINYINT(1) NOT NULL DEFAULT 0,
  is_guest TINYINT(1) NOT NULL DEFAULT 0,          -- convidada: cadastro próprio via código de convite
  phone VARCHAR(30) NULL,
  cpf VARCHAR(14) NULL,
  address VARCHAR(255) NULL,
  lang VARCHAR(10) NOT NULL DEFAULT 'pt-BR',       -- idioma fixo do cliente (vem do primeiro produto comprado)
  guest_collections_json JSON NULL,                -- coleções liberadas para a convidada (ids), definidas no código usado
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Códigos de convite: o administrador gera um código (8 dígitos) escolhendo quais coleções ele libera;
-- a pessoa convidada digita o código em /entrar (link "Privado") e cai direto no cadastro de convidada.
CREATE TABLE IF NOT EXISTS invite_codes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(12) NOT NULL UNIQUE,
  collections_json JSON NOT NULL,
  note VARCHAR(190) NULL,                          -- quem é, ex.: "Esposa"
  used_by_user_id INT UNSIGNED NULL,
  used_at DATETIME NULL,
  revoked_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (used_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  id CHAR(64) PRIMARY KEY,               -- sha256 do token do cookie
  user_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  persistent TINYINT(1) NOT NULL DEFAULT 0,  -- 1 = "manter conectado neste aparelho" (90 dias, renova a cada uso)
  last_used_at DATETIME NULL,                -- UTC
  user_agent VARCHAR(255) NULL,
  INDEX (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS password_resets (
  token_hash CHAR(64) PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Catálogo -------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS collections (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(190) NOT NULL,
  sort INT NOT NULL DEFAULT 0,
  is_new TINYINT(1) NOT NULL DEFAULT 0,
  -- cores da capa gerada quando o título não tem imagem
  color1 VARCHAR(9) NULL, color2 VARCHAR(9) NULL, color3 VARCHAR(9) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Produtos da Kiwify (o que se compra). Uma linha com oferta preenchida vale só para aquela oferta
-- (ex.: upsell que entrega mais coisas); a linha com oferta vazia vale para as demais.
CREATE TABLE IF NOT EXISTS products (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  platform VARCHAR(20) NOT NULL DEFAULT 'kiwify',      -- kiwify | hotmart | ... (ver src/lib/platforms)
  kiwify_product_id VARCHAR(100) NOT NULL,           -- id do produto na plataforma
  kiwify_offer_id VARCHAR(100) NOT NULL DEFAULT '',  -- '' = qualquer oferta do produto
  name VARCHAR(255) NOT NULL,
  checkout_url VARCHAR(500) NULL,
  access_days INT NOT NULL DEFAULT 365,
  auto_release TINYINT(1) NOT NULL DEFAULT 0,          -- 1 = compras deste produto entram sozinhas na biblioteca (e o cliente recebe e-mail)
  kiwify_price_cents INT NULL,                         -- identifica a oferta pelo valor pago, quando a Kiwify não manda a oferta
  lang VARCHAR(10) NOT NULL DEFAULT 'pt-BR',           -- idioma do produto: define o idioma de quem compra
  UNIQUE KEY uq_prod_offer (platform, kiwify_product_id, kiwify_offer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Títulos da biblioteca (o que se lê)
CREATE TABLE IF NOT EXISTS titles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  collection_id INT UNSIGNED NOT NULL,
  vol_label VARCHAR(60) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT NULL,
  includes_json JSON NULL,               -- lista "o que vem no produto"
  toc_json JSON NULL,                    -- sumário
  cover_path VARCHAR(255) NULL,          -- caminho em /public, ex.: /capas/x.webp
  page_count INT NOT NULL DEFAULT 0,
  buy_product_id INT UNSIGNED NULL,      -- produto que o botão "Adquirir" abre
  sort INT NOT NULL DEFAULT 0,
  published TINYINT(1) NOT NULL DEFAULT 1,
  pdf_file VARCHAR(255) NULL,            -- PDF original guardado (pasta privada) para o download com marca d'água
  pdf_enabled TINYINT(1) NOT NULL DEFAULT 1,
  sample_pages INT NOT NULL DEFAULT 0,   -- primeiras páginas que qualquer leitor logado pode folhear antes de comprar
  coming_soon TINYINT(1) NOT NULL DEFAULT 0,  -- 1 = aparece em 'Próximos lançamentos' (sem venda), com 'Avise-me'
  kind VARCHAR(10) NOT NULL DEFAULT 'livro',  -- livro | apostila | bonus (bônus não vai à vitrine)
  lang VARCHAR(10) NOT NULL DEFAULT 'pt-BR',  -- idioma do título; o cliente só vê títulos do idioma dele
  bonus_do_livro TINYINT(1) NOT NULL DEFAULT 0,  -- guia/apostila que é bônus de outro livro: sem "Adquirir", selo "Bônus do livro"
  FOREIGN KEY (collection_id) REFERENCES collections(id),
  FOREIGN KEY (buy_product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Quais títulos cada produto libera e em quantos dias após a compra
CREATE TABLE IF NOT EXISTS product_titles (
  product_id INT UNSIGNED NOT NULL,
  title_id INT UNSIGNED NOT NULL,
  release_days INT NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, title_id),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (title_id) REFERENCES titles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS attachments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title_id INT UNSIGNED NOT NULL,
  name VARCHAR(255) NOT NULL,
  file_name VARCHAR(255) NOT NULL,       -- nome no disco, dentro de STORAGE_DIR/anexos/<slug>/
  mime VARCHAR(120) NOT NULL,
  size_bytes INT UNSIGNED NOT NULL DEFAULT 0,
  release_days INT NOT NULL DEFAULT 0,   -- dias após a compra
  sort INT NOT NULL DEFAULT 0,
  FOREIGN KEY (title_id) REFERENCES titles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Acesso ---------------------------------------------------------------------

-- Idiomas que o cliente tem liberados (um por idioma de produto comprado); users.lang é o idioma ativo
CREATE TABLE IF NOT EXISTS user_langs (
  user_id INT UNSIGNED NOT NULL,
  lang VARCHAR(10) NOT NULL,
  PRIMARY KEY (user_id, lang),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS grants (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NULL,
  order_id VARCHAR(100) NOT NULL,        -- pedido Kiwify, ou "manual-..." / "importacao-..."
  starts_at DATETIME NOT NULL,           -- data da compra aprovada
  release_at DATETIME NOT NULL,          -- liberação programada
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  revoke_reason VARCHAR(60) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_grant (user_id, title_id, order_id),
  INDEX (order_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (title_id) REFERENCES titles(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reading_progress (
  user_id INT UNSIGNED NOT NULL,
  title_id INT UNSIGNED NOT NULL,
  page INT NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, title_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (title_id) REFERENCES titles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS downloads (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  attachment_id INT UNSIGNED NOT NULL,
  ip VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id), INDEX (attachment_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Todo aviso da Kiwify fica guardado, processado ou não, para nenhuma venda se perder
CREATE TABLE IF NOT EXISTS webhook_events (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  received_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  platform VARCHAR(20) NOT NULL DEFAULT 'kiwify',
  event_kind VARCHAR(30) NULL,           -- approved | revoked | ignored
  event_raw_type VARCHAR(80) NULL,
  order_id VARCHAR(100) NULL,
  signature_ok TINYINT(1) NOT NULL DEFAULT 0,
  payload JSON NOT NULL,
  raw_body MEDIUMTEXT NULL,               -- corpo exatamente como chegou (para conferir a assinatura)
  sig_received VARCHAR(100) NULL,
  processed_at DATETIME NULL,
  error VARCHAR(500) NULL,
  INDEX (order_id), INDEX (processed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Configurações editadas pelo painel (senha do e-mail, token do webhook etc.)
CREATE TABLE IF NOT EXISTS settings (
  k VARCHAR(60) PRIMARY KEY,
  v TEXT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Cada PDF baixado sai com e-mail + código; aqui fica o registro de quem recebeu qual código
CREATE TABLE IF NOT EXISTS pdf_downloads (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title_id INT UNSIGNED NOT NULL,
  code VARCHAR(20) NOT NULL,
  ip VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id), INDEX (title_id), INDEX (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Quem pediu para ser avisado no lançamento de um título (com o texto de consentimento aceito)
CREATE TABLE IF NOT EXISTS interests (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title_id INT UNSIGNED NOT NULL,
  consent_text VARCHAR(500) NOT NULL,
  ip VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notified_at DATETIME NULL,
  UNIQUE KEY uq_interest (user_id, title_id),
  INDEX (title_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (title_id) REFERENCES titles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Chamados de suporte ("Fale conosco" do cliente, respondidos pelo Painel) ---

CREATE TABLE IF NOT EXISTS tickets (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  reason VARCHAR(20) NOT NULL,                    -- duvida | problema | sugestao | reclamacao
  status VARCHAR(20) NOT NULL DEFAULT 'aberto',   -- aberto | respondido | encerrado
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (user_id), INDEX (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mensagens de cada chamado, na ordem: a primeira é sempre do cliente (a abertura)
CREATE TABLE IF NOT EXISTS ticket_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ticket_id INT UNSIGNED NOT NULL,
  author VARCHAR(10) NOT NULL,            -- cliente | suporte
  body TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (ticket_id),
  FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Recados do admin para os clientes: pop-up (com imagem) ou tarja no topo (só texto) ---

CREATE TABLE IF NOT EXISTS recados (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  target_type VARCHAR(10) NOT NULL DEFAULT 'todos', -- todos | cliente
  target_user_id INT UNSIGNED NULL,                 -- obrigatório quando target_type = cliente
  body TEXT NULL,
  image_file VARCHAR(190) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (active), INDEX (target_user_id),
  FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Quem já viu/fechou cada recado, para nunca mais aparecer pra ele
CREATE TABLE IF NOT EXISTS recado_vistos (
  recado_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (recado_id, user_id),
  FOREIGN KEY (recado_id) REFERENCES recados(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Eventos de uso para as métricas (só o identificador interno do leitor, sem IP nem dados pessoais)
CREATE TABLE IF NOT EXISTS events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title_id INT UNSIGNED NULL,
  type VARCHAR(20) NOT NULL,             -- login | visita | abrir | amostra | leitura | checkout
  owned TINYINT(1) NULL,                 -- 1 = o leitor já tinha o título quando abriu
  created_at DATETIME NOT NULL,          -- sempre em UTC
  INDEX idx_type_time (type, created_at),
  INDEX idx_user_time (user_id, created_at),
  INDEX idx_title_type (title_id, type),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- App instalável (PWA): instalações aceitas/recusadas e acessos pelo ícone (sem IP nem user agent)
CREATE TABLE IF NOT EXISTS pwa_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL,
  type VARCHAR(20) NOT NULL,             -- instalou | recusou | dispensou | abriu | abriu_sem_login
  platform VARCHAR(10) NULL,             -- android | ios | outro
  created_at DATETIME NOT NULL,          -- sempre em UTC
  INDEX idx_type_time (type, created_at),
  INDEX idx_user_type (user_id, type),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Texto dos livros, página por página, para o assistente "Pergunte à Biblioteca".
-- Preenchido no envio do PDF (o texto sai do próprio PDF, no navegador do administrador).
CREATE TABLE IF NOT EXISTS conteudo_paginas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  produto_id INT UNSIGNED NULL,          -- produto que vende o volume (informativo)
  volume_id INT UNSIGNED NOT NULL,       -- titles.id: a mesma unidade de acesso do flipbook
  pagina INT UNSIGNED NOT NULL,          -- mesma numeração do flipbook e do PDF
  titulo_secao VARCHAR(255) NULL,
  texto MEDIUMTEXT NOT NULL,
  palavras_chave TEXT NULL,
  origem VARCHAR(10) NOT NULL DEFAULT 'pdf',  -- pdf | manual | ocr
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_volume_pagina (volume_id, pagina),
  FULLTEXT KEY ft_conteudo (titulo_secao, texto, palavras_chave),
  FOREIGN KEY (volume_id) REFERENCES titles(id) ON DELETE CASCADE,
  FOREIGN KEY (produto_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Registro de cada pergunta feita ao assistente (sem IP e sem dados pessoais no que vai à IA)
CREATE TABLE IF NOT EXISTS perguntas_log (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NULL,
  criado_em DATETIME NOT NULL,           -- sempre em UTC
  pergunta TEXT NOT NULL,
  termos_busca TEXT NULL,                -- JSON com os termos da chamada 1
  produtos_consultados TEXT NULL,        -- JSON com os volumes que entraram na consulta
  passagens_enviadas TEXT NULL,          -- JSON com volume+página de cada passagem
  resposta MEDIUMTEXT NULL,
  feedback VARCHAR(10) NULL,             -- util | naoutil | NULL
  status VARCHAR(24) NOT NULL,           -- ok | sem_resultado | invalida_sem_citacao | erro_api | limite
  tokens_entrada INT NULL,
  tokens_saida INT NULL,
  duracao_ms INT NULL,
  INDEX idx_usuario_tempo (usuario_id, criado_em),
  INDEX idx_status_tempo (status, criado_em),
  FOREIGN KEY (usuario_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
