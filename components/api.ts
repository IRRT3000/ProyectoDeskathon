/** Lo que comparten las tres pantallas para hablar con la API. */
import type { ApiError } from "@/lib/schema";

/**
 * Con datos de ejemplo se trabaja en las pantallas sin la API. La versión publicada usa los reales.
 * `NEXT_PUBLIC_DATOS=reales` o `=ejemplos` cambia cualquiera de los dos.
 */
export const CON_EJEMPLOS = process.env.NEXT_PUBLIC_DATOS
  ? process.env.NEXT_PUBLIC_DATOS === "ejemplos"
  : process.env.NODE_ENV !== "production";

/** Su mensaje se le puede mostrar tal cual a la persona. */
export class ErrorLegible extends Error {}

/** `message` viene de la API y ya está escrito para la persona. */
export class ErrorApi extends ErrorLegible {
  readonly codigo: ApiError["error"]["code"];

  constructor(codigo: ApiError["error"]["code"], mensaje: string) {
    super(mensaje);
    this.codigo = codigo;
  }
}

/** Si no contesta a tiempo o no hay señal, lanza un error que no es `ErrorApi`. */
export async function pedir<T>(
  ruta: string,
  {
    json,
    segundos = 15,
    signal,
    ...opciones
  }: RequestInit & { json?: unknown; segundos?: number } = {},
): Promise<T> {
  const control = new AbortController();
  const cortar = () => control.abort(signal?.reason);
  const reloj = setTimeout(() => control.abort(new Error("Tardó demasiado")), segundos * 1000);
  if (signal?.aborted) cortar();
  signal?.addEventListener("abort", cortar);
  try {
    const respuesta = await fetch(ruta, {
      cache: "no-store",
      ...opciones,
      ...(json !== undefined && {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      }),
      signal: control.signal,
    });
    if (respuesta.ok) return (await respuesta.json()) as T;
    // Vercel puede contestar con una página en lugar de JSON (límite, tiempo agotado, archivo grande).
    const cuerpo = (await respuesta.json().catch(() => null)) as Partial<ApiError> | null;
    if (cuerpo?.error?.message) throw new ErrorApi(cuerpo.error.code, cuerpo.error.message);
    const porEstado: Record<number, string> = {
      413: "La imagen pesa demasiado. Intenta con una captura más ligera.",
      429: "Hay mucha gente usándolo ahorita. Espera un minuto e inténtalo otra vez.",
      504: "Tardó demasiado. Inténtalo otra vez.",
    };
    const mensaje = porEstado[respuesta.status];
    if (mensaje) throw new ErrorLegible(mensaje);
    throw new Error(`La API contestó ${respuesta.status}`);
  } finally {
    clearTimeout(reloj);
    signal?.removeEventListener("abort", cortar);
  }
}
