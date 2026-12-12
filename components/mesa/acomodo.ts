import { detectarEscenaEvento } from "@/lib/agentes/escena";
import type { Design, Escena } from "@/lib/schema";

/** La luz y la comida de la fiesta. Cada uno tiene su carpeta en public/mesa. */
export type Ambiente = "dia" | "noche" | "gala" | "peda" | "partido";
/** La otra comida del ambiente: ponche en vez de pastel, o tacos en vez de asador. */
export type Comida = "" | "-posada" | "-tacos";
export type Fiesta = { ambiente: Ambiente; comida: Comida };

const PASTEL = /[🎂🍰🧁🎈🥳]/u;
// El nombre del evento también cuenta: una carne asada nunca sale con mesa de posada.
const CUMPLE = /\bcumple/i;
const ASADA = /\basad[ao]|\bparrill|[🔥🥩🍖]/iu;

/** Antes de que el Diseñador elija: el asador solo sale si de eso se trata. */
export const comidaDeDia = (plan: string | null): Comida =>
  ASADA.test(plan ?? "") ? "" : "-tacos";

/** La mesa de cada escena que elige el Diseñador. La peda y el partido no tienen mesa: la cochera y la cancha. */
const MESA_DE: Partial<Record<Escena, Fiesta>> = {
  asada: { ambiente: "dia", comida: "" },
  cumple: { ambiente: "noche", comida: "" },
  posada: { ambiente: "noche", comida: "-posada" },
  gala: { ambiente: "gala", comida: "" },
  peda: { ambiente: "peda", comida: "" },
  partido: { ambiente: "partido", comida: "" },
};

/**
 * Qué mesa le toca a cada evento. Manda la escena que eligió el Diseñador; los eventos
 * guardados antes de que existiera salen del tipo de fiesta, el emoji y el nombre.
 */
export function ambienteDe(
  { template, emoji, escena }: Pick<Design, "template" | "emoji" | "escena">,
  titulo: string | null,
): Fiesta {
  const elegida = escena && MESA_DE[escena];
  if (elegida) return elegida;
  if (template === "elegante") return { ambiente: "gala", comida: "" };
  if (PASTEL.test(emoji) || CUMPLE.test(titulo ?? "")) return { ambiente: "noche", comida: "" };
  const comida = comidaDeDia(`${titulo} ${emoji}`);
  if (template === "casual" || !comida) return { ambiente: "dia", comida };
  return { ambiente: "noche", comida: "-posada" };
}

/**
 * Antes de publicar el Diseñador todavía no elige: se adivina con la misma regla del Verificador,
 * por el título y la descripción. Si no se sabe, la mesa de día de siempre.
 */
export function fiestaPrevia(titulo: string | null, descripcion: string | null = null): Fiesta {
  const escena = detectarEscenaEvento({ title: titulo, description: descripcion });
  return (escena && MESA_DE[escena]) || { ambiente: "dia", comida: comidaDeDia(`${titulo ?? ""} ${descripcion ?? ""}`) };
}

/** Primero los más neutros: de un nombre no se sabe cómo es la persona. */
const ADULTOS = [
  "corto",
  "trenza",
  "chino",
  "afro",
  "largo",
  "castano",
  "chongo",
  "canas",
  "gorra",
  "sombrero",
  "calvo",
];
const CHICOS = ["colitas", "nino"];

export type Lado = "izq" | "der";
export type Familia = {
  nombre?: string;
  cuantos: number;
  personajes?: string[];
  /** Para reconocer a la misma familia cuando la mesa cambia. */
  clave?: string;
};
export type Asiento = {
  personaje: string;
  lado: Lado;
  /** 0 es la más cercana a quien mira. */
  fila: number;
  familia: number;
  /** En qué momento se sienta. */
  orden: number;
  clave?: string;
  /** Lleva la ficha con el nombre de su familia. */
  ancla: boolean;
};
export type Ficha = { nombre: string; cuantos: number; lado: Lado; fila: number; familia: number };

const POR_LADO = 5;
export const MAXIMO = POR_LADO * 2;

