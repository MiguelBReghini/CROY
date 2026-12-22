import type { MechanicalEffect, SheetAbility, SheetItem } from "./types";

export type CatalogItem = Omit<SheetItem, "id"> & { id: string };
export type CatalogAbility = Omit<SheetAbility, "id"> & { id: string };

export const ORDER_POWER_CATALOG: CatalogAbility[] = [
  {
    id: "afortunado",
    name: "Afortunado",
    category: "Poder",
    cost: "",
    description: "",
    page: "",
    effects: [
      {
        id: "rerrolar-d20",
        target: "rerollOneD20",
        value: 1,
        active: false,
        note: "Ative somente se a condição de afinidade se aplicar.",
      },
    ],
  },
  {
    id: "ecletico",
    name: "Eclético",
    category: "Poder",
    cost: "",
    description: "",
    page: "",
    effects: [],
  },
  {
    id: "folego-de-nadador",
    name: "Fôlego de Nadador",
    category: "Poder",
    cost: "",
    description: "",
    page: "",
    effects: [
      { id: "pv", target: "resourceMaximum:health", value: 5, active: true },
    ],
  },
  {
    id: "mira-de-elite",
    name: "Mira de Elite",
    category: "Poder",
    cost: "",
    description: "",
    page: "",
    effects: [
      {
        id: "dano-intelecto",
        target: "damagePerAttribute:int",
        value: 1,
        active: true,
        note: "Aplicado a ataques vinculados a armas com balas longas.",
      },
    ],
  },
  {
    id: "perito-diplomacia-vontade",
    name: "Perito (Diplomacia e Vontade)",
    category: "Poder",
    cost: "",
    description: "",
    page: "",
    effects: [
      {
        id: "diplomacia",
        target: "skillBonusDie:diplomacy",
        value: 6,
        active: false,
        note: "Ative somente ao usar o benefício e pagar o custo.",
      },
      {
        id: "vontade",
        target: "skillBonusDie:will",
        value: 6,
        active: false,
        note: "Ative somente ao usar o benefício e pagar o custo.",
      },
    ],
  },
];

export const ORDER_RITUAL_CATALOG: CatalogAbility[] = [
  {
    id: "invadir-mente",
    name: "Invadir Mente",
    category: "Conhecimento · 2º círculo",
    cost: "",
    description: "",
    page: "",
    action: "Padrão",
    range: "Médio ou toque",
    target: "1 ser ou 2 voluntários",
    duration: "Instantânea ou 1 dia",
    resistance: "Vontade parcial ou nenhuma",
    damage: "6d6",
    variants: [
      {
        id: "discente",
        name: "Discente",
        cost: "+3 PE",
        damage: "10d6",
        requirement: "3º círculo",
      },
      {
        id: "verdadeiro",
        name: "Verdadeiro",
        cost: "+7 PE",
        damage: "10d6",
        requirement: "4º círculo",
      },
    ],
  },
];

export const ORDER_ITEM_CATALOG: CatalogItem[] = [
  {
    id: "anel-de-adolfo",
    name: "Anel de Adolfo",
    category: "Item",
    type: "general",
    grade: "0",
    quantity: 1,
    spaces: 1,
    notes: "",
  },
  {
    id: "bala-longa-dum-dum",
    name: "Bala Longa Dum Dum",
    category: "Munição",
    type: "ammunition",
    grade: "II",
    quantity: 1,
    spaces: 1,
    notes: "",
  },
  {
    id: "fuzil-de-assalto",
    name: "Fuzil de Assalto",
    category: "Arma de fogo",
    type: "weapon",
    grade: "III",
    quantity: 1,
    spaces: 2,
    notes: "",
    damage: "3d10",
    critical: "19/x4",
    range: "Médio",
    skillId: "shooting",
    ammunition: "Balas longas",
  },
  {
    id: "luvas-de-hermes",
    name: "Luvas de Hermes",
    category: "Item amaldiçoado",
    type: "cursed",
    grade: "II",
    quantity: 1,
    spaces: 0,
    notes: "",
    effects: [
      { id: "reflexos", target: "skill:reflexes", value: 2 },
      { id: "agilidade", target: "attribute:agi", value: 1 },
    ],
  },
  {
    id: "mochila-militar",
    name: "Mochila Militar",
    category: "Item",
    type: "general",
    grade: "I",
    quantity: 1,
    spaces: 0,
    notes: "",
  },
  {
    id: "protecao-leve",
    name: "Proteção Leve",
    category: "Proteção",
    type: "protection",
    grade: "I",
    quantity: 1,
    spaces: 2,
    notes: "",
    defenseBonus: 5,
  },
];

export function createCatalogItem(catalogId: string): SheetItem | undefined {
  const entry = ORDER_ITEM_CATALOG.find((item) => item.id === catalogId);
  if (!entry) return undefined;

  return {
    ...entry,
    id: crypto.randomUUID(),
    equipped: false,
    ...(entry.effects
      ? {
          effects: entry.effects.map((effect: MechanicalEffect) => ({
            ...effect,
            id: crypto.randomUUID(),
          })),
        }
      : {}),
  };
}

export function createCatalogAbility(
  catalog: CatalogAbility[],
  catalogId: string,
): SheetAbility | undefined {
  const entry = catalog.find((ability) => ability.id === catalogId);
  if (!entry) return undefined;

  return {
    ...entry,
    id: crypto.randomUUID(),
    catalogId: entry.id,
    ...(entry.effects
      ? {
          effects: entry.effects.map((effect) => ({
            ...effect,
            id: crypto.randomUUID(),
          })),
        }
      : {}),
    ...(entry.variants
      ? {
          variants: entry.variants.map((variant) => ({
            ...variant,
            id: crypto.randomUUID(),
          })),
        }
      : {}),
  };
}
