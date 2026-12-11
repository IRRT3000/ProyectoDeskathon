/** Dominio público de producción en Vercel. */
export const DOMINIO_PRODUCCION_DEFECTO = "evento-ai-eight.vercel.app";

const ES_LOCAL = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i;

function normalizarDominioEnv(valor: string | undefined): string {
  return (valor ?? "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
}

/**
 * Devuelve el origen público (`https://...`) para los enlaces compartidos por WhatsApp.
 * - Prioriza `VERCEL_PROJECT_PRODUCTION_URL` (o `NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL`).
 * - Si el origen recibido es `localhost` o `127.0.0.1`, lo reemplaza por `https://evento-ai-eight.vercel.app`
 *   para que los enlaces de WhatsApp nunca apunten a localhost.
 */
export function obtenerOrigenPublico(origenActual?: string): string {
  const desdeEnv = normalizarDominioEnv(
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL,
  );
  if (desdeEnv) {
    return `https://${desdeEnv}`;
  }

  const limpio = (origenActual ?? "").trim().replace(/\/+$/, "");
  if (limpio && !ES_LOCAL.test(limpio)) {
    return limpio;
  }

  return `https://${DOMINIO_PRODUCCION_DEFECTO}`;
}

/** Reemplaza cualquier `http://localhost:3000` (o `127.0.0.1`) dentro de un mensaje por el origen público. */
export function reemplazarLocalhostEnTexto(
  texto: string,
  origenActual?: string,
): string {
  const origen = obtenerOrigenPublico(origenActual);
  return texto.replace(
    /https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/gi,
    origen,
  );
}

/** Construye la URL pública `/e/{slug}` usando el dominio de producción. */
export function construirEnlaceEvento(
  slug: string,
  origenActual?: string,
): string {
  return `${obtenerOrigenPublico(origenActual)}/e/${slug}`;
}

/** Construye un enlace `https://wa.me/?text=...` garantizando dominio público (sin localhost). */
export function construirEnlaceWhatsApp(
  texto: string,
  slug: string,
  origenActual?: string,
): string {
  const mensaje = reemplazarLocalhostEnTexto(texto, origenActual);
  const enlace = construirEnlaceEvento(slug, origenActual);
  return `https://wa.me/?text=${encodeURIComponent(`${mensaje}\n${enlace}`)}`;
}
