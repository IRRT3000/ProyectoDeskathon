import type { GuestStatus } from "@/lib/schema";

export const OPCIONES: { status: GuestStatus; texto: string; titulo: string; boton: string }[] = [
  { status: "si", texto: "Voy", titulo: "Aparta tu lugar", boton: "Apartar mi lugar" },
  { status: "talvez", texto: "Tal vez", titulo: "Tal vez vas", boton: "Avisar que tal vez" },
  { status: "no", texto: "No puedo", titulo: "No puedes ir", boton: "Avisar que no puedo" },
];

/** Quien ya había contestado, o ya había dicho que sí en el chat, no "aparta" un lugar nuevo. */
export type Motivo = "nuevo" | "cambiar" | "confirmar";

/**
 * El título del formulario y lo que dice su botón.
 * Si van varios, el botón lo dice: el contador puede quedar fuera de la vista mientras escribe su nombre.
 */
export function nombrar(motivo: Motivo, status: GuestStatus, cuantos = 1) {
  const titulo =
    motivo === "cambiar"
      ? "Cambia tu respuesta"
      : motivo === "confirmar" && status === "si"
        ? "Confirma tu lugar"
        : OPCIONES.find((o) => o.status === status)!.titulo;
  if (status === "si" && cuantos > 1) {
    const lugares = `${cuantos} lugares`;
    const boton =
      motivo === "cambiar"
        ? `Guardar: ${lugares}`
        : motivo === "confirmar"
          ? `Confirmar ${lugares}`
          : `Apartar ${lugares}`;
    return { titulo, boton };
  }
  const boton =
    motivo === "cambiar"
      ? "Guardar mi respuesta"
      : motivo === "confirmar" && status === "si"
        ? "Confirmar mi lugar"
        : OPCIONES.find((o) => o.status === status)!.boton;
  return { titulo, boton };
}
