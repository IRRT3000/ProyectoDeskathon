import medidas from "./medidas.json";

type Punto = number[];
/** Dónde se sienta cada quien y dónde va su plato, en metros de pantalla. */
export type Lugar = {
  sitios: Record<"izq" | "der", Punto[]>;
  platos: Record<"izq" | "der", Punto[]>;
  tu: Punto;
  platoTu: Punto;
  centro: Punto;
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
 * alrededor de la hielera) traen sus propios lugares en medidas.json, en «lugares».
 */
export function lugarDe(ambiente: string): Lugar {
  const propios = (medidas as { lugares?: Record<string, Lugar> }).lugares;
  return propios?.[ambiente] ?? MESA;
}
