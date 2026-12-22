import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAuthenticatedUser } from "../../server/auth";
import { handleApiError, requireMethod } from "../../server/http";

export default async function currentUser(request: VercelRequest, response: VercelResponse): Promise<void> {
  try {
    requireMethod(request, response, ["GET"]);
    const user = await requireAuthenticatedUser(request);
    response.status(200).json({ user: { email: user.email } });
  } catch (error) {
    handleApiError(response, error);
  }
}
