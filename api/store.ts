import type { VercelRequest, VercelResponse } from "@vercel/node";
import { parseCharacterBackup } from "../src/storage.js";
import { requireAuthenticatedUser } from "../server/auth.js";
import { getDatabase } from "../server/db.js";
import {
  ApiError,
  assertSameOrigin,
  handleApiError,
  readJsonBody,
  requireMethod,
} from "../server/http.js";

interface CharacterStoreDocument {
  _id: string;
  version: 2;
  characters: unknown[];
  archivedCharacters: unknown[];
  updatedAt: Date;
}

const EMPTY_STORE = {
  version: 2 as const,
  characters: [],
  archivedCharacters: [],
};

export default async function characterStore(
  request: VercelRequest,
  response: VercelResponse,
): Promise<void> {
  try {
    requireMethod(request, response, ["GET", "PUT"]);
    const user = await requireAuthenticatedUser(request);
    const database = await getDatabase();
    const collection = database.collection<CharacterStoreDocument>("characterStores");

    if (request.method === "GET") {
      const saved = await collection.findOne(
        { _id: user.id },
        { projection: { _id: 0, updatedAt: 0 } },
      );
      response.status(200).json(saved ?? EMPTY_STORE);
      return;
    }

    assertSameOrigin(request);
    const input = await readJsonBody(request);
    if (input.version !== 2) {
      throw new ApiError(400, "A versão dos dados enviados não é compatível.");
    }
    const backupText = JSON.stringify({
      format: "rpg-atlas-backup",
      version: 2,
      exportedAt: new Date().toISOString(),
      characters: input.characters,
      archivedCharacters: input.archivedCharacters,
    });
    const validatedStore = parseCharacterBackup(backupText);
    const document: CharacterStoreDocument = {
      _id: user.id,
      ...validatedStore,
      updatedAt: new Date(),
    };

    await collection.replaceOne({ _id: user.id }, document, { upsert: true });
    response.status(200).json({ ok: true });
  } catch (error) {
    handleApiError(response, error);
  }
}
