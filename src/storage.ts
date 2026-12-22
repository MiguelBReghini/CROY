import { createBlankOrderCharacter } from "./orderParanormal.js";
import type {
  CharacterBackup,
  CharacterSource,
  CharacterStore,
  LegacyCharacterRecord,
  OrderCharacter,
} from "./types";

const STORAGE_KEY = "rpg-atlas.ordem-paranormal.v2";
const LEGACY_STORAGE_KEY = "rpg-atlas.characters.v1";
const MAX_BACKUP_SIZE = 10 * 1024 * 1024;
const ATTRIBUTE_KEYS = ["agi", "for", "int", "pre", "vig"];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return isObject(value) && Object.values(value).every((field) => typeof field === "string");
}

function isCharacterSource(value: unknown): value is CharacterSource {
  if (!isObject(value)) {
    return false;
  }

  if (
    value.provider !== "cris" ||
    typeof value.url !== "string" ||
    typeof value.characterId !== "string"
  ) {
    return false;
  }

  try {
    const url = new URL(value.url);
    const match = url.pathname.match(/^\/agente\/([^/]+)\/?$/);
    return (
      url.protocol === "https:" &&
      url.hostname === "crisordemparanormal.com" &&
      match !== null &&
      decodeURIComponent(match[1]) === value.characterId
    );
  } catch {
    return false;
  }
}

function isLegacyCharacter(value: unknown): value is LegacyCharacterRecord {
  if (!isObject(value)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.systemId === "string" &&
    isStringRecord(value.fieldValues) &&
    typeof value.notes === "string" &&
    Array.isArray(value.supplementIds) &&
    value.supplementIds.every((id) => typeof id === "string") &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string" &&
    (value.source === undefined || isCharacterSource(value.source))
  );
}

function isResource(value: unknown): boolean {
  return (
    isObject(value) &&
    typeof value.current === "number" &&
    Number.isFinite(value.current) &&
    typeof value.maximum === "number" &&
    Number.isFinite(value.maximum)
  );
}

function isResourceAdjustments(value: unknown): boolean {
  return (
    isObject(value) &&
    ["health", "sanity", "effort", "effortPerTurn"].every(
      (key) => typeof value[key] === "number" && Number.isFinite(value[key]),
    )
  );
}

function isMechanicalEffects(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every(
      (effect) =>
        isObject(effect) &&
        typeof effect.id === "string" &&
        typeof effect.target === "string" &&
        (/^attribute:(agi|for|int|pre|vig)$/.test(effect.target) ||
          /^skill:[a-z0-9-]+$/.test(effect.target) ||
          /^skillBonusDie:[a-z0-9-]+$/.test(effect.target) ||
          /^damagePerAttribute:(agi|for|int|pre|vig)$/.test(effect.target) ||
          /^resourceMaximum:(health|sanity|effort)$/.test(effect.target) ||
          [
            "effortPerTurn",
            "defense",
            "movementMeters",
            "block",
            "dodge",
            "damage",
            "rerollOneD20",
            "ritualDifficulty",
          ].includes(effect.target)) &&
        typeof effect.value === "number" &&
        Number.isFinite(effect.value) &&
        (!effect.target.startsWith("skillBonusDie:") ||
          (Number.isInteger(effect.value) && effect.value >= 2 && effect.value <= 1000)) &&
        (effect.active === undefined || typeof effect.active === "boolean") &&
        (effect.note === undefined || typeof effect.note === "string"),
    )
  );
}

function normalizeOrderCharacter(value: unknown): unknown {
  if (!isObject(value) || value.resourceAdjustments !== undefined) {
    return value;
  }

  const nex = typeof value.nex === "number" && Number.isFinite(value.nex) ? value.nex : 0;
  const previousLimit = typeof value.effortPerTurn === "number" ? value.effortPerTurn : 0;
  return {
    ...value,
    resourceAdjustments: {
      health: 0,
      sanity: 0,
      effort: 0,
      effortPerTurn: Math.max(0, previousLimit - Math.floor(nex / 5)),
    },
  };
}

