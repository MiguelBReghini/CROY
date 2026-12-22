import {
  alignResourceAdjustments,
  createBlankOrderCharacter,
  ORDER_SKILLS,
  TRAINING_LEVELS,
} from "./orderParanormal";
import type { AttributeKey, CharacterSource, OrderCharacter, ResourceValue } from "./types";

const CRIS_HOST = "crisordemparanormal.com";
const MAX_RESPONSE_SIZE = 5 * 1024 * 1024;
const ATTRIBUTE_KEYS: Record<AttributeKey, string[]> = {
  agi: ["agi", "agilidade"],
  for: ["for", "forca", "força"],
  int: ["int", "intelecto"],
  pre: ["pre", "presenca", "presença"],
  vig: ["vig", "vigor", "constituicao", "constituição"],
};

export interface CrisImportResult {
  character: OrderCharacter;
  recognizedFields: string[];
}

export function parseCrisUrl(value: string): CharacterSource {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Informe uma URL válida de personagem do C.R.I.S.");
  }

  if (url.protocol !== "https:" || url.hostname !== CRIS_HOST || url.username || url.password) {
    throw new Error("Use uma URL HTTPS de crisordemparanormal.com.");
  }

  const match = url.pathname.match(/^\/agente\/([^/]+)\/?$/);
  if (!match) {
    throw new Error("A URL deve apontar para uma ficha no formato /agente/{id}.");
  }

  let characterId: string;
  try {
    characterId = decodeURIComponent(match[1]);
  } catch {
    throw new Error("O identificador do personagem na URL não é válido.");
  }

  if (!characterId || characterId.includes("/")) {
    throw new Error("O identificador do personagem na URL não é válido.");
  }
  url.search = "";
  url.hash = "";

  return {
    provider: "cris",
    url: url.toString(),
    characterId,
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase();
}

function findValue(record: Record<string, unknown>, names: string[]): unknown {
  const keys = new Map(Object.keys(record).map((key) => [normalizeKey(key), key]));
  for (const name of names) {
    const key = keys.get(normalizeKey(name));
    if (key !== undefined) {
      return record[key];
    }
  }
  return undefined;
}

function findCharacterObject(value: unknown, depth = 0): Record<string, unknown> | undefined {
  if (depth > 8) {
    return undefined;
  }
  if (Array.isArray(value)) {
    for (const item of value.slice(0, 100)) {
      const found = findCharacterObject(item, depth + 1);
      if (found) {
        return found;
      }
    }
    return undefined;
  }
  if (!isObject(value)) {
    return undefined;
  }

  const name = findValue(value, ["nomePersonagem", "personagem", "characterName", "name", "nome"]);
  const markers = [
    "nex",
    "origem",
    "origin",
    "classe",
    "className",
    "atributos",
    "attributes",
    "pv",
    "sanidade",
    "skills",
  ];
  if (
    typeof name === "string" &&
    markers.some((marker) => findValue(value, [marker]) !== undefined)
  ) {
    return value;
  }

  for (const nested of Object.values(value).slice(0, 100)) {
    const found = findCharacterObject(nested, depth + 1);
    if (found) {
      return found;
    }
  }
  return undefined;
}

function readText(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return undefined;
}

function readNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value.replace("%", "").replace(",", "."));
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function readResource(value: unknown): ResourceValue | undefined {
  if (!isObject(value)) {
    return undefined;
  }

  const current = readNumber(findValue(value, ["atual", "current", "valorAtual"]));
  const maximum = readNumber(findValue(value, ["maximo", "máximo", "maximum", "max"]));
  return current === undefined || maximum === undefined ? undefined : { current, maximum };
}

