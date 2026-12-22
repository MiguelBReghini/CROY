# Análise dos sistemas de RPG

## Critérios e limites

Os campos abaixo são uma análise estrutural das fichas e dos materiais locais,
não uma transcrição de regras ou catálogos. Nomes de livros e números de página
referem-se aos arquivos PDF disponíveis no computador. Como alguns PDFs têm
páginas editoriais antes da numeração impressa, as referências são identificadas
como **página do PDF**.

Não foram reproduzidos textos de regras, listas completas de opções, tabelas,
magias, armas ou poderes. Antes de publicar conteúdo mecânico dentro do produto,
confirmar edição, licença/termos aplicáveis e autorização de uso.

## D&D 5e — Livro do Jogador em português

**Referências:** `dd-5e-livro-do-jogador-fundo-branco-biblioteca-elfica.pdf`
(315 páginas do PDF); formulário em branco `ficha-de-personagem-dd-5e.pdf`
(3 páginas). O material corresponde à ficha de D&D 5e apresentada pelo usuário
como Livro do Jogador em português, edição 2014.

### Modelo de personagem identificado

A ficha em branco organiza:

- Identidade e progressão: nome do personagem/jogador, raça, classe e nível,
  antecedente, tendência e experiência.
- Seis atributos: Força, Destreza, Constituição, Inteligência, Sabedoria e
  Carisma, além de seus modificadores e testes de resistência.
- Perícias vinculadas a atributos, proficiência e percepção passiva.
- Combate: classe de armadura, iniciativa, deslocamento, pontos de vida atuais,
  totais e temporários, dados de vida e testes contra a morte.
- Ataques, equipamentos, moedas, idiomas e outras proficiências.
- Características de classe, traços, ideais, vínculos e defeitos.
- Descrição, história, aparência, aliados e organizações.
- Conjuração: atributo-chave, dificuldade de resistência, bônus de ataque,
  truques, magias conhecidas/preparadas, espaços e espaços usados.

As páginas 1–3 do PDF da ficha em branco são a referência primária dos rótulos.
O sumário do livro aparece na página 2 do PDF; menções a conjuração foram
localizadas nas páginas 66, 202 e 203 do PDF. A correspondência entre página do
PDF e página impressa deve ser confirmada antes de publicar referências ao livro.

### Implicações de implementação

- O módulo deve tratar classe, nível, antecedente, raça/espécie e conjuração
  como dados próprios, não como campos universais de todos os sistemas.
- Perícias e testes de resistência precisam registrar atributo-base e
  proficiência para que os modificadores possam ser derivados.
- Equipamento e ataques requerem listas dinâmicas e dados próprios por item.
- Conjuração deve ser um subsistema opcional ativado conforme a classe e as
  escolhas do personagem.
- Não implementar fórmulas ou progressão a partir de memória: extrair e testar
  as regras na edição selecionada antes da fase de implementação.

## Chamado de Cthulhu 7ª edição

**Referências:** `chamado-de-cthulhu---livro-basico-7-edicao.pdf`
(440 páginas do PDF) e a ficha em branco
`chamado-de-cthulhu-ficha-de-personagem-biblioteca-elfica.pdf` (6 páginas).
Há também cópias adicionais e fichas preenchidas no diretório local; as fichas
preenchidas não foram usadas nesta análise para evitar expor dados pessoais.

### Variações da ficha

O formulário inclui versões para **1920**, **1890** e **Presente**:

- Páginas 1–2: ficha da década de 1920.
- Páginas 3–4: ficha da década de 1890.
- Páginas 5–6: ficha contemporânea.

As três versões compartilham a estrutura principal, mas não devem ser tratadas
como uma lista única e invariável de perícias. As versões incluem campos
adequados ao período; por exemplo, a ficha moderna adiciona opções relacionadas
a tecnologia, e a ficha de 1890 contém opções de condução e pilotagem próprias
da época.

### Estrutura de investigador identificada

- Identidade, ocupação, formação, origem, idade, sexo, residência e descrição
  pessoal.
- Características FOR, DES, INT, CON, APA, POD, TAM e EDU, além de Ideia, Sorte,
  Sanidade, conhecimento e Mitos de Cthulhu.
- Pontos de vida, magia, sanidade, bônus de dano e constituição física.
- Lista extensa de perícias com valores percentuais e caixas para marcar estados
  de uso/treinamento.
- Armas, dano, alcance, ataques e equipamento.
- História, família/amigos, renda, dinheiro, economias e posses.
- Seções de livros dos Mitos, artefatos e magias.

