# Ponte local do C.R.I.S.

Complemento opcional para Brave/Chrome. Ele só lê a ficha `/agente/{id}`
visível na aba ativa depois do clique em **Copiar ficha visível**. Não acessa
cookies, senhas, tokens, `localStorage`, bancos internos do site ou endpoints
de rede. O resultado é copiado para a área de transferência do próprio usuário;
não é transmitido a nenhum servidor.

## Carregar manualmente

1. Abra `brave://extensions` (ou `chrome://extensions`).
2. Ative o **Modo do desenvolvedor**.
3. Use **Carregar sem compactação** e selecione esta pasta.
4. Abra a ficha do C.R.I.S., clique no ícone do complemento e copie os dados.
5. Cole o JSON na área de importação do RPG Atlas e revise a prévia.

O complemento ainda não foi instalado. A importação só pode mapear campos
identificados no conteúdo visível; dados em outras abas do C.R.I.S. precisam
ser exportados separadamente quando o aplicativo solicitar.
