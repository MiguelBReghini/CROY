import { useEffect, useMemo, useState, type FormEvent } from "react";
import AuthPanel from "./AuthPanel";
import {
  ApiRequestError,
  getCharacterStore,
  getCurrentUser,
  logoutRemote,
  saveCharacterStoreRemote,
  type AuthenticatedUser,
} from "./api";
import {
  importCrisCharacter,
  importCrisVisibleExport,
  parseCrisUrl,
  type CrisImportResult,
} from "./crisImporter";
import {
  ATTRIBUTE_LABELS,
  alignResourceAdjustments,
  applyCatalogDefaults,
  calculateCarryingStatus,
  calculateDefense,
  calculateAttackDamageModifier,
  calculateEffectiveAttribute,
  calculateEffectiveMovement,
  calculateEffortPerTurn,
  calculateInventoryCategoryUsage,
  calculateMechanicalModifier,
  calculateMovementSquares,
  calculateRitualDifficulty,
  calculateResourceMaxima,
  calculateSkillDicePool,
  calculateSkillBonus,
  createBlankOrderCharacter,
  cloneOrderCharacter,
  isKnownOrderClass,
  isItemGrade,
  ORDER_CLASSES,
  ITEM_GRADES,
  ORDER_SKILLS,
  getInventoryRankRules,
  rollDamageExpression,
  rollSkillTest,
  TRAINING_LEVELS,
  type DamageRollResult,
  type SkillRollResult,
} from "./orderParanormal";
import {
  createCatalogAbility,
  createCatalogItem,
  ORDER_ITEM_CATALOG,
  ORDER_POWER_CATALOG,
  ORDER_RITUAL_CATALOG,
} from "./orderParanormalCatalog";
import { createCharacterBackup, loadCharacterStore, parseCharacterBackup } from "./storage";
import type {
  AttributeKey,
  CharacterBackup,
  CharacterStore,
  ItemType,
  MechanicalEffect,
  MechanicalEffectTarget,
  OrderCharacter,
  ResourceAdjustments,
  ResourceValue,
  SheetAbility,
  SheetAttack,
  SheetItem,
} from "./types";

type EditorMode = "new" | "edit" | null;
type ResourceKey = keyof OrderCharacter["resources"];

const MECHANICAL_EFFECT_TARGETS: Array<{ value: MechanicalEffectTarget; label: string }> = [
  { value: "attribute:agi", label: "Agilidade" },
  { value: "attribute:for", label: "Força" },
  { value: "attribute:int", label: "Intelecto" },
  { value: "attribute:pre", label: "Presença" },
  { value: "attribute:vig", label: "Vigor" },
  ...ORDER_SKILLS.map((skill) => ({
    value: `skill:${skill.id}` as MechanicalEffectTarget,
    label: `Perícia: ${skill.label}`,
  })),
  ...ORDER_SKILLS.map((skill) => ({
    value: `skillBonusDie:${skill.id}` as MechanicalEffectTarget,
    label: `Dado bônus: ${skill.label}`,
  })),
  { value: "resourceMaximum:health", label: "Máximo de PV" },
  { value: "resourceMaximum:sanity", label: "Máximo de SAN" },
  { value: "resourceMaximum:effort", label: "Máximo de PE" },
  { value: "damagePerAttribute:agi", label: "Dano: + Agilidade por ponto" },
  { value: "damagePerAttribute:for", label: "Dano: + Força por ponto" },
  { value: "damagePerAttribute:int", label: "Dano: + Intelecto por ponto" },
  { value: "damagePerAttribute:pre", label: "Dano: + Presença por ponto" },
  { value: "damagePerAttribute:vig", label: "Dano: + Vigor por ponto" },
  { value: "effortPerTurn", label: "Limite de PE por turno" },
  { value: "defense", label: "Defesa" },
  { value: "movementMeters", label: "Deslocamento (m)" },
  { value: "block", label: "Bloqueio" },
  { value: "dodge", label: "Esquiva" },
  { value: "damage", label: "Dano" },
  { value: "rerollOneD20", label: "Rerrolar um 1 em d20" },
  { value: "ritualDifficulty", label: "DT de rituais" },
];

const ITEM_TYPES: Array<{ value: ItemType; label: string }> = [
  { value: "weapon", label: "Arma" },
  { value: "ammunition", label: "Munição" },
  { value: "protection", label: "Proteção" },
  { value: "general", label: "Geral" },
  { value: "cursed", label: "Item amaldiçoado" },
];

interface MechanicalEffectsEditorProps {
  title: string;
  effects?: MechanicalEffect[];
  onChange: (effects: MechanicalEffect[]) => void;
}

