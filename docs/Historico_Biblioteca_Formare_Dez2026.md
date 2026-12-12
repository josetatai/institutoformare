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
- **PENDENTE (José): confirmar se a liberação automática do "Combo das 4 Cartilhas - Entrada" está realmente ligada.** José marcou como "feito" no painel em 12/12/2026, mas o diagnóstico (deploy 23, debug na própria função) mostrou o banco com `auto_release = 0` para esse produto (id 7) mesmo depois disso. O código que lê esse valor para as 4 cartilhas avulsas está correto (acha o produto certo). Suspeita: o clique no painel não salvou, ou falta dar refresh para confirmar. Pedido a José para verificar de novo em `/admin/produtos`. Enquanto não resolver, as 4 cartilhas avulsas continuam com liberação automática desligada (herdam do combo).
- Possível automação futura: capa por URL pública e cadastro do produto Kiwify com vínculo aos títulos pelo conector.
- Pedido futuro: combos dentro da Biblioteca.
