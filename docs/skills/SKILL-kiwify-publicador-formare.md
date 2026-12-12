---
name: "kiwify-publicador-formare"
description: "Coloca um produto digital de José Tatai (ZT Soluções LTDA / Instituto Formare) no ar na Kiwify, do cadastro à conferência final, pelo conector Kiwify (MCP) e, no que ele não faz, pelo Chrome dele. Produto novo é vendido na Kiwify e ENTREGUE pela Biblioteca Formare (a Kiwify só cobra e controla o cliente). No fim, leva o produto como rascunho para a loja do site institutoformare.com.br (conector da loja) e para a Biblioteca Formare biblioteca.institutoformare.com.br (conector da biblioteca). Nunca publica, nunca libera acesso automático e nunca despublica nada: quem faz isso é José. Landing page não é desta skill."
---

# Publicador Kiwify — Instituto Formare

Coloca um produto digital de José Tatai (ZT Soluções LTDA / Instituto Formare) no ar na Kiwify, do cadastro à conferência final, pelo conector Kiwify (MCP) e, só no que ele não faz, pelo Chrome dele (Claude in Chrome). No fim, leva o produto para a loja do site (institutoformare.com.br) pelo conector da loja e para a Biblioteca Formare (biblioteca.institutoformare.com.br) pelo conector da biblioteca, sempre como rascunho. Landing page não é desta skill.

"QIFI", "Kiwi", "Quifi" no ditado por voz = Kiwify.

Fale com José sempre em português, simples e direto, sem preâmbulo.

## Modelo de entrega (regra de José, 12/12/2026) — leia antes de tudo

- **Produto NOVO** (qualquer um que José pedir daqui para frente): a Kiwify serve só para **cobrar e controlar o cliente** (pagamento, cancelamento, reembolso). **Nenhum conteúdo acessível dentro da Kiwify**: nada de módulo de e-book, apostila, bônus nem anexo. Quem LÊ e baixa o material é a **Biblioteca Formare**.
- Dentro da área de membros da Kiwify o produto novo tem **só um aviso** mandando o cliente abrir a biblioteca (Fase 6). Além do e-mail da Kiwify, o cliente recebe o **e-mail da biblioteca** com o acesso, mas isso só acontece com a **Liberação automática ligada** no produto, e quem liga é José.
- **Produtos ANTIGOS** (Biblioteca da Contratação Pública, Servidor 4.0 e os que já estavam na Kiwify antes de 12/12/2026) seguem como estão. Só mexa neles com pedido de José, e nesse caso o conteúdo que já está na Kiwify permanece.
- Se José pedir, de forma explícita, um produto novo COM conteúdo dentro da Kiwify, é o "modo antigo": use a Fase 6 completa (módulos e conteúdos) e a Fase 7 com os módulos do produto. Sem esse pedido, use o modelo acima.
- **Nunca** publique, libere acesso automático nem despublique nada, na biblioteca, na loja ou na Kiwify. Tudo entra como rascunho e José publica e liga. Vale também para a varredura (abaixo).
- **Varredura:** quando José pedir ("faça uma varredura"), compare Kiwify, loja e biblioteca e ajuste só o que ele autorizou (preço e dados que mudaram). Preço só existe na Kiwify e na loja (a biblioteca não mostra preço). A skill só roda quando José chama; ela não acorda sozinha.

## Antes de tudo

0. **Conector primeiro.** Carregue as ferramentas `mcp__Kiwify__*` (ToolSearch "kiwify"). Chame `store_get` e confirme que a loja é **ZTSOLUÇÕES LTDA** (id `jXp5L128B6niTCk`). Se for outra loja, pare e avise José. Se o conector não estiver disponível, siga só pelo Chrome (itens 1 a 4).
   - **Conector da loja do site.** Na mesma hora, carregue as ferramentas da loja (ToolSearch "listar_loja publicar_produto"; o nome do conector é o que José deu ao adicionar, ex. "Loja do Instituto Formare"). Chame `listar_loja` uma vez para ver se responde. Se não estiver disponível ou der erro, siga com a Kiwify normalmente e anote "loja do site" como pendência no relatório. Não pare o trabalho por causa disso.
   - **Conector da Biblioteca Formare.** Carregue também as ferramentas da biblioteca (ToolSearch "listar_catalogo cadastrar_titulo"; o nome é o que José deu ao adicionar, ex. "Biblioteca Formare"). Chame `listar_catalogo` uma vez para ver se responde. Se não estiver disponível ou der erro, siga normalmente e anote "biblioteca" como pendência no relatório. Não pare o trabalho por causa disso.
