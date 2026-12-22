import type {
  AttributeKey,
  ItemGrade,
  MechanicalEffect,
  MechanicalEffectTarget,
  OrderCharacter,
  SheetItem,
} from "./types";
import {
  ORDER_ITEM_CATALOG,
  ORDER_POWER_CATALOG,
  ORDER_RITUAL_CATALOG,
} from "./orderParanormalCatalog.js";

export const ATTRIBUTE_LABELS: Record<AttributeKey, string> = {
  agi: "Agilidade",
  for: "Força",
  int: "Intelecto",
  pre: "Presença",
  vig: "Vigor",
};

export interface SkillDefinition {
  id: string;
  label: string;
  attribute: AttributeKey;
  trainedOnly?: boolean;
  loadPenalty?: boolean;
}

export const ORDER_SKILLS: SkillDefinition[] = [
  { id: "acrobatics", label: "Acrobacia", attribute: "agi", loadPenalty: true },
  { id: "animal-handling", label: "Adestramento", attribute: "pre", trainedOnly: true },
  { id: "arts", label: "Artes", attribute: "pre", trainedOnly: true },
  { id: "athletics", label: "Atletismo", attribute: "for" },
  { id: "current-affairs", label: "Atualidades", attribute: "int" },
  { id: "science", label: "Ciências", attribute: "int", trainedOnly: true },
  { id: "crime", label: "Crime", attribute: "agi", trainedOnly: true, loadPenalty: true },
  { id: "diplomacy", label: "Diplomacia", attribute: "pre" },
  { id: "deception", label: "Enganação", attribute: "pre" },
  { id: "fortitude", label: "Fortitude", attribute: "vig" },
  { id: "stealth", label: "Furtividade", attribute: "agi", loadPenalty: true },
  { id: "initiative", label: "Iniciativa", attribute: "agi" },
  { id: "intimidation", label: "Intimidação", attribute: "pre" },
  { id: "intuition", label: "Intuição", attribute: "pre" },
  { id: "investigation", label: "Investigação", attribute: "int" },
  { id: "fight", label: "Luta", attribute: "for" },
  { id: "medicine", label: "Medicina", attribute: "int" },
  { id: "occultism", label: "Ocultismo", attribute: "int", trainedOnly: true },
  { id: "perception", label: "Percepção", attribute: "pre" },
  { id: "piloting", label: "Pilotagem", attribute: "agi", trainedOnly: true },
  { id: "shooting", label: "Pontaria", attribute: "agi" },
  { id: "profession", label: "Profissão", attribute: "int", trainedOnly: true },
  { id: "reflexes", label: "Reflexos", attribute: "agi" },
  { id: "religion", label: "Religião", attribute: "pre" },
  { id: "survival", label: "Sobrevivência", attribute: "int" },
  { id: "tactics", label: "Tática", attribute: "int", trainedOnly: true },
  { id: "technology", label: "Tecnologia", attribute: "int", trainedOnly: true },
  { id: "will", label: "Vontade", attribute: "pre" },
];

export const TRAINING_LEVELS = [0, 5, 10, 15];
export const ORDER_CLASSES = ["Combatente", "Especialista", "Ocultista"] as const;
export const ITEM_GRADES = ["0", "I", "II", "III", "IV"] as const satisfies readonly ItemGrade[];

export function isItemGrade(value: string): value is ItemGrade {
  return ITEM_GRADES.includes(value as ItemGrade);
}

export interface InventoryRankRules {
  name: string;
  credit: string;
  limits: Record<ItemGrade, number | null>;
}

const INVENTORY_RANK_RULES: Record<string, InventoryRankRules> = {
  recruta: {
    name: "Recruta",
    credit: "Baixo",
    limits: { "0": null, I: 2, II: 0, III: 0, IV: 0 },
  },
  operador: {
    name: "Operador",
    credit: "Médio",
    limits: { "0": null, I: 3, II: 1, III: 0, IV: 0 },
  },
  agenteespecial: {
    name: "Agente especial",
    credit: "Médio",
    limits: { "0": null, I: 3, II: 2, III: 1, IV: 0 },
  },
  oficialdeoperacoes: {
    name: "Oficial de operações",
    credit: "Alto",
    limits: { "0": null, I: 3, II: 3, III: 2, IV: 1 },
  },
  agentedeelite: {
    name: "Agente de elite",
    credit: "Ilimitado",
    limits: { "0": null, I: 3, II: 3, III: 3, IV: 2 },
  },
};

