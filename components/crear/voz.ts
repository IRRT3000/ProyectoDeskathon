/** Lo que el celular sabe hacer con la voz. Sin React, para poder probarlo. */

/** Lo mínimo del dictado del navegador que usamos. TypeScript todavía no lo trae completo. */
export type Dictado = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

type ConDictado = {
  SpeechRecognition?: new () => Dictado;
  webkitSpeechRecognition?: new () => Dictado;
};

/** El dictado del navegador, si tiene (Chrome en Android, Safari en iPhone). */
export function dictadoDelNavegador(): (new () => Dictado) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as ConDictado;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Si puede grabar una nota con el micrófono. */
export function puedeGrabar(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

/** Formatos que entiende Gemini, en el orden en que los preferimos. */
const FORMATOS = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

/** El formato de la grabación. Vacío = el que el navegador quiera. */
export function formatoDeGrabacion(
  soporta: (tipo: string) => boolean = (t) => MediaRecorder.isTypeSupported(t),
): string {
  return FORMATOS.find(soporta) ?? "";
}

/** Une lo que ya se dijo con lo que se está diciendo, sin espacios de más. */
export function juntarDictado(...partes: string[]): string {
  return partes
    .map((p) => p.trim())
    .filter(Boolean)
    .join(" ");
}

/** Lo dicho en esta vuelta del dictado: las frases ya seguras y la que va a medias. */
export function leerResultados(
  resultados: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>,
): { seguro: string; aMedias: string } {
  const seguro: string[] = [];
  const aMedias: string[] = [];
  for (const r of Array.from(resultados)) (r.isFinal ? seguro : aMedias).push(r[0].transcript);
  return {
    seguro: juntarDictado(...seguro),
    aMedias: juntarDictado(...aMedias),
  };
}

/** 7 → "0:07". */
export function reloj(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Errores del dictado que no son culpa de quien habla: se intenta grabar en su lugar. */
export const DICTADO_NO_DISPONIBLE = new Set([
  "service-not-allowed",
  "network",
  "language-not-supported",
]);