function mapCharacterPayload(value: unknown, source: CharacterSource): CrisImportResult {
  const candidate = findCharacterObject(value);
  if (!candidate) {
    throw new Error(
      "A resposta do C.R.I.S. não contém dados de ficha reconhecíveis. A página pode exigir a sessão do próprio site ou não oferecer exportação de dados.",
    );
  }

  const name = readText(findValue(candidate, ["nomePersonagem", "characterName", "personagem", "name", "nome"]));
  if (!name) {
    throw new Error("A resposta do C.R.I.S. não trouxe um nome de personagem reconhecível.");
  }

  const character = createBlankOrderCharacter(name);
  character.source = source;
  const recognizedFields = ["nome"];
  const playerName = readText(findValue(candidate, ["nomeJogador", "playerName", "jogador"]));
  const origin = readText(findValue(candidate, ["origem", "origin"]));
  const className = readText(findValue(candidate, ["classe", "className", "class"]));
  const track = readText(findValue(candidate, ["trilha", "track"]));
  const rank = readText(findValue(candidate, ["patente", "rank"]));
  const nex = readNumber(findValue(candidate, ["nex", "nivelExposicao"]));
  const ritualDifficulty = readNumber(
    findValue(candidate, ["dificuldadeRituais", "ritualDifficulty", "dtRituais", "dtDeRituais"]),
  );

  if (playerName) {
    character.playerName = playerName;
    recognizedFields.push("jogador");
  }
  if (origin) {
    character.origin = origin;
    recognizedFields.push("origem");
  }
  if (className) {
    character.className = className;
    recognizedFields.push("classe");
  }
  if (track) {
    character.track = track;
    recognizedFields.push("trilha");
  }
  if (rank) {
    character.rank = rank;
    recognizedFields.push("patente");
  }
  if (nex !== undefined) {
    character.nex = nex;
    recognizedFields.push("NEX");
  }
  if (ritualDifficulty !== undefined) {
    character.ritualDifficulty = ritualDifficulty;
    recognizedFields.push("DT rituais");
  }

  const attributes = findValue(candidate, ["atributos", "attributes"]);
  if (isObject(attributes)) {
    for (const [key, aliases] of Object.entries(ATTRIBUTE_KEYS) as [AttributeKey, string[]][]) {
      const number = readNumber(findValue(attributes, aliases));
      if (number !== undefined) {
        character.attributes[key] = number;
        recognizedFields.push(aliases[0].toUpperCase());
      }
    }
  }

  const resources = findValue(candidate, ["recursos", "resources"]);
  if (isObject(resources)) {
    const health = readResource(findValue(resources, ["pv", "vida", "health", "pontosDeVida"]));
    const sanity = readResource(findValue(resources, ["san", "sanidade", "sanity"]));
    const effort = readResource(findValue(resources, ["pe", "esforco", "esforço", "effort"]));
    if (health) {
      character.resources.health = health;
      recognizedFields.push("PV");
    }
    if (sanity) {
      character.resources.sanity = sanity;
      recognizedFields.push("SAN");
    }
    if (effort) {
      character.resources.effort = effort;
      recognizedFields.push("PE");
    }
  }

  const skills = findValue(candidate, ["pericias", "skills"]);
  if (isObject(skills)) {
    for (const skill of ORDER_SKILLS) {
      const importedSkill = findValue(skills, [skill.id, skill.label]);
      if (!isObject(importedSkill)) continue;

      const training = readNumber(findValue(importedSkill, ["treino", "training"]));
      const other = readNumber(findValue(importedSkill, ["outros", "other"]));
      const attribute = readText(findValue(importedSkill, ["atributo", "attribute"]));
      const attributeKey = attribute
        ? (Object.keys(ATTRIBUTE_KEYS) as AttributeKey[]).find((key) =>
            ATTRIBUTE_KEYS[key].some((alias) => normalizeKey(alias) === normalizeKey(attribute)),
          )
        : undefined;

      if (training !== undefined || other !== undefined || attributeKey) {
        character.skills[skill.id] = {
          ...character.skills[skill.id],
          ...(training !== undefined ? { training } : {}),
          ...(other !== undefined ? { other } : {}),
          ...(attributeKey ? { attribute: attributeKey } : {}),
        };
        recognizedFields.push("perícias");
      }
    }
  }

  const alignedCharacter = alignResourceAdjustments(character, [
    ...(recognizedFields.includes("PV") ? ["health" as const] : []),
    ...(recognizedFields.includes("SAN") ? ["sanity" as const] : []),
    ...(recognizedFields.includes("PE") ? ["effort" as const] : []),
  ]);
  return { character: alignedCharacter, recognizedFields };
}

