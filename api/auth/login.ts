import { ObjectId } from "mongodb";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  assertSessionConfiguration,
  setSessionCookie,
  verifyPassword,
} from "../../server/auth.js";
import { getDatabase } from "../../server/db.js";
import { ApiError, assertSameOrigin, handleApiError, readJsonBody, requireMethod } from "../../server/http.js";

interface UserDocument {
  _id: ObjectId;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: Date;
}

export default async function login(request: VercelRequest, response: VercelResponse): Promise<void> {
  try {
    requireMethod(request, response, ["POST"]);
    assertSameOrigin(request);
    assertSessionConfiguration();
    const body = await readJsonBody(request, 10 * 1024);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password || email.length > 254 || password.length > 128) {
      throw new ApiError(401, "E-mail ou senha inválidos.");
    }

    const database = await getDatabase();
    const user = await database.collection<UserDocument>("users").findOne({ email });
    if (!user || !(await verifyPassword(password, user.salt, user.passwordHash))) {
      throw new ApiError(401, "E-mail ou senha inválidos.");
    }

    setSessionCookie(response, user._id.toHexString());
    response.status(200).json({ user: { email: user.email } });
  } catch (error) {
    handleApiError(response, error);
  }
}
