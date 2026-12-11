/** Al cambiar de pantalla, el lector anuncia el título nuevo en vez de perderse. */
export const enfocar = (titulo: HTMLHeadingElement | null) =>
  titulo?.focus({ preventScroll: true });

/** Enfoca un campo y lo deja al centro, también cuando el teclado sale y tapa media pantalla. */
export function irAlCampo(campo: HTMLElement | null | undefined) {
  if (!campo) return;
  const centrar = () => campo.scrollIntoView({ block: "center" });
  campo.focus({ preventScroll: true });
  centrar();
  const pantalla = window.visualViewport;
  pantalla?.addEventListener("resize", centrar);
  setTimeout(() => pantalla?.removeEventListener("resize", centrar), 1000);
}