interface CrisVisibleField {
  label: string;
  value: string;
  context?: string;
}

function isCrisVisibleField(value: unknown): value is CrisVisibleField {
  return (
    isObject(value) &&
    typeof value.label === "string" &&
    value.label.length <= 1000 &&
    typeof value.value === "string" &&
    value.value.length <= 5000 &&
    (value.context === undefined ||
      (typeof value.context === "string" && value.context.length <= 1000))
  );
}

function findVisibleField(fields: CrisVisibleField[], aliases: string[]): string | undefined {
  const normalizedAliases = new Set(aliases.map(normalizeKey));
  return fields.find((field) => normalizedAliases.has(normalizeKey(field.label)))?.value;
}

function readVisibleResource(
  fields: CrisVisibleField[],
  visibleText: string,
  aliases: string[],
): ResourceValue | undefined {
  const fieldValue = findVisibleField(fields, aliases);
  const fieldPair = fieldValue?.match(/^\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*$/);
  if (fieldPair) {
    return {
      current: Number(fieldPair[1].replace(",", ".")),
      maximum: Number(fieldPair[2].replace(",", ".")),
    };
  }

  const escapedAliases = aliases.map((alias) =>
    alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  const pattern = new RegExp(
    `\\b(?:${escapedAliases.join("|")})\\b\\s*:?\\s*(\\d{1,5})\\s*\\/\\s*(\\d{1,5})`,
    "i",
  );
  const match = visibleText.replace(/\s+/g, " ").match(pattern);
  return match ? { current: Number(match[1]), maximum: Number(match[2]) } : undefined;
}

function readVisibleSkills(fields: CrisVisibleField[]): Record<string, unknown> {
  const skills: Record<string, { training?: number; other?: number; attribute?: string }> = {};

  for (const field of fields) {
    const context = normalizeKey(field.context ?? "");
    const label = normalizeKey(field.label);
    const skill = ORDER_SKILLS.find((definition) => {
      const key = normalizeKey(definition.label);
      return context.startsWith(key) || label.startsWith(key);
    });
    if (!skill) continue;

    const value = field.value.trim();
    const skillValue = (skills[skill.id] ??= {});
    if (label.includes("treino") || label.includes("training")) {
      const trainingMatch = value.match(/(?:^|\D)(15|10|5|0)(?:\D|$)/);
      const training = readNumber(value) ?? (trainingMatch ? Number(trainingMatch[1]) : undefined);
      if (training !== undefined && TRAINING_LEVELS.includes(training)) {
        skillValue.training = training;
      }
    } else if (label.includes("outros") || label.includes("other")) {
      const other = readNumber(value);
      if (other !== undefined) skillValue.other = other;
    } else if (label.includes("atributo") || label.includes("attribute") || label.includes("dados")) {
      skillValue.attribute = value;
    }
  }

  return skills;
}

export function importCrisVisibleExport(text: string): CrisImportResult {
  if (text.length > MAX_RESPONSE_SIZE) {
    throw new Error("Os dados copiados excedem o limite seguro de 5 MB.");
  }

  let value: unknown;
  try {
    value = JSON.parse(text) as unknown;
  } catch {
    throw new Error("O conteúdo colado não é um JSON válido.");
  }

  if (
    !isObject(value) ||
    value.format !== "rpg-atlas-cris-visible" ||
    value.version !== 1 ||
    typeof value.sourceUrl !== "string" ||
    typeof value.visibleText !== "string" ||
    !Array.isArray(value.fields) ||
    value.fields.length > 2000 ||
    !value.fields.every(isCrisVisibleField)
  ) {
    throw new Error("O JSON colado não tem o formato da ponte local do C.R.I.S.");
  }
  if (value.visibleText.length > MAX_RESPONSE_SIZE) {
    throw new Error("O texto visível excede o limite seguro de 5 MB.");
  }

  const source = parseCrisUrl(value.sourceUrl);
  const fields = value.fields;
  const attributes: Partial<Record<AttributeKey, number>> = {};
  for (const [key, aliases] of Object.entries(ATTRIBUTE_KEYS) as [AttributeKey, string[]][]) {
    const number = readNumber(findVisibleField(fields, aliases));
    if (number !== undefined) attributes[key] = number;
  }

  const resources: Record<string, ResourceValue> = {};
  const health = readVisibleResource(fields, value.visibleText, ["pv", "vida"]);
  const sanity = readVisibleResource(fields, value.visibleText, ["san", "sanidade"]);
  const effort = readVisibleResource(fields, value.visibleText, ["pe", "esforco", "esforço"]);
  if (health) resources.pv = health;
  if (sanity) resources.san = sanity;
  if (effort) resources.pe = effort;

  const candidate = {
    name: findVisibleField(fields, ["personagem", "nome", "character", "name"]),
    playerName: findVisibleField(fields, ["jogador", "player"]),
    origin: findVisibleField(fields, ["origem", "origin"]),
    className: findVisibleField(fields, ["classe", "class"]),
    track: findVisibleField(fields, ["trilha", "track"]),
    rank: findVisibleField(fields, ["patente", "rank"]),
    nex: findVisibleField(fields, ["nex", "nivel de exposicao"]),
    ritualDifficulty: findVisibleField(fields, ["dt de rituais", "dificuldade de rituais", "ritual difficulty"]),
    attributes,
    resources,
    skills: readVisibleSkills(fields),
  };
  return mapCharacterPayload(candidate, source);
}

function readEmbeddedJson(html: string): unknown[] {
  const documentValue = new DOMParser().parseFromString(html, "text/html");
  const scripts = Array.from(
    documentValue.querySelectorAll(
      'script[type="application/json"], script#__NEXT_DATA__, script#__INITIAL_STATE__',
    ),
  );
  const values: unknown[] = [];

  for (const script of scripts) {
    const text = script.textContent?.trim();
    if (!text || text.length > MAX_RESPONSE_SIZE) {
      continue;
    }
    try {
      values.push(JSON.parse(text) as unknown);
    } catch {
      continue;
    }
  }
  return values;
}

async function readLimitedResponse(response: Response): Promise<string> {
  if (!response.body) {
    const text = await response.text();
    if (text.length > MAX_RESPONSE_SIZE) {
      throw new Error("A resposta do C.R.I.S. excede o limite seguro de 5 MB.");
    }
    return text;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalSize = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalSize += value.byteLength;
    if (totalSize > MAX_RESPONSE_SIZE) {
      await reader.cancel();
      throw new Error("A resposta do C.R.I.S. excede o limite seguro de 5 MB.");
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalSize);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

export async function importCrisCharacter(urlValue: string): Promise<CrisImportResult> {
  const source = parseCrisUrl(urlValue);
  let response: Response;

  try {
    response = await fetch(source.url, {
      method: "GET",
      credentials: "include",
      redirect: "error",
      headers: { Accept: "application/json, text/html" },
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new Error("O C.R.I.S. demorou demais para responder. Tente novamente.");
    }
    throw new Error(
      "O navegador não permitiu que o RPG Atlas lesse essa ficha do C.R.I.S. Estar autenticado no site não libera automaticamente o acesso entre sites.",
    );
  }

  if (!response.ok) {
    throw new Error(`O C.R.I.S. respondeu com o erro HTTP ${response.status}.`);
  }

  const contentLength = Number(response.headers.get("content-length") ?? 0);
  if (contentLength > MAX_RESPONSE_SIZE) {
    throw new Error("A resposta do C.R.I.S. excede o limite seguro de 5 MB.");
  }

  const body = await readLimitedResponse(response);

  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  const candidates: unknown[] = [];
  if (contentType.includes("application/json")) {
    try {
      candidates.push(JSON.parse(body) as unknown);
    } catch {
      throw new Error("O C.R.I.S. respondeu com um JSON inválido.");
    }
  } else {
    candidates.push(...readEmbeddedJson(body));
  }

  const characterPayload = candidates
    .map((candidate) => findCharacterObject(candidate))
    .find((candidate) => candidate !== undefined);
  if (characterPayload) {
    return mapCharacterPayload(characterPayload, source);
  }

  throw new Error(
    "O C.R.I.S. carregou a aplicação, mas não expôs os dados da ficha nessa resposta. A URL foi validada; nenhum personagem foi salvo.",
  );
}
