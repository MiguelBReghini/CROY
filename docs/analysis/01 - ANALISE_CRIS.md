# Análise do C.R.I.S. — Ordem Paranormal

## Escopo e método

Esta análise reúne a inspeção do HTML público, do bundle JavaScript da aplicação
Vue e dos componentes carregados por rota em 21/12/2026, além da exploração
autorizada da ficha aberta no navegador em 22/12/2026. A exploração foi apenas
de leitura: abas e detalhes foram abertos, sem adicionar, editar, remover ou
salvar conteúdo remoto.

As páginas inicial e de personagem retornaram o mesmo HTML mínimo, contendo
apenas o contêiner da aplicação cliente. Isso ocorreu também nas duas fichas de
referência:

- <https://crisordemparanormal.com/agente/6TJSTdJz7kR4pRlEema4>
- <https://crisordemparanormal.com/agente/MCc7CTG4IgQX9LNhhURu>

As rotas abaixo vêm do roteador público do bundle. A coluna “Acesso” informa
somente se a rota foi marcada com `requiresAuth` no roteador; não é uma
avaliação de permissões de dados no servidor. A exploração interativa confirmou
uma ficha de referência autenticada, mas não permite generalizar todos os
campos opcionais de outras fichas ou suplementos.

## Navegação e rotas identificadas

### Núcleo da plataforma

| Caminho | Nome de rota observado | Acesso | Finalidade indicada pelo componente |
|---|---|---:|---|
| `/` | `home` | Público | Página inicial, apresentação e ação para criar/abrir ficha. |
| `/login` | `login-page` | Público | Entrada/autenticação; o menu usa autenticação Google. |
| `/agentes` | `character-list` | Autenticado | Lista de agentes do usuário. |
| `/novo-agente` | `character-creation` | Autenticado | Criação guiada de agente. |
| `/agente/:id` | `character-sheet` | Sem metadado de autenticação | Ficha de agente. A autorização efetiva não foi verificada. |
| `/perfil/:id` | `user-profile` | Autenticado | Perfil de usuário. |
| `/creditos-e-contato` | `contact` | Público | Créditos e contato. |
| `/sobre-o-cris` | `about-view` | Público | Apresentação da plataforma. |
| `/politica-de-privacidade` | `privacy-policy` | Público | Política de privacidade. |

### Campanhas, combate e mesa

| Caminho | Nome de rota observado | Acesso | Finalidade indicada pelo componente |
|---|---|---:|---|
| `/campanhas` | `campaigns-list` | Autenticado | Lista de campanhas. |
| `/criar-campanha` | `campaign-create` | Autenticado | Criação de campanha. |
| `/editar-campanha/:id` | `campaign-edit` | Autenticado | Edição de campanha. |
| `/campanha/:id` | `campaign-page` | Autenticado | Página da campanha e áreas de participantes/agentes/combates. |
| `/campanha/entrar/:id` | `campaign-join` | Autenticado | Entrada por convite. |
| `/campanha/adicionar-agente/:id` | `campaign-add-agent` | Autenticado | Inclusão de agente em campanha. |
| `/campanha/:id/criar-combate` | `campaign-create-combat` | Autenticado | Montagem e salvamento de combate. |
| `/campanha/:campaignId/combate/:combatId` | `campaign-edit-combat` | Autenticado | Edição de combate. |
| `/campanha/acesso-negado` | `campaign-page-denied` | Autenticado | Indicação de acesso negado à campanha. |
| `/escudo-do-mestre/:id` | `master-screen` | Autenticado | Painel do mestre. |
| `/mesa-virtual/:id` | `vtt` | Autenticado | Mesa virtual associada à campanha. |
| `/despertados-dashboard` | `despertados-dashboard` | Autenticado | Painel especial de transmissão. |

### Ameaças, homebrew e fichas especiais

| Caminho | Nome de rota observado | Acesso | Finalidade indicada pelo componente |
|---|---|---:|---|
| `/ameacas` | `creatures-list` | Autenticado | Lista de ameaças. |
| `/ameaca/:id` | `creature-sheet` | Autenticado | Ficha de ameaça. |
| `/homebrews` | `homebrews-list` | Autenticado | Conteúdo caseiro da comunidade/usuário. |
| `/homebrews/habilidade/:id` | `homebrews-power` | Autenticado | Detalhe de habilidade/poder caseiro. |
| `/homebrews/ritual/:id` | `homebrews-ritual` | Autenticado | Detalhe de ritual caseiro. |
| `/homebrews/item/:id` | `homebrews-item` | Autenticado | Detalhe de item caseiro. |
| `/homebrews/ameacas/:id` | `homebrews-creature` | Autenticado | Detalhe de ameaça caseira. |
| `/invazores` | `invazores` | Autenticado | Lista de personagens do conteúdo Invazores. |
| `/invazores/ficha/:id` | `invazores-ficha` | Autenticado | Ficha de Invazores. |
| `/invazores/live/:id` | `invazores-live` | Sem metadado de autenticação | Apresentação ao vivo de Invazores. |
| `/brutal` | `brutal` | Autenticado | Ficha/área de Brutal. |
| `/brutal-diretora` | `brutal-diretora` | Autenticado | Área da diretora de Brutal. |
| `/brutal-camera/:id` | `brutal-camera` | Sem metadado de autenticação | Visualização de câmera de Brutal. |
| `/oblivio` | `oblivio` | Autenticado | Ficha/área de Oblivio. |

