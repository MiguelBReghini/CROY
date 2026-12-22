import { ObjectId } from "mongodb";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  assertSessionConfiguration,
  compareSecret,
  hashPassword,
  setSessionCookie,
} from "../../server/auth.js";
import { getDatabase } from "../../server/db.js";
import {
  ApiError,
  assertSameOrigin,
  handleApiError,
  readJsonBody,
  requireMethod,
} from "../../server/http.js";

interface UserDocument {
  _id: ObjectId;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: Date;
}

function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default async function register(request: VercelRequest, response: VercelResponse): Promise<void> {
  try {
    requireMethod(request, response, ["POST"]);
    assertSameOrigin(request);
    assertSessionConfiguration();
    const body = await readJsonBody(request, 10 * 1024);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const inviteCode = typeof body.inviteCode === "string" ? body.inviteCode : "";

    if (!isValidEmail(email)) throw new ApiError(400, "Informe um e-mail válido.");
    if (password.length < 10 || password.length > 128) {
      throw new ApiError(400, "A senha deve ter entre 10 e 128 caracteres.");
    }

    const requiredInviteCode = process.env.REGISTRATION_INVITE_CODE;
    if (requiredInviteCode && !compareSecret(inviteCode, requiredInviteCode)) {
      throw new ApiError(403, "O código de convite é inválido.");
    }

    const { salt, hash } = await hashPassword(password);
    const userId = new ObjectId();
    const database = await getDatabase();

    try {
      await database.collection<UserDocument>("users").insertOne({
        _id: userId,
        email,
        passwordHash: hash,
        salt,
        createdAt: new Date(),
      });
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
      ) {
        throw new ApiError(409, "Já existe uma conta com este e-mail.");
      }
      throw error;
    }

    setSessionCookie(response, userId.toHexString());
    response.status(201).json({ user: { email } });
  } catch (error) {
    handleApiError(response, error);
  }
}