function MechanicalEffectsEditor({ title, effects = [], onChange }: MechanicalEffectsEditorProps) {
  function updateEffect(index: number, patch: Partial<MechanicalEffect>) {
    onChange(effects.map((effect, effectIndex) =>
      effectIndex === index ? { ...effect, ...patch } : effect,
    ));
  }

  return (
    <div className="mechanical-effects">
      <div className="section-heading-row compact-heading">
        <h4>{title}</h4>
        <button
          className="button button-outline"
          type="button"
          onClick={() => onChange([
            ...effects,
            {
              id: crypto.randomUUID(),
              target: "defense",
              value: 1,
              active: true,
            },
          ])}
        >
          Adicionar efeito
        </button>
      </div>
      <p className="effect-help">
        Efeitos ativos entram nos cálculos; efeitos de itens só contam quando equipados. Use Aplicar para bônus condicionais.
      </p>
      {effects.length === 0 ? (
        <p className="empty-inline">Nenhum efeito mecânico configurado.</p>
      ) : (
        <div className="effect-list">
          {effects.map((effect, index) => (
            <div className="effect-row" key={effect.id}>
              <label className="field">
                <span>Modificador</span>
                <select
                  value={effect.target}
                  onChange={(event) => {
                    const target = MECHANICAL_EFFECT_TARGETS.find(
                      (option) => option.value === event.target.value,
                    )?.value;
                    if (target) {
                      updateEffect(index, {
                        target,
                        ...(target.startsWith("skillBonusDie:") && effect.value < 2
                          ? { value: 6 }
                          : {}),
                      });
                    }
                  }}
                >
                  {MECHANICAL_EFFECT_TARGETS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
              <Field
                label={effect.target.startsWith("skillBonusDie:") ? "Lados do dado" : "Valor"}
                type="number"
                step={1}
                value={effect.value}
                onChange={(value) => updateEffect(index, { value: readNumber(value) })}
              />
              <Field
                label="Nota / duração"
                value={effect.note ?? ""}
                onChange={(note) => updateEffect(index, { note })}
              />
              <label className="effect-active">
                <input
                  type="checkbox"
                  checked={effect.active !== false}
                  onChange={(event) => updateEffect(index, { active: event.target.checked })}
                />
                Aplicar
              </label>
              <button
                className="remove-entry"
                type="button"
                aria-label="Remover efeito"
                onClick={() => onChange(effects.filter((_, effectIndex) => effectIndex !== index))}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface FieldProps {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: "text" | "number";
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  list?: string;
  readOnly?: boolean;
  wide?: boolean;
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  min,
  max,
  step,
  list,
  readOnly = false,
  wide = false,
}: FieldProps) {
  return (
    <label className={`field${wide ? " field-wide" : ""}`}>
      <span>{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        list={list}
        readOnly={readOnly}
      />
    </label>
  );
}

interface TextAreaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  wide?: boolean;
}

function TextArea({ label, value, onChange, rows = 3, wide = false }: TextAreaProps) {
  return (
    <label className={`field${wide ? " field-wide" : ""}`}>
      <span>{label}</span>
      <textarea rows={rows} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function readNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function getInitialAttributePointsRemaining(attributes: OrderCharacter["attributes"]): number {
  const loweredAttributes = Object.values(attributes).filter((value) => value === 0).length;
  const spentPoints = Object.values(attributes).reduce(
    (total, value) => total + Math.max(0, value - 1),
    0,
  );
  return 4 + (loweredAttributes > 0 ? 1 : 0) - spentPoints;
}

function getClassSkillGuidance(className: string, intelligence: number): string {
  const normalizedClass = className.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (normalizedClass === "combatente") {
    return `Combatente: Luta ou Pontaria, Fortitude ou Reflexos, e ${1 + intelligence} perícia(s) à escolha.`;
  }
  if (normalizedClass === "especialista") {
    return `Especialista: ${7 + intelligence} perícia(s) à escolha.`;
  }
  if (normalizedClass === "ocultista") {
    return `Ocultista: Ocultismo, Vontade e ${3 + intelligence} perícia(s) à escolha.`;
  }
  return "Escolha as perícias da classe e da origem na tabela abaixo.";
}

function mergeImportedCharacter(
  existing: OrderCharacter,
  imported: OrderCharacter,
  recognizedFields: string[],
): OrderCharacter {
  const merged = cloneOrderCharacter(existing);
  const has = (field: string) => recognizedFields.includes(field);

  if (has("nome")) merged.name = imported.name;
  if (has("jogador")) merged.playerName = imported.playerName;
  if (has("origem")) merged.origin = imported.origin;
  if (has("classe")) merged.className = imported.className;
  if (has("trilha")) merged.track = imported.track;
  if (has("patente")) merged.rank = imported.rank;
  if (has("NEX")) merged.nex = imported.nex;
  if (has("DT rituais")) merged.ritualDifficulty = imported.ritualDifficulty;
  for (const key of Object.keys(ATTRIBUTE_LABELS) as Array<keyof typeof ATTRIBUTE_LABELS>) {
    if (has(key.toUpperCase())) merged.attributes[key] = imported.attributes[key];
  }
  if (has("PV")) merged.resources.health = { ...imported.resources.health };
  if (has("SAN")) merged.resources.sanity = { ...imported.resources.sanity };
  if (has("PE")) merged.resources.effort = { ...imported.resources.effort };
  if (has("perícias")) {
    for (const [skillId, skill] of Object.entries(imported.skills)) {
      merged.skills[skillId] = {
        ...merged.skills[skillId],
        ...skill,
      };
    }
  }

  const aligned = alignResourceAdjustments(merged, [
    ...(has("PV") ? ["health" as const] : []),
    ...(has("SAN") ? ["sanity" as const] : []),
    ...(has("PE") ? ["effort" as const] : []),
  ]);
  return {
    ...aligned,
    source: imported.source,
    updatedAt: new Date().toISOString(),
  };
}

function alignCurrentResources(
  previous: OrderCharacter,
  next: OrderCharacter,
): OrderCharacter {
  const previousMaxima = calculateResourceMaxima(previous);
  const nextMaxima = calculateResourceMaxima(next);
  const resources = { ...next.resources };

  for (const key of ["health", "sanity", "effort"] as const) {
    const wasFull = previous.resources[key].current >= previousMaxima[key];
    resources[key] = {
      ...next.resources[key],
      current: wasFull
        ? nextMaxima[key]
        : Math.min(next.resources[key].current, nextMaxima[key]),
    };
  }

  return { ...next, resources };
}

function downloadJsonBackup(backup: CharacterBackup, filename: string): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const downloadUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = downloadUrl;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
}

function App() {
  const [store, setStore] = useState<CharacterStore>({
    version: 2,
    characters: [],
    archivedCharacters: [],
  });
  const [isReady, setIsReady] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<AuthenticatedUser | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [editorMode, setEditorMode] = useState<EditorMode>(null);
  const [draft, setDraft] = useState<OrderCharacter | null>(null);
  const [crisUrl, setCrisUrl] = useState("");
  const [crisBridgeJson, setCrisBridgeJson] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [notice, setNotice] = useState("");
  const [lastSkillRoll, setLastSkillRoll] = useState<{
    label: string;
    result: SkillRollResult;
  } | null>(null);
  const [rollError, setRollError] = useState("");
  const [lastAttackRoll, setLastAttackRoll] = useState<
    | { attackId: string; kind: "attack"; result: SkillRollResult }
    | { attackId: string; kind: "damage"; result: DamageRollResult }
    | null
  >(null);
  const [attackRollError, setAttackRollError] = useState("");
  const [lastRitualRoll, setLastRitualRoll] = useState<{
    abilityId: string;
    variantId: string | null;
    result: DamageRollResult;
  } | null>(null);
  const [ritualRollError, setRitualRollError] = useState("");

  const characters = useMemo(
    () => [...store.characters].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [store.characters],
  );
  const calculatedResources = draft ? calculateResourceMaxima(draft) : null;
  const hasKnownClass = draft ? isKnownOrderClass(draft.className) : false;
  const isStartingBuild = !!draft && editorMode === "new" && !draft.source && draft.nex <= 5;
  const attributePointsRemaining = draft
    ? getInitialAttributePointsRemaining(draft.attributes)
    : 0;
  const loweredAttributeCount = draft
    ? Object.values(draft.attributes).filter((value) => value === 0).length
    : 0;
  const carryingStatus = draft ? calculateCarryingStatus(draft) : null;
  const inventoryRankRules = draft ? getInventoryRankRules(draft.rank) : undefined;
  const inventoryCategoryUsage = draft ? calculateInventoryCategoryUsage(draft.items) : null;

  useEffect(() => {
    let active = true;

    async function initializeSession() {
      try {
        const user = await getCurrentUser();
        if (!active) return;
        if (!user) return;

        setAuthUser(user);
        const remoteStore = await getCharacterStore();
        if (!active) return;
        setStore(remoteStore);
        setIsReady(true);
      } catch (error) {
        if (active) {
          setStorageError(
            error instanceof Error ? error.message : "Não foi possível conectar à API.",
          );
        }
      } finally {
        if (active) setAuthReady(true);
      }
    }

    void initializeSession();
    return () => {
      active = false;
    };
  }, []);

  async function loadRemoteStore() {
    setIsReady(false);
    try {
      const remoteStore = await getCharacterStore();
      setStore(remoteStore);
      setStorageError("");
      setIsReady(true);
    } catch (error) {
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        setAuthUser(null);
      }
      setStorageError(error instanceof Error ? error.message : "Não foi possível carregar as fichas.");
      throw error;
    }
  }

  async function handleAuthenticated(user: AuthenticatedUser) {
    setAuthUser(user);
    await loadRemoteStore();
  }

  async function signOut() {
    try {
      await logoutRemote();
      setAuthUser(null);
      setIsReady(false);
      setStore({ version: 2, characters: [], archivedCharacters: [] });
      setStorageError("");
      setNotice("");
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Não foi possível encerrar a sessão.");
    }
  }

  function updateDraft(patch: Partial<OrderCharacter>) {
    setDraft((current) => (current ? { ...current, ...patch } : current));
  }

  function updateDraftWithResourceAlignment(patch: Partial<OrderCharacter>) {
    setDraft((current) =>
      current ? alignCurrentResources(current, { ...current, ...patch }) : current,
    );
  }

  function updateProgression(patch: {
    className?: string;
    nex?: number;
    attributes?: OrderCharacter["attributes"];
  }) {
    setDraft((current) => {
      if (!current) return current;

      const next = {
        ...current,
        ...patch,
        ...(patch.attributes ? { attributes: { ...current.attributes, ...patch.attributes } } : {}),
      };
      if (editorMode !== "new" || !isKnownOrderClass(next.className)) return next;

      const previousMaxima = calculateResourceMaxima(current);
      const nextMaxima = calculateResourceMaxima(next);
      const resources = { ...next.resources };
      for (const key of ["health", "sanity", "effort"] as const) {
        const wasFull = current.resources[key].current >= previousMaxima[key];
        resources[key] = {
          ...current.resources[key],
          current:
            !isKnownOrderClass(current.className) || wasFull
              ? nextMaxima[key]
              : Math.min(current.resources[key].current, nextMaxima[key]),
        };
      }

      return { ...next, resources };
    });
  }

  function startNewCharacter() {
    setDraft(createBlankOrderCharacter());
    setEditorMode("new");
    setImportError("");
    setNotice("");
    setLastSkillRoll(null);
    setRollError("");
    setLastAttackRoll(null);
    setAttackRollError("");
  }

  function startEditing(character: OrderCharacter) {
    setDraft(cloneOrderCharacter(applyCatalogDefaults(character)));
    setEditorMode("edit");
    setImportError("");
    setNotice("");
    setLastSkillRoll(null);
    setRollError("");
    setLastAttackRoll(null);
    setAttackRollError("");
  }

  function cancelEditing() {
    setDraft(null);
    setEditorMode(null);
    setImportError("");
  }

  async function persistStore(nextStore: CharacterStore, successMessage: string) {
    if (isSaving) return false;
    setIsSaving(true);
    try {
      await saveCharacterStoreRemote(nextStore);
      setStore(nextStore);
      setStorageError("");
      setNotice(successMessage);
      return true;
    } catch (error) {
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        setAuthUser(null);
        setIsReady(false);
      }
      setStorageError(error instanceof Error ? error.message : "Não foi possível salvar as fichas.");
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function saveCharacter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !isReady || storageError) {
      return;
    }

    const name = draft.name.trim();
    if (!name) {
      setImportError("Informe o nome do agente antes de salvar.");
      return;
    }
    if (isStartingBuild && (attributePointsRemaining < 0 || loweredAttributeCount > 1)) {
      setImportError("Distribua até 4 pontos de atributo; você pode reduzir apenas um atributo a 0 para ganhar 1 ponto adicional.");
      return;
    }

    const resourceMaxima = calculateResourceMaxima(draft);
    const savedCharacter = {
      ...draft,
      name,
      playerName: draft.playerName.trim(),
      effortPerTurn: calculateEffortPerTurn(draft),
      resources: {
        health: { ...draft.resources.health, maximum: resourceMaxima.health },
        sanity: { ...draft.resources.sanity, maximum: resourceMaxima.sanity },
        effort: { ...draft.resources.effort, maximum: resourceMaxima.effort },
      },
      updatedAt: new Date().toISOString(),
    };
    const alreadyExists = store.characters.some((character) => character.id === savedCharacter.id);
    const nextStore: CharacterStore = {
      ...store,
      characters: alreadyExists
        ? store.characters.map((character) =>
            character.id === savedCharacter.id ? savedCharacter : character,
          )
        : [savedCharacter, ...store.characters],
    };

    if (await persistStore(nextStore, "Ficha salva na sua conta.")) {
      setDraft(null);
      setEditorMode(null);
      setImportError("");
    }
  }

  async function deleteCharacter(character: OrderCharacter) {
    if (!window.confirm(`Excluir permanentemente a ficha de ${character.name}?`)) {
      return;
    }

    const nextStore: CharacterStore = {
      ...store,
      characters: store.characters.filter((item) => item.id !== character.id),
    };
    await persistStore(nextStore, "Ficha excluída.");
  }

  async function duplicateCharacter(character: OrderCharacter) {
    const duplicate = cloneOrderCharacter(character);
    duplicate.id = crypto.randomUUID();
    duplicate.name = `${character.name} (cópia)`;
    duplicate.createdAt = new Date().toISOString();
    duplicate.updatedAt = duplicate.createdAt;

    const nextStore = { ...store, characters: [duplicate, ...store.characters] };
    if (await persistStore(nextStore, "Cópia da ficha criada.")) {
      startEditing(duplicate);
    }
  }

  function reviewImportedCharacter(result: CrisImportResult) {
    const importedCharacter = applyCatalogDefaults(result.character);
    const sourceCharacterId = importedCharacter.source?.characterId;
    if (importedCharacter.source?.url) {
      setCrisUrl(importedCharacter.source.url);
    }
    const existing = sourceCharacterId
      ? store.characters.find((character) => character.source?.characterId === sourceCharacterId)
      : undefined;

    if (existing) {
      setDraft(mergeImportedCharacter(existing, importedCharacter, result.recognizedFields));
      setEditorMode("edit");
      setNotice("Ficha local encontrada. Revise os campos reconhecidos antes de salvar as alterações.");
    } else {
      setDraft(importedCharacter);
      setEditorMode("new");
      setNotice(
        `O C.R.I.S. forneceu ${result.recognizedFields.length} campos reconhecidos. Revise a ficha antes de salvar.`,
      );
    }
  }

  async function recoverFromCris(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsImporting(true);
    setImportError("");
    setNotice("");

    try {
      const source = parseCrisUrl(crisUrl.trim());
      reviewImportedCharacter(await importCrisCharacter(source.url));
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Não foi possível recuperar esta ficha do C.R.I.S.");
    } finally {
      setIsImporting(false);
    }
  }

  function recoverFromBridge() {
    setImportError("");
    setNotice("");

    try {
      reviewImportedCharacter(importCrisVisibleExport(crisBridgeJson));
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Não foi possível ler os dados copiados do C.R.I.S.");
    }
  }

  function exportBackup() {
    try {
      const backup = createCharacterBackup(store);
      downloadJsonBackup(backup, `ordem-paranormal-${new Date().toISOString().slice(0, 10)}.json`);
      setNotice("Cópia de segurança baixada.");
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Não foi possível exportar a cópia de segurança.");
    }
  }

  function exportCharacter(character: OrderCharacter) {
    try {
      const backup = createCharacterBackup({
        version: 2,
        characters: [character],
        archivedCharacters: [],
      });
      const safeName = character.name
        .trim()
        .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
        .replace(/\s+/g, "-")
        .slice(0, 80) || "agente";
      downloadJsonBackup(
        backup,
        `ordem-paranormal-${safeName}-${new Date().toISOString().slice(0, 10)}.json`,
      );
      setNotice(`JSON de ${character.name} baixado. Use “Restaurar cópia JSON” para recuperá-lo.`);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Não foi possível exportar esta ficha.");
    }
  }

  async function importLocalCharacters() {
    setImportError("");
    try {
      const localStore = loadCharacterStore();
      const currentCharacterIds = new Set(store.characters.map((character) => character.id));
      const currentArchivedIds = new Set(store.archivedCharacters.map((character) => character.id));
      const newCharacters = localStore.characters.filter(
        (character) => !currentCharacterIds.has(character.id),
      );
      const newArchivedCharacters = localStore.archivedCharacters.filter(
        (character) => !currentArchivedIds.has(character.id),
      );

      if (newCharacters.length + newArchivedCharacters.length === 0) {
        setNotice("Não há fichas novas neste navegador para importar.");
        return;
      }

      if (!window.confirm(
        `Importar ${newCharacters.length} ficha(s) ativa(s) e ${newArchivedCharacters.length} ficha(s) arquivada(s) para esta conta?`,
      )) {
        return;
      }

      const nextStore: CharacterStore = {
        version: 2,
        characters: [...newCharacters, ...store.characters],
        archivedCharacters: [...newArchivedCharacters, ...store.archivedCharacters],
      };
      await persistStore(
        nextStore,
        `${newCharacters.length + newArchivedCharacters.length} ficha(s) importada(s) deste navegador.`,
      );
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Não foi possível ler as fichas deste navegador.");
    }
  }

  async function importBackup(file: File | undefined) {
    if (!file) return;
    setImportError("");

    try {
      if (file.size > 10 * 1024 * 1024) {
        throw new Error("O arquivo excede o limite de 10 MB.");
      }
      const imported = parseCharacterBackup(await file.text());
      const currentIds = new Set(store.characters.map((character) => character.id));
      const archivedIds = new Set(store.archivedCharacters.map((character) => character.id));
      const newCharacters = imported.characters.filter((character) => !currentIds.has(character.id));
      const newArchived = imported.archivedCharacters.filter((character) => !archivedIds.has(character.id));
      const nextStore = {
        version: 2 as const,
        characters: [...newCharacters, ...store.characters],
        archivedCharacters: [...newArchived, ...store.archivedCharacters],
      };

      await persistStore(
        nextStore,
        newCharacters.length > 0
          ? `${newCharacters.length} ficha(s) de Ordem Paranormal restaurada(s).`
          : "A cópia foi lida; não havia novas fichas para adicionar.",
      );
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Não foi possível importar esta cópia.");
    }
  }

  function updateAttribute(key: keyof OrderCharacter["attributes"], value: string) {
    if (!draft) return;
    updateProgression({
      attributes: { ...draft.attributes, [key]: readNumber(value) },
    });
  }

  function updateResource(key: ResourceKey, field: keyof ResourceValue, value: string) {
    setDraft((current) =>
      current
        ? {
            ...current,
            resources: {
              ...current.resources,
              [key]: { ...current.resources[key], [field]: readNumber(value) },
            },
          }
        : current,
    );
  }

  function updateSkill(skillId: string, field: "training" | "other", value: string) {
    setDraft((current) =>
      current
        ? {
            ...current,
            skills: {
              ...current.skills,
              [skillId]: {
                ...(current.skills[skillId] ?? { training: 0, other: 0 }),
                [field]: readNumber(value),
              },
            },
          }
        : current,
    );
  }

  function updateSkillAttribute(skillId: string, value: string) {
    if (!Object.prototype.hasOwnProperty.call(ATTRIBUTE_LABELS, value)) {
      return;
    }

    setDraft((current) =>
      current
        ? {
            ...current,
            skills: {
              ...current.skills,
              [skillId]: {
                ...(current.skills[skillId] ?? { training: 0, other: 0 }),
                attribute: value as AttributeKey,
              },
            },
          }
        : current,
    );
  }

  function updateResourceAdjustment(
    key: keyof ResourceAdjustments,
    value: string,
  ) {
    setDraft((current) =>
      current
        ? {
            ...current,
            resourceAdjustments: {
              ...current.resourceAdjustments,
              [key]: readNumber(value),
            },
          }
        : current,
    );
  }

  function rollSkill(skillId: string, label: string) {
    if (!draft) return;
    setRollError("");
    try {
      setLastSkillRoll({ label, result: rollSkillTest(draft, skillId) });
    } catch (error) {
      setRollError(error instanceof Error ? error.message : "Não foi possível rolar esta perícia.");
    }
  }

  function rollAttack(attack: SheetAttack) {
    if (!draft) return;
    setAttackRollError("");
    try {
      setLastAttackRoll({
        attackId: attack.id,
        kind: "attack",
        result: rollSkillTest(draft, attack.skillId ?? "shooting", attack.bonus),
      });
    } catch (error) {
      setAttackRollError(error instanceof Error ? error.message : "Não foi possível rolar o ataque.");
    }
  }

  function rollAttackDamage(attack: SheetAttack) {
    if (!draft) return;
    setAttackRollError("");
    try {
      setLastAttackRoll({
        attackId: attack.id,
        kind: "damage",
        result: rollDamageExpression(
          attack.damage,
          calculateAttackDamageModifier(draft, attack),
        ),
      });
    } catch (error) {
      setAttackRollError(error instanceof Error ? error.message : "Não foi possível rolar o dano.");
    }
  }

  function rollRitualDamage(abilityId: string, expression: string, variantId: string | null) {
    setRitualRollError("");
    try {
      setLastRitualRoll({
        abilityId,
        variantId,
        result: rollDamageExpression(expression),
      });
    } catch (error) {
      setRitualRollError(error instanceof Error ? error.message : "Não foi possível rolar o dano do ritual.");
    }
  }

  function updateAttack(index: number, patch: Partial<SheetAttack>) {
    setDraft((current) =>
      current
        ? {
            ...current,
            attacks: current.attacks.map((attack, itemIndex) =>
              itemIndex === index ? { ...attack, ...patch } : attack,
            ),
          }
        : current,
    );
  }

  function updateItem(index: number, patch: Partial<SheetItem>) {
    setDraft((current) =>
      current
        ? alignCurrentResources(current, {
            ...current,
            items: current.items.map((item, itemIndex) =>
              itemIndex === index ? { ...item, ...patch } : item,
            ),
          })
        : current,
    );
  }

  function updateAbility(
    list: "powers" | "rituals",
    index: number,
    patch: Partial<SheetAbility>,
  ) {
    setDraft((current) =>
      current
        ? alignCurrentResources(current, {
            ...current,
            [list]: current[list].map((ability, itemIndex) =>
              itemIndex === index ? { ...ability, ...patch } : ability,
            ),
          })
        : current,
    );
  }

  function addAttack() {
    if (!draft) return;
    updateDraft({
      attacks: [
        ...draft.attacks,
        {
          id: crypto.randomUUID(),
          name: "",
          skillId: "shooting",
          bonus: 0,
          damage: "",
          critical: "",
          range: "",
          notes: "",
        },
      ],
    });
  }

  function addItem() {
    if (!draft) return;
    updateDraft({
      items: [
        ...draft.items,
        {
          id: crypto.randomUUID(),
          name: "",
          category: "",
          type: "general",
          grade: "I",
          quantity: 1,
          spaces: 0,
          notes: "",
          equipped: false,
          effects: [],
        },
      ],
    });
  }

  function addCatalogItem(catalogId: string) {
    if (!draft) return;
    const item = createCatalogItem(catalogId);
    if (!item) {
      setImportError("Não foi possível encontrar esse item no catálogo.");
      return;
    }

    updateDraft({ items: [...draft.items, item] });
    setImportError("");
    setNotice(`${item.name} adicionado ao inventário. Revise e equipe se necessário.`);
  }

  function addAttackFromItem(item: SheetItem) {
    if (!draft || item.type !== "weapon" || !item.damage) return;
    updateDraft({
      attacks: [
        ...draft.attacks,
        {
          id: crypto.randomUUID(),
          itemId: item.id,
          name: item.name,
          skillId: item.skillId ?? "shooting",
          bonus: 0,
          damage: item.damage,
          critical: item.critical ?? "",
          range: item.range ?? "",
          notes: item.ammunition ? `Munição: ${item.ammunition}` : "",
        },
      ],
    });
    setNotice(`Ataque de ${item.name} criado a partir do inventário.`);
  }

  function addAbility(list: "powers" | "rituals") {
    if (!draft) return;
    updateDraft({
      [list]: [
        ...draft[list],
        {
          id: crypto.randomUUID(),
          name: "",
          category: "",
          cost: "",
          description: "",
          page: "",
          effects: [],
          ...(list === "rituals" ? { variants: [] } : {}),
        },
      ],
    });
  }

  function addCatalogAbility(list: "powers" | "rituals", catalogId: string) {
    if (!draft) return;
    const catalog = list === "powers" ? ORDER_POWER_CATALOG : ORDER_RITUAL_CATALOG;
    const ability = createCatalogAbility(catalog, catalogId);
    if (!ability) {
      setImportError("Não foi possível encontrar essa entrada no catálogo.");
      return;
    }

    updateDraftWithResourceAlignment({ [list]: [...draft[list], ability] });
    setImportError("");
    setNotice(`${ability.name} adicionado. Revise os custos e as condições antes de usar.`);
  }

  function updateRitualVariant(
    abilityIndex: number,
    variantIndex: number,
    patch: Partial<NonNullable<SheetAbility["variants"]>[number]>,
  ) {
    setDraft((current) =>
      current
        ? {
            ...current,
            rituals: current.rituals.map((ritual, index) =>
              index === abilityIndex
                ? {
                    ...ritual,
                    variants: (ritual.variants ?? []).map((variant, itemIndex) =>
                      itemIndex === variantIndex ? { ...variant, ...patch } : variant,
                    ),
                  }
                : ritual,
            ),
          }
        : current,
    );
  }

  function addRitualVariant(abilityIndex: number) {
    setDraft((current) =>
      current
        ? {
            ...current,
            rituals: current.rituals.map((ritual, index) =>
              index === abilityIndex
                ? {
                    ...ritual,
                    variants: [
                      ...(ritual.variants ?? []),
                      {
                        id: crypto.randomUUID(),
                        name: "",
                        cost: "",
                        damage: "",
                        requirement: "",
                      },
                    ],
                  }
                : ritual,
            ),
          }
        : current,
    );
  }

  function removeRitualVariant(abilityIndex: number, variantId: string) {
    setDraft((current) =>
      current
        ? {
            ...current,
            rituals: current.rituals.map((ritual, index) =>
              index === abilityIndex
                ? {
                    ...ritual,
                    variants: (ritual.variants ?? []).filter((variant) => variant.id !== variantId),
                  }
                : ritual,
            ),
          }
        : current,
    );
  }

  function removeEntry(list: "attacks" | "items" | "powers" | "rituals", id: string) {
    if (!draft) return;
    updateDraft({ [list]: draft[list].filter((entry) => entry.id !== id) });
  }

  const sourceLink = (() => {
    try {
      return crisUrl ? parseCrisUrl(crisUrl).url : "";
    } catch {
      return "";
    }
  })();

  if (!authReady) {
    return (
      <main className="app-shell auth-shell">
        <p className="auth-loading" role="status">Conectando ao RPG Atlas…</p>
      </main>
    );
  }

  if (!authUser) {
    return (
      <main className="app-shell auth-shell">
        <header className="topbar">
          <a className="brand" href="/" aria-label="Início do RPG Atlas">
            <span className="brand-mark">OP</span>
            <span>Ordem Paranormal</span>
          </a>
        </header>
        <AuthPanel onAuthenticated={handleAuthenticated} serverError={storageError} />
      </main>
    );
  }

  if (!isReady) {
    return (
      <main className="app-shell auth-shell">
        <header className="topbar">
          <a className="brand" href="/" aria-label="Início do RPG Atlas">
            <span className="brand-mark">OP</span>
            <span>Ordem Paranormal</span>
          </a>
          <button className="button button-quiet" onClick={signOut}>Sair</button>
        </header>
        <section className="auth-panel">
          <h1>Não foi possível carregar suas fichas</h1>
          {storageError && <p className="form-error" role="alert">{storageError}</p>}
          <button className="button button-primary" onClick={() => void loadRemoteStore()}>
            Tentar novamente
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Início do RPG Atlas">
          <span className="brand-mark">OP</span>
          <span>Ordem Paranormal</span>
        </a>
        <div className="account-actions">
          <span className="local-badge"><span /> {authUser.email}</span>
          <button className="button button-quiet" onClick={signOut}>Sair</button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">ARQUIVO DE AGENTES</p>
          <h1>Seu agente, pronto para a próxima missão.</h1>
          <p className="hero-description">
            Crie e organize fichas de Ordem Paranormal. Suas alterações são salvas na sua conta.
          </p>
        </div>
        <div className="hero-actions">
          <button
            className="button button-quiet"
            onClick={importLocalCharacters}
            disabled={!isReady || isSaving || !!storageError}
          >
            Importar deste navegador
          </button>
          <button className="button button-quiet" onClick={exportBackup} disabled={!isReady || !!storageError}>
            Exportar cópia
          </button>
          <button className="button button-primary" onClick={startNewCharacter} disabled={!isReady || !!storageError}>
            <span aria-hidden="true">＋</span> Novo agente
          </button>
        </div>
      </section>

      <section className="import-panel" aria-labelledby="cris-title">
        <div className="import-heading">
          <div>
            <p className="section-kicker">RECUPERAÇÃO PRIORITÁRIA</p>
            <h2 id="cris-title">Trazer agente do C.R.I.S.</h2>
          </div>
          <span className="cris-mark">C.R.I.S.</span>
        </div>
        <form className="import-form" onSubmit={recoverFromCris}>
          <label className="sr-only" htmlFor="cris-url">URL da ficha de agente no C.R.I.S.</label>
          <input
            id="cris-url"
            type="url"
            required
            placeholder="https://crisordemparanormal.com/agente/..."
            value={crisUrl}
            onChange={(event) => {
              setCrisUrl(event.target.value);
              setImportError("");
            }}
          />
          <button className="button button-primary" type="submit" disabled={!isReady || isImporting || !!storageError}>
            {isImporting ? "Consultando o C.R.I.S. ..." : "Recuperar ficha"}
          </button>
        </form>
        <p className="helper-text">
          A recuperação tenta ler os dados entregues pela página do C.R.I.S. usando sua sessão atual.
          Se o navegador ou o site impedir a leitura entre domínios, nenhum dado será salvo; nesse caso,
          você ainda pode abrir a ficha e completar os campos manualmente.
        </p>
        <details className="bridge-import">
          <summary>Importar pela ponte local do C.R.I.S.</summary>
          <p>
            Copie os dados com o complemento local e cole o JSON abaixo. A prévia só inclui os campos que o
            complemento conseguiu identificar; revise tudo antes de salvar.
          </p>
          <label className="field">
            <span>JSON copiado do C.R.I.S.</span>
            <textarea
              rows={4}
              value={crisBridgeJson}
              onChange={(event) => setCrisBridgeJson(event.target.value)}
              placeholder="Cole aqui os dados copiados pelo complemento"
            />
          </label>
          <button
            className="button button-outline"
            type="button"
            onClick={recoverFromBridge}
            disabled={!crisBridgeJson.trim() || !isReady || !!storageError}
          >
            Analisar dados copiados
          </button>
        </details>
        {sourceLink && (
          <a className="source-open-link" href={sourceLink} target="_blank" rel="noreferrer">
            Abrir ficha no C.R.I.S. em outra aba
          </a>
        )}
        {importError && <p className="form-error" role="alert">{importError}</p>}
      </section>

      {storageError && (
        <div className="alert alert-error" role="alert">
          <strong>Não foi possível sincronizar as fichas.</strong> {storageError}{" "}
          <button type="button" onClick={() => void loadRemoteStore()}>Tentar novamente</button>
        </div>
      )}
      {store.archivedCharacters.length > 0 && (
        <p className="archive-notice">
          Existem {store.archivedCharacters.length} registro(s) de outros sistemas preservados na cópia de segurança.
        </p>
      )}

      {editorMode && draft && (
        <section className="editor-panel" aria-labelledby="editor-title">
          <div className="form-heading">
            <div>
              <p className="section-kicker">{editorMode === "edit" ? "FICHA DO AGENTE" : "NOVA MISSÃO"}</p>
              <h2 id="editor-title">{editorMode === "edit" ? "Editar ficha" : "Criar agente"}</h2>
            </div>
            <button className="icon-button" type="button" onClick={cancelEditing} aria-label="Fechar editor">×</button>
          </div>

          <form onSubmit={saveCharacter}>
            <datalist id="order-paranormal-classes">
              {ORDER_CLASSES.map((className) => <option key={className} value={className} />)}
            </datalist>
            <datalist id="order-paranormal-ranks">
              {["Recruta", "Operador", "Agente especial", "Oficial de operações", "Agente de elite"].map((rank) => (
                <option key={rank} value={rank} />
              ))}
            </datalist>
            <section className="sheet-section">
              <h3>Identificação e progressão</h3>
              <div className="form-grid">
                <Field label="Nome do agente *" value={draft.name} onChange={(value) => updateDraft({ name: value })} wide />
                <Field label="Jogador" value={draft.playerName} onChange={(value) => updateDraft({ playerName: value })} />
                <Field label="Origem" value={draft.origin} onChange={(value) => updateDraft({ origin: value })} />
                <Field
                  label="Classe"
                  value={draft.className}
                  onChange={(value) => updateProgression({ className: value })}
                  placeholder="Combatente, Especialista ou Ocultista"
                  list="order-paranormal-classes"
                />
                <Field label="Trilha" value={draft.track} onChange={(value) => updateDraft({ track: value })} />
                <Field label="Patente" value={draft.rank} onChange={(value) => updateDraft({ rank: value })} list="order-paranormal-ranks" />
                <Field
                  label="NEX (%)"
                  type="number"
                  min={0}
                  max={99}
                  step={1}
                  value={draft.nex}
                  onChange={(value) => updateProgression({ nex: readNumber(value) })}
                />
                <div className="derived-field">
                  <span>Nível de exposição</span>
                  <strong>{Math.floor(draft.nex / 5)}</strong>
                  <small>Referência calculada a partir do NEX</small>
                </div>
              </div>
              <MechanicalEffectsEditor
                title="Efeitos da origem"
                effects={draft.originEffects}
                onChange={(originEffects) => updateDraftWithResourceAlignment({ originEffects })}
              />
              <MechanicalEffectsEditor
                title="Efeitos da trilha"
                effects={draft.trackEffects}
                onChange={(trackEffects) => updateDraftWithResourceAlignment({ trackEffects })}
              />
              {!hasKnownClass && (
                <div className="progression-preview">
                  <p>
                    Escolha uma classe para aplicar os máximos automaticamente. Com os atributos e NEX atuais:
                  </p>
                  <div className="progression-preview-grid">
                    {ORDER_CLASSES.map((className) => {
                      const maxima = calculateResourceMaxima({ ...draft, className });
                      return (
                        <div key={className}>
                          <strong>{className}</strong>
                          <span>PV {maxima.health} · SAN {maxima.sanity} · PE {maxima.effort}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            <section className="sheet-section">
              <h3>Atributos</h3>
              <p className="section-help">
                O atributo define os dados do teste; com atributo 0, role 2d20 e use o menor resultado.
              </p>
              <div className="attribute-grid">
                {(Object.keys(ATTRIBUTE_LABELS) as Array<keyof typeof ATTRIBUTE_LABELS>).map((key) => (
                  <Field
                    key={key}
                    label={ATTRIBUTE_LABELS[key]}
                    type="number"
                    min={0}
                    max={isStartingBuild ? 3 : 5}
                    step={1}
                    value={draft.attributes[key]}
                    onChange={(value) => updateAttribute(key, value)}
                  />
                ))}
              </div>
              <p className="section-help">
                Atributos efetivos com efeitos:{" "}
                {(Object.keys(ATTRIBUTE_LABELS) as AttributeKey[])
                  .map((key) => `${ATTRIBUTE_LABELS[key]} ${calculateEffectiveAttribute(draft, key)}`)
                  .join(" · ")}
              </p>
              {isStartingBuild && (
                <div className={`attribute-budget${attributePointsRemaining < 0 || loweredAttributeCount > 1 ? " attribute-budget-error" : ""}`}>
                  <strong>{attributePointsRemaining} ponto(s) de atributo restante(s)</strong>
                  <span>
                    Na criação inicial: todos começam em 1, distribua 4 pontos, máximo 3 por atributo.
                    Reduzir um atributo a 0 concede 1 ponto adicional.
                  </span>
                </div>
              )}
            </section>

            <section className="sheet-section">
              <h3>Recursos e combate</h3>
              <div className="resource-grid">
                {([
                  ["health", "Pontos de vida (PV)"],
                  ["sanity", "Sanidade (SAN)"],
                  ["effort", "Pontos de esforço (PE)"],
                ] as Array<[ResourceKey, string]>).map(([key, label]) => (
                  <fieldset className={`resource-card resource-${key}`} key={key}>
                    <legend>{label}</legend>
                    <Field
                      label="Atual"
                      type="number"
                      min={0}
                      value={draft.resources[key].current}
                      onChange={(value) => updateResource(key, "current", value)}
                    />
                    <Field
                      label={hasKnownClass ? "Máximo calculado" : "Máximo"}
                      type="number"
                      min={0}
                      value={calculatedResources?.[key] ?? draft.resources[key].maximum}
                      readOnly={hasKnownClass}
                      onChange={(value) => updateResource(key, "maximum", value)}
                    />
                    {hasKnownClass && (
                      <Field
                        label="Ajuste adicional"
                        type="number"
                        value={draft.resourceAdjustments[key]}
                        onChange={(value) => updateResourceAdjustment(key, value)}
                      />
                    )}
                  </fieldset>
                ))}
              </div>
              <div className="form-grid combat-fields">
                <Field
                  label="Ajuste do limite de PE por turno"
                  type="number"
                  value={draft.resourceAdjustments.effortPerTurn}
                  onChange={(value) => updateResourceAdjustment("effortPerTurn", value)}
                />
                <div className="derived-field">
                  <span>Limite de PE por turno</span>
                  <strong>{calculateEffortPerTurn(draft)}</strong>
                  <small>NEX ÷ 5, mais ajustes de origem e habilidades</small>
                </div>
                <Field label="Deslocamento (m)" type="number" min={0} step={0.5} value={draft.movementMeters} onChange={(value) => updateDraft({ movementMeters: readNumber(value) })} />
                <div className="derived-field">
                  <span>Deslocamento em quadrados</span>
                  <strong>{calculateMovementSquares(calculateEffectiveMovement(draft))}</strong>
                  <small>
                    {calculateEffectiveMovement(draft)} m; −3 m enquanto sobrecarregado
                  </small>
                </div>
                <Field label="Proteção" type="number" min={0} value={draft.protection} onChange={(value) => updateDraft({ protection: readNumber(value) })} />
                <Field label="Bônus adicional de defesa" type="number" value={draft.defenseBonus} onChange={(value) => updateDraft({ defenseBonus: readNumber(value) })} />
                <div className="derived-field">
                  <span>Defesa</span>
                  <strong>{calculateDefense(draft)}</strong>
                  <small>10 + Agilidade + proteção + bônus; −5 se sobrecarregado</small>
                </div>
                <Field label="Bloqueio" type="number" value={draft.block} onChange={(value) => updateDraft({ block: readNumber(value) })} />
                <div className="derived-field">
                  <span>Bloqueio efetivo</span>
                  <strong>{draft.block + calculateMechanicalModifier(draft, "block")}</strong>
                </div>
                <Field label="Esquiva" type="number" value={draft.dodge} onChange={(value) => updateDraft({ dodge: readNumber(value) })} />
                <div className="derived-field">
                  <span>Esquiva efetiva</span>
                  <strong>{draft.dodge + calculateMechanicalModifier(draft, "dodge")}</strong>
                </div>
                <Field label="DT manual de rituais (0 = calculada)" type="number" min={0} value={draft.ritualDifficulty} onChange={(value) => updateDraft({ ritualDifficulty: readNumber(value) })} />
                <div className="derived-field">
                  <span>DT para resistir a rituais</span>
                  <strong>{calculateRitualDifficulty(draft)}</strong>
                  <small>10 + nível de exposição + Presença</small>
                </div>
                <Field label="Resistências" value={draft.resistances} onChange={(value) => updateDraft({ resistances: value })} />
                <Field label="Proficiências" value={draft.proficiencies} onChange={(value) => updateDraft({ proficiencies: value })} wide />
              </div>
            </section>

            <section className="sheet-section">
              <div className="section-heading-row">
                <div>
                  <h3>Perícias</h3>
                  <p className="section-help">
                    Role uma quantidade de d20 igual ao atributo escolhido; some treinamento e outros bônus ao resultado mantido.
                  </p>
                  <p className="section-help">
                    {getClassSkillGuidance(draft.className, draft.attributes.int)} A origem concede mais duas perícias treinadas;
                    registre seus poderes em Habilidades.
                  </p>
                </div>
              </div>
              <div className="skill-table-wrap">
                <table className="skill-table">
                  <thead>
                    <tr><th>Perícia</th><th>Dados / atributo</th><th>Treino</th><th>Outros</th><th>Bônus</th><th>Ação</th></tr>
                  </thead>
                  <tbody>
                    {ORDER_SKILLS.map((skill) => {
                      const value = draft.skills[skill.id] ?? { training: 0, other: 0 };
                      const selectedAttribute = value.attribute ?? skill.attribute;
                      const dicePool = calculateSkillDicePool(draft, skill.id);
                      const trainingOptions = [...new Set([...TRAINING_LEVELS, value.training])].sort((a, b) => a - b);
                      return (
                        <tr key={skill.id}>
                          <th scope="row">
                            {skill.label}{skill.trainedOnly ? "*" : ""}
                            {skill.loadPenalty ? <small title="Sujeita à penalidade de carga"> ↗</small> : null}
                          </th>
                          <td>
                            <select
                              aria-label={`Atributo usado em ${skill.label}`}
                              value={selectedAttribute}
                              onChange={(event) => updateSkillAttribute(skill.id, event.target.value)}
                            >
                              {(Object.keys(ATTRIBUTE_LABELS) as AttributeKey[]).map((attribute) => (
                                <option key={attribute} value={attribute}>{attribute.toUpperCase()}</option>
                              ))}
                            </select>
                            <small className="skill-dice-pool">
                              {dicePool.count}d20 · {dicePool.keep === "highest" ? "maior" : "menor"}
                            </small>
                          </td>
                          <td>
                            <select
                              aria-label={`Treinamento em ${skill.label}`}
                              value={value.training}
                              onChange={(event) => updateSkill(skill.id, "training", event.target.value)}
                            >
                              {trainingOptions.map((option) => (
                                <option key={option} value={option}>{option}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <input
                              aria-label={`Outros bônus em ${skill.label}`}
                              type="number"
                              value={value.other}
                              onChange={(event) => updateSkill(skill.id, "other", event.target.value)}
                            />
                          </td>
                          <td className="skill-bonus">
                            {calculateSkillBonus(draft, skill.id) >= 0 ? "+" : ""}
                            {calculateSkillBonus(draft, skill.id)}
                          </td>
                          <td>
                            <button
                              className="button button-outline skill-roll-button"
                              type="button"
                              onClick={() => rollSkill(skill.id, skill.label)}
                            >
                              Rolar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {rollError && <p className="form-error" role="alert">{rollError}</p>}
              {lastSkillRoll && (
                <p className="notice" role="status">
                  {lastSkillRoll.label}: {lastSkillRoll.result.dice.join(", ")} · manteve{" "}
                  {lastSkillRoll.result.kept} ({lastSkillRoll.result.keep === "highest" ? "maior" : "menor"})
                  {lastSkillRoll.result.rerolledOne ? " · rerrolou um 1" : ""}
                  {lastSkillRoll.result.bonusDice.length > 0
                    ? ` · dados bônus ${lastSkillRoll.result.bonusDice.join(", ")}`
                    : ""}
                  {" "}{lastSkillRoll.result.modifier >= 0 ? "+" : "−"}{" "}
                  {Math.abs(lastSkillRoll.result.modifier)}
                  {lastSkillRoll.result.bonusDice.length > 0 ? " + dados bônus" : ""}
                  {" = "}{lastSkillRoll.result.total}
                </p>
              )}
              <p className="table-footnote">
                * Somente treinada · ↗ Penalidade de carga: −5 em sobrecarga nas perícias marcadas.
              </p>
            </section>

            <section className="sheet-section">
              <div className="section-heading-row">
                <div>
                  <h3>Ataques</h3>
                  <p className="section-help">Registre ataques próprios da ficha; nenhum catálogo externo é aplicado.</p>
                </div>
                <button className="button button-outline" type="button" onClick={addAttack}>Adicionar ataque</button>
              </div>
              {draft.attacks.length === 0 && <p className="empty-inline">Nenhum ataque registrado.</p>}
              <div className="entry-list">
                {draft.attacks.map((attack, index) => (
                  <article className="entry-card" key={attack.id}>
                    <button className="remove-entry" type="button" onClick={() => removeEntry("attacks", attack.id)} aria-label={`Remover ataque ${attack.name || index + 1}`}>×</button>
                    <div className="form-grid">
                      <Field label="Nome" value={attack.name} onChange={(value) => updateAttack(index, { name: value })} />
                      <label className="field">
                        <span>Perícia de ataque</span>
                        <select
                          value={attack.skillId ?? "shooting"}
                          onChange={(event) => updateAttack(index, { skillId: event.target.value })}
                        >
                          <option value="shooting">Pontaria</option>
                          <option value="fight">Luta</option>
                        </select>
                      </label>
                      <Field label="Bônus adicional de ataque" type="number" value={attack.bonus} onChange={(value) => updateAttack(index, { bonus: readNumber(value) })} />
                      <Field label="Dano" value={attack.damage} onChange={(value) => updateAttack(index, { damage: value })} placeholder="Ex.: 2d6" />
                      <Field label="Crítico" value={attack.critical} onChange={(value) => updateAttack(index, { critical: value })} />
                      <Field label="Alcance" value={attack.range} onChange={(value) => updateAttack(index, { range: value })} />
                      <Field label="Observações" value={attack.notes} onChange={(value) => updateAttack(index, { notes: value })} />
                    </div>
                    <div className="attack-actions">
                      <button className="button button-outline" type="button" onClick={() => rollAttack(attack)}>
                        Rolar ataque
                      </button>
                      <button
                        className="button button-outline"
                        type="button"
                        onClick={() => rollAttackDamage(attack)}
                        disabled={!attack.damage.trim()}
                      >
                        Rolar dano
                      </button>
                    </div>
                    {lastAttackRoll?.attackId === attack.id && (
                      <p className="notice" role="status">
                        {lastAttackRoll.kind === "attack"
                          ? `Ataque: ${lastAttackRoll.result.dice.join(", ")} · manteve ${lastAttackRoll.result.kept}${lastAttackRoll.result.rerolledOne ? " (rerrolou um 1)" : ""}${lastAttackRoll.result.bonusDice.length > 0 ? ` · dados bônus ${lastAttackRoll.result.bonusDice.join(", ")}` : ""} ${lastAttackRoll.result.modifier >= 0 ? "+" : "−"} ${Math.abs(lastAttackRoll.result.modifier)} = ${lastAttackRoll.result.total}`
                          : `Dano: ${lastAttackRoll.result.dice.join(", ")} ${lastAttackRoll.result.modifier >= 0 ? "+" : "−"} ${Math.abs(lastAttackRoll.result.modifier)} = ${lastAttackRoll.result.total}`}
                      </p>
                    )}
                  </article>
                ))}
              </div>
              {attackRollError && <p className="form-error" role="alert">{attackRollError}</p>}
            </section>

            <section className="sheet-section">
              <div className="section-heading-row">
                <div>
                  <h3>Habilidades e rituais</h3>
                  <p className="section-help">
                    Catálogos iniciais; complete manualmente o conteúdo que faltar. Custos de PE e condições de uso devem ser conferidos.
                  </p>
                </div>
              </div>
              <div className="entry-columns">
                {([
                  ["powers", "Habilidades"],
                  ["rituals", "Rituais"],
                ] as const).map(([list, title]) => (
                  <div className="entry-column" key={list}>
                    <div className="section-heading-row compact-heading">
                      <h4>{title}</h4>
                      <div className="inventory-actions">
                        <label className="field catalog-picker">
                          <span>Catálogo</span>
                          <select
                            value=""
                            onChange={(event) => {
                              if (event.target.value) addCatalogAbility(list, event.target.value);
                            }}
                          >
                            <option value="">Escolha uma entrada</option>
                            {(list === "powers" ? ORDER_POWER_CATALOG : ORDER_RITUAL_CATALOG).map((entry) => (
                              <option key={entry.id} value={entry.id}>{entry.name}</option>
                            ))}
                          </select>
                        </label>
                        <button className="button button-outline" type="button" onClick={() => addAbility(list)}>Adicionar manual</button>
                      </div>
                    </div>
                    {draft[list].length === 0 && <p className="empty-inline">Nenhum item registrado.</p>}
                    {draft[list].map((ability, index) => (
                      <article className="entry-card" key={ability.id}>
                        <button className="remove-entry" type="button" onClick={() => removeEntry(list, ability.id)} aria-label={`Remover ${title.toLowerCase()} ${ability.name || index + 1}`}>×</button>
                        <div className="form-grid">
                          <Field label="Nome" value={ability.name} onChange={(value) => updateAbility(list, index, { name: value })} wide />
                          <Field label="Categoria / círculo" value={ability.category} onChange={(value) => updateAbility(list, index, { category: value })} />
                          <Field label="Custo" value={ability.cost} onChange={(value) => updateAbility(list, index, { cost: value })} />
                          <Field label="Referência de página" value={ability.page} onChange={(value) => updateAbility(list, index, { page: value })} />
                          <TextArea label="Descrição pessoal" value={ability.description} onChange={(value) => updateAbility(list, index, { description: value })} wide />
                          {list === "rituals" && (
                            <>
                              <Field label="Execução" value={ability.action ?? ""} onChange={(value) => updateAbility(list, index, { action: value })} />
                              <Field label="Alcance" value={ability.range ?? ""} onChange={(value) => updateAbility(list, index, { range: value })} />
                              <Field label="Alvo" value={ability.target ?? ""} onChange={(value) => updateAbility(list, index, { target: value })} />
                              <Field label="Duração" value={ability.duration ?? ""} onChange={(value) => updateAbility(list, index, { duration: value })} />
                              <Field label="Resistência" value={ability.resistance ?? ""} onChange={(value) => updateAbility(list, index, { resistance: value })} />
                              <Field label="Dano (expressão)" value={ability.damage ?? ""} onChange={(value) => updateAbility(list, index, { damage: value })} placeholder="Ex.: 2d8+2" />
                            </>
                          )}
                        </div>
                        {list === "rituals" && (
                          <div className="ritual-variants">
                            <p className="section-help">
                              Rolar dano não consome PE automaticamente; confira o custo e desconte os pontos manualmente.
                            </p>
                            <div className="section-heading-row compact-heading">
                              <h4>Variações</h4>
                              <button className="button button-outline" type="button" onClick={() => addRitualVariant(index)}>
                                Adicionar variação
                              </button>
                            </div>
                            {ability.damage && (
                              <button
                                className="button button-outline"
                                type="button"
                                onClick={() => rollRitualDamage(ability.id, ability.damage ?? "", null)}
                              >
                                Rolar dano base
                              </button>
                            )}
                            {(ability.variants ?? []).map((variant, variantIndex) => (
                              <div className="ritual-variant" key={variant.id}>
                                <div className="form-grid">
                                  <Field label="Nome" value={variant.name} onChange={(value) => updateRitualVariant(index, variantIndex, { name: value })} />
                                  <Field label="Custo adicional" value={variant.cost} onChange={(value) => updateRitualVariant(index, variantIndex, { cost: value })} />
                                  <Field label="Requisito" value={variant.requirement} onChange={(value) => updateRitualVariant(index, variantIndex, { requirement: value })} />
                                  <Field label="Dano" value={variant.damage} onChange={(value) => updateRitualVariant(index, variantIndex, { damage: value })} />
                                </div>
                                <div className="attack-actions">
                                  {variant.damage && (
                                    <button
                                      className="button button-outline"
                                      type="button"
                                      onClick={() => rollRitualDamage(ability.id, variant.damage, variant.id)}
                                    >
                                      Rolar dano {variant.name || "da variação"}
                                    </button>
                                  )}
                                  <button className="button button-quiet" type="button" onClick={() => removeRitualVariant(index, variant.id)}>
                                    Remover variação
                                  </button>
                                </div>
                              </div>
                            ))}
                            {lastRitualRoll?.abilityId === ability.id && (
                              <p className="notice" role="status">
                                Dano {lastRitualRoll.variantId ? "da variação" : "base"}: {lastRitualRoll.result.dice.join(", ")}
                                {" · modificador "}{lastRitualRoll.result.modifier >= 0 ? "+" : "−"}
                                {Math.abs(lastRitualRoll.result.modifier)} = {lastRitualRoll.result.total}
                              </p>
                            )}
                            {ritualRollError && <p className="form-error" role="alert">{ritualRollError}</p>}
                          </div>
                        )}
                        <MechanicalEffectsEditor
                          title="Efeitos mecânicos"
                          effects={ability.effects}
                          onChange={(effects) => updateAbility(list, index, { effects })}
                        />
                      </article>
                    ))}
                  </div>
                ))}
              </div>
            </section>

            <section className="sheet-section">
              <div className="section-heading-row">
                <div>
                  <h3>Inventário</h3>
                  <p className="section-help">Espaços, limites e valores podem ser ajustados para a mesa.</p>
                </div>
                <div className="inventory-actions">
                  <label className="field catalog-picker">
                    <span>Adicionar do catálogo</span>
                    <select
                      value=""
                      onChange={(event) => {
                        if (event.target.value) addCatalogItem(event.target.value);
                      }}
                    >
                      <option value="">Escolha um item</option>
                      {ORDER_ITEM_CATALOG.map((item) => (
                        <option key={item.id} value={item.id}>{item.name}</option>
                      ))}
                    </select>
                  </label>
                  <button className="button button-outline" type="button" onClick={addItem}>Adicionar item manual</button>
                </div>
              </div>
              <div className="form-grid inventory-limits">
                <Field label="Limite geral de itens (manual)" type="number" min={0} value={draft.itemLimit} onChange={(value) => updateDraft({ itemLimit: readNumber(value) })} />
                <Field label="Limite de crédito (anotação manual)" type="number" min={0} value={draft.creditLimit} onChange={(value) => updateDraft({ creditLimit: readNumber(value) })} />
                <Field label="Capacidade personalizada (0 = pela Força)" type="number" min={0} value={draft.carryCapacity} onChange={(value) => updateDraft({ carryCapacity: readNumber(value) })} />
                <Field label="Pontos de prestígio" type="number" min={0} value={draft.prestige} onChange={(value) => updateDraft({ prestige: readNumber(value) })} />
              </div>
              {carryingStatus && (
                <div className="inventory-status" role="status">
                  <strong>
                    Carga: {carryingStatus.used} / {carryingStatus.capacity} espaços
                  </strong>
                  <span>Limite máximo: {carryingStatus.maximum} espaços · capacidade padrão: 5 × Força (mínimo 2)</span>
                  {carryingStatus.overLimit ? (
                    <span className="form-error">Acima do dobro da capacidade: reduza a carga para cumprir o limite.</span>
                  ) : carryingStatus.overloaded ? (
                    <span className="inventory-warning">Sobrecarregado: −5 na Defesa e em perícias afetadas por carga; −3 m de deslocamento.</span>
                  ) : null}
                </div>
              )}
              {inventoryRankRules && inventoryCategoryUsage && (
                <div className="rank-benefits">
                  <strong>Limites por patente: {inventoryRankRules.name} · crédito {inventoryRankRules.credit}</strong>
                  <div className="rank-limits-grid">
                    {ITEM_GRADES.map((grade) => {
                      const limit = inventoryRankRules.limits[grade];
                      const used = inventoryCategoryUsage[grade];
                      const exceeded = limit !== null && used > limit;
                      return (
                        <span className={exceeded ? "inventory-warning" : ""} key={grade}>
                          Cat. {grade}: {limit === null ? "sem limite" : `${used}/${limit}`}
                        </span>
                      );
                    })}
                  </div>
                  {ITEM_GRADES.some((grade) => {
                    const limit = inventoryRankRules.limits[grade];
                    return limit !== null && inventoryCategoryUsage[grade] > limit;
                  }) && (
                    <span className="inventory-warning">
                      A quantidade de itens excede o limite de patente em uma ou mais categorias.
                    </span>
                  )}
                </div>
              )}
              {draft.items.length === 0 && <p className="empty-inline">Nenhum item no inventário.</p>}
              <div className="entry-list">
                {draft.items.map((item, index) => (
                  <article className="entry-card" key={item.id}>
                    <button className="remove-entry" type="button" onClick={() => removeEntry("items", item.id)} aria-label={`Remover item ${item.name || index + 1}`}>×</button>
                    <div className="form-grid">
                      <Field label="Item" value={item.name} onChange={(value) => updateItem(index, { name: value })} />
                      <Field label="Detalhe / categoria" value={item.category} onChange={(value) => updateItem(index, { category: value })} />
                      <label className="field">
                        <span>Tipo</span>
                        <select
                          value={item.type ?? "general"}
                          onChange={(event) => {
                            const type = ITEM_TYPES.find((option) => option.value === event.target.value)?.value;
                            if (type) updateItem(index, { type });
                          }}
                        >
                          {ITEM_TYPES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select>
                      </label>
                      <label className="field">
                        <span>Categoria para limite de patente</span>
                        <select
                          value={item.grade ?? ""}
                          onChange={(event) => {
                            if (isItemGrade(event.target.value)) {
                              updateItem(index, { grade: event.target.value });
                            }
                          }}
                        >
                          <option value="">Não definida</option>
                          {ITEM_GRADES.map((grade) => <option key={grade} value={grade}>{grade}</option>)}
                        </select>
                      </label>
                      <Field label="Quantidade" type="number" min={0} value={item.quantity} onChange={(value) => updateItem(index, { quantity: readNumber(value) })} />
                      <Field label="Espaços" type="number" min={0} step={0.5} value={item.spaces} onChange={(value) => updateItem(index, { spaces: readNumber(value) })} />
                      <label className="effect-active">
                        <input
                          type="checkbox"
                          checked={item.equipped === true}
                          onChange={(event) => updateItem(index, { equipped: event.target.checked })}
                        />
                        Equipado / ativo
                      </label>
                      {item.type === "weapon" && (
                        <>
                          <Field label="Dano" value={item.damage ?? ""} onChange={(value) => updateItem(index, { damage: value })} placeholder="Ex.: 2d6" />
                          <Field label="Crítico" value={item.critical ?? ""} onChange={(value) => updateItem(index, { critical: value })} placeholder="Ex.: 19/x3" />
                          <Field label="Alcance" value={item.range ?? ""} onChange={(value) => updateItem(index, { range: value })} />
                          <label className="field">
                            <span>Perícia</span>
                            <select
                              value={item.skillId ?? "shooting"}
                              onChange={(event) => updateItem(index, { skillId: event.target.value })}
                            >
                              <option value="shooting">Pontaria</option>
                              <option value="fight">Luta</option>
                            </select>
                          </label>
                          <Field label="Munição" value={item.ammunition ?? ""} onChange={(value) => updateItem(index, { ammunition: value })} />
                        </>
                      )}
                      {item.type === "protection" && (
                        <Field
                          label="Bônus de Defesa"
                          type="number"
                          value={item.defenseBonus ?? 0}
                          onChange={(value) => updateItem(index, { defenseBonus: readNumber(value) })}
                        />
                      )}
                      <Field label="Observações" value={item.notes} onChange={(value) => updateItem(index, { notes: value })} wide />
                    </div>
                    {item.type === "weapon" && item.damage && (
                      <button className="button button-outline" type="button" onClick={() => addAttackFromItem(item)}>
                        Criar ataque a partir deste item
                      </button>
                    )}
                    <MechanicalEffectsEditor
                      title="Efeitos do item"
                      effects={item.effects}
                      onChange={(effects) => updateItem(index, { effects })}
                    />
                  </article>
                ))}
              </div>
            </section>

            <section className="sheet-section">
              <h3>História do agente</h3>
              <div className="form-grid">
                <TextArea label="Descrição" value={draft.description} onChange={(value) => updateDraft({ description: value })} />
                <TextArea label="Aparência" value={draft.appearance} onChange={(value) => updateDraft({ appearance: value })} />
                <TextArea label="Personalidade" value={draft.personality} onChange={(value) => updateDraft({ personality: value })} />
                <TextArea label="Histórico" value={draft.history} onChange={(value) => updateDraft({ history: value })} />
                <TextArea label="Objetivo" value={draft.objective} onChange={(value) => updateDraft({ objective: value })} />
                <TextArea label="Anotações da mesa" value={draft.notes} onChange={(value) => updateDraft({ notes: value })} />
              </div>
            </section>

            {draft.source && (
              <p className="source-confirmation">
                Origem vinculada: <a href={draft.source.url} target="_blank" rel="noreferrer">ficha {draft.source.characterId} no C.R.I.S.</a>
              </p>
            )}
            {importError && <p className="form-error" role="alert">{importError}</p>}
            {notice && <p className="notice" role="status">{notice}</p>}
            <div className="form-actions">
              <button className="button button-quiet" type="button" onClick={cancelEditing}>Cancelar</button>
              <button className="button button-primary" type="submit" disabled={!isReady || isSaving || !!storageError}>
                {isSaving ? "Salvando…" : "Salvar ficha"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="library" aria-labelledby="library-title">
        <div className="library-heading">
          <div>
            <p className="section-kicker">SUA EQUIPE</p>
            <h2 id="library-title">Agentes <span className="count">{characters.length}</span></h2>
          </div>
          <label className="button button-quiet backup-import">
            Restaurar cópia JSON
            <input
              type="file"
              accept="application/json,.json"
              onChange={(event) => {
                void importBackup(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }}
            />
          </label>
        </div>

        {notice && !editorMode && <p className="notice" role="status">{notice}</p>}
        {characters.length > 0 ? (
          <div className="character-grid">
            {characters.map((character) => (
              <article className="character-card" key={character.id}>
                <div className="card-topline">
                  <span className="system-chip">ORDEM PARANORMAL</span>
                  <button
                    className="delete-button"
                    type="button"
                    onClick={() => deleteCharacter(character)}
                    disabled={isSaving}
                    aria-label={`Excluir ${character.name}`}
                    title="Excluir ficha"
                  >
                    ×
                  </button>
                </div>
                <button className="card-open" type="button" onClick={() => startEditing(character)}>
                  <h3>{character.name}</h3>
                  <p>{[character.origin, character.className, character.track].filter(Boolean).join(" · ") || "Ficha em construção"}</p>
                </button>
                <div className="character-details">
                  <span>NEX {character.nex}%</span>
                  <span>PV {character.resources.health.current}/{character.resources.health.maximum}</span>
                  <span>SAN {character.resources.sanity.current}/{character.resources.sanity.maximum}</span>
                  <span>PE {character.resources.effort.current}/{character.resources.effort.maximum}</span>
                  <span>Defesa {calculateDefense(character)}</span>
                </div>
                <div className="card-footer">
                  {character.source ? (
                    <a href={character.source.url} target="_blank" rel="noreferrer">Abrir C.R.I.S.</a>
                  ) : (
                    <span>Sem vínculo com o C.R.I.S.</span>
                  )}
                  <div className="card-footer-actions">
                    <button
                      type="button"
                      onClick={() => exportCharacter(character)}
                      aria-label={`Exportar JSON de ${character.name}`}
                      title="Baixar JSON desta ficha"
                    >
                      Exportar JSON
                    </button>
                    <button type="button" onClick={() => duplicateCharacter(character)} disabled={isSaving}>
                      Duplicar
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <section className="empty-state">
            <div className="empty-icon" aria-hidden="true">✦</div>
            <p className="section-kicker">PRIMEIRA MISSÃO</p>
            <h2>Nenhum agente cadastrado.</h2>
            <p>Recupere uma ficha do C.R.I.S. pelo link ou crie um agente para começar.</p>
            <button className="button button-primary" type="button" onClick={startNewCharacter}>Criar agente</button>
          </section>
        )}
      </section>

      <footer className="page-footer">
        <span>Ordem Paranormal · fichas de agentes</span>
        <span>Dados locais · Cópias de segurança recomendadas</span>
      </footer>
    </main>
  );
}

export default App;
