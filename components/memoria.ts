import { useSyncExternalStore } from "react";

/** Textos que recuerda este celular. */

// Si el navegador no deja guardar (modo privado), al menos dura mientras la página siga abierta.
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
  memoria.set(llave, texto);
  try {
    localStorage.setItem(llave, texto);
  } catch {
    // Se queda en memoria.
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
  return () => {
    avisar.delete(f);
  };
}

export function useRecuerdo(llave: string): string | null {
  return useSyncExternalStore(
    suscribir,
    () => leer(llave),
    () => null,
  );
}