Os nomes dos atributos e seções acima são rótulos observados nas páginas da
ficha, não uma especificação completa dos cálculos.

### Referências de regra e implicações

Termos de criação de investigadores aparecem nas páginas 31, 33 e 35 do PDF do
livro; sanidade foi localizada nas páginas 13 e 15; combate/armas aparecem em
trechos das páginas 19, 30, 31 e 33. Os números são páginas do arquivo PDF, não
necessariamente a paginação impressa.

- A ficha deve guardar a era/variante e a versão do conjunto de perícias.
- Sanidade, magia e pontos de vida são recursos distintos; não consolidá-los num
  campo genérico de “energia”.
- Ocupação e formação são dados mecânicos e narrativos, mas seus efeitos devem
  ser definidos pelo módulo da edição.
- Inventário, posses, armas, livros, artefatos e magias são coleções diferentes
  ou tipos discriminados de item.
- A mecânica de perícias percentuais e os testes de sanidade precisam de testes
  unitários próprios, após validação na edição escolhida.

## CAIN

**Referência:** `CAIN RPG.pdf` (82 páginas do PDF). O arquivo está em inglês; os
rótulos e a terminologia da futura interface devem ser localizados sem
confundir tradução de interface com alteração das regras.

O sumário (página 3 do PDF) e a introdução do jogo (páginas 6 e 11–12) apontam
para uma estrutura que não corresponde a ficha de fantasia tradicional:

- Personagens jogadores são exorcistas; uma pessoa atua como Admin.
- O núcleo do personagem é composto por habilidades (*skills*), agenda
  (*agenda*) e blasfêmias (*blasphemies*).
- Categoria (*category/CAT*), psique, estresse, ferimentos e manifestações
  sobrenaturais são conceitos próprios.
- O livro distingue rolagem de ação e rolagem de risco, além de consequências,
  vantagens e trabalho em equipe.
- Há ferramentas e itens usados durante uma caçada.

O sumário aponta habilidades a partir da página 22 do PDF e componentes de
agenda/blasfêmia/psique no capítulo inicial de personagem. Não foram transcritas
listas de habilidades, blasfêmias ou efeitos. O módulo precisa preservar os
nomes originais quando necessário e apresentar tradução contextual revisada.

## Assimilação RPG — Livro-base v1.1

**Referência:** `1109010870-Livro-Base-Digital-v-1-1-Assimilacao-pdf.pdf`
(322 páginas do PDF). O sumário está nas páginas 4–6 do PDF.

O sumário e as páginas consultadas descrevem:

- Personagens chamados Infectados e a função do(a) Assimilador(a).
- Rolagens e ferramentas com dados especiais; o jogo também utiliza baralhos de
  cartas para evolução e criação de desafios.
- Aptidões organizadas em Instintos, Conhecimentos e Práticas. O trecho de
  apresentação das Aptidões está nas páginas 51–60 do PDF.
- Características de Infectados agrupadas por custo/requisito, seguidas de
  posses e pacotes de equipamento (páginas 91–97 do PDF).
- Sobrevivência, equipamentos, regiões, refúgios e recursos.
- Evolução e Assimilação por cartas; o sumário situa essa parte a partir da
  página 122 do PDF e as cartas começam a ser apresentadas na região das páginas
  132–134 do PDF.
- Recursos com escalas e pontos próprios, que devem permanecer distintos no
  modelo.

### Implicações de implementação

- Modelar Aptidões como elementos categorizados do sistema; não converter para
  seis atributos genéricos.
- Separar nível/escala de recurso de seu saldo atual.
- Representar características com custo, requisitos e efeitos como conteúdo
  versionado, sem embutir a lista do livro no núcleo.
- Inventário, recursos de refúgio e cartas de Assimilação não são uma única
  coleção indiferenciada.
- O motor de rolagem deve aceitar os dados e resultados especiais próprios do
  sistema, em vez de assumir sempre um d20.

## Ordem Paranormal RPG v1.3

**Referência principal:** `ordem-paranormal-rpg-v1-3.pdf`, fornecido pelo
usuário e legível localmente (332 páginas do PDF). O formulário de agente está
nas páginas 329–330 do arquivo. Essas páginas foram usadas para identificar
campos; o catálogo de regras, poderes, rituais e itens não foi copiado para o
aplicativo.

O documento traz etapas para criar agentes, atributos, origens, classes,
perícias e recursos. A ficha inclui:

- Identificação e progressão: personagem, jogador, origem, classe, trilha,
  patente e NEX.
