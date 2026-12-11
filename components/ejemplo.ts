/**
 * El evento que se publica con los datos de ejemplo. Lo recuerda el celular para que la
 * invitación y el panel digan lo mismo, aunque se recarguen. La versión publicada no lo usa.
 */
import { useMemo } from "react";
import { z } from "zod";
import { horaCorta, mayuscula, plano } from "@/components/evento/formato";
import { leerCosa } from "@/components/evento/reparto";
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

const PALABRA = String.raw`\p{Lu}(?:[\p{L}\p{M}]+|\.)`;
const NOMBRE = String.raw`${PALABRA}(?:(?: (?:de|del|la))* ${PALABRA})*`;
const LLEVA = "(?:llevan?|lleven?|llevarán?|traen?|traigan?)";
/** Empiezan la frase con mayúscula, pero no son parte del nombre. */
const ARRANQUE = /^(?:(?:mejor|ahora|hoy|entonces|si|oye|que|y|también|bueno|ok|hola|porfa) )+/iu;
const NADIE = /^(?:todos|todas|ustedes|nadie|alguien|ellos|ellas)$/i;
const CORTESIA = /^(?:por ?fa(?:vor|vorcito|s)?|porfis|gracias|ok|va|sale|nada)(?!\p{L})/iu;
/** Aquí ya empieza otro pedido, no otra cosa para llevar. */
const OTRO_PEDIDO =
  /^(?:c[aá]mbi|pon(?:lo|er|gan?)?(?!\p{L})|mejor|empi?ez|empie[zc]|ya no|no |mu[eé]v|termin|acab|que |a las? |para las? |quita|p[aá]sa|sea |va a ser|av[ií]s|la direcci)/iu;
const sinArticulo = (cosa: string) => plano(cosa).replace(/^(?:el|la|los|las|un|una|unos|unas|su|sus) /, "");

const enLista = (nombres: string[]) =>
  new Intl.ListFormat("es-MX", { type: "conjunction" }).format(nombres);

type Tarea = { cosa: string; de: string[] };

/**
 * "Beto lleva el hielo, Karla las tortillas y el pan" → cada cosa con su persona.
 * `resto` es lo que no habla del reparto, como "y cámbialo a las 6".
 */
function repartir(pedido: string, conocidos: string[]): { tareas: Tarea[]; resto: string } {
  // Cada nombre se cambia por un número entre marcas: así ya no importan mayúsculas, puntos ni "de".
  const gente: string[] = [];
  const marcar = (nombre: string) => `<${gente.push(nombre) - 1}>`;
  const marcarConocidos = (texto: string) => {
    let listo = texto;
    for (const nombre of [...conocidos].sort((a, b) => b.length - a.length)) {
      const busca = plano(nombre).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const donde = new RegExp(`(?<![\\p{L}<])${busca}(?!\\p{L})`, "gu");
      for (const m of [...plano(listo).matchAll(donde)].reverse()) {
        listo = listo.slice(0, m.index) + marcar(nombre) + listo.slice(m.index + m[0].length);
      }
    }
    return listo;
  };
  const marcarEscritos = (texto: string) => {
    const arranque = ARRANQUE.exec(texto)?.[0] ?? "";
    const nombres = texto.slice(arranque.length).split(/( y | e |, )/);
    if (nombres.some((n) => NADIE.test(n))) return texto;
    return arranque + nombres.map((n, i) => (i % 2 ? n : marcar(n))).join("");
  };
  let texto = pedido.trim().replace(
    new RegExp(`(?<!\\p{L})${NOMBRE}(?:(?: y | e |, )${NOMBRE})*(?= ${LLEVA} )`, "gu"),
    marcarEscritos,
  );
  texto = marcarConocidos(texto);
  // "…y Karla las tortillas": sin verbo, solo si sigue algo que se lleva. "Coca Cola" no es nadie.
  texto = texto.replace(
    new RegExp(`(?<=(?:,| y) )${NOMBRE}(?= (?:el|la|los|las|un|una|unos|unas|también|\\d+) )`, "gu"),
    marcarEscritos,
  );

  const VARIOS = "<\\d+>(?:(?: y | e |, )<\\d+>)*";
  const empieza = new RegExp(`${VARIOS} ${LLEVA} `, "iu").exec(texto);
  if (!empieza) return { tareas: [], resto: pedido };
  const quienes = (marcas: string) => [...marcas.matchAll(/<(\d+)>/g)].map((m) => gente[Number(m[1])]);
  const conNombres = (s: string) => s.replace(/<(\d+)>/g, (_, n: string) => gente[Number(n)]);

  const tareas: Tarea[] = [];
  let de: string[] = [];
  let queda = texto.slice(empieza.index);
  while (queda) {
    const sujeto = new RegExp(`^(?:que )?(${VARIOS})(?: ${LLEVA})? +`, "iu").exec(`${queda} `);
    if (sujeto) {
      de = quienes(sujeto[1]);
      queda = queda.slice(sujeto[0].length);
    }
    if (!sujeto && OTRO_PEDIDO.test(queda)) break;
    // El punto de "2.5 litros" no termina la frase.
    const corte = /\s*(?:[,;!]|\.(?=\s|$))\s*(?:y\s+)?|\s+y\s+/iu.exec(queda);
    const parte = (corte ? queda.slice(0, corte.index) : queda).trim();
    queda = corte ? queda.slice(corte.index + corte[0].length) : "";
    const cosa = conNombres(parte).replace(/^(?:el|la|los|las|sus?) /i, "");
    const ultima = tareas.at(-1);
    if (/^tambi[eé]n$/i.test(cosa)) {
      if (ultima) ultima.de = [...new Set([...ultima.de, ...de])];
    } else if (cosa && !CORTESIA.test(cosa)) {
      tareas.push({ cosa, de });
    }
  }
  return { tareas, resto: conNombres(`${texto.slice(0, empieza.index)} ${queda}`).trim() };
}

