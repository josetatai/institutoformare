# Biblioteca Formare: histórico do que foi feito (até 12/12/2026)

Documento para um chat novo saber o estado do sistema. Não contém senhas, tokens nem endereços de conector.
Complementa `Registro_de_Decisoes_Biblioteca_Formare.md` (decisões até 04/12) e `Projeto_Biblioteca_Formare_v2.0_Banca.md`.

## 1. Como o sistema roda
- App Next.js 15 em `biblioteca/`, MySQL, Hostinger Node.js (biblioteca.institutoformare.com.br, conta u411572393).
- Publicação NÃO é pelo GitHub. É por pacote: `git archive --format=zip -o deployN.zip HEAD:biblioteca` → `hosting_files_generate-upload-url` (TUS) → `hosting_nodejs_start-build` com `source_type: archive`, node 22, app_type next, build_script build. O build leva cerca de 60 s e sobrescreve o `public_html`.
- Conteúdo pago fica fora do site, em `/home/u411572393/biblioteca-storage` (`livros/<slug>/NNN.webp`, `pdfs/<slug>.pdf`, `capas/<slug>.webp`, `anexos/<slug>/`). Nunca vai para o Git.
- `POST /api/instalar` (cabeçalho `x-setup-token`, injetado pelo proxy do ambiente; Claude não vê o valor) carrega catálogos e roda as migrações de coluna. Catálogos: `eletrico`, `trilha-licitacoes`, `servidor40-avulsas`, `servidor40-conteudo`. Rode `extract` ANTES de um build que precise manter o conteúdo.
- Branch de trabalho: `claude/trusting-johnson-xj5rq7`. Não criar PR sem pedido.

## 2. Acesso e liberação
- Compra na Kiwify → webhook → `lib/grants.js` `applyEvent` → cria conta, libera títulos e manda e-mail de boas-vindas (SMTP configurado em Painel → Configurações).
- `products.auto_release` controla a liberação automática. Título só aparece se `published = 1`.
- Servidor 4.0: Liberação automática LIGADA por José (print de /admin/produtos em 12/12/2026, 14:14): Livro Digital Completo + Bônus (libera 7 títulos), Coleção + 4 Apostilas (11), Combo das 4 Apostilas (4) e as 4 apostilas avulsas (1 cada). A Trilha Licitações também aparece ligada. A contagem de títulos bate com o esperado. Próxima compra real do Servidor 4.0 deve aparecer como "Processado" em /admin/avisos.
- Em `/admin/avisos` NÃO clicar em "Reprocessar pendentes (33)": pode liberar acesso e mandar e-mail por avisos antigos.
- Não clicar em "Reenviar acesso" do cliente de teste: troca a senha provisória.
- Pedido de teste `9z3bojj` (R$ 5,10): José decidiu em 12/12/2026 NÃO pedir reembolso e deixar como está. Não insistir. Cupons de teste `TESTE-BIB-7QX2` e `TESTEBIB7QX2` (70%, Apostila Vol. 1 avulsa): conferido em 12/12/2026, já inativos (venceram em 11/12 às 17h). Nada a fazer.

## 3. O que foi feito nesta etapa (deploys 13 a 20)
- Lista de clientes paginada (15 por página) em `/admin/clientes`.
- Login tolera espaço e caractere invisível ao colar a senha provisória. Causa original da falha de login NÃO confirmada.
- Bônus não têm botão "Adquirir" e não aparecem na vitrine de quem não os comprou. Os 4 livros do Servidor 4.0 citam os bônus no texto "O que vem no produto".
- Coluna `titles.kind` (livro | apostila | bonus), editável no painel do título. A migração em `/api/instalar` marcou 5 bônus e 4 apostilas.
- Carga do Servidor 4.0: 4 livros, 4 apostilas, 3 bônus, tudo publicado.
- API de publicação `/api/publicar` (REST com Bearer) e conector MCP `/api/mcp/<token>` (JSON-RPC, ferramentas `listar_catalogo` e `cadastrar_titulo`). Só o sha256 do token fica em `settings.publish_token_hash`. O token é gerado em Painel → Configurações → "Token da skill de publicação"; gerar um novo invalida o anterior. Títulos entram SEMPRE como rascunho (`published = 0`). O conector não leva imagem, PDF, nem publica.
- O token anterior vazou num print; José regenerou o token e já atualizou o endereço no Claude e no ChatGPT (confirmado em 12/12/2026). O endereço do conector nunca deve ser pedido, mostrado ou repetido em chat.

## 4. Fluxo PDF → leitor
- A conversão PDF → flipbook roda no navegador do painel (`pdfjs-dist`), rotas `/api/admin/pagina`, `/api/admin/finalizar-pdf` e `/api/admin/pdf-original`. Capa JPG/PNG/WebP até 5 MB (`/api/admin/capa`), anexos até 50 MB. Capa em proporção A4, recomendado 1240×1754 px.

## 5. Skill de publicação (Cowork)
- Arquivo: `docs/skills/SKILL-kiwify-publicador-formare.md`. Publica na Kiwify, leva rascunho para a loja (conector `listar_loja` / `publicar_produto`) e para a biblioteca (`listar_catalogo` / `cadastrar_titulo`). Fase 12 = biblioteca, Fase 13 = relatório com roteiro de 7 passos no painel.
- Os dois conectores respondem (testado em 12/12/2026: biblioteca com 37 títulos, loja com 11 produtos). Na loja, `kiwify_produto_id` está vazio nos 11 produtos, então a sincronização diária de preço não age ainda.
- DECISÃO DE JOSÉ (12/12/2026), respostas às perguntas do Cowork. AINDA NÃO escritas na skill, aguardam o "ok" dele para a mudança:
  1. Produtos novos (exceto os antigos) são LIDOS pela biblioteca. A Kiwify serve só para pagamento e controle do cliente (cancelamento, reembolso). Nenhum conteúdo acessível dentro da Kiwify nos produtos novos. Na área de membros da Kiwify fica um aviso com o link para abrir a biblioteca. O cliente recebe também um e-mail da biblioteca com o acesso (isso exige a liberação automática ligada no produto).
  2. A skill, ao subir produto novo, sobe também na biblioteca e na loja. Faz varredura de vez em quando para ajustar preço e afins. Nunca publica, nunca libera automaticamente (José sobe e liga) e nunca despublica nada.
  - José deu o "ok" e a skill foi reescrita em 12/12/2026 (seção "Modelo de entrega" no topo; passo 6 vira só o aviso da biblioteca; modo antigo só se José pedir; regras fixas de nunca publicar/liberar/despublicar; varredura só sob pedido). José levou o arquivo ao Cowork em 12/12/2026; a lista de skills já mostra a descrição nova (entrega pela biblioteca, nunca publica/libera/despublica).
  - A biblioteca não mostra preço e o conector dela não tem campo de preço. Preço só se atualiza na loja, e hoje `kiwify_produto_id` está vazio nos 11 produtos da loja.

## 5b. Conferências e correções de 12/12/2026
- Bônus 2 e 3 CONFERIDOS na página de vendas (land.institutoformare.com.br/livro-servidor-4-0): Bônus 1 = Guia de Prompts com 6 modelos editáveis (Word), Bônus 2 = Mapa "Qual IA para qual tarefa" (PDF), Bônus 3 = Minuta de decreto de uso de IA (Word). Batem com os arquivos carregados. Os mockups antigos do Drive ("50 prompts", "Checklists essenciais") estavam desatualizados. Única diferença: o título do Bônus 1 na biblioteca é "Pacote de modelos prontos", a página chama "Guia de Prompts: 6 modelos prontos". Renomeado em 12/12/2026.
- Preço na página: Livro Digital Completo + Bônus R$ 97.
- Bug corrigido no código (no ar desde o deploy 21): o botão Sair mandava para `0.0.0.0:3000/entrar`; agora redireciona pelo `APP_URL`. Arquivo `src/app/sair/route.js`.
- Bug corrigido no código (no ar desde o deploy 21): duas compras do mesmo cliente novo chegando juntas davam "Duplicate entry ... email" e ficavam pendentes (aviso 37). Agora `applyEvent` tenta de novo ao achar a conta já criada. Arquivo `src/lib/grants.js`.
- Avisos pendentes em `/admin/avisos`: os de 05 a 08/12 são compras REAIS de clientes (e-mails de clientes) do Livro Digital Completo da Contratação e do Combo das 4 Cartilhas. Ficam "pendentes" porque a liberação automática desses produtos está desligada de propósito: a entrega segue pela Kiwify. Não é erro. Só reprocessar quando José decidir migrar esses produtos, porque isso cria conta e manda e-mail.

- Deploy 21 (12/12/2026, build 01a26b00): correção do Sair e do erro de e-mail duplicado no ar. Botão Sair testado e aprovado por José. Bônus 1 renomeado pelo conector para "Guia de Prompts: 6 modelos prontos" (slug `servidor40-bonus1-modelos`, continua publicado).

- Loja do site (12/12/2026): `kiwify_produto_id` gravado pelo conector da loja nos 3 produtos nossos, como rascunho (o produto segue no ar; José precisa clicar em Publicar no painel da loja para a alteração valer): Cartilhas (id loja 19) = Kiwify "Combo das 4 Cartilhas - Entrada" `90c2e510-db7e-11f1-bce4-add2aefaed80` (R$ 37, é o checkout da página de vendas das cartilhas); Servidor 4.0 (20) = `ade05fe0-d7ed-11f1-94de-a55929c22af7` (R$ 97); Biblioteca da Contratação (18) = `f119b9a0-d01d-11f1-aba0-ffc08ad334e7` (R$ 97). A loja sincroniza o preço todo dia sozinha para produto com esse id (informação do chat da loja, ainda não observada na prática). Os 8 livros da Amazon não têm Kiwify.
- Dúvida aberta sobre cartilhas avulsas: José disse que cada cartilha individual custa R$ 17 e o combo R$ 37. Na Kiwify, Cartilha Vol. 1 = R$ 17,90 e Vol. 2, 3 e 4 = R$ 27 cada; as apostilas do Servidor 4.0 e os guias da Trilha/Elétrico é que custam R$ 17. Aguardando José confirmar o preço certo e se as cartilhas avulsas devem ir à loja.

