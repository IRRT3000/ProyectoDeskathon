export const MAX_TEXTO_ENTRADA = 20_000;
export const MAX_INVITADOS_EVENTO = 200;
// Alto a propósito: el jurado puede compartir un Wi-Fi. El gasto lo cuida el tope de 300 entre todos.
export const LIMITE_EVENTOS_HORA_IP = 40;
export const LIMITE_INICIOS_EVENTO = 40;
const UNA_HORA_MS = 60 * 60 * 1000;

export type TipoImagenPermitida = "image/png" | "image/jpeg" | "image/webp";

export type TipoAudioPermitido =
  | "audio/webm"
  | "audio/mp4"
  | "audio/mpeg"
  | "audio/ogg"
  | "audio/wav";

/**
 * Cambia saltos de línea por espacio y elimina caracteres Unicode de formato (`\p{Cf}`)
 * y de control. Colapsa espacios y recorta al máximo permitido.
 */
export function sanitizarTexto(valor: string, max: number): string {
  return valor
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\p{Cf}/gu, "")
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/**
 * Valida que el buffer sea realmente PNG, JPEG o WebP leyendo sus primeros bytes
 * (magic bytes). Rechaza PDFs, HTML, SVG o cualquier otro archivo devolviendo `null`.
 */
export function detectarImagenValida(
  buffer: Buffer,
): TipoImagenPermitida | null {
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  // WebP: "RIFF" + 4 bytes + "WEBP"
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

/**
 * Valida que el buffer sea realmente audio en formato webm, mp4/m4a, mp3, ogg o wav
 * leyendo sus primeros bytes (magic bytes). Rechaza imágenes, PDFs y otros archivos.
 */
export function detectarAudioValido(buffer: Buffer): TipoAudioPermitido | null {
  // WebM / Matroska (EBML): 1A 45 DF A3
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return "audio/webm";
  }

  // OGG: "OggS"
  if (buffer.length >= 4 && buffer.subarray(0, 4).toString("ascii") === "OggS") {
    return "audio/ogg";
  }

  // WAV: "RIFF" + 4 bytes + "WAVE"
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WAVE"
  ) {
    return "audio/wav";
  }

  // MP4 / M4A (ISO BMFF): 4 bytes de tamaño + "ftyp"
  if (
    buffer.length >= 12 &&
    buffer.subarray(4, 8).toString("ascii") === "ftyp"
  ) {
    return "audio/mp4";
  }

  // MP3 con etiqueta ID3v2
  if (buffer.length >= 3 && buffer.subarray(0, 3).toString("ascii") === "ID3") {
    return "audio/mpeg";
  }

  // MP3 sin ID3 (frame sync MPEG 1/2/2.5 Layer I/II/III; excluye JPEG FF D8)
  if (
    buffer.length >= 2 &&
    buffer[0] === 0xff &&
    (buffer[1] & 0xe0) === 0xe0 &&
    (buffer[1] & 0x18) !== 0x08 &&
    (buffer[1] & 0x06) !== 0x00
  ) {
    return "audio/mpeg";
  }

  return null;
}

/** Valida que el texto no supere los 20,000 caracteres. */
export function textoDentroDeLimite(texto: string): boolean {
  return texto.length <= MAX_TEXTO_ENTRADA;
}

/** Extrae la IP cliente desde encabezados estándar (Vercel / proxies). */
export function extraerIpSolicitud(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const primera = forwarded.split(",")[0]?.trim();
    if (primera) return primera;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "desconocida";
}

/**
 * Control de tasa por IP (ventana deslizante de 1 hora).
 * Registra el intento ANTES de contar; si supera el límite, rechaza.
 */
export class ControladorTopeIp {
  private readonly registros = new Map<string, number[]>();
  private readonly limite: number;
  private readonly ventanaMs: number;

  constructor(limite = LIMITE_EVENTOS_HORA_IP, ventanaMs = UNA_HORA_MS) {
    this.limite = limite;
    this.ventanaMs = ventanaMs;
  }

  registrarYVerificar(
    ip: string,
    ahora: number = Date.now(),
  ): { permitido: boolean; total: number } {
    const corte = ahora - this.ventanaMs;
    const previos = (this.registros.get(ip) ?? []).filter((ts) => ts > corte);
    // Un intento rechazado no cuenta: si no, seguir intentando alarga el bloqueo.
    const permitido = previos.length < this.limite;
    if (permitido) previos.push(ahora);
    this.registros.set(ip, previos);
    return { permitido, total: previos.length };
  }

  limpiar(): void {
    this.registros.clear();
  }
}

export const topeEventosPorIp = new ControladorTopeIp(LIMITE_EVENTOS_HORA_IP);

/** Respuestas por persona y por evento: frena que alguien llene la lista con nombres inventados. */
export const topeRsvpPorIp = new ControladorTopeIp(20);

/** Extrae únicamente `error.name` y código de error, sin exponer mensajes ni datos del usuario. */
export function resumirErrorSeguro(error: unknown): {
  name: string;
  code: string | number | null;
} {
  if (!error || typeof error !== "object") {
    return { name: "Error", code: null };
  }

  const err = error as {
    name?: unknown;
    code?: unknown;
    statusCode?: unknown;
    status?: unknown;
  };

  const name =
    typeof err.name === "string" && err.name.trim() ? err.name.trim() : "Error";

  let code: string | number | null = null;
  if (typeof err.code === "string" || typeof err.code === "number") {
    code = err.code;
  } else if (typeof err.statusCode === "number") {
    code = err.statusCode;
  } else if (typeof err.status === "number") {
    code = err.status;
  }

  return { name, code };
}

/**
 * Log seguro para el servidor: NUNCA imprime mensajes crudos, teléfonos,
 * direcciones ni contenido de solicitudes. Solo `error.name` y código.
 */
export function logErrorServidor(contexto: string, error: unknown): void {
  const { name, code } = resumirErrorSeguro(error);
  const sufijo = code !== null ? ` (${code})` : "";
  console.error(`[${contexto}] ${name}${sufijo}`);
}
