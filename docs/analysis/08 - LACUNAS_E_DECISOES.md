# Lacunas e decisões pendentes

## Acesso ao C.R.I.S.

- O HTML retornado é somente o shell da aplicação Vue; as duas fichas
  fornecidas não puderam ser lidas/renderizadas nesta análise.
- A tabela de rotas veio do bundle público. Fluxos autenticados e todas as
  respostas visuais/estados de erro não foram testados em uma sessão de usuário.
- Há chamadas Firebase no cliente, mas não foi confirmada API pública de
  exportação. Não foram consultados documentos/coleções nem contornados controles.
- Não se sabe se há uma exportação oficial, formato de backup ou política de
  migração que possa ser usada.

## Livros, edições e conteúdo

- O PDF principal de Ordem v1.3 está criptografado para os leitores locais
  disponíveis. Não foi desbloqueado e suas regras não foram validadas neste
  trabalho.
- Há PDFs adicionais de Ordem (incluindo *Sobrevivendo ao Horror* e *Vendeta
  Oculta*); o segundo é material de campanha, não substitui o livro-base.
- O manual de CAIN está em inglês; a terminologia PT-BR precisa de revisão.
- A ficha de CoC tem versões 1920, 1890 e presente; é preciso fixar as variantes
  que o grupo realmente usa.
- A edição exata/errata dos materiais de D&D e permissões para incorporar
  conteúdos ao aplicativo precisam ser confirmadas.
- Não foram extraídos catálogos completos nem fórmulas integrais. Valores
  mecânicos devem ter referência de sistema, edição e página antes de codificação.
- Definir se conteúdos oficiais serão inseridos, apenas referenciados ou
  fornecidos pelo usuário. Não publicar texto/catálogos extensos sem autorização.

## Produto e arquitetura

- Confirmar se a primeira versão deve suportar apenas o grupo privado ou abrir
  cadastro público.
- Confirmar provedor de autenticação, política de e-mail/identidade e
  recuperação de conta.
- A preferência declarada é Next.js/Tailwind, mas o scaffold atual é Vite/React/
  TypeScript/CSS. Decidir quando migrar; não há necessidade técnica de fazê-lo
  durante a fase de análise.
- Confirmar o modelo de acesso de personagens: privados, compartilhados por
  link, ou visíveis apenas dentro de campanhas.
- Definir política para personagens sem campanha, personagens vinculados a
  várias campanhas, proprietários e transferência entre usuários.
- Definir armazenamento de imagens, tamanho máximo, retenção e custos.
- Confirmar plano Vercel/Atlas, limites e orçamento; não assumir que plano
  gratuito sustenta sincronização, arquivos e carga de uso indefinidos.
- Definir escopo de sincronização offline e tratamento de edições concorrentes.
- PWA é prioridade posterior; Capacitor e Tauri permanecem avaliações futuras.

## Importação e operação

- Solicitar exportação ou amostra JSON de uma ficha própria, se disponível.
- Obter consentimento dos jogadores antes de transferir fichas que contenham
  dados pessoais ou informações de campanha.
- Definir arquivo de backup comum, compatibilidade entre versões e procedimento
  de restauração.
- Definir retenção de histórico, rolagens, convites e exclusões.
- Validar em navegadores/dispositivos reais, pois nenhum fluxo autenticado do
  C.R.I.S. pôde ser testado pela navegação disponível nesta análise.

## Decisões já recomendadas

1. Priorizar recuperação/backup de personagens antes de construir catálogo amplo.
2. Modelar sistemas como módulos versionados, não como campos universais.
3. Manter importação sem perda: valores desconhecidos ficam visíveis para revisão.
4. Não prometer importação automática por URL sem formato autorizado e
   verificável.
5. Implementar regras em funções testáveis fora dos componentes de interface.
6. Manter a primeira entrega web responsiva; avaliar wrappers nativos depois.