- Cartilhas Vol. 2, 3 e 4 (12/12/2026): preço na Kiwify alinhado ao Vol. 1, de R$ 27 para R$ 17,90 cada, a pedido de José (produtos avulsos já existiam na Kiwify, só preço estava desigual).
- Opção avulsa criada na loja e na biblioteca para as 4 Cartilhas (12/12/2026), a pedido de José: produtos novos na loja (ids 21-24, rascunho, R$ 17,90 cada, `kiwify_produto_id` ligado para sincronizar preço), e `buy_product` ligado em cada título da biblioteca (ids 1-4). Falta José: publicar os 4 produtos novos no painel da loja.
- REGRA PADRÃO (José, 12/12/2026), escrita na skill: todo combo lançado precisa ter também a opção avulsa de cada item, com preço individual, na Kiwify, na loja e na biblioteca. Cliente que já tem parte do material deve poder comprar só o que falta.
- RESOLVIDO em 12/12/2026: José perguntou se dava para Claude ligar os 4 produtos avulsos da Kiwify aos títulos da biblioteca sem ele entrar no painel (o "Passo 2"). Criado `src/lib/catalogo-contratacao-cartilhas-avulsas.js` (mesmo padrão do `catalogo-servidor40-avulsas.js`): idempotente, cria os 4 produtos (ids Kiwify `a3b42eb0-...`, `05621030-...`, `3583b020-...`, `6a65be50-...`), liga cada um ao próprio título (`release_days: 0`, libera na hora) e copia o `auto_release` do "Combo das 4 Cartilhas - Entrada". Wire-up em `/api/instalar/route.js` (`catalogo === 'contratacao-cartilhas-avulsas'`). Deploy 22 (build `01a26b59-...`) publicado e `/api/instalar` executado: os 4 produtos (ids 1-4 em `listar_catalogo`) estão criados e ligados. Liberação automática saiu DESLIGADA nos 4 (o combo de referência também está desligado hoje); se José ligar a do combo depois, precisa rodar `/api/instalar {catalogo:"contratacao-cartilhas-avulsas"}` de novo para herdar. Cada cartilha já tem seu próprio link de checkout na Kiwify: Vol.1 `pay.kiwify.com.br/DEL1CYy`, Vol.2 `.../yo4gule`, Vol.3 `.../6qT8Y91`, Vol.4 `.../H8YzYuE`.

## 6. Pendências
- Conferir visualmente a lista de clientes e o leitor da Apostila Vol. 1 (23 páginas). Só José consegue, logado.
- RESOLVIDO em 12/12/2026: avulsas Vol. 3 e Vol. 4 "libera 1 título(s)" é o correto. Cada apostila avulsa libera só o próprio título (código `catalogo-servidor40-avulsas.js`). Ids e links de checkout dos 4 produtos conferidos na Kiwify (preço R$ 17, ativos, mesma área de membros, turma própria cada).
- RESOLVIDO em 12/12/2026: Bônus 2 e 3 conferidos contra a página de vendas (ver item 5b) — bate, nada pendente.
- CAPAS (12/12/2026): conferidas todas as 24 que existem. Livros e apostilas do Servidor 4.0, Trilha e Elétrico já são as capas de marketing (a página 1 do PDF é a própria capa). Os 3 bônus do Servidor 4.0 tinham só a página 1 do documento: trocados pelas capas de marketing da página de vendas (pacote `capas-bonus-v1.tar.gz` extraído via /api/instalar; a do Bônus 3 foi ajustada para A4 com fundo desfocado). Continuam publicados. **Os títulos da Contratação Pública (10, rascunho) e Gestão Pública Vol. 1-3 (3, rascunho) não têm capa ainda: precisam quando forem publicados.**
- RESOLVIDO em 12/12/2026: cartilhas avulsas já criadas na loja (ids 21-24) e o produto Kiwify das cartilhas já é o "Combo das 4 Cartilhas - Entrada" (R$ 37) — não há mais dúvida de qual produto Kiwify usar.
- **PENDENTE (José): publicar no painel da loja os rascunhos de "Biblioteca da Contratação Pública" (produto 18) e "Servidor 4.0" (produto 20)** — é isso que ativa o `kiwify_produto_id` e sincroniza o preço de R$ 87 para R$ 97 nos dois. Confirmado em 12/12/2026 via `listar_loja`: as cartilhas (19) e as 4 avulsas (21-24) já estão publicadas, só esses dois ficaram com alteração em rascunho.
- RESOLVIDO em 12/12/2026: liberação automática do "Combo das 4 Cartilhas - Entrada" confirmada ligada por José (banco: `auto_release = 1`, produto id 7). Rodado `/api/instalar {catalogo:"contratacao-cartilhas-avulsas"}` de novo: as 4 cartilhas avulsas herdaram e estão todas com liberação automática ligada. O atraso anterior foi só do clique no painel não ter refletido na hora (não era bug no código).
- Possível automação futura: capa por URL pública e cadastro do produto Kiwify com vínculo aos títulos pelo conector.
- Pedido futuro: combos dentro da Biblioteca.

## 7. DECISÃO ESTRATÉGICA de 12/12/2026: Biblioteca da Contratação Pública será descontinuada
- José decidiu: **não vai publicar a "Biblioteca da Contratação Pública" nem na Biblioteca Formare nem na loja do site.** Vai substituí-la aos poucos pela Trilha Licitações (produto novo, já publicado e funcionando, sem pendência). A migração é gradual, a critério dele — não é uma data definida.
- O que isso NÃO afeta: as vendas atuais da Contratação Pública continuam normais na Kiwify (página de vendas, checkout) — José confirmou explicitamente. Só a entrega pela Biblioteca/loja do site é que não vai ser usada para esse produto.
- Three ações confirmadas por José em resposta a perguntas diretas:
  1. Tirar do ar os 4 produtos avulsos de cartilha (ids loja 21-24: Vol. 1 a 4) que já estavam publicados na loja do site. **Ainda NÃO executado** — o conector `Loja-Formare` (`publicar_produto`) só cria/atualiza como rascunho; não existe campo ou ferramenta para despublicar/tirar do ar um produto já publicado. José precisa fazer isso manualmente no painel (links: `/admin/collections/produtos/21`, `/22`, `/23`, `/24`).
  2. NÃO publicar o rascunho pendente do produto "Biblioteca da Contratação Pública" (id loja 18) — confirmado, não publicar. (Esse rascunho só sincronizaria o preço de R$ 87 para R$ 97; agora fica como está, sem ação.)
  3. Kiwify: nenhuma ação — venda continua normal por enquanto.
- Achado importante que levou a essa conversa: ao conferir `listar_catalogo`, os 4 títulos das cartilhas (Vol. 1-4, slugs `contratacao-vol1-fase-preparatoria` a `contratacao-vol4-pregao-ia`) estavam com `published: 0` e sem PDF/conteúdo carregado, no mesmo momento em que a liberação automática do "Combo das 4 Cartilhas - Entrada" tinha sido ligada por José — ou seja, um cliente pagante receberia conta + e-mail de boas-vindas mas veria biblioteca vazia. Isso foi avisado a José antes de qualquer ação. Depois José voltou a DESLIGAR a liberação automática desse combo (confirmado por print do painel, "automático desligado") — então o risco está neutralizado por ora, e com a decisão de descontinuar o produto, não há mais necessidade de publicar essas 4 cartilhas.
- Dados de cliente (telefone/WhatsApp): confirmado por leitura do código (`src/lib/webhook.js`, `src/lib/kiwify.js`) que a Biblioteca Formare nunca grava telefone/CPF/endereço/cartão do cliente — a função `redact()` remove esses dados de propósito antes de guardar o evento do webhook, por privacidade. Não é uma falha, é desenho intencional. José decidiu NÃO mudar isso: ele já controla todos os dados de cliente (incluindo WhatsApp) por um painel próprio dele em `land.institutoformare.com.br/painel` (fora da Biblioteca Formare) e vai fazer todo o trabalho de reconquista por lá. A Biblioteca Formare não precisa (e não deve) tentar replicar isso.
- Lição registrada: José cobrou que, antes de dizer "não dá" (ex.: a API da Kiwify não devolve telefone), é preciso primeiro checar se o próprio sistema da Biblioteca já tem esse dado por outro canal (webhook) e oferecer essa alternativa como opção, em vez de simplesmente dizer que não é possível.
- CSV com histórico completo de clientes Kiwify (23/10 a 12/12/2026, 73 clientes únicos, 61 pagos) foi gerado e entregue a José — hoje sem uso prático, porque ele vai controlar isso pelo painel próprio dele, não pela Biblioteca.
- RESOLVIDO em 12/12/2026: José deletou manualmente os 4 produtos avulsos de cartilha na loja (ids 21-24). Confirmado via `listar_loja`: a loja voltou a ter 11 produtos, sem os 4.
- RESOLVIDO em 12/12/2026: José mandou as 3 capas e confirmou "Em breve" para os 3 volumes de "Gestão Pública na Era da IA" (DP Público Vol.1, Contabilidade Vol.2, Controle Interno Vol.3). Criado `src/lib/catalogo-gestao-publica-em-breve.js`: marca `published = 1` e `coming_soon = 1` (recurso já existente no código, nunca usado: `titles.coming_soon`, exibe selo "Em breve" e botão "Avise-me no lançamento" na vitrine), grava descrição, lista de inclusos e capa; sem conteúdo (livro/PDF) e sem produto de compra ligado ainda. Deploy 24 (build `01a26bba-...`) publicado. Capas extraídas via `/api/instalar {extract:"capas-gestao-ia.tar.gz"}` em `/api/capas/<slug>.webp`. Confirmado por `listar_catalogo`: títulos 22, 23 e 24 com `published: 1`.
  - Também aproveitado o deploy para remover a linha de debug (`log.push("debug combo entrada...")`) deixada no script das cartilhas avulsas.
  - Loja do site: criados os 3 produtos como rascunho (ids 21, 22, 23), com a mesma capa, descrição "Em breve" e preço de referência R$ 97 (decisão de José: usar o preço do Servidor 4.0 como referência, sem link de compra funcional — `link_compra` aponta para `institutoformare.com.br` por enquanto). Falta José publicar os 3 no painel para aparecerem no site.
  - José também mandou os anexos/bônus dos 3 volumes (Kit de Modelos, Pacote de Comandos, Biblioteca de Prompts, Guia da Transição 2028 e Guia do Ano Eleitoral 2028 — o Kit de Modelos da Contabilidade está marcado por ele como "pendente de validação especializada"). Guardados para quando ele decidir publicar o conteúdo completo de cada volume; não foram usados nem carregados no sistema ainda.
  - **PENDENTE (José): publicar no painel da loja os rascunhos dos 3 volumes (ids 21, 22, 23)**, igual já fazia com os outros produtos, para aparecerem como "Em breve" no site.
