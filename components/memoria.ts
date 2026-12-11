import { useSyncExternalStore } from "react";

/** Textos que recuerda este celular. */

// Si el navegador no deja guardar (modo privado), al menos dura mientras la página siga abierta.
// Aquí solo queda lo que no se pudo guardar: lo demás lo puede cambiar otra pestaña.
const memoria = new Map<string, string>();
const avisar = new Set<() => void>();

export function leer(llave: string): string | null {
  const enMemoria = memoria.get(llave);
  if (enMemoria) return enMemoria;
  try {
    return localStorage.getItem(llave);
  } catch {
    return null;
  }
}

export function recordar(llave: string, texto: string) {
  try {
    localStorage.setItem(llave, texto);
    memoria.delete(llave);
  } catch {
    memoria.set(llave, texto);
  }
  avisar.forEach((f) => f());
}

export function olvidar(llave: string) {
  memoria.delete(llave);
  try {
    localStorage.removeItem(llave);
  } catch {
    // Solo estaba en memoria.
  }
  avisar.forEach((f) => f());
}

function suscribir(f: () => void) {
  avisar.add(f);
  window.addEventListener("storage", f);
  return () => {
    avisar.delete(f);
    window.removeEventListener("storage", f);
  };
}

export function useRecuerdo(llave: string): string | null {
  return useSyncExternalStore(
    suscribir,
    () => leer(llave),
    () => null,
  );
}
