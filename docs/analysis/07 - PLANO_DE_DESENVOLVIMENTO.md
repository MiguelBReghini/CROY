# Plano de desenvolvimento

## Fase 0 — Especificação e decisões

- Revisar esta pasta de análise com o grupo.
- Confirmar sistemas/edições prioritários, licenças de conteúdo e política de
  compartilhamento.
- Obter documentação legível para Ordem Paranormal v1.3 e amostras de exportação
  que cada jogador possa fornecer.
- Definir se a primeira entrega é local/offline ou já requer contas e nuvem.

**Conclusão:** decisões registradas e lacunas bloqueadoras resolvidas ou aceitas.

## Fase 1 — Núcleo e domínio

- Definir tipos versionados de usuário, personagem, campanha e inventário.
- Criar persistência remota/local por interface de repositório, com validação.
- Implementar autenticação, propriedade e permissões antes do compartilhamento.
- Criar fluxo de backup/restauração JSON e testes de integridade.

**Conclusão:** criar, ler, editar, duplicar, excluir e restaurar registros sem
perda silenciosa.

## Fase 2 — Módulo piloto

- Escolher um sistema para validar o contrato (sugestão: Ordem apenas quando o
  livro-base puder ser conferido; alternativa: D&D 5e ou CoC 7e com ficha em
  branco disponível).
- Implementar esquema, criação, validações e cálculo fora da interface.
- Construir ficha responsiva e testes de regras com casos de borda.

**Conclusão:** criação, edição, recálculo e exportação validados para a edição
exata.

## Fase 3 — Conteúdo e demais sistemas

- Adicionar módulos de D&D 5e, CoC 7e, CAIN e Assimilação em entregas separadas.
- Incorporar conteúdo apenas com fonte, edição, referência e autorização
  documentadas.
- Implementar suplementos como pacotes compatíveis e ativáveis.

**Conclusão:** um módulo não altera nem corrompe personagens de outro sistema.

## Fase 4 — Importação e compartilhamento

- Implementar pipeline por formato e prévia de campos mapeados/desconhecidos.
- Começar com arquivo/dados fornecidos pelo usuário; habilitar URL automática
  somente se houver formato permitido e verificável.
- Adicionar campanhas, convites expirados/revogáveis, compartilhamento e
  histórico de alterações.

**Conclusão:** importação reproduzível, auditável e sem perda de campos.

## Fase 5 — Ferramentas de sessão e dispositivos

- Implementar rolagens específicas por módulo e histórico.
- Adicionar iniciativa/combate/painel do mestre como recursos de campanha.
- Finalizar responsividade, acessibilidade e PWA/offline.
- Avaliar Capacitor/Tauri somente após estabilizar a web.

**Conclusão:** fluxo de sessão utilizável em celular e desktop, com sincronização
e conflitos testados.

## Fase 6 — Implantação e manutenção

- Automatizar testes, build, análise de dependências e migrações.
- Configurar Vercel/Atlas, métricas, alertas, backups e restauração.
- Publicar política de privacidade, retenção e exportação/exclusão.
- Executar teste de carga compatível com o grupo e plano contratado.

## Estratégia de testes

- Unitários para validações, fórmulas, progressão, rolagens e migrações.
- Testes de contrato por módulo e edição.
- Integração para autenticação, autorização, convites, armazenamento e
  importação/exportação.
- Ponta a ponta para criar ficha, salvar, recarregar, compartilhar e usar em
  celular.
- Fixtures fictícias ou explicitamente autorizadas; não usar fichas pessoais
  em logs/testes públicos.