1. Chrome (só para o que o conector não faz: banner do checkout, liberação "Por dias" se o conector não tiver o campo, visão do aluno, e qualquer passo em que o conector falhe). Carregue a skill `chrome-browser` (ou `claude-in-chrome`) e as ferramentas do Chrome numa única ToolSearch: `tabs_context_mcp, navigate, computer, read_page, find, javascript_tool, file_upload, get_page_text, browser_batch, tabs_create_mcp, tabs_close_mcp`.
2. Chame `tabs_context_mcp`. Abra uma aba nova em `https://dashboard.kiwify.com.br/products`.
3. Se cair na tela de login, pare e peça para José entrar na Kiwify. Nunca digite senha.
4. **Upload de arquivo só existe no `claude-in-chrome`** (ferramenta `file_upload`). Se a sessão estiver operando pelo painel remoto (`mcp__remote-devices__Claude_Browser__*`, que não tem `file_upload`), navegue por ali para o resto, mas abra uma aba separada no `claude-in-chrome` na mesma URL só para subir arquivo (imagem de produto, banner, anexo): peça para José logar (autofill de senha dele é normal, nunca digite senha), ache o input de arquivo com `find` e suba com `file_upload(ref, tabId)`.
5. Crie uma lista de tarefas (TaskCreate) com as fases abaixo e vá marcando.

## Fase 1 — Receber o material (sempre a primeira)

Não pergunte nada ainda. Peça o material de uma vez, com esta mensagem (adapte só o necessário):

> Me mande tudo o que você tem do produto, do jeito que estiver: a pasta no seu computador (ou os arquivos anexados), nome, preço, descrição, capa/imagem do produto, banner do checkout, página de vendas, e o que mais quiser. Para a loja do site, anexe também a **capa da loja** (imagem em pé, de preferência 4:5, ex. 1080×1350) e diga o **formato** do produto (e-book, apostila, guia, cards, livro ou curso). Para a **Biblioteca Formare**, anexe a **capa da biblioteca** (imagem em pé, formato A4: 1240×1754 px, capa chapada de frente, sem mockup 3D) e o **PDF completo de cada volume** (é dele que a biblioteca gera o livro folheável). Depois eu leio tudo e só pergunto o que faltar.

Se José já mandou material na mesma mensagem que chamou a skill, pule direto para a Fase 2.

## Fase 2 — Ler, organizar e mostrar o que entendeu

1. Se veio uma pasta do computador: liste com `device_list_dir` (recursivo). **Ignore qualquer pasta "Lixo"** (e subpastas). Traga os arquivos com `device_stage_files` (ficam em `/mnt/user-data/uploads/<pasta>/...`). Se o computador não estiver ligado à sessão, peça os arquivos anexados.
2. Monte um inventário: volumes (e-books), anexos de cada volume (Word, Excel, PDF), bônus, cartilhas/apostilas, imagens (capa, banner, imagem do order bump). Para PDF, confira número de páginas (`pdfinfo`) e tamanho.
3. Mostre a José um resumo curto: o que vira título da biblioteca (livro, apostila ou bônus), o que vai como anexo da biblioteca, o que é order bump. (Produto novo não vira módulo na Kiwify.) Sem perguntas ainda, a não ser que algo esteja muito confuso.

## Fase 3 — Perguntar só o que falta

Use AskUserQuestion (até 4 perguntas por vez, com opções prontas) para o que não veio ou ficou ambíguo. Lista de checagem — pergunte apenas os itens em aberto:

- Nome exato do produto e preço.
- Categoria (ex.: Direito, Educação, Negócios). Pode ficar para depois.
- Descrição: José costuma dizer "deixo para depois". Se ele não mandar, use 1–2 frases factuais tiradas do material e avise.
- Área de membros (só para o aviso da biblioteca): padrão é a área **"Instituto Formare"** (id `7cf082e8-254d-4dc2-a94b-b65964218ef6`). Confirme só se o produto for de outra marca.
- Regra de liberação de cada título. Padrão de José (anti-reembolso): metade inicial liberada na hora; resto e bônus com liberação por dias (padrão 8). Em produto novo essa regra **não é feita na Kiwify**: é configurada no painel da biblioteca (Produtos Kiwify → títulos do produto e dias). Pergunte qual título entra em qual regra e deixe escrito no relatório para José configurar.
- Anexos: vão para o título correspondente na biblioteca (painel, aba Anexos). Não há mais conteúdo de anexo na Kiwify em produto novo.
- Order bump: tem? Qual produto, preço (padrão de José: R$ 27), regra de liberação dos itens do bump, imagem.
- Banner do cabeçalho do checkout (imagem pronta, 1 coluna, sem texto).
- Página de vendas (URL). Se não houver, pergunte; não invente. Se José mandar usar provisório, use o Instagram `https://www.instagram.com/institutoformare.oficial` e anote como pendência.
- Página de obrigado: padrão da Kiwify (o app Formare Play foi aposentado; nunca usar `play.institutoformare.com.br`).
- Pixel do Facebook e agente recuperador de vendas: copiar do produto antigo ou não? (só se José pedir).
- **Loja do site** (só os itens em aberto):
  - Vai para a loja do site? Padrão: sim para o produto principal; **não** para produto de order bump (ele só se vende dentro do checkout).
  - Capa da loja: se José não anexou, peça a imagem (em pé, 4:5). Se ele disser para usar a mesma da Kiwify, use a imagem **original**, nunca o corte 6:5 feito para a Kiwify.
  - Formato na loja: `ebook`, `apostila`, `guia`, `cards`, `livro` ou `curso`.
  - O botão "Comprar agora" do site leva ao **checkout** da Kiwify ou à **página de vendas**? Se a página de vendas for o Instagram provisório, use o checkout.
  - Ficha técnica (opcional, só se José quiser): autor, editora, edição, páginas, idioma, formato do arquivo (ex. "PDF"). O número de páginas pode vir do `pdfinfo` da Fase 2.