/**
 * Sienta a cada familia junta y deja la mesa lo más corta posible.
 * Con `antes`, quien ya estaba conserva su silla y su cara, y los nuevos toman las sillas libres
 * aunque su familia quede separada: en el panel, una respuesta no debe revolver a los demás.
 */
export function acomodar(familias: Familia[], antes: Asiento[] = []): {
  asientos: Asiento[];
  fichas: Ficha[];
  /** Los que ya no cupieron en el dibujo. */
  resto: number;
  filas: number;
} {
  const total = familias.reduce((n, f) => n + f.cuantos, 0);
  const previos = familias.map((f) => {
    if (!f.clave) return [];
    const suyos = antes.filter((a) => a.clave === f.clave);
    // Si al final vienen menos, se queda quien lleva el nombre.
    const desde = Math.max(0, suyos.findIndex((a) => a.ancla) - f.cuantos + 1);
    return suyos.slice(desde, desde + f.cuantos);
  });
  let libres = MAXIMO - previos.reduce((n, p) => n + p.length, 0);
  const grupos: { familia: number; cuantos: number }[] = [];
  familias.forEach((f, familia) => {
    const ya = previos[familia].length;
    const nuevos = Math.min(f.cuantos - ya, libres);
    libres -= nuevos;
    if (ya + nuevos > 0) grupos.push({ familia, cuantos: ya + nuevos });
  });

  const lugares = previos.some((p) => p.length)
    ? completar(grupos.map((g) => ({ ya: previos[g.familia], cuantos: g.cuantos })))
    : familias.length === 1 && !familias[0].nombre
      ? grupos.map((g) => alternar(g.cuantos))
      : repartir(grupos.map((g) => g.cuantos));
  const asientos: Asiento[] = [];
  const fichas: Ficha[] = [];
  const usados = new Set([
    ...familias.flatMap((f) => f.personajes ?? []),
    ...previos.flat().map((a) => a.personaje),
  ]);
  const siguiente = (lista: string[]) => {
    const p = lista.find((x) => !usados.has(x));
    if (p) usados.add(p);
    return p;
  };

  grupos.forEach(({ familia, cuantos }, g) => {
    const { nombre, personajes, clave } = familias[familia];
    // El nombre va en la persona de en medio, y ahí se queda aunque la familia crezca.
    const yaTenia = previos[familia].findIndex((a) => a.ancla);
    const medio = yaTenia >= 0 ? yaTenia : Math.floor(((previos[familia].length || cuantos) - 1) / 2);
    for (let i = 0; i < cuantos; i++) {
      const { lado, fila } = lugares[g][i];
      // En una familia de tres o más, del tercero en adelante van los niños.
      const personaje =
        previos[familia][i]?.personaje ??
        personajes?.[i] ??
        (nombre && i >= 2 ? siguiente(CHICOS) : undefined) ??
        siguiente(ADULTOS) ??
        siguiente(CHICOS) ??
        ADULTOS[asientos.length % ADULTOS.length];
      asientos.push({ personaje, lado, fila, familia, orden: asientos.length, clave, ancla: i === medio });
    }
    if (nombre) {
      fichas.push({
        nombre: corto(nombre, familias),
        cuantos: familias[familia].cuantos,
        familia,
        ...lugares[g][medio],
      });
    }
  });

  // Una ficha ya dice a toda su familia, aunque no todos salgan en la foto.
  const contados = fichas.length
    ? fichas.reduce((n, f) => n + f.cuantos, 0)
    : asientos.length;
  return {
    asientos,
    fichas,
    resto: total - contados,
    filas: Math.max(0, ...asientos.map((a) => a.fila + 1)),
  };
}

/** Palabras que solas no dicen quién es: "Tía Lupita", "El Güero", "Papá de Sofi". */
const NO_ES_NOMBRE =
  /^(el|la|los|las|mi|de|del|don|doña|t[ií][oa]|prim[oa]|abuel[oa]|pap[áa]|mam[áa]|compadre|comadre|profe|familia|sra?\.?)$/i;