function normalizeLabel(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase();
}

export function getInventoryRankRules(rank: string): InventoryRankRules | undefined {
  return INVENTORY_RANK_RULES[normalizeLabel(rank)];
}

function findCatalogItem(item: SheetItem) {
  return ORDER_ITEM_CATALOG.find((candidate) => normalizeLabel(candidate.name) === normalizeLabel(item.name));
}

function getItemEffects(item: SheetItem): MechanicalEffect[] {
  return item.effects ?? findCatalogItem(item)?.effects ?? [];
}

function getItemType(item: SheetItem): SheetItem["type"] {
  return item.type ?? findCatalogItem(item)?.type;
}

function getActiveMechanicalEffects(character: OrderCharacter): MechanicalEffect[] {
  const catalogEffects = (
    ability: OrderCharacter["powers"][number],
    catalog: typeof ORDER_POWER_CATALOG,
  ) => {
    if (ability.effects !== undefined) return ability.effects;
    const entry =
      catalog.find((candidate) => candidate.id === ability.catalogId) ??
      catalog.find((candidate) => normalizeLabel(candidate.name) === normalizeLabel(ability.name));
    return entry?.effects ?? [];
  };

  return [
    ...(character.originEffects ?? []),
    ...(character.trackEffects ?? []),
    ...character.powers.flatMap((ability) => catalogEffects(ability, ORDER_POWER_CATALOG)),
    ...character.rituals.flatMap((ritual) => catalogEffects(ritual, ORDER_RITUAL_CATALOG)),
    ...character.items
      .filter((item) => item.equipped)
      .flatMap(getItemEffects),
  ].filter((effect) => effect.active !== false);
}

export function applyCatalogDefaults(character: OrderCharacter): OrderCharacter {
  const applyDefaults = (
    ability: OrderCharacter["powers"][number],
    catalog: typeof ORDER_POWER_CATALOG,
  ) => {
    const entry =
      catalog.find((candidate) => candidate.id === ability.catalogId) ??
      catalog.find((candidate) => normalizeLabel(candidate.name) === normalizeLabel(ability.name));
    if (!entry) return ability;

    return {
      ...entry,
      ...ability,
      catalogId: entry.id,
      ...(ability.effects === undefined && entry.effects
        ? { effects: entry.effects.map((effect) => ({ ...effect, id: crypto.randomUUID() })) }
        : {}),
      ...(ability.variants === undefined && entry.variants
        ? { variants: entry.variants.map((variant) => ({ ...variant, id: crypto.randomUUID() })) }
        : {}),
      ...(ability.action === undefined && entry.action !== undefined ? { action: entry.action } : {}),
      ...(ability.range === undefined && entry.range !== undefined ? { range: entry.range } : {}),
      ...(ability.target === undefined && entry.target !== undefined ? { target: entry.target } : {}),
      ...(ability.duration === undefined && entry.duration !== undefined ? { duration: entry.duration } : {}),
      ...(ability.resistance === undefined && entry.resistance !== undefined
        ? { resistance: entry.resistance }
        : {}),
      ...(ability.damage === undefined && entry.damage !== undefined ? { damage: entry.damage } : {}),
    };
  };

  return {
    ...character,
    powers: character.powers.map((ability) => applyDefaults(ability, ORDER_POWER_CATALOG)),
    rituals: character.rituals.map((ritual) => applyDefaults(ritual, ORDER_RITUAL_CATALOG)),
    items: character.items.map((item) => {
      const entry = findCatalogItem(item);
      if (!entry) return item;
      return {
        ...entry,
        ...item,
        ...(item.effects === undefined && entry.effects
          ? { effects: entry.effects.map((effect) => ({ ...effect, id: crypto.randomUUID() })) }
          : {}),
        ...(item.type === undefined && entry.type ? { type: entry.type } : {}),
        ...(item.defenseBonus === undefined && entry.defenseBonus !== undefined
          ? { defenseBonus: entry.defenseBonus }
          : {}),
      };
    }),
  };
}

