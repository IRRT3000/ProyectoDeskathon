/** Datos de ejemplo del panel, para revisar el diseño. La versión publicada no los usa. */
import { ErrorApi } from "@/components/api";
import { leerGuardado } from "@/components/evento/guardado";
import { chatFalso, eventoFalso, invitadosFalsos, panelFalso } from "@/lib/datos-falsos";
import { toNameKey, type ChatResponse, type Guest, type PanelResponse } from "@/lib/schema";

const esperar = (ms: number) => new Promise<void>((listo) => setTimeout(listo, ms));

export async function cargarPanel(token: string): Promise<PanelResponse> {
  await esperar(500);
  const panel = (falsos[token] ??= crear(token));
  if (!panel) throw new ErrorApi("no_encontrado", "No encontramos este panel.");
  const pasaron = (Date.now() - panel.desde) / 1000;
  const guests = panel.llegadas.reduce(
    (lista, llegada) => (pasaron > llegada.alos ? confirmar(lista, llegada) : lista),
    panel.datos.guests,
  );
  return structuredClone({ ...panel.datos, guests: conMiRespuesta(guests, panel.datos.event.slug) });
}

/** Lo que contestó este mismo celular en la invitación, para que las dos páginas cuenten igual. */
function conMiRespuesta(invitados: Guest[], slug: string): Guest[] {
  const mia = leerGuardado(slug);
  if (!mia) return invitados;
  const clave = toNameKey(mia.name);
  const ya = invitados.find((g) => g.name_key === clave);
  const nuevo: Guest = {
    ...(ya ?? { ...invitadosFalsos[0], id: "00000000-0000-4000-8200-000000000000", name: mia.name }),
    name_key: clave,
    status: mia.status,
    party_size: mia.party_size,
    source: "web",
  };
  return ya ? invitados.map((g) => (g === ya ? nuevo : g)) : [...invitados, nuevo];
}

export async function pedirCambio(token: string, message: string): Promise<ChatResponse> {
  await esperar(2400);
  const panel = falsos[token];
  // Para ver estos casos: escribir "error", o algo que termine en "?".
  if (!panel || message.toLowerCase() === "error") {
    throw new ErrorApi("agente_fallo", "No se pudo hacer el cambio. Tu evento sigue igual. Inténtalo otra vez.");
  }
  if (message.endsWith("?")) {
    return { reply: "Van 8 personas. Falta que confirmen Beto, Chuy y Karla.", changes: [], whatsapp_text: null };
  }
  const { event, logs } = panel.datos;
  if (/termin/i.test(message)) {
    event.end_time = "22:00";
    return {
      reply: "Listo. La carne asada termina a las 10 de la noche.",
      changes: [{ label: "Termina", before: null, after: "10:00 p.m." }],
      whatsapp_text: null,
    };
  }
  event.time = "18:00";
  event.bring_items = ["Una silla", "Un refresco"];
  logs.push({
    id: logs.length + 1,
    event_id: event.id,
    agent: "anfitrion",
    action: "cambio",
    detail: chatFalso.reply,
    created_at: new Date().toISOString(),
  });
  return chatFalso;
}

// ---------- Casos ----------

type Llegada = { nombre: string; cuantos?: number; alos: number };
type Falso = { datos: PanelResponse; desde: number; llegadas: Llegada[] };
const falsos: Record<string, Falso | null> = {};

function confirmar(invitados: Guest[], { nombre, cuantos }: Llegada): Guest[] {
  const ya = invitados.find((g) => g.name === nombre);
  const nuevo: Guest = {
    ...(ya ?? invitadosFalsos[0]),
    id: ya?.id ?? `00000000-0000-4000-9000-${toNameKey(nombre).length}00000000000`,
    name: nombre,
    name_key: toNameKey(nombre),
    status: "si",
    source: "web",
    party_size: cuantos ?? ya?.party_size ?? 1,
  };
  return ya ? invitados.map((g) => (g === ya ? nuevo : g)) : [...invitados, nuevo];
}

const gente = (...lista: [string, Guest["status"], number, Guest["source"]][]): Guest[] =>
  lista.map(([name, status, party_size, source], i) => ({
    ...invitadosFalsos[0],
    id: `00000000-0000-4000-8100-${String(i).padStart(12, "0")}`,
    name,
    name_key: toNameKey(name),
    status,
    party_size,
    source,
  }));

function crear(token: string): Falso | null {
  const con = (cambios: Partial<PanelResponse> = {}, llegadas: Llegada[] = []): Falso => ({
    datos: structuredClone({ ...panelFalso, ...cambios }),
    desde: Date.now(),
    llegadas,
  });
  const estilo = (template: "fiesta" | "elegante", emoji: string) => ({
    ...eventoFalso,
    design: { ...eventoFalso.design!, template, emoji },
  });
  const karla = [{ nombre: "Karla", alos: 4 }];
  if (token === "token-falso-solo-para-probar") return con({}, [{ nombre: "Karla", alos: 12 }]);
  const casos: Record<string, () => Falso> = {
    "prueba-quieta": () => con(),
    "prueba-confirma": () => con({}, karla),
    "prueba-nuevo": () => con({}, [{ nombre: "Pepe", cuantos: 2, alos: 4 }]),
    "prueba-decide": () => con({}, [{ nombre: "Sofi", alos: 4 }]),
    "prueba-noche": () => con({ event: { ...estilo("fiesta", "⭐"), title: "Posada de fin de año" } }, karla),
    "prueba-cumple": () => con({ event: estilo("fiesta", "🎂") }, karla),
    "prueba-gala": () => con({ event: estilo("elegante", "💍") }, karla),
    "prueba-vacio": () => con({ guests: [] }),
    "prueba-nadie": () => con({ guests: invitadosFalsos.slice(0, 6).map((g) => ({ ...g, source: "chat" })) }),
    "prueba-solosofi": () =>
      con({ guests: invitadosFalsos.map((g) => (g.status === "si" ? { ...g, source: "web" } : g)) }),
    "prueba-todos": () =>
      con({ guests: invitadosFalsos.filter((g) => g.status !== "talvez").map((g) => ({ ...g, source: "web" })) }),
    "prueba-muchos": () =>
      con({
        guests: gente(
          ["Guadalupe Hernández Castañeda de los Ríos", "si", 4, "web"],
          ["Tía Lupita", "si", 2, "chat"],
          ["Beto", "si", 1, "chat"],
          ["Mariana", "si", 2, "web"],
          ["Chuy", "si", 1, "chat"],
          ["Karla", "si", 3, "chat"],
          ["Diana", "si", 1, "web"],
          ["Sofi", "talvez", 1, "chat"],
          ["Papá de Sofi", "talvez", 1, "web"],
          ["Luis", "no", 1, "chat"],
        ),
      }),
    "prueba-once": () =>
      con({
        guests: gente(
          ...["Ana", "Maximiliano", "Memo", "Guadalupe", "Toño", "Fer", "Paco", "Lety", "Raúl", "Vero", "Pilar"].map(
            (n): [string, "si", number, "chat"] => [n, "si", 2, "chat"],
          ),
        ),
      }),
    "prueba-cerrada": () => con({ event: { ...eventoFalso, rsvp_open: false } }),
    "prueba-borrador": () =>
      con({ event: { ...eventoFalso, state: "borrador", date: null, time: null, address: null, design: null } }),
  };
  const caso = casos[token]?.();
  // Cada caso es otro evento, para que el celular no los confunda.
  if (caso) caso.datos.event.slug = token;
  return caso ?? null;
}
