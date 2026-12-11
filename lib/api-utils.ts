import { NextResponse } from "next/server";
import { ErrorDb } from "./db";
import { ApiError } from "./schema";
import { logErrorServidor } from "./seguridad";

type CodigoError = ApiError["error"]["code"];

/** Construye una respuesta HTTP de error cumpliendo exactamente `ApiError` de `lib/schema.ts`. */
export function respuestaError(
  code: CodigoError,
  message: string,
  status: number,
): NextResponse<ApiError> {
  return NextResponse.json(ApiError.parse({ error: { code, message } }), {
    status,
    headers: { "Cache-Control": "no-store" },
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