- NOVA COLEÇÃO anunciada por José em 12/12/2026: **Trilha Contratos Públicos** (dentro de "Gestão Pública na Era da IA", ao lado da Trilha Licitações), 3 volumes — Vol. 1 "Fiscal sem Medo" (da designação ao encerramento do contrato), Vol. 2 "Gestor sem Medo" (do contrato assinado ao aditivo bem instruído), Vol. 3 "Sanção sem Medo" (da falha apurada à decisão que se sustenta). José mandou o manuscrito completo e os anexos/bônus dos 3 (Kit de Modelos e Pacote de Comandos de cada volume; o Vol. 3 também tem Calendário de Prazos do Processo Sancionador) — guardados para quando ele publicar o conteúdo completo, nada usado ainda. Criado `src/lib/catalogo-trilha-contratos-em-breve.js` (mesmo padrão do `gestao-publica-em-breve.js`): títulos novos `contratos-vol1-fiscal-sem-medo` (id 90), `contratos-vol2-gestor-sem-medo` (id 91), `contratos-vol3-sancao-sem-medo` (id 92), todos `published=1, coming_soon=1`, com capa e descrição, sem conteúdo nem produto de compra. Deploys 25 e 26 publicados (26 corrigiu a capa dos Vol. 2 e 3, que na primeira mensagem vieram coladas na conversa sem virar arquivo). Confirmado via `listar_catalogo`. Loja: criados os 3 como rascunho (ids 24, 25, 26), mesmo padrão de preço de referência R$ 97 já usado para "Gestão Pública na Era da IA".
  - José pediu para não chamar mais de "cartilha": os materiais de apoio rápido ilustrados agora se chamam "guia" (ele está terminando os guias ilustrados dessa trilha antes de publicar o conteúdo completo).
  - RESOLVIDO em 12/12/2026: José publicou no painel da loja os 6 rascunhos "Em breve" (ids 21-26, Gestão Pública na Era da IA + Trilha Contratos Públicos) e também o "Servidor 4.0" (id 20). Confirmado via `listar_loja`: todos "no ar", com preço R$ 97. O preço do Servidor 4.0 ainda aparece R$ 87 na loja — não é erro, é a sincronização diária automática com a Kiwify que ainda não rodou; deve corrigir sozinho em até 1 dia.
- 13/12/2026 — Revisão técnica de segurança da Biblioteca (a pedido de José) e um ajuste técnico. Resultado da revisão: as travas de acesso estão corretas (todas as rotas de conteúdo exigem compra/login, o painel admin é barrado em todas as rotas, os webhooks exigem assinatura, não há injeção de SQL nem travessia de caminho). Ajuste feito (deploy 27, build `01a26cb8-...`): a identificação do IP de origem atrás do proxy reverso passou a usar o `X-Real-IP` informado pelo proxy, com o primeiro `X-Forwarded-For` como alternativa, de forma centralizada num helper único em `src/lib/ratelimit.js` (`pickIp`/`reqIp`), usado nos limites de tentativas (login/convite/cadastro/mcp/publicar) e nos registros de IP de download. Build e testes de fumaça pós-deploy ok, sem regressão. Detalhes do raciocínio ficaram só na conversa com José, a pedido dele.
- NOVA SÉRIE anunciada por José em 13/12/2026: **Trilha do Pregoeiro** (dentro de "Gestão Pública na Era da IA"), 3 volumes — Vol. 1 "Edital sem Medo" (kit de 16 modelos, pacote de 41 comandos de IA), Vol. 2 "Sessão sem Medo" (16 modelos, 40 comandos), Vol. 3 "Recurso sem Medo" (16 modelos, 32 comandos). José mandou manuscrito, kit de modelos e pacote de comandos de cada volume; ficam guardados para quando ele publicar o conteúdo completo, nada usado ainda. Criado `src/lib/catalogo-trilha-pregoeiro-em-breve.js` (mesmo padrão dos "Em breve"; grava a capa sozinho se o arquivo já existir em `capas/`, então reenviar capa não exige novo deploy). Títulos `pregoeiro-vol1-edital-sem-medo`, `pregoeiro-vol2-sessao-sem-medo`, `pregoeiro-vol3-recurso-sem-medo`, todos `published=1, coming_soon=1`, catálogo com 43 títulos. Deploy 28 (build `01a26cdb-...`). Capa do Vol. 1 extraída e gravada; capas dos Vol. 2 e 3 vieram coladas na conversa (duas vezes) sem virar arquivo.
  - Loja: Vol. 1 criado como rascunho (id 27, R$ 97 de referência, `link_compra` para `institutoformare.com.br`). Vol. 2 e 3 NÃO criados ainda: a loja exige capa para produto novo.
  - Capa do Vol. 2 chegou (arquivo) e foi gravada; loja: Vol. 2 criado como rascunho (id 28). **PENDENTE (José): reenviar a capa do Vol. 3 como imagem única (a colada não vira arquivo).** Depois: extrair, rodar `{"catalogo":"trilha-pregoeiro-em-breve"}` de novo (sem redeploy) e criar o rascunho do Vol. 3 na loja. **PENDENTE (José): publicar os rascunhos ids 27 e 28 (e o do Vol. 3) no painel da loja.**
- DECISÃO DE PREÇOS de José em 13/12/2026, valendo para tudo que é de trilha (Trilha Licitações, Gestão Pública na Era da IA, Trilha Contratos Públicos, Trilha do Pregoeiro; exceto Elétrico sem Medo): livro avulso R$ 37 e combo da trilha R$ 97; quando houver guias ilustrados (vêm depois), combo dos guias R$ 37 e cada guia avulso R$ 17. Conferido na Kiwify (Trilha Licitações: livros R$ 37, completo R$ 97, guias R$ 17, combo de guias R$ 37). Os R$ 97 de referência que tinham sido postos em cada volume "Em breve" na loja eram um erro de premissa. Gravado na loja (rascunho) R$ 37 nos ids 21 a 28.
  - **PENDENTE (José): publicar no painel da loja as alterações de preço dos ids 21 a 26 (já no ar, ainda com R$ 97) e os rascunhos 27 e 28.**
  - Combos de 3 volumes (R$ 97) por trilha ainda NÃO criados na loja: a loja exige capa para produto novo (preciso de uma imagem de capa de combo) e os produtos de venda na Kiwify ainda não existem; criar quando cada trilha for lançada, sempre com o avulso de cada volume também.

### 13/12/2026 — Trilha do Pregoeiro: Vol. 3 concluído
- Capa do Vol. 3 (Recurso sem Medo) gravada na biblioteca; os 3 volumes agora têm capa e aparecem como "Em breve".
- Loja: rascunho do Vol. 3 criado (id 29, R$ 37). Pendência de José: publicar no painel os ids 27, 28 e 29 e as alterações de preço dos ids 21 a 26.
- Pendência de capa do Vol. 3 resolvida.

### 13/12/2026 — Publicação conferida na loja
- José publicou no painel os ids 21 a 29. Conferido na listagem da loja: todos "no ar" a R$ 37 (Gestão Pública na Era da IA, Trilha Contratos Públicos e Trilha do Pregoeiro, 3 volumes cada).
- Pendência aberta: o item de id 20 (Servidor 4.0) ainda aparece a R$ 87 na loja; aguardando a sincronização diária com a Kiwify.
- Pendência aberta: combos de R$ 97 por trilha ainda não criados (criar no lançamento de cada trilha, sempre com os avulsos).

### 13/12/2026 — Troca de capas das trilhas Contratos Públicos e Gestão Administrativa
- Novas capas (6 volumes, 1054x1492) gravadas na biblioteca, sobrescrevendo as anteriores: Contratos Vol. 1 a 3 e Gestão Administrativa Vol. 1 a 3. Sem redeploy; arquivos servidos direto (conferido: HTTP 200 nos 6).
- Loja: capa dos ids 21 a 26 atualizada como rascunho (aponta para a capa da biblioteca). Pendência de José: publicar no painel os ids 21 a 26 para a troca aparecer.
- As 3 capas do Pregoeiro enviadas junto são as mesmas já em uso; nada alterado.

### 13/12/2026 — Troca de capas: Trilha do Pregoeiro (correção)
- Os 3 volumes do Pregoeiro também tiveram a capa trocada (correção: antes tinham sido tratados como inalterados). Novas capas gravadas na biblioteca e conferidas byte a byte; total de 9 capas novas (Contratos, Gestão Administrativa, Pregoeiro).
- Loja: capa dos ids 27 a 29 atualizada como rascunho. Pendência de José: publicar no painel os ids 21 a 29 para as capas novas aparecerem.

### 13/12/2026 — Capas novas não apareciam (cache) — deploy 29
- As capas novas já estavam no servidor, mas o navegador/CDN mantinham a antiga (cache de 24h na rota de capas).
- Correção: a URL da capa dos 9 títulos (Gestão Administrativa, Contratos, Pregoeiro) passou a ter versão (?v=20261213), forçando buscar a imagem nova. Scripts de catálogo dessas 3 trilhas ajustados para manter a versão. Deploy 29 (build 01a26d6f), opção de catálogo "capas-versao" executada; sem alteração de dados de clientes.
- Dica: capa trocada no futuro pelo mesmo nome de arquivo sofre o mesmo cache; mudar o número da versão resolve.

### 14/12/2026 — Novas capas (sem "Volume") nas 3 trilhas — deploy 30
- José trocou de novo as 9 capas (Contratos Públicos, Gestão Administrativa, Pregoeiro): agora sem "Volume 1/2/3" na arte. A coleção continua; cada livro é vendido separado, sem número de volume (o cliente achava que precisava comprar o 1 e o 2 para levar o 3).
- Biblioteca: 9 capas novas gravadas e conferidas byte a byte; URL com versão 20261214 para renovar o cache. Deploy 30 (build 01a2723c): a opção "capas-versao" agora aceita a versão na chamada.
- Loja (ids 21 a 29, ainda rascunho até José publicar): nomes e descrições sem "Volume N"; capas reenviadas; contagens de comandos conferidas com a arte (Gestor sem Medo: 95 comandos, antes 94). Slugs mantidos (só internos).
- Pendência de José: publicar os ids 21 a 29 no painel da loja.
- Pendência (decisão de José): na biblioteca o rótulo dos títulos ainda mostra "Volume 1/2/3" e "Vol. 1/2/3" (campo vol_label) e o Gestor sem Medo ainda cita 94 comandos no cadastro; ajustar quando José confirmar.

