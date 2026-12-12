import { CON_EJEMPLOS } from "@/components/api";
import { eventoPublicoFalso } from "@/lib/datos-falsos";
import { obtenerEventoPorSlug } from "@/lib/db";
import type { PublicEvent } from "@/lib/schema";

/** La peda y la reta, que se repiten llenas y cerradas. */
const pedaDePrueba: PublicEvent = {
  ...eventoPublicoFalso,
  title: "Unas cheves el viernes",
  time: "21:00",
  description: "Nos juntamos a platicar con unas cheves y botanas.",
  bring_items: ["Hielo", "Botanas"],
  attending: 4,
  design: {
    ...eventoPublicoFalso.design,
    template: "casual",
    emoji: "🍻",
    headline: "Se armó la reunión",
    tagline: "Unas cheves y botanas con el grupo.",
    escena: "peda",
  },
};

const partidoDePrueba: PublicEvent = {
  ...eventoPublicoFalso,
  title: "La reta del sábado",
  time: "17:00",
  description: "Cascarita en la cancha de siempre. Traigan agua.",
  bring_items: ["Agua", "Petos"],
  attending: 3,
  design: {
    ...eventoPublicoFalso.design,
    template: "casual",
    emoji: "⚽",
    headline: "Se arma la reta",
    tagline: "Aparta tu lugar y nos vemos en la cancha.",
    escena: "partido",
  },
};

/** Casos para revisar el diseño. Solo salen con los datos de ejemplo. */
const PRUEBAS: Record<string, PublicEvent> = {
  // Colores claros y poco contraste, título largo, hora de fin, más de 10 personas.
  "prueba-larga": {
    ...eventoPublicoFalso,
    title: "Fiesta sorpresa de cumpleaños número treinta de Maximiliano",
    description:
      "Celebramos los 30 de Maximiliano en secreto. Llega puntual para la sorpresa y trae ganas de bailar.",
    date: "2027-09-22",
    time: "00:30",
    end_time: "04:00",
    place_name: null,
    // Direcciones reales, para que el mapa enseñe siempre lo mismo.
    address: "Museo de Arte de Zapopan, Andador 20 de Noviembre 166, Centro, Zapopan, Jalisco",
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
    place_name: "Centro Cultural El Refugio",
    address: "Centro Cultural El Refugio, Donato Guerra 160, Tlaquepaque, Jalisco",
    description: "Nos casamos y queremos celebrarlo contigo. Habrá cena, brindis y baile hasta tarde.",
    bring_items: [],
    attending: 10,
    design: {
      ...eventoPublicoFalso.design,
      template: "elegante",
      emoji: "💍",
      headline: "Cena, brindis y baile",
      tagline: "Una noche para celebrar a Ana y Luis.",
    },
  },
  // De día, pero sin asador: tacos y agua de jamaica.
  "prueba-tacos": {
    ...eventoPublicoFalso,
    title: "Tarde de juegos en el parque",
    description: "Juegos de mesa, sombra y algo de comer. Trae tu favorito.",
    bring_items: ["Un juego de mesa"],
    attending: 6,
    design: {
      ...eventoPublicoFalso.design,
      template: "casual",
      emoji: "🎲",
      headline: "Sábado de juegos",
      tagline: "Una tarde tranquila para jugar y platicar.",
    },
  },
  "prueba-cumple": {
    ...eventoPublicoFalso,
    title: "Los 30 de Dani",
    time: "20:30",
    description: "Dani cumple 30 y hay pastel, música y mucho que contar.",
    bring_items: ["Algo para brindar"],
    attending: 3,
    design: {
      ...eventoPublicoFalso.design,
      emoji: "🎂",
      headline: "Treinta velitas",
      tagline: "Dani cumple 30 y quiere soplarlas contigo.",
    },
  },
  // El Diseñador eligió la escena: manda aunque el emoji y el nombre no lo digan.
  "prueba-escena": {
    ...eventoPublicoFalso,
    title: "Reunión de fin de año",
    time: "20:00",
    description: "Cerramos el año con villancicos, piñata y ponche.",
    bring_items: ["Una colación"],
    attending: 5,
    design: {
      ...eventoPublicoFalso.design,
      template: "casual",
      emoji: "🎉",
      headline: "Cerramos el año juntos",
      tagline: "Villancicos, piñata y ponche con el grupo.",
      escena: "posada",
    },
  },
  // La peda todavía no tiene mesa propia: sale como antes.
  "prueba-peda": pedaDePrueba,
  "prueba-partido": partidoDePrueba,
  "prueba-partido-lleno": {
    ...eventoPublicoFalso,
    title: "Fut 7 con los del trabajo",
    attending: 20,
    design: { ...eventoPublicoFalso.design, template: "casual", emoji: "⚽", escena: "partido" },
  },
  "prueba-peda-llena": { ...pedaDePrueba, attending: 20, full: true },
  "prueba-peda-cerrada": { ...pedaDePrueba, rsvp_open: false },
  "prueba-partido-cerrado": { ...partidoDePrueba, rsvp_open: false },
  "prueba-llena": { ...eventoPublicoFalso, attending: 20, full: true },
  "prueba-cerrada": { ...eventoPublicoFalso, rsvp_open: false },
};

export async function buscarEvento(slug: string): Promise<PublicEvent | null> {
  if (!CON_EJEMPLOS) return obtenerEventoPorSlug(slug);
  return slug === eventoPublicoFalso.slug ? eventoPublicoFalso : (PRUEBAS[slug] ?? null);
}