function isOrderCharacter(value: unknown): value is OrderCharacter {
  if (!isObject(value) || !isObject(value.attributes) || !isObject(value.resources)) {
    return false;
  }

  const attributes = value.attributes;
  const resources = value.resources;
  const skills = value.skills;
  const skillValuesAreValid =
    isObject(skills) &&
    Object.values(skills).every(
      (skill) =>
        isObject(skill) &&
        typeof skill.training === "number" &&
        Number.isFinite(skill.training) &&
        typeof skill.other === "number" &&
        Number.isFinite(skill.other) &&
        (skill.attribute === undefined ||
          (typeof skill.attribute === "string" && ATTRIBUTE_KEYS.includes(skill.attribute))),
    );

  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.playerName === "string" &&
    typeof value.origin === "string" &&
    typeof value.className === "string" &&
    typeof value.track === "string" &&
    typeof value.rank === "string" &&
    typeof value.nex === "number" &&
    Number.isFinite(value.nex) &&
    ["agi", "for", "int", "pre", "vig"].every(
      (key) => typeof attributes[key] === "number" && Number.isFinite(attributes[key]),
    ) &&
    skillValuesAreValid &&
    isResource(resources.health) &&
    isResource(resources.sanity) &&
    isResource(resources.effort) &&
    isResourceAdjustments(value.resourceAdjustments) &&
    [
      "effortPerTurn",
      "movementMeters",
      "protection",
      "defenseBonus",
      "block",
      "dodge",
      "itemLimit",
      "creditLimit",
      "carryCapacity",
      "prestige",
      "ritualDifficulty",
    ].every((key) => typeof value[key] === "number" && Number.isFinite(value[key])) &&
    ["resistances", "proficiencies", "description", "appearance", "personality", "history", "objective", "notes"].every(
      (key) => typeof value[key] === "string",
    ) &&
    Array.isArray(value.attacks) &&
    value.attacks.every(
      (attack) =>
        isObject(attack) &&
        typeof attack.id === "string" &&
        typeof attack.name === "string" &&
        (attack.itemId === undefined || typeof attack.itemId === "string") &&
        (attack.skillId === undefined || typeof attack.skillId === "string") &&
        typeof attack.bonus === "number" &&
        typeof attack.damage === "string" &&
        typeof attack.critical === "string" &&
        typeof attack.range === "string" &&
        typeof attack.notes === "string",
    ) &&
    Array.isArray(value.items) &&
    value.items.every(
      (item) =>
        isObject(item) &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.category === "string" &&
        (item.type === undefined ||
          (typeof item.type === "string" &&
            ["weapon", "ammunition", "protection", "general", "cursed"].includes(item.type))) &&
        (item.grade === undefined ||
          (typeof item.grade === "string" && ["0", "I", "II", "III", "IV"].includes(item.grade))) &&
        typeof item.quantity === "number" &&
        typeof item.spaces === "number" &&
        typeof item.notes === "string" &&
        (item.equipped === undefined || typeof item.equipped === "boolean") &&
        ["damage", "critical", "range", "skillId", "ammunition"].every(
          (key) => item[key] === undefined || typeof item[key] === "string",
        ) &&
        (item.defenseBonus === undefined ||
          (typeof item.defenseBonus === "number" && Number.isFinite(item.defenseBonus))) &&
        (item.effects === undefined || isMechanicalEffects(item.effects)),
    ) &&
    ["powers", "rituals"].every(
      (key) =>
        Array.isArray(value[key]) &&
        (value[key] as unknown[]).every(
          (ability) =>
            isObject(ability) &&
            typeof ability.id === "string" &&
            (ability.catalogId === undefined || typeof ability.catalogId === "string") &&
            typeof ability.name === "string" &&
            typeof ability.category === "string" &&
            typeof ability.cost === "string" &&
            typeof ability.description === "string" &&
            typeof ability.page === "string" &&
            (ability.effects === undefined || isMechanicalEffects(ability.effects)) &&
            ["action", "range", "target", "duration", "resistance", "damage"].every(
              (key) => ability[key] === undefined || typeof ability[key] === "string",
            ) &&
            (ability.variants === undefined ||
              (Array.isArray(ability.variants) &&
                ability.variants.every(
                  (variant) =>
                    isObject(variant) &&
                    typeof variant.id === "string" &&
                    typeof variant.name === "string" &&
                    typeof variant.cost === "string" &&
                    typeof variant.damage === "string" &&
                    typeof variant.requirement === "string",
                ))),
        ),
    ) &&
    (value.originEffects === undefined || isMechanicalEffects(value.originEffects)) &&
    (value.trackEffects === undefined || isMechanicalEffects(value.trackEffects)) &&
    Array.isArray(value.modules) &&
    value.modules.every((module) => typeof module === "string") &&
    (value.legacyFields === undefined || isStringRecord(value.legacyFields)) &&
    (value.source === undefined || isCharacterSource(value.source)) &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string"
  );
}