### Apresentações de personagem e transmissões

| Caminho | Nome de rota observado | Acesso |
|---|---|---:|
| `/agente/stream/:id` | `character-stream` | Sem metadado de autenticação |
| `/agente/despertados-stream/:id/:type` | `character-despertados-stream` | Sem metadado de autenticação |
| `/agente/ghizzo-stream/:id` | `character-ghizzo-stream` | Sem metadado de autenticação |
| `/agente/agua-rica-stream/:id` | `character-agua-rica-stream` | Sem metadado de autenticação |
| `/agente/stream/pv/:id` | `character-stream-pv` | Sem metadado de autenticação |
| `/agente/stream/san/:id` | `character-stream-san` | Sem metadado de autenticação |
| `/agente/stream/pe/:id` | `character-stream-pe` | Sem metadado de autenticação |

### Conteúdo editorial

| Caminho | Nome de rota observado | Acesso | Finalidade indicada |
|---|---|---:|---|
| `/blog` | `blog-view` | Público | Índice de artigos. |
| `/blog/<slug>` | Nome da rota igual ao slug | Público | Há diversas rotas individuais de artigos declaradas no bundle. |
| `/:catchAll(.*)*` | `not-found` | Público | Página de rota inexistente. |

O roteador declara artigos individuais, não uma única rota curinga para o
conteúdo do blog. O produto substituto não precisa reproduzir o blog editorial.

## Navegação e autenticação

- O cabeçalho apresenta as áreas Agentes, Campanhas, Ameaças e Homebrew, além de
  um link externo de apoio.
- O estado autenticado oferece menu de perfil, notificações e desconexão.
- A variante móvel tem cabeçalho recolhível.
- O guard do roteador aguarda o estado de autenticação e direciona usuários sem
  sessão para `/login` nas rotas marcadas como protegidas.
- A aplicação inicializa/consulta documentos de usuário e dados no Firebase.
  Isso foi observado no cliente; não é uma API pública de exportação nem
  autorização para acessar dados de terceiros.

## Criação de agente

O componente de criação apresenta quatro etapas: **Atributos**, **Origem**,
**Classe** e **Toques Finais**.

Comportamentos observados no código cliente:

- Os cinco atributos da ficha começam em 1; a interface informa quatro pontos
  para distribuir, permite reduzir um atributo para 0 para obter mais um ponto
  e limita o valor inicial a 3.
- A lista de origens concede duas perícias treinadas e um poder de origem; as
  perícias concedidas são acrescentadas automaticamente.
- É necessário escolher uma origem e uma classe para finalizar.
- Há seleção e busca de opções por fonte, incluindo material chamado
  “Marcas Fragmentadas”.
- Os toques finais incluem nome do personagem, nome do jogador e campos de
  descrição para aspectos físicos, personalidade, histórico e objetivo.
- A criação monta campos derivados, incluindo valores iniciais de bloqueio e
  esquiva, antes de salvar o agente.
- O componente consulta um limite de agentes associado ao nível da conta.

O fluxo foi lido no componente público; não foi criada nem salva uma ficha
remota durante a exploração.

## Lista de agentes

O componente da lista consulta os agentes pertencentes ao usuário, ordena por
data, permite busca por nome quando a lista passa de seis elementos e apresenta
ações de abrir ficha, abrir em nova aba, compartilhar link, duplicar e remover.
A remoção exige digitar `REMOVER`; o aviso diz que é permanente. A duplicação
desvincula o novo agente de campanha. O limite de criação também varia segundo
o nível da conta.

## Ficha e cálculos observados

O código da ficha contém componentes para atributos, poderes, rituais, itens,
armas/ataques, rolagens de dados, imagens e automações. A inspeção do bundle
identificou estes campos e relações:

- Atributos abreviados: Agilidade, Força, Intelecto, Presença e Constituição.
- Progressão por NEX ou por nível, com opção de formato associada ao suplemento
  “Sobrevivendo ao Horror”.
