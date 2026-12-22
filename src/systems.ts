export interface CharacterField {
  id: string;
  label: string;
  placeholder?: string;
}

export interface SystemSupplement {
  id: string;
  label: string;
  description: string;
}

export interface RpgSystem {
  id: string;
  name: string;
  shortName: string;
  description: string;
  fields: CharacterField[];
  supplements: SystemSupplement[];
}

export const systems: RpgSystem[] = [
  {
    id: "ordem-paranormal",
    name: "Ordem Paranormal",
    shortName: "OP",
    description: "Investigações, agentes e o paranormal.",
    fields: [
      { id: "origin", label: "Origem", placeholder: "História do personagem" },
      { id: "class", label: "Classe", placeholder: "Papel do personagem" },
      { id: "nex", label: "NEX", placeholder: "Ex.: 5%" },
    ],
    supplements: [
      {
        id: "op-homebrew",
        label: "Conteúdo caseiro",
        description: "Habilita conteúdo personalizado para este sistema.",
      },
    ],
  },
  {
    id: "call-of-cthulhu-7e",
    name: "Call of Cthulhu 7th Edition",
    shortName: "CoC",
    description: "Investigadores, mistérios e horror cósmico.",
    fields: [
      { id: "era", label: "Época", placeholder: "Atual, década de 1920, década de 1890…" },
      { id: "occupation", label: "Ocupação" },
      { id: "age", label: "Idade" },
    ],
    supplements: [
      {
        id: "coc-homebrew",
        label: "Conteúdo caseiro",
        description: "Habilita conteúdo personalizado para este sistema.",
      },
    ],
  },
  {
    id: "dnd-5e",
    name: "D&D 5e",
    shortName: "D&D",
    description: "Aventuras de fantasia e personagens heroicos.",
    fields: [
      { id: "species", label: "Espécie" },
      { id: "class", label: "Classe" },
      { id: "level", label: "Nível", placeholder: "Ex.: 1" },
      { id: "background", label: "Antecedente" },
    ],
    supplements: [
      {
        id: "dnd-homebrew",
        label: "Conteúdo caseiro",
        description: "Habilita conteúdo personalizado para este sistema.",
      },
    ],
  },
  {
    id: "cain",
    name: "CAIN",
    shortName: "CAIN",
    description: "Ficha de personagem para o RPG CAIN.",
    fields: [
      { id: "role", label: "Papel" },
      { id: "campaign", label: "Campanha" },
    ],
    supplements: [
      {
        id: "cain-homebrew",
        label: "Conteúdo caseiro",
        description: "Habilita conteúdo personalizado para este sistema.",
      },
    ],
  },
  {
    id: "assimilacao",
    name: "Assimilação",
    shortName: "ASS",
    description: "Ficha de personagem para Assimilação.",
    fields: [
      { id: "concept", label: "Conceito do personagem" },
      { id: "campaign", label: "Campanha" },
    ],
    supplements: [
      {
        id: "assimilacao-homebrew",
        label: "Conteúdo caseiro",
        description: "Habilita conteúdo personalizado para este sistema.",
      },
    ],
  },
];

export function getSystem(systemId: string): RpgSystem | undefined {
  return systems.find((system) => system.id === systemId);
}
