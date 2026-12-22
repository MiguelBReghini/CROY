export interface CharacterSource {
  provider: "cris";
  url: string;
  characterId: string;
}

export type AttributeKey = "agi" | "for" | "int" | "pre" | "vig";

export interface SkillValue {
  attribute?: AttributeKey;
  training: number;
  other: number;
}

export interface ResourceAdjustments {
  health: number;
  sanity: number;
  effort: number;
  effortPerTurn: number;
}

export interface ResourceValue {
  current: number;
  maximum: number;
}

export type ItemGrade = "0" | "I" | "II" | "III" | "IV";
export type ItemType = "weapon" | "ammunition" | "protection" | "general" | "cursed";
export type ResourceKey = "health" | "sanity" | "effort";
export type MechanicalEffectTarget =
  | `attribute:${AttributeKey}`
  | `skill:${string}`
  | `skillBonusDie:${string}`
  | `damagePerAttribute:${AttributeKey}`
  | `resourceMaximum:${ResourceKey}`
  | "effortPerTurn"
  | "defense"
  | "movementMeters"
  | "block"
  | "dodge"
  | "damage"
  | "rerollOneD20"
  | "ritualDifficulty";

export interface MechanicalEffect {
  id: string;
  target: MechanicalEffectTarget;
  value: number;
  active?: boolean;
  note?: string;
}

export interface SheetAbilityVariant {
  id: string;
  name: string;
  cost: string;
  damage: string;
  requirement: string;
}

export interface SheetItem {
  id: string;
  name: string;
  category: string;
  type?: ItemType;
  grade?: ItemGrade;
  quantity: number;
  spaces: number;
  notes: string;
  equipped?: boolean;
  damage?: string;
  critical?: string;
  range?: string;
  skillId?: string;
  ammunition?: string;
  defenseBonus?: number;
  effects?: MechanicalEffect[];
}

export interface SheetAttack {
  id: string;
  itemId?: string;
  name: string;
  skillId?: string;
  bonus: number;
  damage: string;
  critical: string;
  range: string;
  notes: string;
}

export interface SheetAbility {
  id: string;
  catalogId?: string;
  name: string;
  category: string;
  cost: string;
  description: string;
  page: string;
  effects?: MechanicalEffect[];
  action?: string;
  range?: string;
  target?: string;
  duration?: string;
  resistance?: string;
  damage?: string;
  variants?: SheetAbilityVariant[];
}

export interface OrderCharacter {
  id: string;
  name: string;
  playerName: string;
  origin: string;
  className: string;
  track: string;
  rank: string;
  nex: number;
  attributes: Record<AttributeKey, number>;
  skills: Record<string, SkillValue>;
  resources: {
    health: ResourceValue;
    sanity: ResourceValue;
    effort: ResourceValue;
  };
  resourceAdjustments: ResourceAdjustments;
  originEffects?: MechanicalEffect[];
  trackEffects?: MechanicalEffect[];
  effortPerTurn: number;
  movementMeters: number;
  protection: number;
  defenseBonus: number;
  block: number;
  dodge: number;
  resistances: string;
  proficiencies: string;
  itemLimit: number;
  creditLimit: number;
  carryCapacity: number;
  prestige: number;
  ritualDifficulty: number;
  attacks: SheetAttack[];
  items: SheetItem[];
  powers: SheetAbility[];
  rituals: SheetAbility[];
  description: string;
  appearance: string;
  personality: string;
  history: string;
  objective: string;
  notes: string;
  modules: string[];
  source?: CharacterSource;
  legacyFields?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface LegacyCharacterRecord {
  id: string;
  name: string;
  systemId: string;
  fieldValues: Record<string, string>;
  notes: string;
  supplementIds: string[];
  source?: CharacterSource;
  createdAt: string;
  updatedAt: string;
}

export interface CharacterStore {
  version: 2;
  characters: OrderCharacter[];
  archivedCharacters: LegacyCharacterRecord[];
}

export interface CharacterBackup extends CharacterStore {
  format: "rpg-atlas-backup";
  exportedAt: string;
}
