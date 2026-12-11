/** Todo queda en su lugar final desde el principio; esto solo lo mueve desde donde estaba. */
export const SALE = "cubic-bezier(0.23, 1, 0.32, 1)";

export const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function mover(
  elemento: Element | null | undefined,
  cuadros: Keyframe[],
  opciones: KeyframeAnimationOptions,
): Animation | null {
  if (!elemento || quieto()) return null;
  return elemento.animate(cuadros, { easing: SALE, fill: "backwards", ...opciones });
}
