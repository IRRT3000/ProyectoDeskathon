/**
 * El Diseñador puede elegir cualquier par de colores. Aquí se decide con qué
 * tinta se escribe encima para que siempre se pueda leer.
 */
type Rgb = [number, number, number];

const aRgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const aHex = (rgb: Rgb) =>
  "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

function luminancia(hex: string): number {
  const [r, g, b] = aRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste WCAG entre dos colores, de 1 a 21. */
export function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

const oscurecer = (hex: string, cuanto: number) =>
  aHex(aRgb(hex).map((v) => v * (1 - cuanto)) as Rgb);

const masLegible = (fondo: string, opciones: string[]) =>
  opciones.reduce((mejor, o) => (contraste(fondo, o) > contraste(fondo, mejor) ? o : mejor));

export function tintas(primary: string, accent: string) {
  const tinta = oscurecer(primary, 0.78);
  const sobrePrimary = masLegible(primary, ["#ffffff", tinta, "#000000"]);
  return {
    primary,
    accent,
    /** Versión muy oscura del color principal: texto sobre papel. */
    tinta: contraste("#ffffff", tinta) >= 7 ? tinta : "#000000",
    sobrePrimary,
    sobreAccent: masLegible(accent, [tinta, "#ffffff", "#000000"]),
    /** El título va en el acento solo si se distingue del fondo. */
    titulo: contraste(primary, accent) >= 3 ? accent : sobrePrimary,
    sombra: oscurecer(primary, 0.45),
  };
}
