/** Al cambiar de pantalla, el lector anuncia el título nuevo en vez de perderse. */
export const enfocar = (titulo: HTMLHeadingElement | null) =>
  titulo?.focus({ preventScroll: true });
