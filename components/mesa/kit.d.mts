/** Tipos de kit.mjs: solo lo que usan los componentes. */
export type Persona = {
  variante: string | number;
  camisa?: string;
  piel?: number;
  nombre?: string;
  grupo?: number;
  /** false: plato vacío, porque solo lo dijo en el chat. */
  servido?: boolean;
};
export type Centro = "asador" | "pastel" | "botana";
type Punto = { x: number; y: number; giro?: number };

export const COLOR: Record<
  "piso" | "sombraPiso" | "tinta" | "blanco" | "rosa" | "hule" | "flor",
  string
>;
export const VARIANTES: string[];
export function esc(texto: string): string;
export function contraste(a: string, b: string): number;
export function colorBoton(primary: string): { fondo: string; texto: string };
export function centroDeEmoji(emoji: string): Centro;
export function mantel(
  primary?: string,
  accent?: string,
  opciones?: { ancho?: number; alto?: number; id?: string },
): string;
export function plato(contenido?: string, opciones?: { radio?: number; sombra?: boolean }): string;
export function juego(id: string): {
  defs: string;
  silla(lugar: Punto): string;
  persona(lugar: Punto, persona: Persona): string;
};
export type OpcionesMesa = {
  personas?: number | (Persona | null)[];
  lugares?: number;
  tuLugar?: "libre" | "ocupado" | "ninguno";
  tu?: Persona;
  letreroLibre?: string;
  platoLibre?: boolean;
  platosLibres?: boolean;
  primary?: string;
  accent?: string;
  centro?: Centro | null;
  ancho?: number;
  alto?: number;
  letra?: number;
  etiqueta?: string;
  id?: string;
};
export function mesa(opciones?: OpcionesMesa): string;
/** Dibujo redondo para contestar. */
export function opcion(
  tipo: "voy" | "talvez" | "nopuedo",
  primary?: string,
  lado?: number,
  opciones?: { centro?: Centro; id?: string },
): string;
