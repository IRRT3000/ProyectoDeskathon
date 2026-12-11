import type { Guest } from "@/lib/schema";
import { VARIANTES, type Persona } from "./kit.mjs";

const CAMISAS = ["#D9531E", "#D81B60", "#0F8A7C", "#2450C8", "#7B4FA3", "#1E8FC4", "#8C2F39"];

/** Quienes dijeron que sí, con sus acompañantes. Cada familia lleva la camisa del mismo color. */
export function sentados(invitados: Pick<Guest, "name" | "status" | "party_size">[]): Persona[] {
  let n = 0;
  return invitados
    .filter((g) => g.status === "si")
    .flatMap((g, familia) =>
      Array.from({ length: g.party_size }, () => ({
        variante: VARIANTES[n % VARIANTES.length],
        piel: n++ % 3,
        camisa: CAMISAS[familia % CAMISAS.length],
        nombre: g.name,
        grupo: g.party_size,
      })),
    );
}