- **Biblioteca Formare** (só os itens em aberto):
  - Vai para a biblioteca? Padrão: sim para cada volume/e-book e cada apostila que o comprador recebe. Cada volume vira um **título** separado na biblioteca.
  - Coleção: uma existente (mostre as de `listar_catalogo`) ou coleção nova (pergunte o nome).
  - Tipo de cada título: `livro` (produto vendido), `apostila` (cartilha vendida) ou `bonus` (nunca vendido à parte; não aparece na vitrine de quem não comprou; não precisa de capa).
  - Capa da biblioteca: se José não anexou, peça (A4 em pé, 1240×1754). Não use a capa 6:5 da Kiwify nem a 4:5 da loja cortadas: a proporção é outra. Se ele só tiver uma imagem de outra proporção, pergunte antes de cortar.
  - Páginas de amostra (leitor folheia antes de comprar): padrão 3.

Não mude escopo por conta própria. Se algo não estiver acessível, pare e pergunte.

## Fase 4 — Preparar os arquivos

- Pelo conector, cada arquivo vai até 100 MB e não precisa comprimir. As regras abaixo de 10 MB e compressão valem só quando o envio for pelo Chrome.
- Limite do `file_upload` (Chrome): **soma < 10 MB por chamada**, e só arquivos em `/mnt/user-data/uploads` ou `/mnt/user-data/attachments`.
- PDF acima de ~9,5 MB: crie cópia comprimida em `/mnt/user-data/uploads/<pasta>/_comp/` recomprimindo as imagens (Ghostscript costuma não existir; use `pikepdf` + `PIL`, JPEG qualidade 80, mesma resolução). Confira depois: mesmo número de páginas e visual ok (renderize 1–2 páginas e olhe). **Nunca altere o original de José.**
- Vários anexos pequenos: agrupe por chamada respeitando os 10 MB.
- Até **10 anexos por conteúdo** na Kiwify. Se passar, divida em dois conteúdos.
- Capa do produto (300x250) e banner do cabeçalho do checkout: redimensione/corte com PIL antes de subir — capa cortada no centro na proporção 6:5 (ex. salvar em 600x500, JPEG qualidade ~85-90); banner na largura da linha do checkout (ex. 1200px), mantendo a proporção da imagem original. Evita estourar os 10MB e já entrega no formato que a Kiwify espera.
- **Capa da loja do site** (separada da capa da Kiwify): parta da imagem que José anexou para a loja. Se não estiver em 4:5, corte no centro para 4:5 com PIL; salve em 1080×1350 (ou menor, mantendo 4:5), JPEG qualidade ~85, até 10 MB, em `/mnt/user-data/uploads/<pasta>/_loja/capa-loja.jpg`. Nunca altere o original.
- **Capa da biblioteca** (separada das outras): parta da imagem A4 que José anexou para a biblioteca. Salve em 1240×1754 (proporção 210:297), JPEG qualidade ~85, até 5 MB, em `/mnt/user-data/uploads/<pasta>/_biblioteca/capa-<volume>.jpg`. Se a imagem não estiver em A4, pergunte a José antes de cortar. Nunca altere o original.
- **PDF da biblioteca:** o PDF completo de cada volume, sem comprimir (vai pelo painel da biblioteca, não pelo Chrome). Anexos (Word/ZIP) até 50 MB cada.

## Fases 5 a 9 pelo conector Kiwify (caminho principal)

Nunca invente id: leia sempre com as ferramentas de listagem. Cada criação no conector cria algo novo; confira antes de repetir para não duplicar.

**Pontos ainda não testados (nov/2026).** No primeiro uso, teste cada um. Se funcionar, avise José no relatório final para ele decidir se atualiza a skill. Se falhar, faça aquele passo pelo Chrome sem insistir:
- O "grupo" do Dashboard é a "turma" (class) do conector?
- Envio de anexo e de imagem pelo PUT (`curl`): a rede do ambiente pode bloquear.
- Liberação "Por dias": não apareceu campo para isso no conector.
- Categoria do produto e ligação produto → turma (Controle de Acesso): conferir se `product_update` tem os campos.
- Loja do site (Fase 11): envio da capa pelo endereço `upload.file_url` da Kiwify (caminho A) e o produto aparecendo certo no painel do site.
- Biblioteca (Fase 12): primeiro uso do conector da biblioteca; conferir se o título aparece certo no painel como rascunho.

**Atenção — turma em área compartilhada:** `class_create` dá à turma TODOS os módulos que o curso tem no momento. Como os produtos de José dividem a mesma área, isso pode liberar material de outro produto ao comprador. Antes de criar ou mexer em turma, leia `classes_list` e `course_get` e confirme que a turma nova só vê os módulos do produto novo. Se não houver como restringir pelo conector, crie o grupo pelo Chrome (Fase 7), marcando só os módulos do produto.

