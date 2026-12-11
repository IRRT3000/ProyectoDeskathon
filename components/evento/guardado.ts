import { useMemo, useSyncExternalStore } from "react";
import { z } from "zod";
import { RsvpRequest } from "@/lib/schema";

/** Lo que este celular recuerda: la respuesta y el permiso para cambiarla. */
const Guardado = RsvpRequest.extend({ rsvp_token: z.string() });
export type Guardado = z.infer<typeof Guardado>;

const llave = (slug: string) => `evento-ai:respuesta:${slug}`;
// Si el navegador no deja guardar (modo privado), al menos dura mientras la página siga abierta.
const memoria = new Map<string, string>();
const avisar = new Set<() => void>();

function leer(slug: string): string | null {
  const enMemoria = memoria.get(slug);
  if (enMemoria) return enMemoria;
  try {
    return localStorage.getItem(llave(slug));
  } catch {
    return null;
  }
}

export function guardar(slug: string, respuesta: Guardado) {
  const texto = JSON.stringify(respuesta);
  memoria.set(slug, texto);
  try {
    localStorage.setItem(llave(slug), texto);
  } catch {
    // Se queda en memoria.
  }
  avisar.forEach((f) => f());
}

export function interpretar(texto: string | null): Guardado | null {
  if (!texto) return null;
  try {
    return Guardado.safeParse(JSON.parse(texto)).data ?? null;
  } catch {
    return null;
  }
}

function suscribir(f: () => void) {
  avisar.add(f);
  return () => {
    avisar.delete(f);
  };
}

export function useGuardado(slug: string): Guardado | null {
  const texto = useSyncExternalStore(
    suscribir,
    () => leer(slug),
    () => null,
  );
  return useMemo(() => interpretar(texto), [texto]);
}
