# Importação de fichas do C.R.I.S.

## Comportamento implementado

O formulário aceita somente links HTTPS no domínio
`crisordemparanormal.com`, no caminho `/agente/{id}`. Ao solicitar a
recuperação, o aplicativo faz uma tentativa de leitura pelo navegador com
credenciais que o próprio navegador permita enviar. A resposta é limitada a
5 MB e a requisição tem tempo máximo.

O importador procura uma resposta JSON ou dados JSON embutidos na página e
mapeia apenas campos reconhecidos para uma ficha temporária. O usuário revisa e
salva a ficha no editor; a importação não salva dados automaticamente. Links
inválidos, falhas HTTP, bloqueios do navegador e respostas sem campos de agente
geram mensagens explícitas.

## Limite técnico confirmado

Estar autenticado no C.R.I.S. não concede automaticamente ao RPG Atlas acesso
à sessão. O navegador aplica a política de mesma origem e o C.R.I.S. pode
bloquear a leitura por CORS. Além disso, autenticação Firebase armazenada na
origem do C.R.I.S. não fica disponível para leitura por outra aplicação.
Quando a rota entrega apenas o shell da aplicação ou dados não expostos em
JSON, a URL sozinha não basta para reconstruir a ficha.

O vídeo mostra a navegação autenticada e os campos de uma ficha, mas não
confirma uma API pública de exportação nem fornece um formato de dados
integrável. Por isso, o aplicativo não tenta consultar coleções privadas,
executar código na página do C.R.I.S., contornar autenticação ou ler valores de
tokens. A opção **Abrir ficha no C.R.I.S. em outra aba** permite conferir a
origem e preencher os dados manualmente se a tentativa de recuperação for
bloqueada.

## Mapeamento reconhecido

O parser aceita nomes comuns em português e inglês para nome do agente,
jogador, origem, classe, trilha, patente, NEX, atributos e recursos quando esses
campos estão disponíveis em uma resposta estruturada. Campos desconhecidos não
são apresentados como importados. O editor destaca que os dados reconhecidos
precisam ser revisados antes do salvamento.

### Ponte local por cópia visível

Como alternativa à leitura direta da URL, o aplicativo aceita o JSON produzido
pelo complemento opcional em `extension/cris-bridge`. Depois de carregar o
complemento manualmente, abra a ficha no C.R.I.S., acione **Copiar ficha
visível** e cole o JSON na seção **Importar pela ponte local do C.R.I.S.**.
O complemento só captura campos e texto visíveis da ficha aberta após ação do
usuário; não lê cookies, tokens, armazenamento interno nem faz requisições ao
site. O JSON é analisado localmente e não salva a ficha sem revisão.

São mapeados nome, jogador, origem, classe, trilha, patente, NEX, atributos,
recursos no formato atual/máximo, DT de rituais e perícias quando os rótulos e
valores são identificáveis. Outros dados capturados, como tabelas, ataques,
inventário, poderes e detalhes de rituais, ainda não são convertidos para o
modelo da ficha e devem ser conferidos/preenchidos manualmente. Os campos
reconhecidos em perícias dependem de a página expor rótulos que indiquem treino,
outros bônus ou atributo. Não há garantia de que todos os campos estejam
visíveis em uma única tela.

## Próxima etapa para importação integral

Para prometer recuperação automática completa, é necessário validar um
formato JSON real exportado pelo C.R.I.S. ou obter documentação/integração
autorizada que funcione com a sessão do usuário. Com esse formato, o parser
poderá mapear perícias, recursos, ataques, habilidades, rituais e inventário,
preservar campos desconhecidos e mostrar conflitos sem sobrescrever dados
silenciosamente.

## Cópias de segurança do RPG Atlas

O aplicativo exporta fichas locais como JSON versionado e restaura cópias
mesclando registros por identificador. Registros da versão multissistema
anterior que não sejam de Ordem Paranormal ficam arquivados e permanecem dentro
da cópia de segurança, mas não aparecem na biblioteca atual.
