import medidas from "./medidas.json";

type Punto = readonly number[];
type Lado = "izq" | "der";
/** Dónde se sienta cada quien y dónde va su plato, en metros de pantalla. */
export type Lugar = {
  sitios: Record<Lado, Punto[]>;
  /** Sin platos en las escenas donde nadie come sentado (la cancha). */
  platos: Record<Lado, Punto[]> | null;
  tu: Punto;
  platoTu: Punto | null;
  centro: Punto;
  /** El nombre de cada quien. Si no viene, va sobre su lugar, como en la mesa. */
  fichas?: Record<Lado, Punto[]>;
  /** «Tu lugar» y «Tal vez»: su orilla izquierda y su centro de alto. */
  espera?: Punto;
  /** «Tú», ya en tu lugar. */
  fichaTu?: Punto;
  /** «y N más en la banca». */
  banca?: Punto;
};

const MESA: Lugar = {
  sitios: medidas.sitios,
  platos: medidas.platos,
  tu: medidas.tu,
  platoTu: medidas.platoTu,
  centro: medidas.centro,
};

/**
 * La mesa larga sirve para casi todas las escenas. Las que no tienen mesa (la peda, en círculo
 * alrededor de la hielera, y la cancha) traen sus propios lugares en medidas.json, en «lugares».
 */
export function lugarDe(ambiente: string): Lugar {
  const propios = (medidas as unknown as { lugares?: Record<string, Lugar> }).lugares;
  return propios?.[ambiente] ?? MESA;
}

/** Dónde va el nombre de quien está en ese lugar. */
export function fichaDe(lugar: Lugar, lado: Lado, fila: number): Punto {
  const propia = lugar.fichas?.[lado][fila];
  if (propia) return propia;
  const [x, y] = lugar.sitios[lado][fila];
  return [x + (lado === "izq" ? 0.02 : -0.02), y + 0.47];
}

/** «Tu lugar» y «Tal vez» esperan al frente; «Tú» va sobre ti. */
export const esperaDe = (lugar: Lugar): Punto => lugar.espera ?? [0.2, -0.16];
export const fichaTuDe = (lugar: Lugar): Punto => lugar.fichaTu ?? [lugar.tu[0], lugar.tu[1] + 0.36];

/**
 * La foto de cada quien. En la cancha cada lugar tiene su pose (el que patea, el portero…):
 * si la escena trae una foto para ese lugar, va esa; si no, la de su lado de la mesa.
 */
export function fotoDe(piezas: Record<string, unknown>, personaje: string, lado: Lado, fila: number): string {
  const suya = `p-${personaje}-${lado}${fila}`;
  return suya in piezas ? suya : `p-${personaje}-${lado}`;
}

/**
 * Quien está más al fondo queda detrás. En la mesa cada fila está más al fondo que la anterior;
 * en la cancha se ve en qué tan arriba de la pantalla pisa cada quien. Siempre entre 1 y 20.
 */
export function capaDe(lugar: Lugar, lado: Lado, fila: number): number {
  if (lugar.platos) return 20 - fila;
  return Math.max(1, Math.min(20, Math.round(20 - lugar.sitios[lado][fila][1] * 6)));
}