export function calculateMechanicalModifier(
  character: OrderCharacter,
  target: MechanicalEffectTarget,
): number {
  return getActiveMechanicalEffects(character)
    .filter((effect) => effect.target === target)
    .reduce((total, effect) => total + effect.value, 0);
}

export function calculateEffectiveAttribute(
  character: OrderCharacter,
  attribute: AttributeKey,
): number {
  return Math.min(
    5,
    Math.max(
      0,
      character.attributes[attribute] +
        calculateMechanicalModifier(character, `attribute:${attribute}`),
    ),
  );
}

export function calculateInventoryCategoryUsage(items: SheetItem[]): Record<ItemGrade, number> {
  const usage: Record<ItemGrade, number> = { "0": 0, I: 0, II: 0, III: 0, IV: 0 };
  for (const item of items) {
    if (item.grade) {
      usage[item.grade] += Math.max(0, item.quantity);
    }
  }
  return usage;
}

export function calculateSkillBonus(character: OrderCharacter, skillId: string): number {
  const value = character.skills[skillId] ?? { training: 0, other: 0 };
  return value.training + value.other + calculateMechanicalModifier(character, `skill:${skillId}`);
}

export interface CarryingStatus {
  capacity: number;
  maximum: number;
  used: number;
  overloaded: boolean;
  overLimit: boolean;
}

export function calculateCarryingStatus(character: OrderCharacter): CarryingStatus {
  const strength = calculateEffectiveAttribute(character, "for");
  const strengthCapacity = strength === 0 ? 2 : strength * 5;
  const capacity = character.carryCapacity > 0 ? character.carryCapacity : strengthCapacity;
  const used = character.items.reduce(
    (total, item) => total + Math.max(0, item.quantity) * Math.max(0, item.spaces),
    0,
  );
  const maximum = capacity * 2;

  return {
    capacity,
    maximum,
    used,
    overloaded: used > capacity,
    overLimit: used > maximum,
  };
}

export function calculateEffectiveMovement(character: OrderCharacter): number {
  const carrying = calculateCarryingStatus(character);
  const movementBonus = calculateMechanicalModifier(character, "movementMeters");
  return Math.max(0, character.movementMeters + movementBonus - (carrying.overloaded ? 3 : 0));
}

export interface SkillDicePool {
  attribute: AttributeKey;
  count: number;
  keep: "highest" | "lowest";
}

export interface SkillRollResult {
  dice: number[];
  bonusDice: number[];
  kept: number;
  modifier: number;
  total: number;
  keep: "highest" | "lowest";
  rerolledOne: boolean;
}

export function calculateSkillDicePool(character: OrderCharacter, skillId: string): SkillDicePool {
  const definition = ORDER_SKILLS.find((skill) => skill.id === skillId);
  if (!definition) {
    throw new Error("Não foi possível encontrar essa perícia.");
  }

  const attribute = character.skills[skillId]?.attribute ?? definition.attribute;
  const value = calculateEffectiveAttribute(character, attribute);
  if (!Number.isInteger(value) || value < 0 || value > 5) {
    throw new Error("O atributo da perícia deve ser um valor inteiro entre 0 e 5.");
  }
  return value === 0
    ? { attribute, count: 2, keep: "lowest" }
    : { attribute, count: value, keep: "highest" };
}

function rollDie(sides: number): number {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.getRandomValues) {
    throw new Error("Este navegador não oferece uma fonte segura para rolar dados.");
  }

  const values = new Uint32Array(1);
  const limit = Math.floor(2 ** 32 / sides) * sides;
  do {
    cryptoApi.getRandomValues(values);
  } while (values[0] >= limit);
  return (values[0] % sides) + 1;
}

