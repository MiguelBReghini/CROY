import { parseCharacterBackup } from "./storage";
import type { CharacterStore } from "./types";

export interface AuthenticatedUser {
  email: string;
}

export class ApiRequestError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

async function readJsonResponse(response: Response): Promise<Record<string, unknown>> {
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("A API não respondeu em JSON. Para testar localmente, use `npx vercel dev`.");
  }

  const body: unknown = await response.json();
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new Error("A API retornou uma resposta inválida.");
  }
  return body as Record<string, unknown>;
}

async function checkedJson(url: string, init?: RequestInit): Promise<Record<string, unknown>> {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...init,
  });
  const body = await readJsonResponse(response);
  if (!response.ok) {
    const message = typeof body.error === "string" ? body.error : "A solicitação não foi concluída.";
    throw new ApiRequestError(response.status, message);
  }
  return body;
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const response = await fetch("/api/auth/me", { credentials: "same-origin" });
  if (response.status === 401) return null;

  const body = await readJsonResponse(response);
  if (!response.ok) {
    const message = typeof body.error === "string" ? body.error : "Não foi possível verificar a sessão.";
    throw new ApiRequestError(response.status, message);
  }
  if (
    typeof body.user !== "object" ||
    body.user === null ||
    !("email" in body.user) ||
    typeof body.user.email !== "string"
  ) {
    throw new Error("A API retornou uma sessão inválida.");
  }
  return { email: body.user.email };
}

export async function getCharacterStore(): Promise<CharacterStore> {
  const body = await checkedJson("/api/store");
  return parseCharacterBackup(JSON.stringify({
    format: "rpg-atlas-backup",
    version: body.version,
    exportedAt: new Date().toISOString(),
    characters: body.characters,
    archivedCharacters: body.archivedCharacters,
  }));
}

export async function saveCharacterStoreRemote(store: CharacterStore): Promise<void> {
  await checkedJson("/api/store", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(store),
  });
}

export async function logoutRemote(): Promise<void> {
  await checkedJson("/api/auth/logout", { method: "POST" });
}
