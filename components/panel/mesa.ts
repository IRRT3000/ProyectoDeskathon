import { acomodar, MAXIMO, type Asiento, type Familia } from "@/components/mesa/acomodo";
import type { Guest } from "@/lib/schema";
import { confirmo, duda } from "./textos";

/** Lo que se ve dibujado en la mesa del panel, y lo que acaba de cambiar en ella. */
export type Mesa = {
  invitados: Guest[];
  acomodo: ReturnType<typeof acomodar>;
  /** Sube cada vez que se mueve algo. 0 = recién abierta. */
  vez: number;
  /** Asientos que no estaban. */
  nuevos: string[];
  /** Asientos a los que les cae su plato servido, del fondo hacia el frente. */
  servidos: string[];
  /** La mesa se alarga o se acorta, y la cámara con ella. */
  crece: boolean;
};

export const sillaDe = ({ lado, fila }: Pick<Asiento, "lado" | "fila">) => `${lado}${fila}`;

const alguienDuda = (invitados: Guest[]) => invitados.some(duda);

export function ponerMesa(invitados: Guest[], antes?: Mesa, guardados: Asiento[] = []): Mesa {
  const familias: Familia[] = invitados
    .filter((g) => g.status === "si")
    .map((g) => ({ nombre: g.name, cuantos: g.party_size, clave: g.id }));
  const previos = antes?.acomodo.asientos ?? guardados;
  const acomodo = acomodar(familias, previos);
  if (!antes) return { invitados, acomodo, vez: 0, nuevos: [], servidos: [], crece: false };

  const ya = new Set(previos.map((a) => `${a.clave} ${sillaDe(a)}`));
  const yaServidos = new Set(antes.invitados.filter(confirmo).map((g) => g.id));
  const confirmados = new Set(invitados.filter(confirmo).map((g) => g.id));
  const esNuevo = (a: Asiento) => !ya.has(`${a.clave} ${sillaDe(a)}`);
  return {
    invitados,
    acomodo,
    vez: antes.vez + 1,
    nuevos: acomodo.asientos.filter(esNuevo).map(sillaDe),
    servidos: acomodo.asientos
      .filter((a) => confirmados.has(a.clave!) && (esNuevo(a) || !yaServidos.has(a.clave!)))
      .sort((a, b) => b.fila - a.fila)
      .map(sillaDe),
    crece:
      acomodo.filas > 4 !== antes.acomodo.filas > 4 ||
      alguienDuda(invitados) !== alguienDuda(antes.invitados),
  };
}

const ENTRE_PERSONAS = 130;
export const ENTRE_PLATOS = 120;

/** En milisegundos: cuándo llega cada quien, cuándo cae el primer plato y cuándo da el golpe el último. */
export function tiempos({ nuevos, servidos, crece }: Mesa) {
  const llegan = crece ? 160 : 0;
  const platos = nuevos.length ? llegan + 320 + (nuevos.length - 1) * ENTRE_PERSONAS : 0;
  return {
    llega: (i: number) => llegan + i * ENTRE_PERSONAS,
    platos,
    golpe: servidos.length ? platos + 225 + (servidos.length - 1) * ENTRE_PLATOS : platos,
  };
}

/** Lo que este celular ya vio: así al volver se sirve a quien confirmó, y cada quien sigue en su silla. */
export type Visto = {
  asientos: Asiento[];
  invitados: Pick<Guest, "id" | "status" | "source" | "party_size">[];
};

export const loVisto = ({ invitados, acomodo }: Mesa): Visto => ({
  asientos: acomodo.asientos,
  // Sin nombres: en el celular solo quedan las claves.
  invitados: invitados.map(({ id, status, source, party_size }) => ({ id, status, source, party_size })),
});

/** Los invitados de hoy, pero con quien confirmó mientras no estabas como lo dejaste. */
export function comoEstaban(invitados: Guest[], visto: Visto | null): Guest[] {
  if (!visto) return invitados;
  const antes = new Map(visto.invitados.map((g) => [g.id, g]));
  return invitados.flatMap((g) => {
    const viejo = antes.get(g.id);
    if (!confirmo(g) || (viejo && confirmo(viejo))) return [g];
    return viejo ? [{ ...g, ...viejo }] : [];
  });
}

const esAsiento = (a: unknown) => {
  const x = a as Asiento | null;
  return (
    typeof x?.personaje === "string" &&
    typeof x.clave === "string" &&
    (x.lado === "izq" || x.lado === "der") &&
    Number.isInteger(x.fila) &&
    x.fila >= 0 &&
    x.fila < MAXIMO / 2
  );
};

export function interpretarVisto(texto: string | null): Visto | null {
  try {
    const visto = JSON.parse(texto ?? "null") as Visto | null;
    return visto && visto.asientos.every(esAsiento) && Array.isArray(visto.invitados) ? visto : null;
  } catch {
    return null;
  }
}