### 18/12/2026 — Biblioteca instalável no celular (PWA) e sessão longa — deploy 31 (build 01a2890b, publicado e banco atualizado; conferido ao vivo: manifesto, service worker ativo, cache só com o casco)
- Manifesto (`/manifest.json`, start_url `/?src=pwa`), service worker (`/service-worker.js`), página `/offline.html` e ícones (192, 512 e 512 maskable, feitos a partir do ícone atual da biblioteca) na pasta pública. Tags no head do layout; service worker registrado sem quebrar a página se falhar.
- Service worker restrito: só guarda o casco do app (CSS/JS do Next, logo, ícones, favicon, offline.html). Lista de exclusão explícita (nunca guarda): /api/ (PDFs, páginas dos livros, amostras, anexos, capas), /ler/, /amostra/, /admin, /conta, /suporte, telas de login, .pdf e vídeo. Páginas (HTML) só pela rede; sem internet mostra offline.html. Cache "formare-shell-v1"; caches antigos apagados no activate.
- Login: "Manter conectado neste aparelho" (marcado por padrão). Marcado: sessão de 90 dias que renova a cada uso (renovação no banco no máximo 1x/hora), cookie HttpOnly/Secure/SameSite=Lax. Desmarcado: sessão de 12 horas, cookie some ao fechar o navegador. Só o hash do token fica no banco; uma linha por aparelho (criação, último uso, user agent); no máximo 20 aparelhos por pessoa. Trocar a senha derruba as sessões dos outros aparelhos; "Sair de todos os aparelhos" na página Minha conta.
- Convite de instalação na estante (Android: botão nativo guardado do beforeinstallprompt; iPhone/iPad: passo a passo com Safari). Some se já instalado; ao dispensar, não volta por 30 dias (localStorage só guarda a data).
- Métricas: tabela `pwa_events` (instalou, recusou, dispensou, abriu, abriu_sem_login; plataforma sem IP nem user agent) e bloco "App no celular" em Admin > Métricas. Colunas novas em `sessions` criadas pela instalação do banco (`/api/instalar`).
- Removido o `apple-icon.png` automático do Next (a tag apple-touch-icon agora é explícita, apontando para `/icons/apple-touch-icon.png`, mesmo desenho).
- Não tocados: checkout, liberação de produto, leitor de flipbook, cadeado dos volumes, e-mail de acesso. Testado localmente com MariaDB (login com e sem "manter", renovação, troca de senha, sair de todos, convite Android/iOS, service worker).

### 18/12/2026 — Ícones do app trocados pelo símbolo em alta resolução — deploy 32
- José enviou o símbolo (celular com livro e folhas, versão do logo Formare Play; só o símbolo foi usado, sem o texto). Ícones 192/512/maskable/apple-touch, `icon.png` e `favicon.ico` refeitos a partir dele, sobre fundo branco.
- Cache do service worker subiu para "formare-shell-v2" para os aparelhos que já tinham o ícone antigo trocarem.
- Publicado (build 01a2896c) e conferido ao vivo.

### 18/12/2026 — "Pergunte à Biblioteca": assistente que só responde pelos livros do leitor — deploy 33 (build 01a289d5, publicado; banco atualizado)
- Função nova em `/pergunte` (link no menu da conta e botão ao lado da busca na estante): o comprador logado pergunta em linguagem natural e a resposta sai **apenas** do conteúdo dos livros que ele tem liberados, citando o nome do livro e a página. A citação é só informativa: não abre o leitor nem leva a uma página (decisão de José).
- Caminho da pergunta, tudo no servidor: (1) valida o texto (5 a 500 caracteres), o limite do dia e o limite por IP; (2) chamada 1 (modelo de busca) transforma a pergunta em 3 a 6 termos e não toca no banco; (3) busca FULLTEXT em `conteudo_paginas` com o filtro dos volumes liberados **dentro do próprio SQL** (`volume_id IN (...)`), 8 passagens no máximo; (4) se não achou nada, não há segunda chamada: responde "Não encontrei isso nos livros que você tem."; (5) chamada 2 (modelo de resposta) responde só com as passagens; (6) o servidor confere cada citação e descarta a resposta que cite livro ou página fora do que foi enviado, mostrando "Não consegui responder com segurança. Tente reformular a pergunta."
- Livro que o leitor não tem: quando o assunto só aparece em livro não comprado, a tela mostra **só** nome do livro, seção e página, mais o link de compra. Nenhum trecho do texto sai do banco nesse caso (recomendação minha, seguida por falta de resposta em contrário). Espaço para cupom de cliente antigo fica para quando José decidir o desconto.
- Segurança: a chave vem só da variável de ambiente `ANTHROPIC_API_KEY`, nunca aparece em código, log, mensagem de erro ou tela. À API vão apenas a pergunta e as passagens — nenhum nome, e-mail, CPF, id de usuário ou IP. Pergunta sanitizada, SQL sempre parametrizado, timeout de 30 segundos por chamada, erro da API nunca chega ao navegador.
- Limites: 20 perguntas por leitor por dia (configurável em `PERGUNTE_LIMITE_DIA`), virada à meia-noite de Brasília, e 10 por hora por IP. Erro técnico não consome o limite. A tela mostra "Você tem X perguntas hoje".
- Sem `ANTHROPIC_API_KEY` a função fica instalada e desligada: a página mostra "Assistente em preparação" e o resto da Biblioteca não é afetado (conferido).
- Indexação do texto: o texto é extraído do **próprio PDF, no navegador do painel**, na mesma passagem que gera o flipbook — então a página citada é exatamente a que o leitor vê. Para livro já publicado há o botão "Indexar o texto (enviar PDF)" na página do título (lê só o texto, não refage o flipbook). PDF que é só imagem (digitalizado) avisa que não dá para indexar.
- Banco: tabelas novas `conteudo_paginas` (volume, página, seção, texto, palavras-chave, origem; índice FULLTEXT) e `perguntas_log` (pergunta, termos, passagens, resposta, status, tokens, feedback), criadas por `/api/instalar`. Bloco novo em Admin > Métricas com perguntas, respostas válidas, descartadas, falhas e tokens.
- Modelos por variável: `ANTHROPIC_MODEL_BUSCA` (padrão claude-haiku-5-5) e `ANTHROPIC_MODEL_RESPOSTA` (padrão claude-sonnet-5-5).
- Testado antes de publicar: 66 verificações com MariaDB local e um servidor falso no lugar da API (nenhum texto de livro não comprado chega à API; citação de página ou livro inventado é descartada; limite do dia e por IP; erro da API não vaza e não consome limite; sem chave não quebra; tabela vazia responde "não encontrei"), mais 15 verificações no app rodando e a indexação de um PDF real pelo painel no navegador.
- Não tocados: checkout, liberação de produto, leitor de flipbook, cadeado dos volumes, login, e-mail de acesso.
- Pendência de José: criar a chave no console da Anthropic e cadastrar `ANTHROPIC_API_KEY` nas variáveis de ambiente da Hostinger (ele mesmo, porque o conector substitui a lista inteira), depois indexar o texto dos livros pelo botão novo.
- Observação separada, achada no teste (problema antigo, não desta mudança): a política de segurança do site (CSP) bloqueia as fontes do Google que o layout carrega (Sora, Inter, Literata), então o site inteiro está usando fontes do sistema. Correção é de uma linha; aguardando o ok de José.

### 18/12/2026 — Assistente ligado: chave cadastrada, motor de PDF corrigido, primeiro livro indexado — deploys 34 e 35
- José criou a chave `biblioteca-formare` no console da Anthropic (chave própria, para o custo da Biblioteca aparecer separado dos outros projetos) e cadastrou `ANTHROPIC_API_KEY` nas variáveis de ambiente do site `biblioteca.institutoformare.com.br`, sem substituir as outras 10. Conferido pelo conector só o nome da variável (valor mascarado, nunca lido).
- Deploy 34 (build 01a28a78): rebuild para a aplicação ler a variável. A primeira tentativa falhou em 1 segundo porque o zip do deploy anterior já tinha sido apagado do servidor; foi reenviado. O site seguiu no ar com a versão anterior nesse intervalo.
- Deploy 35 (build 01a28a7e): o painel não conseguia ler PDF no navegador ("Failed to fetch dynamically imported module: /pdf.worker.min.mjs"). Causa: a camada de arquivos estáticos da Hostinger entrega `.mjs` como `text/plain` e o navegador recusa módulo com esse tipo; `.js` sai como JavaScript. Correção: o motor de leitura de PDF passou a ser copiado como `public/pdf.worker.min.js` (script `worker` do package.json, `workerSrc` em AdminClient.js, .gitignore). O erro foi reproduzido e a correção validada num navegador imitando o tipo de arquivo da Hostinger. O mesmo motor serve o envio de PDF do flipbook, então esse caminho também ficou corrigido.
- Lição: teste local com `next start` serve `.mjs` com o tipo certo e não pega esse problema; arquivo estático novo em `public/` deve ser conferido com `curl -I` em produção.
- Primeiro livro indexado: DP Público (título 22), 181 de 182 páginas com texto; a página restante é imagem.
- Pendente: José testar uma pergunta de verdade e conferir a página citada no PDF; indexar os demais livros; avaliar o custo real pelo bloco do assistente em Admin > Métricas e pelo painel da Anthropic.

### 18/12/2026 — Deploy 36: capas novas da Trilha Licitações
- Conferência a pedido de José: nomes, ordem, coleção e páginas (262/231/228) da Trilha Licitações estavam certos; só a capa era a antiga ("VOLUME 1/2/3", ícone igual nos três). Os PDFs "capa nova" trazem a arte nova (preta e amarela, sem "Volume N").
- Capas novas tiradas da página 1 dos 3 PDFs (WebP 1055 px), enviadas em pacote .tar.gz para `capas/` do armazenamento e `capas-versao` (20261218) estendido aos 3 slugs `trilha-vol1-fase-preparatoria`, `trilha-vol2-contratacao-direta`, `trilha-vol3-adesao-ata`. Conferido em produção: arquivos idênticos aos gerados.
- Pendente: não foi possível conferir (exige login) se a página 1 dentro do leitor também está com a capa antiga; se estiver, José reenvia o PDF pelo admin (a capa do catálogo já está trocada).

