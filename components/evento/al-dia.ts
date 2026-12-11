import { useEffect, useState } from "react";
import { pedir } from "@/components/api";
import type { PublicEvent } from "@/lib/schema";
import { fechaLarga, horaCorta, lugar, mayuscula } from "./formato";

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

/** Los datos que se marcan si cambian, tal como se leen en la página. */
const DATOS = {
  fecha: (e: PublicEvent) => `${mayuscula(fechaLarga(e.date))},`,
  hora: (e: PublicEvent) => horaCorta(e.time),
  fin: (e: PublicEvent) => (e.end_time ? `a ${horaCorta(e.end_time)}` : ""),
  lugar: (e: PublicEvent) => {
    const { nombre, detalle } = lugar(e.place_name, e.address);
    return [nombre, detalle].filter(Boolean).join(", ");
  },
};
export type QueDato = keyof typeof DATOS;
/** `antes` = solo si cambió con la página abierta. `quieto` = ya se animó. */
export type Dato = { ahora: string; antes?: string; quieto?: boolean };
export type Datos = Record<QueDato, Dato>;
const QUE = Object.keys(DATOS) as QueDato[];

/** Compara con lo que ya se veía. Cada dato guarda su propia marca, aunque cambien en momentos distintos. */
export function comparar(visto: Datos | null, evento: PublicEvent, marcar: boolean): Datos {
  const uno = (que: QueDato): Dato => {
    const ahora = DATOS[que](evento);
    if (!visto || !marcar) return { ahora };
    return visto[que].ahora === ahora ? visto[que] : { ahora, antes: visto[que].ahora, quieto: false };
  };
  return { fecha: uno("fecha"), hora: uno("hora"), fin: uno("fin"), lugar: uno("lugar") };
}

const enMovimiento = (d: Dato) => d.antes !== undefined && !d.quieto;

/** Cómo se lee el evento y qué cambió en la fecha, la hora o el lugar con la página abierta. */
export function useDatos(evento: PublicEvent): { datos: Datos; aviso: string } {
  const [datos, setDatos] = useState(() => comparar(null, evento, false));
  const [aviso, setAviso] = useState("");
  /** Lo que se acomoda al abrir no es un cambio. */
  const [abierta, setAbierta] = useState(false);
  if (QUE.some((que) => datos[que].ahora !== DATOS[que](evento))) {
    const nuevos = comparar(datos, evento, abierta);
    setDatos(nuevos);
    if (abierta) {
      const dice = QUE.filter((que) => nuevos[que] !== datos[que]).map((que) =>
        que === "fin" ? (evento.end_time ? `termina a las ${horaCorta(evento.end_time)}` : "ya no dice a qué hora termina") : nuevos[que].ahora.replace(/,$/, ""),
      );
      setAviso(`Cambió el evento: ${dice.join(", ")}`);
    }
  }
  useEffect(() => {
    const reloj = setTimeout(() => setAbierta(true), 300);
    return () => clearTimeout(reloj);
  }, []);
  // Se anima una sola vez; después lo nuevo se queda marcado.
  useEffect(() => {
    if (!QUE.some((que) => enMovimiento(datos[que]))) return;
    const reloj = setTimeout(() => {
      const quieto = (d: Dato) => (enMovimiento(d) ? { ...d, quieto: true } : d);
      setDatos(({ fecha, hora, fin, lugar }) => ({
        fecha: quieto(fecha),
        hora: quieto(hora),
        fin: quieto(fin),
        lugar: quieto(lugar),
      }));
    }, 3000);
    return () => clearTimeout(reloj);
  }, [datos]);
  return { datos, aviso };
}
