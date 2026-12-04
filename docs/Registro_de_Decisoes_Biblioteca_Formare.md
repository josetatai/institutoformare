# Biblioteca Formare: registro de decisões e situação

Complementa o documento `Projeto_Biblioteca_Formare_v2.0_Banca.md` (versão 2.0, 27/11/2026), que foi guardado sem alterações.
Este registro reúne o que o proponente confirmou ou decidiu depois, e a situação da implementação. Não é parecer jurídico nem auditoria.

## Confirmações do proponente (28/11/2026)

| Ponto do projeto v2.0 | Decisão |
|---|---|
| Base inicial de compradores | **Cerca de 70 compradores** (confirmado). A área de membros da Kiwify mostra 40 alunos, que não é o total de compradores. |
| Piloto (item 12 do projeto) | Em vez de importar a base atual, **começar do zero com o próximo produto a lançar**. Os produtos atuais entram aos poucos, como **cópia em novo estilo** (flipbook), sem mexer na Kiwify existente. Até a migração, quem compra continua recebendo o e-book pela Kiwify. |
| "Ambiente permanente" | O ambiente é permanente, o acesso ao conteúdo **não é vitalício**: **12 meses por título** a partir da compra aprovada, com **liberação programada** por produto, igual à da Kiwify. |
| Importação dos compradores antigos | Adiada. Será feita no fim de semana escolhido pelo proponente, com reconciliação prévia. |

## Decisões de produto já implementadas

- **Plataforma de pagamento:** Kiwify (checkout, pagamento, order bump). A biblioteca recebe os avisos por webhook autenticado e não processa pagamentos.
- **Liberação automática por produto**, **desligada por padrão**: só o produto com a chave ligada entra na biblioteca (conta + e-mail de acesso). Os avisos dos demais ficam guardados e podem ser reprocessados.
- **PDF disponível** em cada título, com chave "Mostrar botão Baixar PDF" no painel, além do flipbook.
- **Marca d'água do PDF:** (04/12/2026: José decidiu tirar a marca d'água do flipbook; ela fica só no PDF baixado.) e-mail + código curto da licença, na diagonal, grande e clara. **CPF não é usado** (minimização de dados, LGPD). O código também fica gravado no arquivo e cada download é registrado. A proteção é parcial: inibe e permite rastrear, não impede todas as cópias.
- **Aviso de transparência** sobre a marca d'água na janela do livro e em "Minha conta". Ainda falta o texto nos Termos de Uso da biblioteca, com conferência jurídica.
- **Títulos anteriores ocultados** em 27/11/2026 (não apagados), para começar a biblioteca zerada. Voltam com a opção "Publicado" no painel.
- **Biblioteca multiplataforma (30/11/2026):** cada produto pertence a uma plataforma de venda (Kiwify, Hotmart ou outra) e cada plataforma tem o seu webhook (`/api/webhooks/kiwify`, `/api/webhooks/hotmart`). Plataforma nova entra como um novo adaptador em `src/lib/platforms`, sem mexer no resto do sistema. O painel mostra a plataforma de cada produto e de cada aviso, e guarda o token de verificação de cada uma em Configurações.
- **Primeiro produto novo (3 volumes):** será testado na **Hotmart**; os produtos atuais continuam na Kiwify. Regra de trabalho: **antes de começar qualquer produto, perguntar a plataforma** (Kiwify, Hotmart ou outra).
- **Hotmart:** o adaptador segue a documentação conhecida do webhook versão 2 (autenticação pelo "hottok", eventos de compra aprovada, reembolso, chargeback e cancelamento, código da oferta no aviso, order bump como compra separada). **Precisa ser confirmado com um evento de teste real** antes de ligar a liberação automática. Em 30/11/2026 o ambiente do Claude não tinha conector da Hotmart: o produto é criado pelo José no painel dela (com passo a passo), ou por API/Chrome mediante credenciais.
- **Cenários financeiros (seção 6):** as contas foram conferidas e batem com as fórmulas do documento.

## Situação da implementação frente à tabela de funcionalidades (30/11/2026)

**Pronto:** integração Kiwify (assinatura conferida, eventos guardados, reprocessamento, pagamento pendente não libera), cadastro e recuperação de senha, acesso por título com prazo e liberação programada, flipbook com "continuar de onde parou", PDF com marca d'água e anexos Word/Excel, catálogo bloqueado com "Ver o que contém" e "Adquirir", **amostra das primeiras páginas dos bloqueados**, **filtros Todos / Meus livros / Explorar e busca**, **"Próximos lançamentos" com "Avise-me" e consentimento registrado**, **métricas básicas** (ativação, retorno em 30 dias, recompra, funil da vitrine, compras atribuídas à vitrine, uso do conteúdo e visão por título, com aviso de base pequena), painel administrativo, arquivos em pasta privada.

**Parcial:**
- Reembolso: hoje bloqueia o pedido inteiro, não só o item reembolsado. Depende de uma compra real com order bump para ver como a Kiwify avisa.
- Desconto de 10%: o botão "Adquirir" leva ao checkout; o desconto precisa ser configurado na plataforma de cada produto (na Kiwify, o recurso citado no projeto; na Hotmart, por cupom) e testado com order bump.
- Comunicação: só saem e-mails de acesso e o aviso de lançamento para quem pediu "Avise-me". Faltam os e-mails de relacionamento e o descadastro automático.

**Falta:** e-mails de relacionamento com descadastro; histórico de versões; link seguro de acesso (hoje é senha provisória); importação dos compradores antigos; vídeo de apresentação nos títulos; Termos de Uso da biblioteca.

**Métricas: como ler.** Os eventos de uso (entrada, visita, abrir título, amostra, leitura, clique em "Adquirir") guardam só o identificador interno do leitor, o título, o tipo e a hora, sem IP. Contam a partir de 30/11/2026. Com poucos compradores, os percentuais são indicação, não conclusão. Compra atribuída à vitrine = o leitor clicou em "Adquirir" do título em até 7 dias antes da compra.

## Ordem combinada para os próximos passos

1. ~~Amostra dos bloqueados, filtros com busca e "Próximos lançamentos / Avise-me"~~ (concluído em 28/11/2026).
2. ~~Métricas básicas de uso e compra~~ (concluído em 30/11/2026).
3. Desconto de 10% (depende de configurar o recurso na Kiwify e testar).
4. E-mails de relacionamento, após definir base legal, preferências e descadastro.
5. Importação dos compradores antigos, por último.

Antes do primeiro cliente real do produto novo: compra de teste para confirmar o e-mail de boas-vindas, o order bump e o reembolso.