### 18/12/2026 — Deploy 37: Trilha Contratos Públicos (capas novas e bônus)
- Capas novas dos 3 volumes (Fiscal, Gestor e Sanção sem Medo), tiradas da página 1 dos PDFs novos, trocadas em `capas/` com versão nova na URL (`?v=20261218`). Conferido em produção: arquivos idênticos.
- Bônus anexados por `POST /api/instalar` com `{catalogo:"trilha-contratos-anexos"}` (código novo `catalogo-trilha-contratos-anexos.js`, idempotente, só acrescenta): Fiscal 3 anexos (kit de 18 modelos, pacote de 126 comandos, Biblioteca de Anexos); Gestor 3 (kit de 24, pacote, Biblioteca de Anexos); Sanção 4 (kit de 33, pacote de 86, Calendário de Prazos do Processo Sancionador, Biblioteca de Anexos). Liberação 0 dias; ajustar no painel quando os produtos de compra forem ligados. A lista "O que inclui" de cada título passou a citar a Biblioteca de Anexos (8 modelos + 3 planilhas).
- Os títulos continuam "Em breve", sem PDF e sem produto de compra ligado: o PDF (flipbook + download + índice do assistente) entra por José pelo painel (Enviar PDF); publicar e ligar a Kiwify é com José.
- DIVERGÊNCIA aberta: a capa do Gestor diz "95 comandos"; o Pacote de Comandos do Gestor que temos (v1.1, nov/2026) e o catálogo dizem 94. Fiscal (126) e Sanção (86) conferem. José precisa dizer qual está certo (capa ou pacote).

- 18/12/2026 (noite): divergência resolvida — o certo são 94 comandos no Gestor sem Medo (o pacote e o catálogo já diziam 94); a capa do Gestor foi refeita por José com "94". Capa trocada em produção (`?v=20261219`, arquivo conferido idêntico). Nada mais mudou. O PDF novo do Gestor (229 páginas) tem como página 1 uma folha de rosto de texto (não a arte da capa); a arte da capa vem da imagem separada.

### 18/12/2026 — Deploy 38: capas e bônus da Coleção Gestão Pública (DP Público, Contabilidade, Controle Interno)
- Capas novas (laranja, "Trilha Gestão Administrativa") dos 3 volumes, trocadas com `?v=20261220`; arquivos conferidos idênticos em produção.
- Bônus anexados por `POST /api/instalar` `{catalogo:"gestao-publica-anexos"}` (função nova em `catalogo-trilha-contratos-anexos.js`, idempotente, só acrescenta). DP Público (6): kit de 9 modelos, 4 planilhas Excel (zip), pacote de 88 comandos, biblioteca de 108 prompts, checklists do DP, guia de pessoal na transição de mandato 2028. Contabilidade (5): kit de 13 modelos, biblioteca de 182 prompts, planilha do calendário fiscal, checklist do encerramento, guia da transição 2028. Controle Interno (5): kit de 13 modelos, biblioteca de 182 prompts, planilha de amostra reproduzível, checklist do convênio, guia do ano eleitoral 2028. "O que inclui" dos 3 títulos atualizado.
- FALTAM (não recebidos): Pacote de 135 Comandos (Contabilidade) e de 143 Comandos (Controle Interno); 5 das 6 planilhas da Contabilidade e 4 das 5 do Controle Interno. O kit da Contabilidade vem marcado por José como "pendente de validação especializada". O título da Contabilidade já tinha 1 anexo antes (não identificado): conferir duplicidade no painel.
- Os PDFs novos (182, 207 e 227 páginas) entram por José no painel; os títulos seguem "Em breve".

- 18/12/2026: José deu como RESOLVIDA a validação especializada do Kit de Modelos da Contabilidade e Patrimônio (o arquivo anexado vinha marcado "pendente de validação"). Anexo mantido como está; nada mudou no sistema.

## 18/12/2026 — Deploy 39: pacotes de comandos e planilhas (Gestão Pública)
- Contabilidade e Patrimônio (id 23): + Pacote de 135 comandos (.docx) + 5 planilhas Excel (Depreciação, Conciliação, Estoque, Frota, Mínimos saúde/educação). 2 anexos novos.
- Controle Interno (id 24): + Pacote de 143 comandos (.docx) + 4 planilhas Excel (Matriz de risco, Convênios, Emendas, Recomendações). 2 anexos novos.
- DP Público: 0 novos (já completo). Kit da Contabilidade: validação dada como resolvida por José.
- Pendente com José: enviar os 6 PDFs pelo painel (Enviar PDF), conferir possível anexo duplicado na Contabilidade, publicar.

## 18/12/2026 — Deploys 40–42: conversão de PDF no servidor
- Teste de viabilidade (deploy 40/41) passou na hospedagem: @napi-rs/canvas + pdfjs renderizam e geram WebP. Rota temporária de teste removida.
- Deploy 42: nova lib `converter-pdf` (páginas WebP 1240 px, PDF original para download, texto para o assistente, page_count; capa só se vazia). Ferramentas novas no conector: `converter_pdf` (slug + nome do .pdf enviado por TUS a public_html) e `status_conversao`. Também acessível por `/api/instalar` ({converterPdf} / {statusConversao}). Roda em segundo plano; nunca publica nem muda "Em breve".
- Convertidos no servidor: Fiscal 265 págs (264 com texto), Gestor 229 (228), Sanção 236 (235), DP Público 182 (181), Contabilidade 207 (206), Controle Interno 227 (226). Páginas conferem com os PDFs. Pico de memória ~550 MB, ~1 min por livro.
- Os 6 títulos continuam "Em breve" (published=1, coming_soon=1). Pendente com José: conferir no painel, desmarcar "Próximo lançamento" e ligar produto de compra quando quiser publicar.

## 19/12/2026 — Deploy 43: idioma por título, produto e cliente (base para multi-idioma)
- Decisão de José: cada cliente tem UM idioma fixo (o do primeiro produto que comprou, por plataforma/país); só vê títulos desse idioma; sem troca pelo cliente. Brasil só vê português; espanhol/inglês só veem os deles. Nada dos livros atuais foi traduzido ou alterado.
- Colunas novas `lang` (padrão pt-BR) em `titles`, `products` e `users`; todos os 43 títulos e 32 produtos atuais ficaram pt-BR. Idiomas aceitos: pt-BR, es, en (`src/lib/idiomas.js`; para abrir outro idioma, acrescentar lá).
- Compra nova: conta nova nasce com o idioma do produto. Cliente existente comprando produto de OUTRO idioma: nada é liberado e o aviso fica como falha em /admin/avisos ("IDIOMA DIFERENTE"), para decisão caso a caso (pendente decidir a regra final).
- Biblioteca, leitura e assistente filtram pelo idioma do cliente. Administrador continua vendo todos. Admin: idioma no cadastro de título e de produto; conector aceita `lang` em `cadastrar_titulo`.
- Pendente (só quando houver o primeiro livro em outro idioma): textos da interface (botões, e-mails, avisos) em es/en; assistente por idioma; vitrine/checkout por país.

## 19/12/2026 — Deploy 44: lista de idiomas do cliente (substitui a regra do deploy 43)
- Decisão de José: idioma NÃO é nacionalidade; vale o idioma do produto comprado. Cada compra acrescenta o idioma do produto à lista de idiomas liberados do cliente (tabela `user_langs`); `users.lang` é o idioma ativo (nasce do primeiro produto). Sem conflito de idioma: comprar produto de outro idioma libera normalmente e acrescenta o idioma.
- Biblioteca mostra só o idioma ativo; seletor de idioma no alto, só aparece com 2+ idiomas e só lista os já comprados. Idioma nunca comprado não aparece nem como vitrine. Leitura (canRead) exige idioma do título na lista do cliente. Administrador vê todos.
- Backfill: todos os clientes atuais ficaram com pt-BR na lista. Removido o bloqueio "IDIOMA DIFERENTE".
- Pendente: textos da interface em es/en (só com o primeiro livro nesses idiomas); assistente respondendo no idioma ativo; testar o fluxo de ponta a ponta com um produto de teste em outro idioma antes de vender.

## 19/12/2026 — Plano de domínio (decisão de José, ainda sem compra)
- Biblioteca Brasil permanece em biblioteca.institutoformare.com.br, intocada. Um segundo domínio .com (nome global, sem "instituto") será registrado por José no hPanel; ainda não escolhido. Consulta de disponibilidade (19/12): formare.com e formare.net/.org/.io/.co/.online ocupados; livres: institutoformare.com, myformare.com, formarelearning.com, formarehub.com, formarebooks.com, formarepress.com. José gostou de myformare.com e vai pensar; checar de novo antes de comprar. Sem pesquisa de marca feita (EUIPO/EUA/Itália) nem de exigências GDPR/imposto para venda na Europa.
- Arquitetura combinada: UM sistema (mesmo código, banco e painel), dois endereços ("duas portas"). .com.br só português; .com atende os demais idiomas (idioma pela compra, lista de idiomas + seletor). Nada é copiado. Pendente quando houver o primeiro produto fora: ligar domínio + SSL, travar idioma por endereço, marca/logo do domínio novo, e-mail (SPF/DKIM/DMARC) e links por idioma, produto de teste em inglês.
- Migração futura do Brasil para o .com (opcional): manter .com.br renovado, redirecionamento permanente com caminho; avisar clientes (login e app instalado não acompanham); religar aviso da Kiwify; esquentar e-mail do domínio novo aos poucos.

## 19/12/2026 — CHECKLIST único: abrir a biblioteca em outro domínio/idioma (só executar quando José decidir o nome e registrar o domínio)
Nada abaixo foi feito ainda, exceto o item 0.
0. FEITO: campos de idioma (títulos, produtos, clientes), lista de idiomas do cliente e seletor (deploys 43–44). Brasil inalterado.
1. José: escolher o nome, checar marca (EUIPO/EUA/Itália), registrar o domínio no hPanel; me passar: e-mail de suporte do domínio, nome e logo da biblioteca lá fora.
2. Claude: ligar o domínio à mesma biblioteca (mesmo código/banco/painel) + SSL.
3. Claude: o endereço dos links (e-mails de acesso, redefinição, "Sair", conector) passa a vir do domínio de entrada, não do valor fixo APP_URL (hoje fixo em mail.js, sair/route.js, admin/actions.js, configuracoes, publicar.js).
4. Claude: marca por domínio (nome, logo, e-mail de suporte hoje fixo "suporte@institutoformare.com.br" em AuthBox.js e Library.js).
5. Claude: travar idioma por endereço (.com.br só pt-BR; .com só os outros idiomas).
6. Claude: e-mail do domínio novo (caixa, SPF/DKIM/DMARC) e teste de entrega.
7. Teste de ponta a ponta com produto de teste em inglês e e-mail de teste ANTES de vender (compra → e-mail → login → só o idioma certo → seletor).
8. Ligar o produto na plataforma de venda e o aviso de compra no endereço certo.
Pendências de fundo (fora do código): GDPR/imposto para vender na Europa (contador/advogado); tradução da interface (botões/e-mails) só quando houver o primeiro livro no idioma.
Migração futura do Brasil para o .com: ver plano acima (redirecionamento permanente, aviso, Kiwify, esquentar e-mail).