export function rollSkillTest(
  character: OrderCharacter,
  skillId: string,
  extraModifier = 0,
): SkillRollResult {
  const pool = calculateSkillDicePool(character, skillId);
  const dice = Array.from({ length: pool.count }, () => rollDie(20));
  const rerollIndex =
    getActiveMechanicalEffects(character).some((effect) => effect.target === "rerollOneD20")
      ? dice.indexOf(1)
      : -1;
  if (rerollIndex >= 0) dice[rerollIndex] = rollDie(20);
  const bonusDice = getActiveMechanicalEffects(character)
    .filter((effect) => effect.target === `skillBonusDie:${skillId}`)
    .map((effect) => {
      if (!Number.isInteger(effect.value) || effect.value < 2 || effect.value > 1000) {
        throw new Error("Os dados de bônus de perícia devem ter entre 2 e 1000 lados.");
      }
      return rollDie(effect.value);
    });
  const kept = pool.keep === "highest" ? Math.max(...dice) : Math.min(...dice);
  const definition = ORDER_SKILLS.find((skill) => skill.id === skillId);
  const loadPenalty =
    definition?.loadPenalty && calculateCarryingStatus(character).overloaded ? 5 : 0;
  const modifier = calculateSkillBonus(character, skillId) + extraModifier - loadPenalty;

  return {
    dice,
    bonusDice,
    kept,
    modifier,
    total: kept + modifier + bonusDice.reduce((sum, value) => sum + value, 0),
    keep: pool.keep,
    rerolledOne: rerollIndex >= 0,
  };
}

export interface DamageRollResult {
  dice: number[];
  modifier: number;
  total: number;
}

export function calculateAttackDamageModifier(
  character: OrderCharacter,
  attack: OrderCharacter["attacks"][number],
): number {
  const item = attack.itemId
    ? character.items.find((candidate) => candidate.id === attack.itemId)
    : undefined;
  const ammunition = item?.ammunition ?? (item ? findCatalogItem(item)?.ammunition : undefined);
  const longAmmunitionWeapon =
    item?.equipped === true &&
    item !== undefined &&
    getItemType(item) === "weapon" &&
    normalizeLabel(ammunition ?? "").includes("balaslongas");
  const attributeDamage = longAmmunitionWeapon
    ? (["agi", "for", "int", "pre", "vig"] as AttributeKey[]).reduce(
        (total, attribute) =>
          total +
          calculateEffectiveAttribute(character, attribute) *
            calculateMechanicalModifier(character, `damagePerAttribute:${attribute}`),
        0,
      )
    : 0;
  return calculateMechanicalModifier(character, "damage") + attributeDamage;
}

export function rollDamageExpression(expression: string, extraModifier = 0): DamageRollResult {
  const compact = expression.replace(/\s+/g, "");
  if (compact.length > 200) {
    throw new Error("A expressão de dano é longa demais.");
  }
  if (!Number.isFinite(extraModifier)) {
    throw new Error("O modificador de dano deve ser um número finito.");
  }
  const terms = compact.match(/[+-]?(?:\d*d\d+|\d+)/gi);
  if (!terms || terms.join("") !== compact) {
    throw new Error("Informe o dano como uma expressão de dados, por exemplo 2d6+3.");
  }

  const dice: number[] = [];
  let modifier = extraModifier;
  let totalDice = 0;

  for (const term of terms) {
    const diceTerm = term.match(/^([+-]?)(\d*)d(\d+)$/i);
    if (!diceTerm) {
      const value = Number(term);
      if (!Number.isSafeInteger(value)) {
        throw new Error("A expressão de dano contém um modificador inválido.");
      }
      modifier += value;
      continue;
    }

    const sign = diceTerm[1] === "-" ? -1 : 1;
    const count = Number(diceTerm[2] || 1);
    const sides = Number(diceTerm[3]);
    if (count < 1 || count > 100 || sides < 2 || sides > 1000 || totalDice + count > 200) {
      throw new Error("A expressão de dano excede o limite seguro de dados.");
    }

    for (let index = 0; index < count; index += 1) {
      const result = rollDie(sides) * sign;
      dice.push(result);
    }
    totalDice += count;
  }

  return {
    dice,
    modifier,
    total: dice.reduce((sum, value) => sum + value, modifier),
  };
}

