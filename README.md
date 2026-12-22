# Fichas de Ordem Paranormal

Aplicação web em React, TypeScript e Vite para criar e organizar fichas de
agentes de Ordem Paranormal. A interface concentra-se neste sistema; registros
de outros sistemas criados na versão anterior são preservados em cópias de
segurança, mas não aparecem na biblioteca atual.

## Executar localmente

```sh
npm install
npx vercel dev
```

O arquivo `.env.local` já está preparado e é ignorado pelo Git. Substitua
`HOST_DO_CLUSTER` em `MONGODB_URI` pelo hostname exibido em **Atlas → Connect →
Drivers**. Um `SESSION_SECRET` local aleatório já foi gerado. Se trocar a senha
do usuário do banco, atualize também a senha na URI. Não compartilhe credenciais
em mensagens nem as publique no repositório. Para gerar um segredo para a
Vercel com Node.js:

```sh
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Use um segredo diferente em produção. `npm run dev` inicia somente o Vite e não
serve as funções de API; use `npx vercel dev` para testar login e persistência
localmente. Use Node.js 22, conforme definido em `package.json`.

Execute `npm run build` para verificar os tipos e gerar uma versão de produção
na pasta `dist`. Execute `npm test` para rodar os testes das regras mecânicas.

## Fichas e cópias de segurança

Crie uma conta ou entre para salvar e carregar as fichas no MongoDB. Cada conta
tem um documento de armazenamento próprio; sessões usam cookie `HttpOnly` e as
senhas são protegidas com `scrypt`, nunca guardadas em texto puro. Use
**Exportar cópia** para baixar um JSON de todas as fichas ou **Exportar JSON**
no cartão de um agente para salvar somente aquela ficha. Use **Restaurar cópia
JSON** para recuperar os arquivos; a importação mescla fichas sem substituir as
que já existem. O conteúdo existente no `localStorage` não é importado
automaticamente. Depois de entrar, use **Importar deste
navegador** para mesclar explicitamente as fichas locais com as da conta; as
fichas com identificadores já existentes não são sobrescritas.

### Publicar na Vercel com MongoDB Atlas

1. **Prepare o MongoDB Atlas.**
   - Crie um projeto, um cluster e um usuário de banco com permissão `readWrite`
     somente no banco desta aplicação.
   - Copie a connection string em **Connect → Drivers**. Substitua os valores
     de usuário e senha pelos do usuário de banco.
   - Em **Network Access**, autorize a saída de rede usada pelo seu projeto
     Vercel. Prefira IPs estáticos ou conexão privada quando disponíveis no seu
     plano. `0.0.0.0/0` permite conexões de qualquer endereço e só deve ser
     usado conscientemente, com credenciais fortes e privilégios mínimos.
2. **Publique o código.** Envie o projeto para um repositório Git e, no painel
   da Vercel, selecione **Add New → Project** e importe esse repositório. Use a
   raiz do projeto como **Root Directory**. A configuração existente em
   `vercel.json` define Vite, `npm run build`, `dist` e o fallback de rotas.
3. **Configure as variáveis na Vercel.** Em **Project → Settings → Environment
   Variables**, adicione-as para os ambientes que vai usar (Production,
   Preview e/ou Development):
   - `MONGODB_URI`: connection string do Atlas.
   - `MONGODB_DB`: nome do banco, por exemplo `rpg_atlas`.
   - `SESSION_SECRET`: segredo aleatório de pelo menos 32 bytes. Gere um com o
     comando Node.js acima; não use uma senha de conta ou a URI do banco.
   - `REGISTRATION_INVITE_CODE`: opcional. Se definido, o cadastro exige esse
     código; configure também o valor correspondente ao permitir cadastros.
4. **Faça o deploy.** Salve as variáveis e faça deploy (ou redeploy) para que
   elas sejam carregadas pelas funções. O projeto fixa Node.js 22 em
   `package.json`; a Vercel compila o front-end e publica as funções de `api/`.
5. **Verifique.** Abra o endereço publicado, crie uma conta e salve uma ficha.
   Atualize a página e confirme que ela continua na biblioteca. Sem
   `MONGODB_URI`, `MONGODB_DB` e `SESSION_SECRET`, autenticação e persistência
   não ficam operacionais.

Para testar a configuração local no Windows, abra o PowerShell na pasta do
projeto, preencha `.env.local` e execute:

```powershell
npm.cmd install
npx.cmd vercel dev
```

`npm.cmd run dev` inicia somente o Vite; ele não disponibiliza as rotas de API
de autenticação e armazenamento. Nunca publique `.env.local`, inclua segredos
no repositório ou compartilhe `MONGODB_URI`, `SESSION_SECRET` e o código de
convite. `.env.local` e os demais arquivos `.env.*` estão ignorados pelo Git;
na Vercel, cadastre os valores pelo painel de Environment Variables.

O formulário cobre identificação, progressão, atributos, perícias, recursos,
combate, ataques, habilidades, rituais, inventário e história do agente.
Testes de perícia rolam um d20 por ponto do atributo escolhido e somam
treinamento e outros bônus; com atributo 0, rolam dois d20 e usam o menor.
Defesa, deslocamento em quadrados, máximos de PV/SAN/PE por classe e NEX, e
limite de PE por turno são calculados automaticamente. Ajustes adicionais de
recursos, atributos, perícias, defesa, deslocamento e dano podem ser registrados
como efeitos estruturados em origem, trilha, poderes, rituais ou itens. Efeitos
condicionais podem ser ativados e desativados; itens só aplicam efeitos quando
equipados. Na criação inicial, a ficha mostra os máximos previstos para cada
classe, inicia os recursos no máximo calculado e acompanha o orçamento dos
atributos. Capacidade de carga, sobrecarga, penalidade em Defesa/perícias
afetadas e redução de deslocamento também são calculadas. O catálogo inicial
inclui itens, poderes e um ritual de referência; não é uma lista exaustiva.
Armas do inventário podem gerar ataques vinculados, e ataques e rituais podem
rolar suas expressões de dano. A DT para resistir a rituais segue 10 + nível de
exposição + Presença, com possibilidade de definir um valor manual.
Patentes também exibem os limites por categoria de item e o limite de crédito
previstos no livro; o inventário sinaliza quando a quantidade cadastrada os
ultrapassa.

## Recuperação pelo C.R.I.S.

Informe uma URL `/agente/{id}` para o aplicativo tentar recuperar campos
estruturados que o C.R.I.S. disponibilize ao navegador. A ficha só é aberta no
editor como prévia: revise os valores antes de salvar.

Uma sessão autenticada no site não garante acesso entre domínios. O navegador
pode bloquear a leitura por CORS, e a página pode entregar apenas o shell da
aplicação ou dados que não são exportáveis pela URL. Nesses casos, o erro é
apresentado e nenhum agente é salvo; a URL ainda pode ser aberta em outra aba
para preenchimento manual. O aplicativo não contorna autenticação nem lê
tokens do site.

Como alternativa, o complemento local opcional em `extension/cris-bridge`
copia campos e texto visíveis da ficha aberta após um clique do usuário. Cole
o JSON na seção **Importar pela ponte local do C.R.I.S.** para abrir uma
prévia; reconhece dados identificáveis de agente, atributos, recursos e
perícias e DT de rituais. Ataques, equipamentos, poderes e detalhes de rituais
capturados ainda precisam ser revisados e preenchidos manualmente. A captura
não acessa cookies, tokens ou armazenamento do site, e a ficha nunca é salva
sem revisão. Consulte as instruções do complemento antes de carregá-lo
manualmente no Brave/Chrome.

## Materiais e documentação

O PDF e o vídeo fornecidos são referências locais e não são incorporados ao
build nem ao aplicativo. A estrutura analisada da ficha e as limitações da
importação estão documentadas em [`docs/analysis/`](./docs/analysis/):

- [Análise do C.R.I.S.](./docs/analysis/01%20-%20ANALISE_CRIS.md)
- [Análise dos sistemas e campos de ficha](./docs/analysis/02%20-%20ANALISE_SISTEMAS_RPG.md)
- [Arquitetura de software](./docs/analysis/03%20-%20ARQUITETURA_SOFTWARE.md)
- [Modelagem MongoDB](./docs/analysis/04%20-%20MODELAGEM_MONGODB.md)
- [Sistema de módulos de RPG](./docs/analysis/05%20-%20SISTEMA_DE_MODULOS_RPG.md)
- [Importação do C.R.I.S.](./docs/analysis/06%20-%20IMPORTACAO_CRIS.md)
- [Plano de desenvolvimento](./docs/analysis/07%20-%20PLANO_DE_DESENVOLVIMENTO.md)
- [Lacunas e decisões](./docs/analysis/08%20-%20LACUNAS_E_DECISOES.md)