**5. Produto.** `products_list` (não duplicar) → `clubs_list` (área Instituto Formare, id conhecido `7cf082e8-254d-4dc2-a94b-b65964218ef6`) → `product_create` com `kind: club`, `club_id`, `name`, `price`, `description` (até 500 caracteres) e `sales_page_url` (nunca inventar; se não houver, deixe de fora e anote pendência). Guarde `product_id`, `club_id` e `checkout_url`. Imagem: `product_image_upload` (PUT). Checkout: `product_checkout_update` com `email_confirmation_required: true`. Confira com `product_get` que a página de obrigado está no padrão da Kiwify.

**6. Aviso da biblioteca (produto novo).** Em produto novo NÃO se criam módulos de e-book, apostila, bônus nem anexos. Crie só **um módulo** "Acesse sua biblioteca" com **um conteúdo** de texto e nenhum arquivo. Se já existir um aviso desses em outro produto, leia com `course_get` e `lesson_get` e copie o mesmo texto. Se não achar, use este e avise José no relatório:

> Seu acesso está na Biblioteca Formare. Clique no link, entre com o e-mail da compra e leia seu material online: https://biblioteca.institutoformare.com.br . Se for seu primeiro acesso, procure no seu e-mail a mensagem com a senha provisória (veja também o spam). Se não chegar, use "Esqueci minha senha" na própria biblioteca.

Use `club_get` e `course_get` para achar o curso; crie com `module_create` + `lesson_create`; `lesson_update` para o texto. `published`: confirme uma vez com José. Liberação na hora. (Modo antigo, só se José pedir: módulos e conteúdos completos, como na Fase 6 do Chrome, com anexos por `lesson_attachment_upload` e `add_files`.)

**7. Acesso.** Turma só com o módulo do aviso (veja o aviso de turma acima: nunca dê ao comprador os módulos de outro produto), depois ligar o produto à turma. Se o conector não fizer a ligação, use o Chrome (Fase 7, item 2). Confirme lendo de novo.

**8. Order bump.** Crie o produto do bump pelos passos 5 a 7 (mesmo modelo: só o aviso da biblioteca; os títulos do bump vão na biblioteca e são ligados ao produto do bump no painel). `product_get` do produto do bump → pegue `links[].id` → `bump_create` no produto principal com `product_link_id`, `call_to_action`, `headline`, `description` e `show_product_image`. Pode ter mais de um bump. Confira com `product_get`.

**9. Checkout.** O conector não edita o visual do checkout: o banner do cabeçalho é sempre pelo Chrome (Fase 9 abaixo).

## Caminho pelo Chrome (reserva) — Fases 5 a 9

Use para os passos que o conector não faz ou em que ele falhar. Os macetes estão no Mapa técnico.

### Fase 5 — Criar o produto

1. Produtos → "Criar produto". Tipo: produto digital com área de membros Kiwify.
2. Aba **Geral**: Nome, Descrição, Categoria, Imagem do produto (recomendado 300×250), Página de vendas. Salvar.
   - Categoria é `<select>` nativo: defina via setter nativo + evento `change` (ver Mapa técnico).
3. Aba **Configurações**: confira "Pedir para o comprador repetir o e-mail" (ligado nos produtos de José), cupom desligado, página de obrigado **desligada** (= padrão Kiwify). Salvar.
4. Aba **Links**: anote o link do checkout (`https://pay.kiwify.com.br/XXXX`) e o ID do produto (na URL `/products/edit/<id>`).

## Fase 6 — Área de membros (módulos e conteúdos)

**Produto novo: crie só o módulo "Acesse sua biblioteca" com um conteúdo de texto (sem arquivo), como no passo 6 do conector. O passo a passo completo abaixo (um módulo por e-book, bônus e apostila, com anexos) é só para o modo antigo, quando José pedir conteúdo dentro da Kiwify.**

Área → `https://dashboard.kiwify.com.br/members-area/<id-da-area>?tab=courses`.

Padrão de nomes (use o prefixo do produto para não misturar com outros):
- Módulo: `Servidor 4.0 - E-book Vol. 1: <título>` / `... - Bônus 1: <título>` / `... - Apostila Vol. 1: <título>`
- Conteúdo: `Vol. 1: <título> - Baixar o e-book (PDF)` / `Vol. 1: Anexos do kit (modelos, checklists e planilha)` / `Baixar o <bônus> (Word editável)`

Para cada módulo:
1. "Adicionar" → módulo → título → salvar.
2. Clique no "+" do módulo → "Adicionar conteúdo".
3. Espere carregar. **Foque o campo de título via JS antes de digitar** (digitar sem foco não grava; ver Mapa técnico) e digite o título.
4. `find` o input de arquivo dos Anexos → vêm 2 refs; **use o primeiro** → `file_upload` com os caminhos.
5. Espere cada arquivo mostrar "Complete".
6. Liberação:
   - Na hora: não mexa em nada.
   - Com prazo: marque o rádio **"Por dias"** (não "Por data"!), triple-click no campo de dias e digite o número (ex.: 8).
