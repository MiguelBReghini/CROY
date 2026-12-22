import type { VercelRequest, VercelResponse } from "@vercel/node";

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function requireMethod(
  request: VercelRequest,
  response: VercelResponse,
  allowed: string[],
): void {
  if (!request.method || !allowed.includes(request.method)) {
    response.setHeader("Allow", allowed.join(", "));
    throw new ApiError(405, "Método não permitido.");
  }
}

export function assertSameOrigin(request: VercelRequest): void {
  const origin = firstHeader(request.headers.origin);
  if (!origin) return;

  const forwardedHost = firstHeader(request.headers["x-forwarded-host"]);
  const requestHost = forwardedHost ?? firstHeader(request.headers.host);
  if (!requestHost) {
    throw new ApiError(403, "Origem da solicitação não autorizada.");
  }

  try {
    if (new URL(origin).host !== requestHost.split(",")[0].trim()) {
      throw new ApiError(403, "Origem da solicitação não autorizada.");
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(403, "Origem da solicitação não autorizada.");
  }
}

export async function readJsonBody(
  request: VercelRequest,
  maxBytes = 10 * 1024 * 1024,
): Promise<Record<string, unknown>> {
  const contentLength = Number(firstHeader(request.headers["content-length"]));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new ApiError(413, "A solicitação excede o tamanho permitido.");
  }

  const body: unknown = request.body;
  if (typeof body === "string") {
    if (Buffer.byteLength(body) > maxBytes) {
      throw new ApiError(413, "A solicitação excede o tamanho permitido.");
    }
    try {
      return parseObject(JSON.parse(body) as unknown);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(400, "O corpo da solicitação não contém JSON válido.");
    }
  }

  if (Buffer.isBuffer(body)) {
    if (body.byteLength > maxBytes) {
      throw new ApiError(413, "A solicitação excede o tamanho permitido.");
    }
    try {
      return parseObject(JSON.parse(body.toString("utf8")) as unknown);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(400, "O corpo da solicitação não contém JSON válido.");
    }
  }

  return parseObject(body);
}

function parseObject(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new ApiError(400, "O corpo da solicitação deve ser um objeto JSON.");
  }
  return value as Record<string, unknown>;
}

export function handleApiError(response: VercelResponse, error: unknown): void {
  if (error instanceof ApiError) {
    response.status(error.statusCode).json({ error: error.message });
    return;
  }

  const details = error instanceof Error
    ? `${error.name}: ${error.message.replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[URI MongoDB redigida]")}`
    : "erro desconhecido";
  console.error(`Falha na API: ${details}`);
  response.status(500).json({ error: "Não foi possível concluir a solicitação." });
}