interface ClassProgression {
  healthInitial: number;
  healthPerLevel: number;
  effortInitial: number;
  effortPerLevel: number;
  sanityInitial: number;
  sanityPerLevel: number;
}

const CLASS_PROGRESSION: Record<string, ClassProgression> = {
  combatente: {
    healthInitial: 20,
    healthPerLevel: 4,
    effortInitial: 2,
    effortPerLevel: 2,
    sanityInitial: 12,
    sanityPerLevel: 3,
  },
  especialista: {
    healthInitial: 16,
    healthPerLevel: 3,
    effortInitial: 3,
    effortPerLevel: 3,
    sanityInitial: 16,
    sanityPerLevel: 4,
  },
  ocultista: {
    healthInitial: 12,
    healthPerLevel: 2,
    effortInitial: 4,
    effortPerLevel: 4,
    sanityInitial: 20,
    sanityPerLevel: 5,
  },
};

function normalizeClassName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function isKnownOrderClass(value: string): boolean {
  return Object.prototype.hasOwnProperty.call(CLASS_PROGRESSION, normalizeClassName(value));
}

export function calculateResourceMaxima(character: OrderCharacter): {
  health: number;
  sanity: number;
  effort: number;
} {
  const progression = CLASS_PROGRESSION[normalizeClassName(character.className)];
  if (!progression) {
    return {
      health: character.resources.health.maximum,
      sanity: character.resources.sanity.maximum,
      effort: character.resources.effort.maximum,
    };
  }

  const levels = Math.max(0, Math.floor(character.nex / 5));
  if (levels === 0) {
    return {
      health: Math.max(
        0,
        character.resourceAdjustments.health +
          calculateMechanicalModifier(character, "resourceMaximum:health"),
      ),
      sanity: Math.max(
        0,
        character.resourceAdjustments.sanity +
          calculateMechanicalModifier(character, "resourceMaximum:sanity"),
      ),
      effort: Math.max(
        0,
        character.resourceAdjustments.effort +
          calculateMechanicalModifier(character, "resourceMaximum:effort"),
      ),
    };
  }

  const additionalLevels = levels - 1;
  const vigor = calculateEffectiveAttribute(character, "vig");
  const presence = calculateEffectiveAttribute(character, "pre");
  const health =
    progression.healthInitial +
    vigor +
    additionalLevels * (progression.healthPerLevel + vigor) +
    character.resourceAdjustments.health +
    calculateMechanicalModifier(character, "resourceMaximum:health");
  const effort =
    progression.effortInitial +
    presence +
    additionalLevels * (progression.effortPerLevel + presence) +
    character.resourceAdjustments.effort +
    calculateMechanicalModifier(character, "resourceMaximum:effort");
  const sanity =
    progression.sanityInitial +
    additionalLevels * progression.sanityPerLevel +
    character.resourceAdjustments.sanity +
    calculateMechanicalModifier(character, "resourceMaximum:sanity");

  return {
    health: Math.max(0, health),
    sanity: Math.max(0, sanity),
    effort: Math.max(0, effort),
  };
}

export function alignResourceAdjustments(
  character: OrderCharacter,
  resources: Array<keyof OrderCharacter["resources"]>,
): OrderCharacter {
  if (!isKnownOrderClass(character.className) || resources.length === 0) {
    return character;
  }

  const baseCharacter = {
    ...character,
    resourceAdjustments: {
      ...character.resourceAdjustments,
      health: 0,
      sanity: 0,
      effort: 0,
    },
  };
  const baseMaxima = calculateResourceMaxima(baseCharacter);
  const resourceAdjustments = { ...character.resourceAdjustments };

  for (const resource of resources) {
    resourceAdjustments[resource] =
      character.resources[resource].maximum - baseMaxima[resource];
  }

  return { ...character, resourceAdjustments };
}

export function calculateEffortPerTurn(character: OrderCharacter): number {
  return Math.max(
    0,
    Math.floor(character.nex / 5) +
      character.resourceAdjustments.effortPerTurn +
      calculateMechanicalModifier(character, "effortPerTurn"),
  );
}

