/** Quién lleva qué. El nombre va al final de cada cosa: "Hielo (Beto)". */
import { plano } from "./formato";

export type Cosa = { cosa: string; de: string[] };

const separar = (nombres: string) =>
  nombres
    .split(/\s*,\s*|\s+[ye]\s+/)
    .map((n) => n.trim())
    .filter(Boolean);

/** "karla", "Karla" y "Karla Pérez" son la misma persona. "Ana" y "Mariana", no. */
export function esLaMisma(a: string, b: string): boolean {
  const [corto, largo] = [a, b]
    .map((n) => plano(n.normalize()).split(/\s+/).filter(Boolean))
    .sort((x, y) => x.length - y.length);
  return corto.length > 0 && corto.every((palabra, i) => palabra === largo[i]);
}

/**
 * Separa la cosa de quien la lleva. Entre paréntesis también puede ir un detalle, como
 * "Refresco (2 litros)": solo es una persona si se conoce o si está escrito como un nombre.
 */
export function leerCosa(texto: string, conocidos: string[] = []): Cosa {
  const [, cosa, entre] = /^(.+?)\s*\(([^()]+)\)$/.exec(texto.trim()) ?? [];
  if (!entre) return { cosa: texto.trim(), de: [] };
  const de = separar(entre);
  const seConoce = (n: string) => conocidos.some((c) => esLaMisma(c, n));
  const pareceNombre = (n: string) => /^\p{Lu}[\p{L}\p{M}.' ]*$/u.test(n);
  return de.some(seConoce) || (de.length && de.every(pareceNombre)) ? { cosa, de } : { cosa: texto.trim(), de: [] };
}

/** ["Hielo", "Carbón"] → "Hielo y carbón" */
export const juntar = (cosas: string[]) =>
  new Intl.ListFormat("es-MX", { type: "conjunction" }).format(
    cosas.map((cosa, i) => (i ? cosa.charAt(0).toLowerCase() + cosa.slice(1) : cosa)),
  );

/** Lo que le toca llevar a esta persona, sin los nombres. */
export function leToca(cosas: string[], nombre: string): string[] {
  // Quien confirma como "Beto y Karla" ve lo de los dos.
  const yo = separar(nombre);
  return cosas
    .map((texto) => leerCosa(texto, yo))
    .filter(({ de }) => de.some((quien) => yo.some((n) => esLaMisma(quien, n))))
    .map(({ cosa }) => cosa);
}

/** Separa "Una silla, Pan (Beto, Karla)" sin cortar lo que va entre paréntesis. */
const partir = (lista: string) =>
  lista
    .split(/\s*,\s*(?![^()]*\))/)
    .map((t) => t.trim())
    .filter(Boolean);

/** Lo que estaba en la lista de antes y ya no está. "Hielo" sigue si ahora dice "Hielo (Beto)". */
export function seQuitaron(antes: string, ahora: string): string[] {
  const clave = (texto: string) => plano(leerCosa(texto).cosa);
  const quedan = new Set(partir(ahora).map(clave));
  return partir(antes).filter((texto) => !quedan.has(clave(texto)));
}