## 19/12/2026 — Produtos de compra criados na Kiwify (Contratos e Gestão)

Criados na Kiwify (área "Instituto Formare", loja ZTSOLUÇÕES), mesmo molde dos produtos da Trilha Licitações (sem módulo dentro da Kiwify, "repetir e-mail" ligado, sem página de vendas, sem imagem). Nada foi ligado à biblioteca nem à loja do site.

Avulsos R$ 37 (checkout):
- Contratos Vol. 1 Fiscal sem Medo: https://pay.kiwify.com.br/2k61U0l (id 200e3290-fbc0-11f1-bf84-75c5589e4715)
- Contratos Vol. 2 Gestor sem Medo: https://pay.kiwify.com.br/JLdHHBD (id 20f78120-fbc0-11f1-bf84-75c5589e4715)
- Contratos Vol. 3 Sanção sem Medo: https://pay.kiwify.com.br/1Jq8RP4 (id 21a4d820-fbc0-11f1-bf84-75c5589e4715)
- Gestão Vol. 1 DP Público: https://pay.kiwify.com.br/dbnyIxj (id 22918210-fbc0-11f1-9823-d1cc27371ebd)
- Gestão Vol. 2 Contabilidade e Patrimônio: https://pay.kiwify.com.br/luEv4S1 (id 234c94b0-fbc0-11f1-9531-37235410e0fa)
- Gestão Vol. 3 Controle Interno: https://pay.kiwify.com.br/Hu7O8ZT (id 24086aa0-fbc0-11f1-8ae5-9941b88d8d52)

Combos R$ 97:
- Trilha Contratos Públicos, Livro Digital Completo + Bônus: https://pay.kiwify.com.br/0ZtvFDM (id 24ba7c90-fbc0-11f1-ad2f-494848d5a151)
- Gestão Pública na Era da IA, Livro Digital Completo + Bônus: https://pay.kiwify.com.br/fpTIniV (id 2572a900-fbc0-11f1-bf84-75c5589e4715)

Imagem 6:5 (capa inteira sobre fundo desfocado; combos com as 3 capas lado a lado) enviada e gravada nos 8 produtos em 19/12/2026.

Pendências: banner do checkout (só pelo Chrome); página de vendas; ligar cada produto na biblioteca (Produtos Kiwify + títulos) com liberação automática desligada até José conferir; loja do site só se José pedir; conferir se a turma padrão "Vol. 1" da área não libera a Cartilha Vol. 1 aos compradores (mesma dúvida dos produtos da Trilha Licitações, que também não têm turma própria).

### 19/12/2026 — Turma dos 8 produtos novos (Kiwify)

Criada a turma "Biblioteca Formare (acesso pela biblioteca)" (id 33c02130-b332-4ba9-94e0-e1785fe6872f) na área Instituto Formare, com UM único módulo, "Acesse sua biblioteca", com um conteúdo de texto apontando para a biblioteca (publicado, liberação na hora). Os 8 produtos novos (6 avulsos + 2 combos) agora entram nessa turma, em vez da turma padrão "Vol. 1" (que tem a Cartilha Vol. 1). Uma turma só, e não uma por produto: a Kiwify dá a toda turma nova todos os módulos do curso, então cada turma extra exigiria remover a turma de 21 módulos. Conferido com classes_list: as demais turmas ficaram iguais.
Atenção: os produtos antigos da Trilha Licitações (Vol. 1 a 3, guias e combos) continuam sem turma própria (caem na turma padrão "Vol. 1"); só mexer com pedido de José.

Atualização (19/12/2026, a pedido de José): os 9 produtos da Trilha Licitações (Vol. 1 a 3, Guias Ilustrados Vol. 1 a 4, Combo dos 4 Guias e Livro Digital Completo + Bônus) também foram movidos para a turma "Biblioteca Formare (acesso pela biblioteca)". Só a oferta de cada produto foi alterada (turma de entrada); preço, checkout e bump não mudaram. Compradores antigos que já estavam na turma "Vol. 1" não foram mexidos. Fora desse ajuste ficam os 4 produtos Servidor 4.0 Apostila Vol. 1 a 4 (turmas próprias, algumas sem módulo) — conferir com José.

Correção (19/12/2026): as turmas "Servidor 4.0 - Apostila Vol. 3 (avulsa)" e "Vol. 4 (avulsa)" estavam sem módulo, então quem comprasse a Apostila Vol. 3 ou Vol. 4 avulsa não receberia nada dentro da Kiwify. Ligados o módulo da Apostila Vol. 3 à turma Vol. 3 (avulsa) e o da Vol. 4 à turma Vol. 4 (avulsa); as outras turmas desses módulos (Combo 4 Apostilas e Upsell) não mudaram. Vendas dos dois produtos de 11/12 a 19/12/2026: nenhuma (orders_list vazio), então ninguém ficou sem acesso. Apostilas Vol. 1 e 2 já estavam certas.

## 21/12/2026 — Varredura Meta Ads ↔ Kiwify ↔ Biblioteca (3 campanhas da Trilha Contratos)

José subiu 3 campanhas no Meta (Fiscal, Gestor e Sanção sem Medo), R$ 30/dia cada, 9 anúncios, e pediu a varredura de ponta a ponta.

Conferido e OK:
- 9 anúncios ACTIVE, em análise (PENDING_REVIEW), nenhum reprovado.
- Os 3 conjuntos otimizam por Compra (OFFSITE_CONVERSIONS / PURCHASE) no pixel 1098378299639742, destino site, janela 7 dias clique / 1 dia visualização.
- Criativos apontam para land.institutoformare.com.br/fiscal-sem-medo/, /gestor-sem-medo/ e /sancao-sem-medo/ — as três respondem HTTP 200 e têm o pixel instalado (PageView e ViewContent).
- O botão de compra de cada landing leva ao checkout certo: Fiscal 2k61U0l, Gestor JLdHHBD, Sanção 1Jq8RP4.
- O pixel está recebendo Purchase normalmente (vindo dos produtos antigos).

Falha encontrada e corrigida (21/12/2026, autorizada por José):
- Os 3 produtos anunciados estavam com `tracking.facebook` vazio: nenhum pixel no checkout da Kiwify. As campanhas otimizavam por Compra sem que o evento pudesse chegar. Gravado o pixel 1098378299639742 (sem domínio verificado, sem API de conversões) nos três, copiando a configuração do produto antigo "Trilha Licitações: Livro Digital Completo + Bônus", que já funciona. Nada mais foi alterado (preço, checkout, bumps e turma intactos). Gatilhos de boleto/Pix seguem desligados, como nos demais produtos.

Pendências levantadas na varredura (de José, no painel):
- Conferir em Produtos Kiwify da biblioteca se os 3 produtos estão mapeados com o id certo (Fiscal 200e3290-fbc0-11f1-bf84-75c5589e4715, Gestor 20f78120-fbc0-11f1-bf84-75c5589e4715, Sanção 21a4d820-fbc0-11f1-bf84-75c5589e4715). Sem isso o comprador paga e não recebe o livro.
- Os 3 títulos (ids 90, 91, 92) ainda estão como "Em breve" (coming_soon = 1).
- `sales_page_url` em branco nos 3 produtos da Kiwify — agora existe landing page e pode ser preenchido.
- Cupom desligado (`discount_coupons: false`) nos 3: o gerador de cupom não funciona neles sem ligar antes.
- Os outros 5 produtos novos (Gestão Pública Vol. 1 a 3 e os 2 combos) também estão sem pixel; ainda não anunciados.

Complemento (21/12/2026, autorizado por José): o mesmo pixel 1098378299639742 foi gravado nos outros 5 produtos novos — Gestão Pública Vol. 1 (22918210-fbc0-11f1-9823-d1cc27371ebd), Vol. 2 (234c94b0-fbc0-11f1-9531-37235410e0fa), Vol. 3 (24086aa0-fbc0-11f1-8ae5-9941b88d8d52), Combo Trilha Contratos (24ba7c90-fbc0-11f1-ad2f-494848d5a151) e Combo Gestão Pública (2572a900-fbc0-11f1-bf84-75c5589e4715). Todos estavam com tracking vazio antes; nada mais foi alterado. Os 8 produtos novos estão agora com o pixel. Observação: os 2 combos (R$ 97) estão sem nenhum order bump, ao contrário dos 6 avulsos, que têm 3 cada — decidir com José se é proposital.

Lembrete de José (21/12/2026): na Trilha Contratos Públicos cada livro vem com o seu Guia Rápido Ilustrado de bônus. Portanto, no painel da biblioteca, em Produtos Kiwify, cada produto avulso tem de liberar DOIS títulos: o livro e o guia correspondente — Fiscal: 90 (contratos-vol1-fiscal-sem-medo) + 104 (contratos-guia-vol1-fiscal-sem-medo); Gestor: 91 (contratos-vol2-gestor-sem-medo) + 102 (contratos-guia-vol2-gestor-sem-medo); Sanção: 92 (contratos-vol3-sancao-sem-medo) + 103 (contratos-guia-vol3-sancao-sem-medo). O Combo Trilha Contratos libera os 6 títulos. Os 3 volumes da Gestão Pública na Era da IA (22, 23, 24) não têm guia no catálogo. A descrição do Combo Trilha Contratos na Kiwify não cita os 3 guias — conferir com José.

Mapa real dos produtos da Trilha Contratos na Kiwify (levantado em 21/12/2026 com products_list):

Vendidos (criados em 19/12, são os que os anúncios usam):
- Vol. 1 — Fiscal sem Medo — R$ 37 — 200e3290-fbc0-11f1-bf84-75c5589e4715 — pay.kiwify.com.br/2k61U0l
- Vol. 2 — Gestor sem Medo — R$ 37 — 20f78120-fbc0-11f1-bf84-75c5589e4715 — pay.kiwify.com.br/JLdHHBD
- Vol. 3 — Sanção sem Medo — R$ 37 — 21a4d820-fbc0-11f1-bf84-75c5589e4715 — pay.kiwify.com.br/1Jq8RP4