7. "Criar e publicar".
8. Confira: o módulo mostra "N conteúdo(s)" e o conteúdo "Publicado". Se aparecer "Esse campo é obrigatório", o título não gravou: refoque via JS, redigite e salve (os arquivos e os dias ficam).

Editar conteúdo existente: passe o mouse na linha (`hover`), clique no lápis à direita; "Salvar alterações" fica no fim do formulário (role).

Rascunho não publicado se perde ao navegar: termine cada conteúdo antes de sair da página.

## Fase 7 — Grupo e acesso

1. Na área → aba **Grupos** → criar grupo com nome do produto e marcar só os módulos desse produto (em produto novo, só o módulo do aviso da biblioteca).
2. A lista de "Ofertas" do modal de grupo pode não mostrar produtos novos. Então ligue pelo produto: Produto → aba **Área de membros** → **Controle de Acesso** → escolha o grupo (select nativo: setter + `change`) → Salvar produto.
3. Recarregue a página e confirme que o grupo ficou salvo.

Os produtos de José compartilham a mesma área: o grupo é o que impede o comprador de ver material de outro produto.

## Fase 8 — Order bump

1. Crie o produto do bump como um produto normal (Fases 5–7): nome com prefixo (ex.: "Servidor 4.0: Combo das 4 Apostilas | IA na Prática da Prefeitura"), preço, imagem própria, aviso da biblioteca, grupo próprio.
2. No produto principal → Configurações → seção **Order bump** → "Adicionar order bump".
3. No modal: **Produto** e **Oferta** são dropdowns de busca (digite parte do nome e escolha); preencha:
   - Call to action: ex. "Sim, eu quero as 4 apostilas!"
   - Título: nome curto do bump.
   - Descrição: normalmente 1 linha factual (ex.: "Resumo ilustrado de cada volume, em PDF"). Quando o produto do bump é bem mais robusto que o principal (ex.: e-book completo como bump de uma cartilha de R$27) e precisa de peso/justificativa, pode ser um parágrafo mais longo explicando o diferencial — nunca só o nome do produto, que fica vago.
   - Ligue "Exibir imagem do produto" se o bump tiver imagem.
   - Confira a pré-visualização (preço certo) → "Adicionar".
4. Confirme que aparece na lista do Order bump (o salvamento é automático; aparece "As alterações do produto foram salvas"). Se não, "Salvar produto".
5. Kiwify aceita **mais de um order bump no mesmo checkout** — repita os passos 2–4 para cada bump adicional (ex.: um checkout com Vol. 2 sozinho, Vol. 3 sozinho e Vol. 2+3 juntos como três bumps distintos). Cada um aparece como uma caixa separada na lista do Order bump.

## Fase 9 — Checkout

1. Produto → aba **Checkout** → na linha do checkout (ex. "Checkout A"), clique nos três pontinhos → **Personalizar** (abre o Checkout Builder numa ABA NOVA, `/checkout-builder/<id>` — o `<id>` é do checkout, não do produto, e muda a cada checkout; não dá para prever a URL, sempre abra pelo botão). Se o produto tiver mais de um checkout, repita por checkout.
2. Cabeçalho padrão de José: **1 coluna, só a imagem do banner, sem texto**.
   - Se a linha do topo já vier vazia ("Arraste componentes aqui"), já está em 1 coluna — só arraste o componente **Imagem** direto para lá.
   - Se já tiver miniatura/título antigos, selecione a linha do topo → engrenagem da linha → colunas = 1 → remova os componentes antigos.
   - Arraste o componente **Imagem** da barra lateral para a linha (`left_click_drag`), clique nela para abrir o painel "Imagem" → ache o input de arquivo com `find` → `file_upload`. Se abrir um recorte, pode salvar o corte padrão sugerido, a menos que precise ajustar.
3. Salvar (aparece "Tudo certo!"). Se a aba travar após um clique, espere alguns segundos antes de repetir.
4. Confira o checkout público com parâmetro para fugir do cache: `https://pay.kiwify.com.br/XXXX?r=1` (aumente o número a cada teste). Pode demorar a refletir.

## Fase 10 — Conferência

Confira, sem comprar nada:
- **Pelo conector:** `product_get` (preço, link, bumps, checkout), `course_get` (em produto novo: só o módulo do aviso, com o link da biblioteca) e `classes_list` (a turma só com o módulo do produto).
- **Visão do aluno:** na área, botão "Pré-visualizar" (abre `members.kiwify.com/...`). Use `read_page` na barra lateral "Aulas" para listar módulos/conteúdos e abra 1–2 conteúdos para ver os anexos. Atenção: a pré-visualização do produtor mostra tudo liberado; os prazos só se confirmam no editor (selo do conteúdo) ou numa compra de teste.
- **Checkout público:** banner no topo, order bump presente (`find` pelo texto do CTA), preço certo.
- **Produto:** grupo no Controle de Acesso, página de obrigado desligada, order bump na lista.

