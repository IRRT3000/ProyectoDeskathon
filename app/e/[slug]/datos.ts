import { CON_EJEMPLOS } from "@/components/api";
import { eventoPublicoFalso } from "@/lib/datos-falsos";
import { obtenerEventoPorSlug } from "@/lib/db";
import type { PublicEvent } from "@/lib/schema";

/** Casos para revisar el diseño. Solo salen con los datos de ejemplo. */
const PRUEBAS: Record<string, PublicEvent> = {
  // Colores claros y poco contraste, título largo, hora de fin, más de 10 personas.
  "prueba-larga": {
    ...eventoPublicoFalso,
    title: "Fiesta sorpresa de cumpleaños número treinta de Maximiliano",
    date: "2027-09-22",
    time: "00:30",
    end_time: "04:00",
    place_name: null,
    address: "Salón Los Arcos del Bosque, Prolongación Avenida Inventada 4821, Zapopan, Jalisco",
    attending: 14,
    design: { ...eventoPublicoFalso.design, primary: "#FFE066", accent: "#FFD1DC", emoji: "🎂" },
  },
  // Lo mínimo: sin descripción, sin cosas que llevar, sin confirmados.
  "prueba-minima": {
    ...eventoPublicoFalso,
    title: "Posada",
    description: null,
    bring_items: [],
    attending: 0,
    design: { ...eventoPublicoFalso.design, primary: "#14532D", accent: "#F9A8D4", emoji: "⭐" },
  },
  // Los otros dos ambientes.
  "prueba-boda": {
    ...eventoPublicoFalso,
    title: "Ana y Luis se casan",
    time: "19:00",
    place_name: "Hacienda Los Arcos",
    address: "Hacienda Los Arcos, Tlaquepaque, Jalisco",
    attending: 10,
    design: { ...eventoPublicoFalso.design, template: "elegante", emoji: "💍" },
  },
  "prueba-cumple": {
    ...eventoPublicoFalso,
    title: "Los 30 de Dani",
    time: "20:30",
    attending: 3,
    design: { ...eventoPublicoFalso.design, emoji: "🎂" },
  },
  "prueba-llena": { ...eventoPublicoFalso, attending: 20, full: true },
  "prueba-cerrada": { ...eventoPublicoFalso, rsvp_open: false },
};

export async function buscarEvento(slug: string): Promise<PublicEvent | null> {
  if (!CON_EJEMPLOS) return obtenerEventoPorSlug(slug);
  return slug === eventoPublicoFalso.slug ? eventoPublicoFalso : (PRUEBAS[slug] ?? null);
}
