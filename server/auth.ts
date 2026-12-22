import {
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { ObjectId } from "mongodb";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { ApiError } from "./http.js";
import { getDatabase } from "./db.js";

const SESSION_COOKIE = "rpg_atlas_session";
const SESSION_SECONDS = 7 * 24 * 60 * 60;
const PASSWORD_HASH_BYTES = 64;

export interface AuthenticatedUser {
  id: string;
  email: string;
}

interface UserDocument {
  _id: ObjectId;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: Date;
}

interface SessionPayload {
  sub: string;
  exp: number;
}

function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new ApiError(503, "A chave de sessão não está configurada corretamente.");
  }
  return secret;
}

export function assertSessionConfiguration(): void {
  sessionSecret();
}

function derivePasswordHash(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, PASSWORD_HASH_BYTES, (error, key) => {
      if (error) {
        reject(error);
      } else {
        resolve(key);
      }
    });
  });
}

export async function hashPassword(password: string): Promise<{ salt: string; hash: string }> {
  const salt = randomBytes(16).toString("hex");
  const hash = (await derivePasswordHash(password, salt)).toString("hex");
  return { salt, hash };
}

export async function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string,
): Promise<boolean> {
  if (!/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(expectedHash)) {
    return false;
  }

  const actual = await derivePasswordHash(password, salt);
  const expected = Buffer.from(expectedHash, "hex");
  return timingSafeEqual(actual, expected);
}

export function compareSecret(actual: string, expected: string): boolean {
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

function signPayload(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function cookieValue(request: VercelRequest): string | undefined {
  const cookieHeader = request.headers.cookie;
  if (typeof cookieHeader !== "string") return undefined;

  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return cookie?.slice(SESSION_COOKIE.length + 1);
}

export function setSessionCookie(response: VercelResponse, userId: string): void {
  const payload: SessionPayload = {
    sub: userId,
    exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const token = `${encoded}.${signPayload(encoded)}`;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_SECONDS}${secure}`,
  );
}

export function clearSessionCookie(response: VercelResponse): void {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secure}`,
  );
}

export async function requireAuthenticatedUser(request: VercelRequest): Promise<AuthenticatedUser> {
  const token = cookieValue(request);
  if (!token) throw new ApiError(401, "Entre na sua conta para continuar.");

  const [encodedPayload, signature, extra] = token.split(".");
  if (!encodedPayload || !signature || extra !== undefined) {
    throw new ApiError(401, "A sessão expirou. Entre novamente.");
  }

  const expectedSignature = Buffer.from(signPayload(encodedPayload), "base64url");
  const actualSignature = Buffer.from(signature, "base64url");
  if (
    expectedSignature.length !== actualSignature.length ||
    !timingSafeEqual(expectedSignature, actualSignature)
  ) {
    throw new ApiError(401, "A sessão expirou. Entre novamente.");
  }

  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as unknown;
  } catch {
    throw new ApiError(401, "A sessão expirou. Entre novamente.");
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("sub" in payload) ||
    typeof payload.sub !== "string" ||
    !ObjectId.isValid(payload.sub) ||
    !("exp" in payload) ||
    typeof payload.exp !== "number" ||
    payload.exp <= Math.floor(Date.now() / 1000)
  ) {
    throw new ApiError(401, "A sessão expirou. Entre novamente.");
  }

  const database = await getDatabase();
  const user = await database
    .collection<UserDocument>("users")
    .findOne({ _id: new ObjectId(payload.sub) }, { projection: { email: 1 } });
  if (!user) throw new ApiError(401, "A sessão expirou. Entre novamente.");

  return { id: user._id.toHexString(), email: user.email };
}