## Fase 11 — Levar o produto para a loja do site (institutoformare.com.br)

Só depois da Fase 10: o site precisa do `product_id` da Kiwify, que mantém o preço da loja igual ao da Kiwify todos os dias. Pule esta fase se José disse que o produto não vai para a loja (ex.: produto de order bump) ou se o conector da loja não está disponível (aí vira pendência).

1. **Não duplicar.** Chame `listar_loja` e procure o produto (mesmo nome, mesmo `kiwify_produto_id` ou slug parecido). Se já existir, use o **mesmo slug** e mande só o que mudou.
2. **Capa** (`/mnt/user-data/uploads/<pasta>/_loja/capa-loja.jpg`, Fase 4). Tente nesta ordem:
   - **A. Endereço público pela Kiwify:** `product_image_upload` com o `product_id`, `filename: "capa-loja.jpg"`, `size` e `mime: "image/jpeg"` → PUT do arquivo em `upload.put_url` só com `upload.put_headers` (`curl -X PUT --data-binary @arquivo`) → pegue `upload.file_url`. **Não** grave esse endereço no produto da Kiwify (sem `product_update`): a imagem da Kiwify continua a 6:5. Confira com `curl -sI <file_url>` que responde 200 com `image/...`. Se sim, use em `capa_url`.
   - **B. Link do José:** se o PUT for bloqueado ou o endereço não abrir sem login, peça a José um link público da imagem (Google Drive: compartilhar como "qualquer pessoa com o link" e usar `https://drive.google.com/uc?export=download&id=<ID>`) e use em `capa_url`.
   - **C. Último recurso:** `capa_base64` com uma cópia pequena (600×750, JPEG ~70, até ~40 KB), lida com `base64 -w0`. Não use para arquivos maiores: o texto fica enorme e erra fácil.
3. **`publicar_produto`** com:
   - `slug`: curto, sem acentos, com hífens (ex.: `servidor-4-0-livro-digital`). É a chave do produto na loja.
   - `nome`: o nome do produto.
   - `descricao`: a descrição **completa**, tirada do material (parágrafos separados por linha em branco). Não precisa caber nos 500 caracteres da Kiwify. É texto público: vale a regra de só "acesso imediato".
   - `preco`: o mesmo da Kiwify, em reais (ex.: `97`).
   - `link_compra`: o `checkout_url` (`https://pay.kiwify.com.br/XXXX`) ou a página de vendas, conforme José escolheu na Fase 3.
   - `kiwify_produto_id`: o `product_id` da Fase 5. **Sempre enviar.**
   - `tipo`: o formato que José informou.
   - `tags`: reaproveite as que `listar_loja` mostrou, quando servirem. Não invente tags demais.
   - `ficha_tecnica`: só se José informou.
   - a capa do passo 2.
   Para criar, são obrigatórios: nome, descricao, preco, link_compra, tipo e capa.
4. Se a ferramenta devolver erro, corrija o campo que ela apontar e tente de novo. Se não der, anote como pendência e mostre a mensagem a José.
5. Guarde o `link_painel` da resposta. O produto entra **como rascunho**: o cliente ainda não vê. Nunca diga que já está no site.

## Fase 12 — Levar o produto para a Biblioteca Formare (biblioteca.institutoformare.com.br)

Só depois da Fase 10. Pule se José disse que não vai para a biblioteca, ou se o conector não está disponível (aí vira pendência). Cada volume, apostila ou bônus vira um título.

1. **Não duplicar.** Chame `listar_catalogo` e procure cada título (mesmo nome ou slug parecido). Se já existir, use o **mesmo slug** e mande só o que mudou.
2. Para cada título, chame **`cadastrar_titulo`** com:
   - `slug`: curto, sem acentos, com hífens, com o prefixo do produto (ex.: `servidor40-livro-vol1`). É a chave do título na biblioteca.
   - `collection`: o slug da coleção escolhida na Fase 3. Coleção nova: `collection` (slug novo) + `collection_name` (nome).
   - `kind`: `livro`, `apostila` ou `bonus`.
   - `vol`: rótulo curto (ex.: `Livro Vol. 1`, `Apostila Vol. 2`, `Bônus 1`).
   - `name`: o título do volume (ex.: `Comece com segurança`).
   - `description`: 2 a 4 frases tiradas do material, sem preço. Texto público: vale a regra de só "acesso imediato".
   - `includes`: lista de "O que vem no produto" (ex.: `Livro em flipbook e PDF`, `Kit com modelos, checklists e planilha`). No título principal, cite os bônus em texto (ex.: `Bônus 1: pacote de modelos em Word`).
   - `toc`: o sumário, um capítulo por item (tire do PDF).
   - `sample_pages`: o que José escolheu (padrão 3). Bônus: 0.
   - `buy_product`: o produto que o botão "Adquirir" abre. Procure em `listar_catalogo` pelo nome do produto da Kiwify. Produto novo ainda **não** aparece lá: não invente, omita o campo e diga no relatório.
   O título entra **como rascunho**. Guarde o link `painel` de cada resposta.
