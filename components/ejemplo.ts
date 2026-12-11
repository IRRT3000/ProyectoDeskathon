/**
 * El evento que se publica con los datos de ejemplo. Lo recuerda el celular para que la
 * invitación y el panel digan lo mismo, aunque se recarguen. La versión publicada no lo usa.
 */
import { useMemo } from "react";
import { z } from "zod";
import { horaCorta } from "@/components/evento/formato";
import { leer, olvidar, recordar, useRecuerdo } from "@/components/memoria";
import { eventoFalso, invitadosDelChat, invitadosFalsos } from "@/lib/datos-falsos";
import { Event, type Answer, type ChatResponse } from "@/lib/schema";

export const TOKEN = "token-falso-solo-para-probar";
export const LLAVE = "evento-ai:ejemplo";

const Ejemplo = z.object({
  event: Event.pick({
    time: true,
    end_time: true,
    place_name: true,
    address: true,
    bring_items: true,
    description: true,
    capacity: true,
  }),
  /** Recién publicado: solo está la gente del chat y nadie ha confirmado. */
  delChat: z.boolean(),
  /** Cuándo se abrió el panel por primera vez: desde ahí se cuenta para que confirme Karla. */
  desde: z.number().nullable(),
  /** Lo que ha hecho el Anfitrión, para la bitácora. */
  hecho: z.array(z.string()),
});
export type Ejemplo = z.infer<typeof Ejemplo>;

function interpretar(texto: string | null): Ejemplo | null {
  if (!texto) return null;
  try {
    return Ejemplo.safeParse(JSON.parse(texto)).data ?? null;
  } catch {
    return null;
  }
}

export const leerEjemplo = () => interpretar(leer(LLAVE));
export function useEjemplo() {
  const texto = useRecuerdo(LLAVE);
  return useMemo(() => interpretar(texto), [texto]);
}
export const guardarEjemplo = (ejemplo: Ejemplo) => recordar(LLAVE, JSON.stringify(ejemplo));
export const invitadosDe = (ejemplo: Ejemplo | null) =>
  ejemplo?.delChat ? invitadosDelChat : invitadosFalsos;

/** Publicar empieza de cero: se olvida lo que este celular contestó o vio del evento anterior. */
export function publicarEjemplo(respuestas: Answer[]) {
  const dicho = (campo: Answer["field"]) => respuestas.find((r) => r.field === campo)?.value;
  olvidar(`evento-ai:respuesta:${eventoFalso.slug}`);
  olvidar(`evento-ai:visto:${eventoFalso.slug}`);
  guardarEjemplo({
    event: {
      time: dicho("time") ?? eventoFalso.time,
      end_time: null,
      place_name: null,
      address: dicho("address") ?? eventoFalso.address,
      bring_items: eventoFalso.bring_items,
      description: null,
      capacity: null,
    },
    delChat: true,
    desde: null,
    hecho: [],
  });
}

type Cambiable = Pick<Event, "time" | "end_time" | "bring_items" | "place_name" | "address">;

