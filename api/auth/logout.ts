import type { VercelRequest, VercelResponse } from "@vercel/node";
import { clearSessionCookie } from "../../server/auth.js";
import { assertSameOrigin, handleApiError, requireMethod } from "../../server/http.js";

export default async function logout(request: VercelRequest, response: VercelResponse): Promise<void> {
  try {
    requireMethod(request, response, ["POST"]);
    assertSameOrigin(request);
    clearSessionCookie(response);
    response.status(200).json({ ok: true });
  } catch (error) {
    handleApiError(response, error);
  }
}
