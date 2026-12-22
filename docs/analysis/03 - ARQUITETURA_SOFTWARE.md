# Arquitetura de software recomendada

## Decisões e estado atual

O scaffold existente utiliza React, TypeScript, Vite, CSS e `localStorage`.
Ele é um protótipo local e ainda não possui autenticação, API ou sincronização.
O pedido do projeto indica preferência futura por React, Next.js, TypeScript,
TailwindCSS, Node.js, MongoDB Atlas/Mongoose e Vercel.

Recomendação: manter o protótipo enquanto a especificação é validada. Adotar
Next.js no início da fase de backend, quando rotas de servidor, autenticação e
integração segura com MongoDB forem necessárias. Essa migração é uma decisão
planejada, não uma substituição feita sem necessidade.

## Camadas

1. **Interface web responsiva** — páginas, formulários, navegação e componentes
   de ficha; sem fórmulas de RPG embutidas em JSX.
2. **Aplicação/casos de uso** — criar, alterar, duplicar, compartilhar,
   importar, exportar e vincular personagens a campanhas.
3. **Domínio compartilhado** — usuários, permissões, campanhas, personagens,
   inventário, eventos e contratos comuns.
4. **Módulos de sistemas** — esquemas, validações, cálculos, rolagens,
   progressão, conteúdo e migrações específicos de cada RPG.
5. **Serviços de infraestrutura** — persistência, autenticação, armazenamento
   de imagens, sincronização, notificações e logs.

O domínio e os módulos devem ser importáveis sem React para permitir testes
unitários rápidos.

## Frontend e servidor

- React + TypeScript para interface e domínio.
- Next.js para páginas web e handlers de servidor quando a aplicação passar a
  usar sessão autenticada e banco remoto.
- TailwindCSS é compatível com a preferência declarada; manter tokens de tema
  sem acoplar as regras a classes CSS.
- Validar entradas no cliente para usabilidade e novamente no servidor para
  segurança e consistência.
- Não enviar segredos de MongoDB, chaves administrativas ou tokens privados ao
  bundle do navegador.

## Persistência e sincronização

MongoDB Atlas com Mongoose é adequado para documentos de personagem que variam
por sistema, desde que haja validação por versão/módulo e índices definidos.
O núcleo usa campos estáveis; cada módulo armazena seu `data` próprio e pode
preservar extensões não reconhecidas.

Recomenda-se persistência remota como fonte principal após autenticação. Um modo
local/offline pode manter alterações pendentes e sincronizá-las depois, usando
versão/revisão para detectar conflitos. Não sobrescrever silenciosamente uma
edição concorrente.

## Segurança e permissões

- Autenticação por provedor escolhido pelo grupo, com sessão segura em cookie
  HTTP-only no servidor.
- Autorização por propriedade e participação explícita em campanha; ocultar um
  botão não substitui verificação no servidor.
- Convites com token aleatório, armazenado como hash, escopo, expiração e
  possibilidade de revogação.
- Compartilhamento de ficha com níveis explícitos (privado, campanha, link
  público) e opção de revogar.
- Limitar frequência de rolagens/importações; registrar alterações relevantes.
- Evitar dados pessoais desnecessários e permitir exportação/exclusão da conta.

## Hospedagem e limites operacionais

- Vercel pode hospedar a aplicação Next.js; funções serverless têm limites de
  duração, memória, tamanho de resposta e concorrência que dependem do plano e
  devem ser conferidos no momento da implantação.
- MongoDB Atlas administra o banco, mas limites de armazenamento, conexões,
  backup, tráfego e disponibilidade variam por plano. Medir carga e configurar
  limites do pool; não criar uma conexão nova para cada requisição.
- Usar ambientes separados de desenvolvimento, teste e produção, variáveis de
  ambiente e backups automatizados.
- Registrar latência, falhas de persistência e consumo de conexões desde o
  primeiro ambiente publicado.

## Dispositivos, PWA e aplicações nativas

1. Priorizar a aplicação web responsiva e acessível por teclado e toque.
2. Adicionar PWA após definir armazenamento offline, atualizações e política de
   sincronização.
3. Avaliar Capacitor para distribuir a mesma experiência web em Android/iOS.
4. Avaliar Tauri para desktop somente se houver necessidade de instalação,
   integração local ou recursos nativos não atendidos pela PWA.

Não manter implementações de regras separadas por plataforma. Compartilhar
domínio, módulos de RPG e contratos de dados; as interfaces podem adaptar
layout e recursos nativos.