- Pontos de Vida (PV), Sanidade (SAN), Pontos de Esforço (PE) e, em um modo
  alternativo, Pontos de Determinação (PD); valores atuais, máximos e marcas
  podem ser alterados.
- Defesa apresentada como `10 + Agilidade + defesa da proteção + bônus de
  defesa`.
- Deslocamento aparece em metros e em quadrados; o componente converte metros
  para quadrados dividindo por 1,5.
- Bloqueio e esquiva têm valores próprios e podem iniciar a partir de perícias
  relacionadas.
- Há campos para proteção, resistências e proficiências.

Esses pontos são evidência do código cliente atual, não confirmação de todas as
regras da edição do livro. Nenhuma lista completa de itens, poderes ou fórmulas foi copiada.

### Confirmação interativa da ficha de referência

Na ficha aberta no navegador, as abas acessíveis foram **Combate**,
**Habilidades**, **Rituais**, **Inventário** e **Descrição**. A inspeção ficou
restrita à leitura e à expansão de cartões existentes:

- **Combate:** há campo para rolar dados e ação para criar ataque; a ficha
  observada não tinha ataques cadastrados.
- **Habilidades:** há filtro, inclusão por lista, criação manual e cartões com
  expansão, edição e remoção. Os cartões mostram elemento e regras condicionais;
  os efeitos mecânicos relevantes foram modelados sem transcrever descrições.
- **Rituais:** há filtro, inclusão por lista, criação manual e DT própria da
  ficha. Os detalhes expandidos expõem círculo/elemento, execução, alcance,
  alvo, duração, resistência, dados de dano e aprimoramentos; certas opções
  oferecem rolagem própria. Isso orientou os campos estruturados e as variações
  de ritual no editor local.
- **Inventário:** aparecem prestígio, patente, limite de crédito, carga máxima
  e limites por categoria. O menu separa arma, munição, proteção, item geral e
  item amaldiçoado. Cartões podem exibir dano, crítico, alcance, tipo, munição,
  categoria e espaços; armas e proteções têm estado de equipamento.
- **Descrição:** oferece campos textuais para anotações, aparência,
  personalidade, histórico e objetivo.

Esses controles são observações de interface, não confirmação de que todas as
fichas usam exatamente as mesmas categorias. Nenhuma ação de adicionar, editar,
equipar, remover ou salvar foi usada na ficha remota.

## Campanhas, combate e painel do mestre

O componente da página de campanha mostra áreas para agentes, jogadores e,
para a pessoa responsável pela campanha, combates. O código visível inclui:

- Convite por link, com identificador próprio e ação para copiar para a área de
  transferência.
- Inclusão/remoção de agentes e jogadores; remover jogador desvincula os agentes
  dele daquela campanha.
- Edição de campanha, criação de combate, abertura do Escudo do Mestre e da
  Mesa Virtual.
- Controle de privacidade que pode ocultar agentes dos jogadores.
- O componente de combate permite nomear o encontro, pesquisar/filtrar ameaças,
  adicionar e remover ameaças e somar o VD total antes de salvar.
- As categorias de ameaça observadas incluem elementos temáticos, conteúdo
  caseiro e fontes de suplementos.
- O Escudo do Mestre importa componentes de situação dos agentes, rolagem de
  dados e macros, iniciativa, ameaças e abas. Os detalhes completos de cada
  interação ainda precisam ser validados.

## Interface e acessibilidade

O CSS público usa uma interface escura, roxo como cor primária (`#A347FF`),
contraste claro, cartões e botões compactos. O cabeçalho tem versão móvel e
regras responsivas. A aplicação oculta elementos como anúncios e rodapé em
algumas rotas especiais. A nova interface não precisa copiar recursos visuais,
mas deve preservar leitura rápida de recursos, edição segura e uso em celular.

## Lacunas e conclusão

- As duas fichas fornecidas não puderam ser examinadas renderizadas; a resposta
  recebida foi somente o shell SPA.
- Não foram testados salvamento, autenticação, permissão real, sincronização,
  funcionamento de dispositivos móveis ou Mesa Virtual em uma sessão ativa.
- O bundle revela dados e chamadas Firebase no cliente, mas não foi tentado
  contornar autenticação nem consultar coleções diretamente.
- Não foi localizado ou confirmado mecanismo oficial de exportação.
- Este inventário é das rotas declaradas na versão do bundle consultada; rotas
  ou recursos podem mudar.

Para a primeira versão própria, priorizar ficha, campanha, convite, compartilhamento
e backup/exportação. Tratar a Mesa Virtual, transmissão, conteúdo editorial e
conteúdos temáticos como módulos posteriores.
