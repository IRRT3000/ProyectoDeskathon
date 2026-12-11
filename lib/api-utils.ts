import { NextResponse } from "next/server";
import { ErrorDb } from "./db";
import { ApiError } from "./schema";
import { logErrorServidor } from "./seguridad";

type CodigoError = ApiError["error"]["code"];

/**
 * Encabezados CORS para que el panel de Deska (`Origin: null`)
 * pueda consumir todas las rutas de `/api/*`.
 */
export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

/** Respuesta estándar para peticiones preflight `OPTIONS` (HTTP 200). */
export function respuestaOptions(): NextResponse {
  return new NextResponse(null, {
    status: 200,
    headers: {
      ...CORS_HEADERS,
    },
  });
}

/** Respuesta JSON estándar con `Cache-Control: no-store` y CORS habilitado. */
export function respuestaJson<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...CORS_HEADERS,
    },
  });
}

/** Construye una respuesta HTTP de error cumpliendo exactamente `ApiError` de `lib/schema.ts`. */
export function respuestaError(
  code: CodigoError,
  message: string,
  status: number,
): NextResponse<ApiError> {
  return NextResponse.json(ApiError.parse({ error: { code, message } }), {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...CORS_HEADERS,
    },
  });
}

/** Traduce errores inesperados o `ErrorDb` a una respuesta `ApiError` legible en español. */
export function manejarErrorRuta(
  error: unknown,
  mensajeRespaldo: string,
  codigoRespaldo: CodigoError = "agente_fallo",
): NextResponse<ApiError> {
  if (error instanceof ErrorDb) {
    return respuestaError(error.code, error.message, error.status);
  }
  logErrorServidor("API", error);
  return respuestaError(codigoRespaldo, mensajeRespaldo, 500);
}