3. Se a ferramenta devolver erro, corrija o campo apontado e tente de novo. Se não der, anote como pendência e mostre a mensagem a José.
4. O conector **não leva imagem nem PDF**. Esses arquivos José sobe no painel da biblioteca, pelo roteiro do relatório.

## Fase 13 — Relatório final

Relatório final a José (curto):
- O que foi criado (produto, preço, link do checkout, aviso da biblioteca na área de membros e, para José configurar na biblioteca, os títulos e os dias de liberação de cada um). Lembre que o e-mail de acesso da biblioteca só sai com a Liberação automática ligada, e que ele só deve ligar depois de conferir.
- **Loja do site:** o produto entrou como rascunho. Mande o `link_painel` e diga: "abra, confira e clique em Publicar". Lembre que "Mostrar preço no site", "Mais vendidos" e "Lançamentos" ele marca lá, se quiser.
- **Biblioteca Formare:** os títulos entraram como rascunho. Para cada um, mande o link `painel` e o roteiro, um passo por linha:
  1) Abra o link do painel.
  2) Em **Capa**, envie a capa da biblioteca (1240×1754, de `_biblioteca/`). Bônus não precisa.
  3) Em **PDF**, envie o PDF completo do volume e espere a conversão do livro folheável terminar.
  4) Em **Anexos**, envie os arquivos extras (Word/ZIP), se houver.
  5) Em **Painel → Produtos Kiwify**: se o produto novo não estiver lá, clique em adicionar e informe o id da Kiwify (`product_id`), o nome e o link do checkout. Depois marque os títulos que esse produto libera (com os dias de liberação) e clique em **Salvar**. Sem isso o comprador não recebe acesso.
  6) Volte em cada título, marque **Publicado** e salve.
  7) Só depois de conferir, ligue a **Liberação automática** do produto em Produtos Kiwify.
- O que ficou pendente e por quê (descrição, categoria, página de vendas provisória, pixel, loja do site, biblioteca etc.).
- Oferta de compra de teste (cupom de percentual alto, nunca 100%: a Kiwify não aceita) se ele quiser ver o fluxo funcionando.

## Regras fixas

- Texto público (descrição, order bump, checkout e a descrição da loja do site): só "acesso imediato". **Nunca** citar prazo de liberação, 8 dias ou etapas.
- Não inventar promessa, número, depoimento, lei ou estatística. Nada de urgência ou escassez falsa.
- Não usar "35 anos" (usar "anos de experiência"); não citar número de municípios de consórcio.
- **Nunca finalizar compra**, nunca digitar senha, dados de cartão ou documentos.
- **Nunca excluir** produto, módulo ou conteúdo sem perguntar. Vale também para o conector (`module_delete`, `lesson_delete`, `bump_delete` e qualquer ferramenta de excluir, remover, cancelar ou reembolsar).
- Antes de qualquer gravação pelo conector, confirme com `store_get` que a loja é a ZTSOLUÇÕES LTDA.
- Publicar e salvar no Kiwify faz parte do pedido: não precisa pedir confirmação a cada clique. Mas pare e pergunte diante de: exclusão, mudança em produto antigo/em venda, escopo diferente do combinado, ou material que não bate com o que José descreveu.
- Mudanças em produtos antigos só com pedido de José.
- **Todo combo lançado tem também a opção avulsa de cada item que o compõe, com preço individual** (regra de José, 12/12/2026): na Kiwify (produto próprio), na loja do site e na biblioteca (`buy_product` do título apontando para o produto avulso). Isso vale mesmo que o combo seja o carro-chefe da campanha. Sem opção avulsa, quem já tem parte do material não consegue comprar só o que falta.
- **Nunca publicar, nunca ligar liberação automática e nunca despublicar** nada (biblioteca, loja ou Kiwify). Tudo vai como rascunho. Preço e dados da varredura: só o que José autorizar.
- Produto novo não tem conteúdo dentro da Kiwify: só o aviso da biblioteca (veja "Modelo de entrega").
- **Antes de mudar a liberação ("Por dias") de qualquer conteúdo de um grupo de acesso, confira se esse grupo é usado por outro produto que já está vendendo** (olhe o Controle de Acesso de cada produto que reaproveita a mesma área de membros). Se for compartilhado, NUNCA edite a liberação sem perguntar — ou cria um grupo/conteúdo separado para a campanha nova, ou mantém a liberação igual à do produto que já vende. Isso já causou um erro real: alterar a liberação do "Combo das 4 Cartilhas", que era bump de uma campanha já rodando, ao preparar outra campanha nova.
- Não usar nem apontar para o Formare Play (`play.institutoformare.com.br`): aposentado.
- **Loja do site:** tudo vai como rascunho; quem publica é José, no painel. Nunca tente marcar "Mostrar preço no site", "Mais vendidos" nem "Lançamentos". Produto que já está na loja só muda com pedido de José (inclusive para só ligar o `kiwify_produto_id` de produtos antigos, como Servidor 4.0 e Biblioteca: com pedido dele, mande só `slug` + `kiwify_produto_id`).
- **Biblioteca Formare:** tudo vai como rascunho; quem publica e liga a liberação automática é José, no painel. O conector não publica, não libera acesso e não mexe em compras. Título que já existe na biblioteca só muda com pedido de José. Bônus nunca é vendido à parte: `kind: bonus`, sem `buy_product`.
- Nunca peça, mostre ou repita no chat o endereço de nenhum conector (loja ou biblioteca): a chave está dentro dele.