function migrateLegacyCharacter(record: LegacyCharacterRecord): OrderCharacter {
  const character = createBlankOrderCharacter(record.name);
  const parsedNex = Number.parseInt(record.fieldValues.nex ?? "", 10);

  return {
    ...character,
    id: record.id,
    playerName: "",
    origin: record.fieldValues.origin ?? "",
    className: record.fieldValues.class ?? "",
    nex: Number.isFinite(parsedNex) ? parsedNex : character.nex,
    notes: record.notes,
    modules: record.supplementIds,
    legacyFields: { ...record.fieldValues },
    ...(record.source ? { source: record.source } : {}),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function migrateLegacyStore(value: unknown): CharacterStore {
  if (!isObject(value) || value.version !== 1 || !Array.isArray(value.characters)) {
    throw new Error("O formato da cópia de segurança não é compatível. Nenhum dado foi alterado.");
  }

  if (!value.characters.every(isLegacyCharacter)) {
    throw new Error("Há personagens inválidos na cópia de segurança. Nenhum dado foi alterado.");
  }

  const records = value.characters;
  return {
    version: 2,
    characters: records
      .filter((record) => record.systemId === "ordem-paranormal")
      .map(migrateLegacyCharacter),
    archivedCharacters: records.filter((record) => record.systemId !== "ordem-paranormal"),
  };
}

function parseStore(value: unknown): CharacterStore {
  if (isObject(value) && value.version === 1) {
    return migrateLegacyStore(value);
  }

  if (
    isObject(value) &&
    value.version === 2 &&
    Array.isArray(value.characters) &&
    Array.isArray(value.archivedCharacters)
  ) {
    const characters = value.characters.map(normalizeOrderCharacter);
    if (!characters.every(isOrderCharacter) || !value.archivedCharacters.every(isLegacyCharacter)) {
      throw new Error("O formato dos dados salvos não é compatível. Os dados originais foram mantidos.");
    }

    return {
      version: 2,
      characters,
      archivedCharacters: value.archivedCharacters,
    };
  }

  throw new Error("O formato dos dados salvos não é compatível. Os dados originais foram mantidos.");
}

function parseJson(text: string): unknown {
  if (text.length > MAX_BACKUP_SIZE) {
    throw new Error("O arquivo excede o limite de 10 MB.");
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error("O arquivo não contém um JSON válido.");
  }
}

export function loadCharacterStore(): CharacterStore {
  const rawStore =
    window.localStorage.getItem(STORAGE_KEY) ??
    window.localStorage.getItem(LEGACY_STORAGE_KEY);

  if (rawStore === null) {
    return { version: 2, characters: [], archivedCharacters: [] };
  }

  return parseStore(parseJson(rawStore));
}

export function saveCharacterStore(store: CharacterStore): void {
  const nextStore: CharacterStore = {
    version: 2,
    characters: store.characters,
    archivedCharacters: store.archivedCharacters,
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextStore));
}

export function parseCharacterBackup(text: string): CharacterStore {
  const backup = parseJson(text);

  if (!isObject(backup) || backup.format !== "rpg-atlas-backup") {
    throw new Error("Este arquivo não é uma cópia de segurança do RPG Atlas.");
  }

  if (backup.version === 1) {
    return migrateLegacyStore({ version: 1, characters: backup.characters });
  }

  if (backup.version === 2) {
    return parseStore(backup);
  }

  throw new Error("A versão da cópia de segurança não é compatível.");
}

export function createCharacterBackup(store: CharacterStore): CharacterBackup {
  return {
    format: "rpg-atlas-backup",
    version: 2,
    exportedAt: new Date().toISOString(),
    characters: store.characters,
    archivedCharacters: store.archivedCharacters,
  };
}
