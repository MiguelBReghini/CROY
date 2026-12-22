# Sistema de módulos de RPG

## Objetivo

O núcleo gerencia usuários, personagens, campanhas, permissões e persistência.
Um módulo confiável de RPG define o que é uma personagem daquele sistema e como
validar, derivar e apresentar seus dados. Um suplemento acrescenta conteúdo
compatível sem alterar o esquema de outros sistemas.

## Contrato de módulo

Um módulo deve declarar:

- `systemId`, edição e versão semântica do módulo.
- Versão do esquema de personagem e funções de migração.
- Esquemas/validadores de personagem e inventário.
- Campos e seções da ficha.
- Regras de criação e progressão.
- Funções puras de cálculo e resolução de rolagens.
- Fontes e versões de conteúdo usadas.
- Dependências e suplementos incompatíveis.

Exemplo conceitual, não código de produção:

```ts
interface ModuloRpg<TDados, TRolagem> {
  identificador: string;
  edicao: string;
  versao: string;
  validar(dados: TDados): ResultadoValidacao;
  derivar(dados: TDados, contexto: ContextoDeJogo): DadosDerivados;
  rolar(
    dados: TDados,
    pedido: TRolagem,
    aleatorio: FonteAleatoria,
  ): ResultadoRolagem;
  migrar?(dados: unknown, deVersao: number): ResultadoMigracao<TDados>;
}
```

Os tipos concretos variam por módulo. A interface compartilhada recebe apenas
contratos comuns e não assume que todos os sistemas usam atributos, perícias,
níveis ou dados iguais.

## Separação recomendada

```text
src/
  core/
    characters/
    campaigns/
    permissions/
    inventory/
    dice/
    imports/
  systems/
    ordem-paranormal/
      manifest
      schema
      creation
      rules
      content
      migrations
      tests
    call-of-cthulhu-7e/
    dnd-5e-2014/
    cain/
    assimilacao-1.1/
  app/
    web-pages/
    components/
  infrastructure/
    database/
    auth/
    storage/
```

## Suplementos

Cada suplemento declara sistema/edições compatíveis, identificador e versão,
conteúdo adicionado, dependências e conflitos. O jogador ou mestre pode ativá-lo
por campanha ou personagem. Guardar a seleção e versões nos documentos; se um
suplemento for desativado, manter os dados existentes e avisar que certas
opções ficaram indisponíveis, em vez de apagá-las.

Suplementos não devem substituir a regra-base silenciosamente. O módulo deve
registrar a precedência quando houver conflito, pedir uma escolha explícita ou
marcar a regra como pendente de interpretação.

## Regras e rolagens

- Cálculos devem ser funções puras com entradas explícitas.
- Injetar uma fonte de aleatoriedade nas rolagens; usar semente controlável nos
  testes, quando possível.
- Registrar a versão das regras e os modificadores usados em um resultado.
- Separar resultado mecânico de apresentação textual.
- Não codificar fórmula em componente visual nem deduzir regra de um rótulo.

## Validação, migração e segurança

- Validar em criação, importação, edição e leitura no servidor.
- Rejeitar dados inválidos com mensagens de campo; preservar entradas
  desconhecidas em uma extensão/revisão pendente.
- Migrações devem ser incrementais, testadas e reversíveis por cópia de
  segurança.
- Carregar apenas módulos incluídos e revisados pelo projeto. Não executar
  plugins arbitrários enviados como JavaScript por usuários.
- Manter testes de esquema, cálculo, criação, progressão, rolagem e migração
  junto ao módulo correspondente.