## Mapa técnico (macetes da Kiwify com Claude in Chrome)

Coordenadas mudam com a tela: **sempre confirme com screenshot ou `find` antes de clicar**. Prefira `ref` do `find` a coordenadas. Use `browser_batch` para encadear passos.

- Ação de mouse sem clique é `hover` (não existe `mouse_move`). O lápis de editar conteúdo só aparece com hover na linha.
- Navegar para uma aba do produto: `location.href = location.pathname + '?tab=settings'` (ou `?tab=...` correspondente) depois de abrir `/products/edit/<id>`.
- Lista de produtos: as linhas não são links; clique no nome e leia o ID na URL.
- Focar o título vazio de um conteúdo novo antes de digitar:
  ```js
  const el=[...document.querySelectorAll('input[type=text],input:not([type])')].find(i=>i.offsetParent&&!i.value); el.scrollIntoView({block:'center'}); el.focus(); !!el
  ```
  Depois use `computer type`.
- Select nativo (Categoria, Controle de Acesso):
  ```js
  const s=document.querySelector('select'); // ajuste o seletor ao select certo
  const opt=[...s.options].find(o=>o.text.includes('NOME'));
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,opt.value);
  s.dispatchEvent(new Event('change',{bubbles:true})); opt.text
  ```
- Upload: `find` "file input dos anexos" → 2 refs, usar o **primeiro** → `file_upload` (caminhos absolutos em `/mnt/user-data/uploads` ou `/mnt/user-data/attachments`; soma < 10 MB).
- Rolar até um módulo: `scroll_to` com o ref do título do módulo (ou JS `scrollIntoView`).
- Página de obrigado: checkbox "Esse produto tem uma página de obrigado personalizada ou upsell" (Configurações). Desligado = padrão Kiwify. Conferir depois de recarregar:
  ```js
  JSON.stringify([...document.querySelectorAll('input')].map(i=>i.value).filter(v=>/http/.test(v)))
  ```
- Ler a estrutura da área como aluno: `read_page` (filter all) na pré-visualização; a barra "Aulas" lista módulo → conteúdos.
- `get_page_text` na lista de produtos pode devolver o modal de verificação de documentos; use screenshot.
- O banner amarelo "Verifique os seus documentos e selfie" é da conta, não bloqueia a publicação.

## Referência: o que já existe na conta (nov/2026)

- Loja no conector: ZTSOLUÇÕES LTDA, id `jXp5L128B6niTCk` (contato.ztsolucoes@gmail.com).

- Área "Instituto Formare": módulos da Biblioteca da Contratação Pública (cartilhas Vol. 1–4, e-books Vol. 1–4, bônus 100 Prompts e 50 Modelos de TR) e do Servidor 4.0 (e-books Vol. 1–4, 3 bônus, apostilas Vol. 1–4).
- Servidor 4.0 — Livro Digital Completo: R$ 97, produto `ade05fe0-d7ed-11f1-94de-a55929c22af7`, checkout `https://pay.kiwify.com.br/CUbSxgL`, order bump "Combo das 4 Apostilas" (R$ 27, produto `060f1d20-d7f1-11f1-826a-61d1ef573c05`, grupo "Servidor 4.0 - Combo 4 Apostilas").
- Biblioteca da Contratação Pública — Livro Digital Completo: R$ 97, produto `f119b9a0-d01d-11f1-aba0-ffc08ad334e7`, order bump Combo das 4 Cartilhas (R$ 27).
- Todos os produtos usam a página de obrigado padrão da Kiwify.
- Loja do site: conector MCP do próprio site (endereço gerado em institutoformare.com.br/admin → Configurações → Conector de IA). Ferramentas: `listar_loja` e `publicar_produto`. O site atualiza sozinho, uma vez por dia, o preço dos produtos que têm `kiwify_produto_id`.
- Biblioteca Formare: conector MCP da própria biblioteca (endereço gerado em biblioteca.institutoformare.com.br → Painel → Configurações → Token da skill de publicação). Ferramentas: `listar_catalogo` e `cadastrar_titulo`. A biblioteca não mostra preço (o botão "Adquirir" abre o checkout da Kiwify). Coleções existentes: Servidor 4.0, Gestão Pública na Era da IA (Trilha Licitações), Coleção Elétrico sem Medo, Contratação Pública (confira sempre em `listar_catalogo`). Exemplo de slugs: `servidor40-livro-vol1`, `servidor40-apostila-vol1`, `servidor40-bonus1-modelos`.

Use esses produtos como modelo quando José disser "faz igual ao outro".