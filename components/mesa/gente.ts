import type { Guest } from "@/lib/schema";
import type { Familia } from "./acomodo";

/** Quienes dijeron que sí, con sus acompañantes. */
export function sentados(invitados: Pick<Guest, "name" | "status" | "party_size">[]): Familia[] {
  return invitados
    .filter((g) => g.status === "si")
    .map((g) => ({ nombre: g.name, cuantos: g.party_size }));
}

/** Para quien no ve el dibujo: "Beto; Mariana, 2 personas". */
export function enPalabras(familias: Familia[]): string {
  return familias
    .map((f) => (f.cuantos > 1 ? `${f.nombre}, ${f.cuantos} personas` : f.nombre))
    .join("; ");
}