- Atributos: Agilidade, Força, Intelecto, Presença e Vigor.
- Perícias com atributo associado, treinamento e outros bônus.
- PV, SAN e PE, cada qual com valor atual e máximo; PE por rodada.
- Defesa, bloqueio, esquiva, proteção, deslocamento, resistências e proficiências.
- Ataques com dano, crítico e alcance.
- Habilidades, rituais, inventário, limites, crédito e prestígio.
- Descrição, aparência, personalidade, histórico e objetivo.

O vídeo fornecido mostra a lista de agentes e uma ficha do C.R.I.S. com
atributos, recursos, perícias e abas de combate, habilidades, rituais,
inventário e descrição. A gravação é uma referência visual; não demonstra uma
API de exportação nem fornece autorização para ler dados fora da sessão do
usuário.

### Escopo atual de implementação

- Perícias: o atributo escolhido determina a quantidade de d20; o melhor
  resultado é mantido, exceto com atributo 0, quando são rolados dois dados e
  usado o menor. Treinamento e outros bônus são somados ao resultado.
- Defesa: valor exibido a partir de 10 + Agilidade + proteção + bônus adicional.
- Sobrepeso aplica −5 à Defesa e às perícias marcadas com penalidade de carga,
  e reduz o deslocamento em 3 m. A capacidade padrão é 5 espaços por ponto de
  Força, mínimo de 2 espaços com Força 0; o limite absoluto é o dobro.
- A patente determina limite de crédito e quantidade de itens por categoria.
  O editor calcula esses limites e sinaliza excesso quando os itens têm uma
  categoria de patente identificada.
- Deslocamento: conversão de metros para quadrados usando 1,5 m por quadrado.
- PV, SAN e PE máximos são calculados pela classe e NEX, incluindo Vigor e
  Presença na progressão conforme a classe. Efeitos estruturados podem ajustar
  atributos, perícias, recursos, Defesa, deslocamento e limite de PE por turno.
  Personagens novos começam com os recursos cheios após escolher uma classe.
- A criação inicial acompanha os 4 pontos de atributo e o limite 3 descritos no
  C.R.I.S.; o editor também mostra uma previsão de PV/SAN/PE das três classes
  antes da escolha. As perícias iniciais de classe e origem são orientadas no
  editor e precisam ser marcadas pelo usuário.
- Origem e trilha aceitam efeitos mecânicos configuráveis; poderes e rituais
  também aceitam modificadores ativos, dados bônus de perícia e rerrolagem
  condicional de um 1 em d20. Os efeitos configurados são aplicados aos cálculos
  sem alterar os valores-base da ficha.
- O catálogo inicial reúne itens observados na ficha de referência do C.R.I.S.,
  além de alguns poderes e um ritual com parâmetros estruturados. Armas podem
  gerar ataques vinculados; proteções e efeitos de itens só contam quando
  equipados. O catálogo não é exaustivo e continua aceitando entradas manuais.
- Rituais podem registrar execução, alcance, alvo, duração, resistência,
  expressão de dano e variações; o editor permite rolar o dano. Custos de PE e
  condições de uso ainda precisam ser conferidos pelo jogador e não são
  consumidos automaticamente.
- Ataques, inventário e valores atuais de recursos permanecem editáveis. Os
  efeitos não são deduzidos automaticamente de texto livre de origem, trilha
  ou habilidade; selecione um modelo conhecido ou configure os modificadores.

As fórmulas implementadas cobrem o núcleo de perícias, defesa, deslocamento e
progressão básica de recursos; não afirmam cobertura integral de regras ou
conteúdo de suplementos.

## Matriz de fidelidade e cobertura

| Sistema | Material legível | Campos de ficha | Regras/fórmulas completas | Próximo passo |
|---|---:|---:|---:|---|
| D&D 5e | Sim; ficha em branco e sumário | Alto | Não verificadas integralmente | Fora do foco atual. |
| Chamado de Cthulhu 7e | Sim; livro e três fichas por era | Alto | Parcial | Fora do foco atual. |
| CAIN | Sim; manual em inglês | Médio | Parcial | Fora do foco atual. |
| Assimilação v1.1 | Sim; livro-base em português | Médio/alto | Parcial | Fora do foco atual. |
| Ordem Paranormal v1.3 | Sim; livro-base legível e ficha nas páginas 329–330 | Alto | Núcleo automático parcial; catálogo não exaustivo | Validar fórmulas e completar dados mecânicos de conteúdo. |

Os demais sistemas permanecem documentados para referência, mas não fazem
parte da interface ativa nesta etapa.
