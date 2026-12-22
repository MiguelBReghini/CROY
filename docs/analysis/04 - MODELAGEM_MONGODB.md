# Modelagem inicial para MongoDB

## Princípios

- Versionar documentos e módulos de regras.
- Não forçar campos específicos de um RPG no documento universal.
- Guardar dados comuns em campos estáveis e dados específicos em `data`.
- Preservar campos importados desconhecidos em `extensions`/`unmapped`.
- Não embutir o catálogo completo de todos os livros em cada personagem.
- Validar no servidor com o módulo e a versão que interpretam o documento.

## Coleções

### `users`

```text
_id
email
displayName
avatarUrl?
createdAt
updatedAt
preferences
```

Índice único em `email` normalizado, quando o provedor de autenticação permitir.
Não armazenar senha em texto simples; preferir provedor de identidade.

### `characters`

```text
_id
ownerId                 ObjectId -> users
name
system: { id, edition, moduleIds[] }
schemaVersion
data                    objeto específico do módulo
extensions: { customFields?, unmapped? }
inventory[]             instâncias do inventário do personagem
campaignIds[]           referências leves para campanhas
access: { visibility, collaboratorIds[] }
sourceImport?: {
  provider, sourceUrl, externalId, importedAt, originalData?, unmappedFields[]
}
revision
createdAt
updatedAt
```

`data` pode usar `Schema.Types.Mixed` na persistência, mas a aplicação deve
validá-lo por `system.id`, edição e `schemaVersion`. Manter qualquer dado bruto
de importação apenas se necessário, acessível ao proprietário e sujeito à
política de privacidade.

### `campaigns`

```text
_id
ownerId
name
system: { id, edition, moduleIds[] }
description?
members[]: { userId, role, joinedAt }
characterIds[]
invite: { tokenHash, expiresAt?, revokedAt? }
settings
revision
createdAt
updatedAt
```

Se campanhas crescerem muito, separar participantes em `campaignMembers` para
consultas e autorização mais simples.

### `systems`

Metadados e versões publicadas: identificador estável, nome, edição, versão do
módulo, versão do esquema, idioma, compatibilidade e estado de manutenção. As
funções executáveis dos módulos permanecem no código confiável, não em
documentos MongoDB baixados do usuário.

### `contentEntries`

Compêndios controlados por sistema/edição/módulo: categoria, identificador,
campos mecânicos estruturados, requisitos, versão e referências de origem.
Guardar somente conteúdo autorizado; permitir entradas pessoais/caseiras
separadas das entradas do compêndio.

### `changeEvents` (fase posterior)

Histórico de alterações: ator, personagem/campanha, operação, revisão anterior
e nova, data. Evitar guardar cópias extensas de dados sensíveis sem necessidade.

### `diceRolls` (opcional)

Histórico de rolagens de campanha, com autor, expressão, resultado, visibilidade
e data. Criar índice TTL se as rolagens tiverem prazo de retenção configurado.

## Índices iniciais

- `characters`: `{ ownerId: 1, updatedAt: -1 }`.
- `characters`: `{ "system.id": 1, ownerId: 1 }`.
- `campaigns`: `{ ownerId: 1, updatedAt: -1 }`.
- `campaigns`: `{ "members.userId": 1 }` se participantes permanecerem embutidos.
- `contentEntries`: `{ systemId: 1, edition: 1, moduleId: 1, category: 1 }`.
- `changeEvents`: `{ entityId: 1, createdAt: -1 }`.
- `diceRolls`: `{ campaignId: 1, createdAt: -1 }`.
- `users`: índice único de identidade normalizada.

Aplicar índices conforme consultas reais; confirmar custo e cardinalidade em
dados de teste antes da produção.

## Referências e consistência

`ownerId`, participantes e campanhas são referências entre coleções. O documento
de personagem mantém `system.id`, edição e versões para continuar interpretável
mesmo que a configuração ativa mude. Armas e itens podem referenciar
`contentEntries`, mas a instância do inventário deve registrar seus próprios
valores alterados e a versão de origem.

## Migrações e backup

- Cada módulo fornece migração explícita `n -> n+1`.
- Migração deve ser idempotente, testada com cópias e preservar dados originais.
- Marcar documentos não migráveis para revisão; não substituir por valores
  padrão em silêncio.
- Exportação individual e de campanha em JSON versionado.
- Backups do Atlas e testes periódicos de restauração.
- Nunca tratar exportação local do protótipo como backup remoto automático.