Só order bump (criados em 21/12 por José, nunca divulgados):
- Fiscal sem Medo: Livro + Guia — R$ 37 — b6bd7ce0-fd3d-11f1-848b-51a5152e16dd — link blg1Dcn
- Gestor sem Medo: Livro + Guia — R$ 37 — 7bfcbc00-fd39-11f1-8f95-1b9425bc66fb — link 4PTg5Yq
- Sanção sem Medo: Livro + Guia — R$ 37 — 7ca94fb0-fd39-11f1-afc8-59cc439885b9 — link 2jUUjHA
- Fiscal + Gestor — R$ 57 — 10bb42e0-fd43-11f1-bb1d-f58bd74f2b3e — link hIlaT7A
- Fiscal + Sanção — R$ 57 — b776bac0-fd3d-11f1-9698-f773daa7c4a7 — link EvAHSbN
- Gestor + Sanção — R$ 57 — 7d506520-fd39-11f1-848b-51a5152e16dd — link H5yocsI

Regra confirmada por José (21/12/2026): nesta coleção os combos NÃO são para vender, são só order bump. Nenhum combo vai para a loja do site nem para landing page; o link de checkout existe porque a Kiwify sempre cria um, mas não se divulga.

Pendência: os dois produtos "Livro Digital Completo + Bônus" de R$ 97 (Trilha Contratos 24ba7c90-fbc0-11f1-ad2f-494848d5a151 e Gestão Pública 2572a900-fbc0-11f1-bf84-75c5589e4715) estão ativos mas não são usados como order bump em nenhum checkout nem são divulgados. Decidir com José se viram bump de alguma coisa ou se saem do ar. Nunca excluir sem o pedido dele.

Resposta de José (21/12/2026): os três volumes da Gestão Pública na Era da IA TÊM guia de bônus; os títulos ainda não estão cadastrados na biblioteca. Fica para quando ele for publicar essa coleção — não mexer antes.

Atualização (21/12/2026): José excluiu na Kiwify os dois produtos "Livro Digital Completo + Bônus" de R$ 97 (Trilha Contratos e Gestão Pública), que estavam ativos sem uso. Conferido com products_list: a loja passou de 45 para 43 produtos e nada mais mudou — os 3 volumes vendidos, os 6 produtos de order bump e os produtos antigos continuam ativos e intactos. Nenhum bump apontava para os excluídos, então nenhum checkout quebrou.

Conferência das turmas (21/12/2026): os 6 produtos de order bump da Trilha Contratos estão todos na turma "Biblioteca Formare (acesso pela biblioteca)" (33c02130-b332-4ba9-94e0-e1785fe6872f). Não há o problema de turma sem módulo que apareceu nas apostilas do Servidor 4.0.

Ponto em aberto (21/12/2026): os 3 produtos "Livro + Guia" de R$ 37 criados em 21/12 são cópias dos 3 volumes já vendidos, mesmo preço e mesmo conteúdo. O order bump poderia apontar para o produto original, o que tiraria 3 produtos da conta e, mais importante, evitaria ter de cadastrar o mesmo livro duas vezes em Produtos Kiwify na biblioteca (risco de o comprador do bump não receber nada). Proposta levada a José: trocar os 3 bumps para os produtos originais e depois pausar as 3 cópias. Aguardando decisão.

Faxina executada (21/12/2026, autorizada por José): os 6 order bumps que apontavam para as cópias foram trocados para os produtos originais, com bump_update. Agora:
- Checkout do Fiscal (2k61U0l): bumps Gestor (JLdHHBD), Sanção (1Jq8RP4) e Gestor+Sanção R$ 57 (H5yocsI).
- Checkout do Gestor (JLdHHBD): bumps Fiscal (2k61U0l), Sanção (1Jq8RP4) e Fiscal+Sanção R$ 57 (EvAHSbN).
- Checkout do Sanção (1Jq8RP4): bumps Fiscal (2k61U0l), Gestor (JLdHHBD) e Fiscal+Gestor R$ 57 (hIlaT7A).
Conferido com product_get nos três: títulos, textos e botões dos bumps não mudaram, o pixel continua gravado e a turma segue a mesma. Só o produto para o qual o bump aponta mudou.

Com isso, as 3 cópias "Livro + Guia" de R$ 37 (b6bd7ce0-fd3d-11f1-848b-51a5152e16dd, 7bfcbc00-fd39-11f1-8f95-1b9425bc66fb, 7ca94fb0-fd39-11f1-afc8-59cc439885b9) ficaram sem uso e podem ser pausadas ou excluídas por José. A Trilha Contratos passa então a ter 6 produtos: os 3 volumes avulsos (R$ 37) e as 3 duplas (R$ 57).

Regra para as próximas trilhas (21/12/2026): não criar produto novo para um volume que já existe. O order bump aponta para o produto original. Só se cria produto novo para a combinação que não existe (as duplas). Combo da trilha inteira não precisa existir.

## 21/12/2026 — Deploy 45b (leitura) e levantamento dos títulos sem checkout

**Deploy 45b** (coluna "Checkout" no painel de títulos + campo `buy_product` no `listar_catalogo`).
Erro meu no primeiro build: `hosting_nodejs_start-build` sem `app_type`, `build_script` e
`output_directory` — o build não rodou `next build` e o site ficou fora do ar (HTTP 503) por cerca
de 6 minutos. Segundo build falhou em 1s porque o `deploy45.zip` já tinha sido consumido. Corrigido
com novo upload (`deploy45b.zip`) e build completo. Estado final conferido: `/` → 307 `/entrar`,
`/entrar` → 200, `/api/saude` → 200.

**Lição registrada:** o pacote enviado é consumido pelo build. Para refazer um build é preciso novo
upload com outro nome. E todo `start-build` precisa dos campos
`node_version, app_type, package_manager, runtime, build_script, output_directory, source_type, source_options`.

**Títulos publicados sem checkout (`buy_product_id` nulo) — levantamento pedido por José:**

| id | slug | coming_soon | é bônus? |
|---|---|---|---|
| 104 | contratos-guia-vol1-fiscal-sem-medo | 0 | SIM |
| 102 | contratos-guia-vol2-gestor-sem-medo | 0 | SIM |
| 103 | contratos-guia-vol3-sancao-sem-medo | 0 | SIM |
| 22 | gestao-ia-vol1-dp-publico | 1 | não (livro Em breve) |
| 23 | gestao-ia-vol2-contabilidade | 1 | não (livro Em breve) |
| 24 | gestao-ia-vol3-controle-interno | 1 | não (livro Em breve) |
| 93 | pregoeiro-vol1-edital-sem-medo | 1 | não (livro Em breve) |
| 94 | pregoeiro-vol2-sessao-sem-medo | 1 | não (livro Em breve) |
| 95 | pregoeiro-vol3-recurso-sem-medo | 1 | não (livro Em breve) |

Conclusão: 9 títulos sem checkout, só 3 são bônus. Os outros 6 estão como "Em breve"
(`coming_soon = 1`) e já têm render próprio na vitrine ("Ver detalhes" / "Avise-me"), sem botão
"Adquirir" — então hoje a regra "bloqueado e sem checkout" atingiria exatamente os 3 guias.
Continua frágil para o futuro: um livro publicado e tirado de "Em breve" antes de ligar o produto
apareceria como bônus e perderia a venda em silêncio. Proposta levada a José: criar campo próprio
de bônus no cadastro do título. Aguardando decisão dele antes de mexer em `Library.js` e `access.js`.

**Correção de fato:** os 3 títulos da Trilha Contratos NÃO estão mais "Em breve" — `coming_soon = 0`
e com checkout ligado: 90 → produto 85 (Contratos Vol. 1: Fiscal sem Medo), 91 → produto 89
(Contratos: Gestor sem Medo — Entrada + Guia), 92 → produto 92 (Contratos: Sanção sem Medo —
Entrada + Guia). Conferir se os produtos 89 e 92 ("Entrada") apontam para os ids certos da Kiwify.

## 22-24/12/2026 — Deploy quebrado na Hostinger, novo método, 3 produtos Kiwify, 3 guias de bônus, pixel e bug do assistente

**1. Deploy pela API/TUS confirmado quebrado (bug do lado da Hostinger).** O caminho antigo
(`git archive` → `hosting_files_start-upload` TUS → `hosting_nodejs_start-build`) passou a falhar
sempre, instantaneamente, 0 linhas de log. Testei a hipótese do suporte Hostinger (Ivan) de que o
conteúdo do zip era o problema (zip gerado com `zip` padrão em vez de `git archive`) — falhou igual,
refutando a hipótese. Reportei a ele. Sugestão final dele (ligar deploy via GitHub no hPanel) não
tinha botão visível na tela que José acessou.

**Novo método confirmado funcional:** gerar o zip (de qualquer forma, `git archive` ou `zip`,
indiferente) e fazer o upload **manualmente pelo navegador**, em **Implantações → Configurações →
"Carregar novos arquivos"** do hPanel, clicando **"Salvar e reimplantar"**. Isso contorna o bug da
API. Usado com sucesso 2 vezes nesta janela (22/12 e 24/12). Pendência: comunicar a Hostinger que o
bug no caminho de upload via API continua ativo (eles disseram que era bug do lado deles).

**2. Três produtos Kiwify da Gestão Pública na Era da IA cadastrados por José numa conversa nova**
(a ferramenta `ligar_produto_kiwify`, implementada e deployada antes, não aparecia nesta sessão por
cache de conexão MCP). Não confirmado nesta sessão se o cadastro na conversa nova foi concluído —
conferir com José.