/** Entiende "cámbialo a las 7", "que lleven hielo" y "que sea en la terraza". Para lo demás dice qué sí sabe hacer. */
export function cambiar(
  evento: Cambiable,
  pedido: string,
): { event: Partial<Cambiable>; chat: ChatResponse } {
  const event: Partial<Cambiable> = {};
  const changes: ChatResponse["changes"] = [];
  const dice: string[] = [];
  const avisa: string[] = [];

  const hora = /\b(?:a|para) las? (\d{1,2})(?::([0-5]\d)(?!\d))?(?![:\d])(?:\s*(y media))?\s*(a\.?m\b|de la mañana)?/i.exec(pedido);
  const h = hora ? Number(hora[1]) : NaN;
  if (hora && h <= 23) {
    const en24 = hora[4] ? h % 12 : h < 12 ? h + 12 : h;
    const nueva = `${String(en24).padStart(2, "0")}:${hora[2] ?? (hora[3] ? "30" : "00")}`;
    const campo = /termin|acab/i.test(pedido) ? "end_time" : "time";
    const antes = evento[campo];
    event[campo] = nueva;
    if (antes !== nueva) {
      changes.push({
        label: campo === "time" ? "Hora" : "Termina",
        before: antes && horaCorta(antes),
        after: horaCorta(nueva),
      });
      dice.push(campo === "time" ? `Ahora es a las ${horaCorta(nueva)}` : `Termina a las ${horaCorta(nueva)}`);
      avisa.push(
        campo === "time"
          ? `¡Cambio de hora! La carne asada del sábado 19 ahora es a las ${horaCorta(nueva)}`
          : `La carne asada del sábado 19 termina a las ${horaCorta(nueva)}`,
      );
    }
  }

  // "Ya no lleven silla" quita; "lleven hielo" agrega.
  const sinLlevar = /\bno\b[^.,]*\b(?:llev|tra[ie])/iu.test(pedido);
  const llevar = /\b(?:llev|traig|trai)\p{L}*\s+(?:sus?\s+)?([^.,!]+?)(?= y (?:quita|que|ya|c[aá]mbia)|[.,!]|$)/iu.exec(pedido)?.[1].trim();
  const ya = evento.bring_items;
  if (llevar && sinLlevar) {
    const palabra = llevar.split(" ").at(-1)!.toLowerCase();
    const quedan = ya.filter((c) => !c.toLowerCase().includes(palabra));
    if (quedan.length < ya.length) {
      event.bring_items = quedan;
      changes.push({ label: "Qué llevar", before: ya.join(", "), after: quedan.join(", ") || "Nada" });
      dice.push(`Quité ${palabra} de lo que hay que llevar`);
      avisa.push(`Ya no hace falta llevar ${palabra}`);
    }
  } else if (llevar) {
    const cosa = /^refresco$/i.test(llevar) ? "un refresco" : llevar.slice(0, 80).trim();
    if (ya.length < 12 && !ya.some((c) => c.toLowerCase() === cosa.toLowerCase())) {
      event.bring_items = [...ya, cosa.charAt(0).toUpperCase() + cosa.slice(1)];
      changes.push({
        label: "Qué llevar",
        before: ya.join(", ") || null,
        after: event.bring_items.join(", "),
      });
      dice.push(`Agregué ${cosa} a lo que hay que llevar`);
      avisa.push(`${avisa.length ? "Y cada" : "Cada"} quien lleve ${cosa}, porfa 🔥`);
    }
  }

  const enDonde = /(?<!no )\b(?:sea|va a ser) en ([^.,!?]+?)(?= (?:y (?:quita|que|ya)|(?:a|para) las? \d)|[.,!?]|$)/iu.exec(pedido)?.[1].trim();
  const donde = /^(?:la (?:noche|tarde|mañana)|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|enero|diciembre)\b/iu.test(enDonde ?? "")
    ? null
    : enDonde;
  if (donde && donde.toLowerCase() !== evento.place_name?.toLowerCase()) {
    const nuevo = (donde.charAt(0).toUpperCase() + donde.slice(1)).slice(0, 120);
    event.place_name = nuevo;
    changes.push({ label: "Lugar", before: evento.place_name ?? evento.address, after: nuevo });
    dice.push(`Ahora es en ${donde}`);
    avisa.push(`${avisa.length ? "Y ahora" : "¡Cambio de lugar! La carne asada del sábado 19 ahora"} es en ${donde}`);
  }

  // Para ver un pedido que se hace a medias.
  const quien = /\b(?:quita a|ya no va)\s+(\p{L}{3,})/iu.exec(pedido)?.[1];
  if (quien && changes.length) dice.push(`No pude quitar a ${quien}: eso lo cambia cada quien en la invitación`);

  const punto = (s: string) => (/[.🔥]$/u.test(s) ? s : `${s}.`);
  return {
    event,
    chat: {
      reply: changes.length
        ? `Listo. ${dice.map(punto).join(" ")}`
        : hora || llevar
          ? "Ya estaba así. No hubo nada que cambiar."
          : "En este ejemplo solo sé cambiar la hora y lo que hay que llevar. Prueba con «cámbialo a las 6».",
      changes,
      whatsapp_text: changes.length ? avisa.map(punto).join(" ") : null,
    },
  };
}