type Cambiable = Pick<Event, "time" | "end_time" | "bring_items" | "place_name" | "address">;

/** Entiende "cámbialo a las 7", "que lleven hielo" y "que sea en la terraza". Para lo demás dice qué sí sabe hacer. */
export function cambiar(
  evento: Cambiable,
  pedido: string,
  /** Los invitados, para reconocerlos aunque se escriban en minúsculas. */
  conocidos: string[] = [],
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

  // "Beto lleva el hielo y Karla las tortillas": cada cosa queda a nombre de alguien.
  const antes = evento.bring_items;
  let lista = [...antes];
  const { tareas, resto } = repartir(pedido, conocidos);
  const quedaron = tareas.filter(({ cosa, de }) => {
    const quien = de.join(", ").replace(/, (?=[^,]*$)/, " y ");
    const nueva = `${mayuscula(cosa).slice(0, 77 - quien.length).trim()} (${quien})`;
    const ya = lista.findIndex((c) => sinArticulo(leerCosa(c, conocidos).cosa) === sinArticulo(cosa));
    if (ya < 0 && lista.length >= 12) return false;
    if (ya < 0) lista.push(nueva);
    else lista[ya] = nueva;
    return true;
  });
  if (quedaron.length && lista.join() !== antes.join()) {
    const frase = quedaron
      .map(({ cosa, de }) => `${enLista(de)} ${de.length > 1 ? "llevan" : "lleva"} ${cosa}`)
      .join("; ");
    dice.push(`Quedó así: ${frase}`);
    avisa.push(`${avisa.length ? "Y quedamos" : "Quedamos"} así: ${frase}`);
  }
  const noCupo = quedaron.length < tareas.length;

  // "Ya no lleven silla" quita; "lleven hielo" agrega.
  const sinLlevar = /\bno\b[^.,]*\b(?:llev|tra[ie])/iu.test(resto);
  const llevar = /\b(?:llev|traig|trai)\p{L}*\s+(?:sus?\s+)?([^.,!]+?)(?= y (?:quita|que|ya|c[aá]mbia)|[.,!]|$)/iu.exec(resto)?.[1].trim();
  if (llevar && sinLlevar) {
    const palabra = llevar.split(" ").at(-1)!.toLowerCase();
    const quedan = lista.filter((c) => !c.toLowerCase().includes(palabra));
    if (quedan.length < lista.length) {
      lista = quedan;
      dice.push(`Quité ${palabra} de lo que hay que llevar`);
      avisa.push(`Ya no hace falta llevar ${palabra}`);
    }
  } else if (llevar) {
    const cosa = /^refresco$/i.test(llevar) ? "un refresco" : llevar.slice(0, 80).trim();
    if (lista.length < 12 && !lista.some((c) => c.toLowerCase() === cosa.toLowerCase())) {
      lista = [...lista, mayuscula(cosa)];
      dice.push(`Agregué ${cosa} a lo que hay que llevar`);
      avisa.push(`${avisa.length ? "Y cada" : "Cada"} quien lleve ${cosa}, porfa 🔥`);
    }
  }
  if (lista.join() !== antes.join()) {
    event.bring_items = lista;
    changes.push({ label: "Qué llevar", before: antes.join(", ") || null, after: lista.join(", ") || "Nada" });
  }
  if (noCupo && changes.length) dice.push("Ya no caben más cosas en la lista");

  const direccion = /\bla direcci[oó]n es (?:en )?(.{4,}?)\.?$/iu.exec(pedido)?.[1].trim();
  if (direccion && direccion !== evento.address) {
    event.address = mayuscula(direccion).slice(0, 240);
    changes.push({ label: "Dirección", before: evento.address, after: event.address });
    dice.push("Ya cambié la dirección");
    avisa.push(`${avisa.length ? "La" : "Ya tenemos la"} dirección${avisa.length ? " es" : ":"} ${event.address}`);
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
        : noCupo
          ? "Ya no caben más cosas en la lista. Quita una primero."
          : hora || llevar || tareas.length
          ? "Ya estaba así. No hubo nada que cambiar."
          : "En este ejemplo solo sé cambiar la hora, el lugar y lo que hay que llevar. Prueba con «cámbialo a las 6».",
      changes,
      whatsapp_text: changes.length ? avisa.map(punto).join(" ") : null,
    },
  };
}