/** Solo el primer nombre, a menos que haya dos iguales. */
export function corto(nombre: string, familias: Pick<Familia, "nombre">[]): string {
  const limpio = (n = "") => n.trim().replace(/\s+/g, " ");
  const primero = (n?: string) => {
    const palabras = limpio(n).split(" ");
    const i = palabras.findIndex((p) => !NO_ES_NOMBRE.test(p));
    return palabras.slice(0, i < 0 ? undefined : i + 1).join(" ");
  };
  const repetido = familias.filter((f) => primero(f.nombre) === primero(nombre)).length > 1;
  return repetido ? limpio(nombre) : primero(nombre);
}

/**
 * Las caras de una familia, como se ven en la mesa y con quien contestó primero.
 * Quien ya no cupo en el dibujo recibe caras libres; `otras` son las que ya se repartieron.
 */
export function carasDe(clave: string, cuantos: number, asientos: Asiento[], otras: string[]) {
  const caras = asientos
    .filter((a) => a.clave === clave)
    .sort((a, b) => Number(b.ancla) - Number(a.ancla))
    .map((a) => a.personaje);
  const usadas = new Set([...asientos.map((a) => a.personaje), ...otras]);
  const libre = (lista: string[]) => lista.find((p) => !usadas.has(p));
  while (caras.length < Math.min(cuantos, 3)) {
    const cara =
      (caras.length === 2 ? libre(CHICOS) : undefined) ??
      libre(ADULTOS) ??
      ADULTOS[(otras.length + caras.length) % ADULTOS.length];
    usadas.add(cara);
    caras.push(cara);
  }
  return caras.slice(0, 3);
}

type Lugar = { lado: Lado; fila: number };

/** Gente sin nombre: uno de cada lado, empezando cerca. */
const alternar = (cuantos: number): Lugar[] =>
  Array.from({ length: cuantos }, (_, i) => ({ lado: i % 2 ? "der" : "izq", fila: i >> 1 }));

/** Deja a cada quien en su silla y busca las libres más cercanas para los que faltan. */
function completar(grupos: { ya: Lugar[]; cuantos: number }[]): Lugar[][] {
  const libres = alternar(MAXIMO).filter(
    (l) => !grupos.some((g) => g.ya.some((y) => y.lado === l.lado && y.fila === l.fila)),
  );
  return grupos.map(({ ya, cuantos }) => {
    const suyos = ya.map(({ lado, fila }) => ({ lado, fila }));
    // Una familia que llega completa va junta, si de un lado hay lugar para todos.
    const lado = (["izq", "der"] as const).find(
      (l) => libres.filter((x) => x.lado === l).length >= cuantos,
    );
    while (suyos.length < cuantos) {
      const lejos = (l: Lugar) =>
        suyos.length
          ? Math.min(...suyos.map((s) => Math.abs(s.fila - l.fila) + (s.lado === l.lado ? 0 : 9)))
          : l.fila + (l.lado === lado ? 0 : 9);
      const mejor = libres.reduce((a, b) => (lejos(b) < lejos(a) ? b : a));
      libres.splice(libres.indexOf(mejor), 1);
      suyos.push(mejor);
    }
    return suyos;
  });
}

function repartir(grupos: number[]): Lugar[][] {
  let mejor: { lados: Lado[]; largo: number } | null = null;
  for (let m = 0; m < 1 << grupos.length; m++) {
    const lados = grupos.map((_, i): Lado => ((m >> i) & 1 ? "der" : "izq"));
    const suma = (lado: Lado) => grupos.reduce((n, c, i) => n + (lados[i] === lado ? c : 0), 0);
    const largo = Math.max(suma("izq"), suma("der"));
    if (largo <= POR_LADO && (!mejor || largo < mejor.largo)) mejor = { lados, largo };
  }
  const ocupados = { izq: 0, der: 0 };
  return grupos.map((cuantos, i) =>
    Array.from({ length: cuantos }, () => {
      // Si no hay forma de no partir a nadie, se llena un lado y luego el otro.
      const lado = mejor?.lados[i] ?? (ocupados.izq < POR_LADO ? "izq" : "der");
      return { lado, fila: ocupados[lado]++ };
    }),
  );
}