export function calculateRitualDifficulty(character: OrderCharacter): number {
  const baseDifficulty = character.ritualDifficulty > 0
    ? character.ritualDifficulty
    : 10 + Math.floor(character.nex / 5) + calculateEffectiveAttribute(character, "pre");
  return Math.max(0, baseDifficulty + calculateMechanicalModifier(character, "ritualDifficulty"));
}

export function calculateDefense(character: OrderCharacter): number {
  const loadPenalty = calculateCarryingStatus(character).overloaded ? 5 : 0;
  const equippedProtection = character.items
    .filter((item) => item.equipped && getItemType(item) === "protection")
    .reduce((total, item) => total + (item.defenseBonus ?? findCatalogItem(item)?.defenseBonus ?? 0), 0);
  return (
    10 +
    calculateEffectiveAttribute(character, "agi") +
    character.protection +
    character.defenseBonus +
    equippedProtection +
    calculateMechanicalModifier(character, "defense") -
    loadPenalty
  );
}

export function calculateMovementSquares(meters: number): number {
  return Math.floor((meters / 1.5) * 10) / 10;
}

export function createBlankOrderCharacter(name = ""): OrderCharacter {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    playerName: "",
    origin: "",
    className: "",
    track: "",
    rank: "",
    nex: 5,
    attributes: { agi: 1, for: 1, int: 1, pre: 1, vig: 1 },
    skills: Object.fromEntries(ORDER_SKILLS.map(({ id }) => [id, { training: 0, other: 0 }])),
    resources: {
      health: { current: 0, maximum: 0 },
      sanity: { current: 0, maximum: 0 },
      effort: { current: 0, maximum: 0 },
    },
    resourceAdjustments: { health: 0, sanity: 0, effort: 0, effortPerTurn: 0 },
    effortPerTurn: 0,
    movementMeters: 9,
    protection: 0,
    defenseBonus: 0,
    block: 0,
    dodge: 0,
    resistances: "",
    proficiencies: "",
    itemLimit: 0,
    creditLimit: 0,
    carryCapacity: 0,
    prestige: 0,
    ritualDifficulty: 0,
    attacks: [],
    items: [],
    powers: [],
    rituals: [],
    description: "",
    appearance: "",
    personality: "",
    history: "",
    objective: "",
    notes: "",
    modules: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function cloneOrderCharacter(character: OrderCharacter): OrderCharacter {
  return {
    ...character,
    attributes: { ...character.attributes },
    skills: Object.fromEntries(
      Object.entries(character.skills).map(([id, value]) => [id, { ...value }]),
    ),
    resources: {
      health: { ...character.resources.health },
      sanity: { ...character.resources.sanity },
      effort: { ...character.resources.effort },
    },
    resourceAdjustments: { ...character.resourceAdjustments },
    attacks: character.attacks.map((attack) => ({ ...attack })),
    items: character.items.map((item) => ({
      ...item,
      ...(item.effects ? { effects: item.effects.map((effect) => ({ ...effect })) } : {}),
    })),
    powers: character.powers.map((power) => ({
      ...power,
      ...(power.effects ? { effects: power.effects.map((effect) => ({ ...effect })) } : {}),
      ...(power.variants ? { variants: power.variants.map((variant) => ({ ...variant })) } : {}),
    })),
    rituals: character.rituals.map((ritual) => ({
      ...ritual,
      ...(ritual.effects ? { effects: ritual.effects.map((effect) => ({ ...effect })) } : {}),
      ...(ritual.variants ? { variants: ritual.variants.map((variant) => ({ ...variant })) } : {}),
    })),
    ...(character.originEffects
      ? { originEffects: character.originEffects.map((effect) => ({ ...effect })) }
      : {}),
    ...(character.trackEffects
      ? { trackEffects: character.trackEffects.map((effect) => ({ ...effect })) }
      : {}),
    modules: [...character.modules],
    ...(character.legacyFields ? { legacyFields: { ...character.legacyFields } } : {}),
    ...(character.source ? { source: { ...character.source } } : {}),
  };
}
