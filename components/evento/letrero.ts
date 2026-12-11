/**
 * Acomoda un texto como letra de cartel: cada línea ocupa todo el ancho.
 * Usa el ancho real de las mayúsculas de Bowlby One, en milésimas de em.
 */
// prettier-ignore
const ANCHOS: Record<string, number> = {
  A: 800, B: 767, C: 760, D: 805, E: 638, F: 618, G: 821, H: 808, I: 411,
  J: 675, K: 804, L: 618, M: 1071, N: 843, O: 803, P: 746, Q: 802, R: 762,
  S: 725, T: 644, U: 789, V: 759, W: 1040, X: 781, Y: 744, Z: 681,
  0: 714, 1: 771, 2: 712, 3: 710, 4: 700, 5: 717, 6: 711, 7: 714, 8: 708, 9: 711,
  " ": 350, ".": 378, ",": 359, ":": 376, ";": 358, "!": 387, "¡": 383, "?": 547, "¿": 547,
  "-": 419, "&": 886, "'": 392, '"': 627, "(": 406, ")": 408, "/": 393, "+": 621, "#": 756,
};
/** Emojis y símbolos raros. */
const ANCHO_COMUN = 1350;

function ancho(linea: string): number {
  const limpia = linea.toUpperCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
  return [...limpia].reduce((t, c) => t + (ANCHOS[c] ?? ANCHO_COMUN), 0) / 1000;
}

export type Linea = {
  texto: string;
  /** Tamaño en % del ancho del cartel. */
  cqw: number;
  /** Lleva Ñ o acentos: necesita aire arriba para que no los tape la otra línea. */
  acento: boolean;
};

/** Palabras que no deben quedarse solas ni colgando al final de una línea. */
const NEXOS = new Set(
  "a al con de del e el en la las los mi mis para por que su sus tu tus un una y".split(" "),
);
const esNexo = (palabra: string) => NEXOS.has(palabra.toLowerCase());

/** Aire extra, en em, para las líneas con Ñ o acentos. */
export const AIRE_ACENTO = 0.2;

/** Tamaño que hace que el texto llene `espacio` (% del ancho del cartel). */
export function unaLinea(texto: string, maximo = 40, espacio = 98): Linea {
  return {
    texto,
    cqw: Math.min(espacio / ancho(texto), maximo),
    acento: /\p{Diacritic}/u.test(texto.normalize("NFD")),
  };
}

/**
 * Prueba las formas de partir el texto y elige la que llena mejor el espacio.
 * `alto` es el alto disponible, en % del ancho del cartel.
 */
export function enLineas(texto: string, alto = 104, maximo = 34): Linea[] {
  const palabras = texto.trim().split(/\s+/);
  const cortes = Math.min(palabras.length - 1, 11);
  let mejor: Linea[] = [];
  let mejorNota = -Infinity;

  for (let mascara = 0; mascara < 2 ** cortes; mascara++) {
    const grupos = [[palabras[0]]];
    for (let i = 1; i < palabras.length; i++) {
      if (mascara & (1 << (i - 1))) grupos.push([palabras[i]]);
      else grupos[grupos.length - 1].push(palabras[i]);
    }
    const lineas = grupos.map((g) => unaLinea(g.join(" "), maximo));
    const total = lineas.reduce((t, l) => t + l.cqw * (l.acento ? 1 + AIRE_ACENTO : 1), 0);
    const menor = Math.min(...lineas.map((l) => l.cqw));
    const colgados = grupos.slice(0, -1).filter((g) => esNexo(g[g.length - 1])).length;
    const solos = grupos.filter((g) => g.every(esNexo)).length;
    // Llenar el alto sin pasarse, sin líneas diminutas ni nexos sueltos.
    const nota =
      (total <= alto ? total : alto - (total - alto) * 4) +
      menor * 1.5 -
      colgados * 25 -
      solos * 100;
    if (nota > mejorNota) [mejor, mejorNota] = [lineas, nota];
  }
  return mejor;
}
