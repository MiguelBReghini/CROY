import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

async function loadTypeScriptModule(path) {
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL(path, import.meta.url))],
    bundle: true,
    format: "esm",
    platform: "browser",
    write: false,
  });
  const code = outputFiles[0].text;
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}

const rules = await loadTypeScriptModule("../src/orderParanormal.ts");
const storage = await loadTypeScriptModule("../src/storage.ts");

test("mantém compatibilidade com fichas v2 sem os novos campos opcionais", () => {
  const character = rules.createBlankOrderCharacter("Agente legado");
  const backup = {
    format: "rpg-atlas-backup",
    version: 2,
    exportedAt: new Date().toISOString(),
    characters: [character],
    archivedCharacters: [],
  };

  delete character.originEffects;
  delete character.trackEffects;
  const restored = storage.parseCharacterBackup(JSON.stringify(backup));
  assert.equal(restored.version, 2);
  assert.equal(restored.characters[0].name, "Agente legado");
});

test("restaura um JSON exportado para uma única ficha", () => {
  const character = rules.createBlankOrderCharacter("Agente recuperável");
  const backup = storage.createCharacterBackup({
    version: 2,
    characters: [character],
    archivedCharacters: [],
  });

  const restored = storage.parseCharacterBackup(JSON.stringify(backup));

  assert.deepEqual(restored.characters, [character]);
  assert.deepEqual(restored.archivedCharacters, []);
});

test("reconhece um poder conhecido importado e aplica seu efeito sem texto de regra", () => {
  const character = rules.createBlankOrderCharacter();
  character.className = "Combatente";
  character.powers = [{
    id: "folego",
    name: "Fôlego de Nadador",
    category: "",
    cost: "",
    description: "",
    page: "",
  }];

  const enriched = rules.applyCatalogDefaults(character);
  assert.equal(enriched.powers[0].catalogId, "folego-de-nadador");
  assert.equal(rules.calculateResourceMaxima(enriched).health, 26);
});

test("combina efeitos de origem e trilha, ignorando efeitos inativos", () => {
  const character = rules.createBlankOrderCharacter();
  character.className = "Combatente";
  character.nex = 10;
  character.originEffects = [
    { id: "origem", target: "resourceMaximum:health", value: 3 },
  ];
  character.trackEffects = [
    { id: "trilha", target: "resourceMaximum:health", value: 2 },
  ];
  character.powers = [{
    id: "poder",
    name: "Poder",
    category: "",
    cost: "",
    description: "",
    page: "",
    effects: [
      { id: "inativo", target: "resourceMaximum:health", value: 10, active: false },
    ],
  }];

  assert.equal(rules.calculateResourceMaxima(character).health, 31);
});

test("bônus de dado de perícia entra no resultado sem alterar o bônus fixo", () => {
  const character = rules.createBlankOrderCharacter();
  character.skills.diplomacy.other = 2;
  character.powers = [{
    id: "perito",
    name: "Perito",
    category: "",
    cost: "",
    description: "",
    page: "",
    effects: [
      { id: "d6", target: "skillBonusDie:diplomacy", value: 6, active: true },
    ],
  }];

  const result = rules.rollSkillTest(character, "diplomacy");
  assert.equal(result.bonusDice.length, 1);
  assert.ok(result.bonusDice[0] >= 1 && result.bonusDice[0] <= 6);
  assert.equal(result.modifier, 2);
  assert.equal(result.total, result.kept + result.modifier + result.bonusDice[0]);
});

test("proteção só melhora a Defesa quando equipada", () => {
  const character = rules.createBlankOrderCharacter();
  character.items = [{
    id: "protecao",
    name: "Proteção",
    category: "Proteção",
    type: "protection",
    quantity: 1,
    spaces: 2,
    notes: "",
    defenseBonus: 5,
    equipped: false,
  }];

  assert.equal(rules.calculateDefense(character), 11);
  character.items[0].equipped = true;
  assert.equal(rules.calculateDefense(character), 16);
});

test("reconhece itens do catálogo importados sem sobrescrever dados editados", () => {
  const character = rules.createBlankOrderCharacter();
  character.items = [{
    id: "luvas",
    name: "Luvas de Hermes",
    category: "Item amaldiçoado",
    quantity: 1,
    spaces: 0,
    notes: "anotação da mesa",
    equipped: true,
  }];

  const enriched = rules.applyCatalogDefaults(character);
  assert.equal(enriched.items[0].notes, "anotação da mesa");
  assert.equal(rules.calculateEffectiveAttribute(enriched, "agi"), 2);
  assert.equal(rules.calculateSkillBonus(enriched, "reflexes"), 2);
});

test("bônus de Intelecto em dano exige ataque vinculado a arma de balas longas", () => {
  const character = rules.createBlankOrderCharacter();
  character.attributes.int = 2;
  character.items = [{
    id: "fuzil",
    name: "Fuzil",
    category: "Arma de fogo",
    type: "weapon",
    quantity: 1,
    spaces: 2,
    notes: "",
    ammunition: "Balas longas",
    equipped: true,
  }];
  character.powers = [{
    id: "mira",
    name: "Mira de Elite",
    category: "",
    cost: "",
    description: "",
    page: "",
    effects: [
      { id: "intelecto", target: "damagePerAttribute:int", value: 1 },
    ],
  }];

  assert.equal(
    rules.calculateAttackDamageModifier(character, { id: "ataque", itemId: "fuzil" }),
    2,
  );
  assert.equal(
    rules.calculateAttackDamageModifier(character, { id: "ataque-sem-item" }),
    0,
  );
});

test("modificador externo de dano soma à expressão sem perder os dados", () => {
  const result = rules.rollDamageExpression("1d4+2", 3);
  assert.equal(result.modifier, 5);
  assert.equal(result.total, result.dice[0] + 5);
});
