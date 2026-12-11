import { useEffect, useState } from "react";
import { pedir } from "@/components/api";
import type { PublicEvent } from "@/lib/schema";

const CADA = 5000;

/**
 * La invitación abierta se entera sola de los cambios. Pregunta solo mientras está a la vista.
 * No usa `router.refresh()`: sin señal, Next cambia la página por la de error del navegador.
 */
export function useConsulta(slug: string, inicial: PublicEvent, pausa: boolean): PublicEvent {
  const [evento, setEvento] = useState(inicial);
  useEffect(() => {
    if (pausa) return;
    let turno = 0;
    let reloj: ReturnType<typeof setTimeout>;
    const consultar = async () => {
      const mio = ++turno;
      clearTimeout(reloj);
      if (document.visibilityState !== "visible") return;
      try {
        const nuevo = await pedir<PublicEvent>(`/api/events/${encodeURIComponent(slug)}`, { segundos: 8 });
        if (mio === turno) setEvento(nuevo);
      } catch {
        // Sin señal se queda lo que había; en la siguiente vuelta se intenta otra vez.
      }
      if (mio === turno) reloj = setTimeout(() => void consultar(), CADA);
    };
    const alVolver = () => void consultar();
    void consultar();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      turno = -1;
      clearTimeout(reloj);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [slug, pausa]);
  return evento;
}

const CAMPOS = ["date", "time", "end_time", "place_name", "address"] as const;
export type Cambio = { antes: PublicEvent; quieto: boolean };

/** Cómo era el evento antes de que cambiara la fecha, la hora o el lugar con la página abierta. */
export function useCambio(evento: PublicEvent): Cambio | null {
  const [visto, setVisto] = useState(evento);
  const [cambio, setCambio] = useState<Cambio | null>(null);
  /** Lo que se acomoda al abrir no es un cambio. */
  const [abierta, setAbierta] = useState(false);
  if (CAMPOS.some((c) => evento[c] !== visto[c])) {
    setVisto(evento);
    if (abierta) setCambio({ antes: visto, quieto: false });
  }
  useEffect(() => {
    const reloj = setTimeout(() => setAbierta(true), 300);
    return () => clearTimeout(reloj);
  }, []);
  // Se anima una sola vez; después lo nuevo se queda marcado.
  useEffect(() => {
    if (!cambio || cambio.quieto) return;
    const reloj = setTimeout(() => setCambio({ ...cambio, quieto: true }), 3000);
    return () => clearTimeout(reloj);
  }, [cambio]);
  return cambio;
}