**3. Três Guias Práticos Ilustrados de bônus da Gestão Pública na Era da IA cadastrados e
processados**, completando os que faltavam da coleção:
- `gestao-ia-guia-vol1-dp-publico` (id 105) — já existia, só atualizei a `description`.
- `gestao-ia-guia-vol2-contabilidade` (id 106) — criado.
- `gestao-ia-guia-vol3-controle-interno` (id 107) — criado.
Todos `kind: bonus`, `collection: gestao-publica-era-ia`, `sample_pages: 0`, `published: false`
(rascunho). PDFs convertidos com sucesso (DP Público 45/45 págs, Contabilidade 28/28, Controle
Interno 45/45). **Erro meu durante o upload TUS:** usei tamanhos aproximados (não o `wc -c` exato)
no parâmetro `size`, corrompendo os 3 PDFs (2 com "Invalid PDF structure.", 1 "arquivo não
encontrado"). Corrigido pegando o tamanho exato em bytes de cada arquivo e reenviando com
`curl -X PATCH --data-binary @arquivo`, conferindo que o header `upload-offset` da resposta batia
exatamente com o `size` declarado. **Lição:** nunca estimar `size` no `hosting_files_start-upload`
de um binário — sempre `wc -c` no arquivo real. Pendente: José subir a capa de cada um e publicar.

**4. Pixel do Facebook (`1098378299639742`) confirmado configurado** nos 3 produtos Kiwify da
campanha de Gestão Pública (DP Público, Contabilidade, Controle Interno), mas sem o token da API de
Conversões (CAPI) — campo sensível, só José pode colar no Dashboard da Kiwify (Produtos →
Configurações → Pixels de conversão). O conector nunca lê nem grava esse token. José estava
seguindo orientação do Cowork para configurá-lo; ficou de avisar quando terminar nos 3.

**5. Bug corrigido: assistente "Pergunte à Biblioteca" retornando sempre "indisponível".**
Causa real, achada nos runtime logs da Hostinger (`hosting_nodejs_runtime-logs`): a API da Anthropic
passou a rejeitar o parâmetro `temperature` para o modelo usado (`HTTP 400: temperature is
deprecated for this model`), derrubando toda pergunta desde 23/12. Não era variável de ambiente nem
modelo desativado (hipóteses descartadas). Corrigido em `biblioteca/src/lib/anthropic.js`: removido
o parâmetro `temperature` da chamada (não era necessário, só usávamos o padrão 0). Commit
`a9416d1`, push na branch, deploy pelo método manual (item 1), restart da aplicação. Confirmado:
logs sem erro novo após o restart. **Lição:** quando o cliente só mostra uma mensagem genérica de
erro, ler sempre `hosting_nodejs_runtime-logs` (ERROR, período 1d) antes de formular hipótese — a
causa real raramente é a mais óbvia.

**Regra de José (24/12/2026):** registrar o histórico só ao final de cada execução completa de um
serviço/fase, não a cada ação isolada dentro dela.

### 25/12/2026 — Compradores sem achar o livro: atendimento, página de obrigado e Kiwify
- Causa das reclamações: o comprador caía na área da Kiwify, só com aviso genérico, e não entendia que o livro está na Biblioteca, com senha em outro e-mail. No cruzamento por horário e quantidade, não apareceu comprador pago desde 19/12 sem acesso (combos Fiscal+Gestor e Fiscal+Sanção e a oferta de R$ 47 da Fase Preparatória sem venda no período: não confirmados).
- O provedor UOL recusou os e-mails de acesso@ (554 5.7.1). SPF, DKIM e DMARC conferidos e válidos; o bloqueio é do provedor (pedir liberação em postmaster.uol.com.br).
- Atendimento, direto no banco por SSH ligado só durante a operação e desligado em seguida (status conferido): uma troca de produto (liberação manual do novo livro + guia e bloqueio do anterior) e uma senha provisória para cliente que não recebia e-mail. Liberação manual não fica ligada ao pedido da Kiwify: em reembolso, bloquear à mão.
- Página de obrigado publicada: https://land.institutoformare.com.br/checkout/obrigado/biblioteca/ (repositório josetatai/checkout, noindex, Pixel só PageView).
- Kiwify: `approved_url` gravado e conferido com essa página em 12 produtos (Fiscal, Gestor, Sanção, DP Público, Contabilidade, Controle Interno, os 3 de Licitações e os 3 combos de Contratos). `boleto_url` segue padrão. Todo produto novo entregue pela Biblioteca deve receber o mesmo endereço.
- Pendentes: compra de teste no Pix + reembolso; assunto do e-mail da senha; botão "gerar senha e mostrar na tela" no painel (pacote entregue a José, ainda não publicado).
- Aula e módulo da Kiwify reescritos: "Seu livro está aqui: clique para abrir na Biblioteca Formare", com passos para entrar, recuperar a senha e pedir ajuda.
- Código (25/12): assunto "Sua senha da Biblioteca Formare: [livro]", e-mail de novo livro explica onde está a senha, e botão no painel para gerar senha e mostrar na tela. Testado (e-mails e build). Pacote biblioteca-atualizacao.zip entregue a José; não estava no ar até ele subir no hPanel (Implantações → Configurações → Carregar novos arquivos → Salvar e reimplantar).

### 27/12/2026 — Coleção Cozinha da Bia (3 livros): conferência e página de obrigado
- Produtos na Biblioteca 97, 98 e 99 (títulos 108, 109 e 110): conferidos no banco por SSH, só leitura (desligado em seguida, status conferido): ligados aos produtos da Kiwify, liberação automática ligada, acesso na hora por 365 dias, PDF, capa e todas as páginas do folheável presentes.
- Página de obrigado própria, com o Pixel da Cozinha da Bia (só PageView): https://land.institutoformare.com.br/checkout/obrigado/cozinha-da-bia/
- `approved_url` gravado e conferido nos 3 produtos da Kiwify.
- Compra de teste (26/12, Pix, 3 livros com order bump): pagamento aprovado, página de obrigado abriu e os 3 e-mails chegaram em cerca de 2 minutos (1 com a senha, 2 de novo conteúdo). (Na hora do teste os assuntos ainda eram os antigos.)
- Os 3 livros abriram na estante: caminho completo validado.
- Pendentes: pedir o reembolso dos 3 pedidos do teste; token da API de Conversões (se for anunciar); decidir se os 3 vão para a loja do site.
- Páginas de obrigado (as duas): trecho "2 e-mails" trocado por "um para cada livro comprado"; publicado e conferido no ar.
- 26/12 23h12: José subiu o biblioteca-atualizacao.zip (hPanel: Concluído, Atual). Site respondendo normal. Texto novo dos e-mails ainda não visto em um envio real.
- José confirmou o botão de gerar senha em Painel → Clientes.
- A conferir: os produtos b6bd7ce0, 7ca94fb0, 7bfcbc00 e d5e7e880 (gestão pública) estão sem approved_url; o combo Contabilidade + Controle Interno (d5e7e880) não aparece na lista de produtos da Biblioteca (ligação não confirmada no banco). Sem vendas pagas nos 4 desde 19/12.
- 27/12: conferido no banco (SSH só leitura, desligado depois): o combo d5e7e880 era o único produto ativo da Kiwify sem cadastro na Biblioteca. Cadastrado como produto 100, com os 4 títulos (23, 106, 24, 107), na hora, 365 dias. Liberação automática desligada até o José ligar no painel.
- 27/12: José informou que ligou a liberação automática do combo (produto 100). Não conferido no banco.
- 27/12: approved_url (página obrigado/biblioteca) gravado e conferido também no combo Contabilidade + Controle Interno e nos três "livro + guia" (Fiscal, Gestor, Sanção): 16 produtos no total, mais os 3 da Cozinha da Bia.

## Varredura de produto (26/12/2026, noite)

- **Motivo:** um combo ficou à venda sem ligação na Biblioteca. A varredura existe para achar esse tipo de falha antes do cliente.
- **Consulta nova no conector da Biblioteca:** `conferir_ligacoes`, só leitura (`biblioteca/src/lib/conferir.js`). Mostra, por produto da Kiwify, se está cadastrado, se a liberação automática está ligada, quais títulos libera, se estão publicados e se capa, páginas, PDF e anexos existem. Mostra também os avisos da Kiwify dos últimos 30 dias e, por código de pedido, se a compra liberou os livros. Não devolve nome, e-mail nem telefone de cliente.
- **Teste:** feito em banco de teste, com falhas plantadas (sem cadastro, liberação desligada, sem título, título não publicado, arquivos ausentes, aviso pendente). Todas foram acusadas. Só vale no ar depois de subir o zip no hPanel.
- **Skill nova:** `varredura-produto-formare` 0.1.0, com 11 blocos e resultado PODE ANUNCIAR ou NÃO ANUNCIE. Só lê; correção só com ok do José.
- **Skills ajustadas:** `kiwify-publicador-formare` 0.3.0 e `meta-ads-criador-campanhas-tatai` 0.2.0 passam a pedir a varredura antes de anunciar.
- **Rede do ambiente:** liberado `assets.kiwify.com.br`, para fotografar o checkout.
- **Falta:** subir o zip, salvar as três skills e rodar a primeira varredura geral nos 47 produtos ativos.
- 26/12 23h45: zip novo no ar (hPanel: Concluído, Atual). A consulta `conferir_ligacoes` passou a funcionar no conector.

## Primeira varredura geral (28/12/2026)

- Só leitura, nos 47 produtos ativos da Kiwify. Nada alterado.
- Resultado: 16 podem ser anunciados (entre eles os 5 com campanha ligada) e 31 não podem pela regra, a maioria por falta de compra que comprove a entrega.
- Achados principais: loja mostra o Servidor 4.0 por R$ 87 (checkout R$ 97); DP Público, Contabilidade e Controle Interno aparecem "Em breve" na loja; a oferta de R$ 87 do Livro Completo da Contratação Pública está sem turma; recuperação de vendas desligada em 42 produtos; checkouts das 4 cartilhas avulsas e do combo 2, 3 e 4 desligados.
- Nenhum produto ativo sem cadastro na Biblioteca; os 39 títulos publicados estão completos.
- Relatório completo entregue ao José no chat (fora do repositório).
- Skills: ainda falta o José salvar as três pelo computador.
- 28/12: José mudou no painel o preço do Servidor 4.0 na loja para R$ 97; conferido na vitrine.
- 28/12: nos testes automatizados, a página de produto da loja falhou várias vezes (404 em um arquivo da página). No celular do José abriu normal. Causa não confirmada; se um cliente relatar "This page couldn't load", investigar a hospedagem.
- 28/12: a pedido do José, a skill `varredura-produto-formare` foi gravada no repositório (`.claude/skills/`), com um item novo no bloco da loja: abrir a página de cada produto em computador e celular.
- 28/12: com o ok do José, a oferta de R$ 87 do Livro Completo da Contratação Pública (order bump do Combo das 4 Cartilhas - Entrada) foi ligada à turma "Livro Completo (4 e-books)". Estava sem turma e entregaria só a cartilha Vol. 1. Conferido: preço, link e a oferta de R$ 97 iguais. Nenhuma venda nessa oferta nos 90 dias consultados. Não testado com compra.

## 28/12/2026: agente recuperador de vendas

- Ligado e treinado, com ok de José, nos 5 produtos anunciados: Contratação Direta, DP Público, Fiscal sem Medo, Gestor sem Medo e Sanção sem Medo.
- Corrigidos nos 2 da Trilha Licitações que já estavam ligados (Livro Completo e Combo dos 4 Guias): o texto dizia que o material ficava na área de membros da Kiwify; fica na Biblioteca Formare.
- Segundo a ajuda da Kiwify, o agente não tem custo, não dá desconto e não cria cupom.
- Pendente: no Livro Completo da Trilha Licitações, o campo de descrição do treinamento ainda cita "área de membros".
