/** Único archivo que habla con la API para crear eventos. */
import { CON_EJEMPLOS, ErrorLegible, pedir } from "@/components/api";
import {
  INTAKE_FIELDS,
  type AgentLog,
  type Answer,
  type CreateEventResponse,
  type Guest,
  type IntakeResponse,
  type PanelResponse,
  type PublishRequest,
  type PublishResponse,
} from "@/lib/schema";
import * as ejemplos from "./falsos";
import { seguir } from "./seguir";

export { ErrorLegible };

export type Plan =
  | { tipo: "imagen"; imagen: Blob }
  | { tipo: "texto"; texto: string }
  | { tipo: "audio"; audio: Blob };
export type Avance = { bitacora: AgentLog[]; invitados: Guest[] };
export type Borrador = IntakeResponse & { adminToken: string; bitacora: AgentLog[] };
export type Opciones = { signal: AbortSignal; alAvanzar: (avance: Avance) => void };

type LeerPlan = (plan: Plan, opciones: Opciones) => Promise<Borrador>;
type Publicar = (
  adminToken: string,
  respuestas: Answer[],
  opciones: Opciones,
) => Promise<PublishResponse>;

const ruta = (token: string) => `/api/panel/${encodeURIComponent(token)}`;
const panel = (token: string, signal: AbortSignal) =>
  pedir<PanelResponse>(ruta(token), { signal, segundos: 10 });

/** El servidor reconoce el formato por el nombre o por el tipo; mandamos los dos. */
const nombreDeNota = (audio: Blob) =>
  `nota.${audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm"}`;

const leerDeVerdad: LeerPlan = async (plan, { signal, alAvanzar }) => {
  const { admin_token } = await pedir<CreateEventResponse>("/api/events", { method: "POST", signal });
  const body = new FormData();
  if (plan.tipo === "texto") body.set(INTAKE_FIELDS.text, plan.texto);
  else if (plan.tipo === "audio") body.set(INTAKE_FIELDS.audio, plan.audio, nombreDeNota(plan.audio));
  else body.set(INTAKE_FIELDS.image, plan.imagen);

  let bitacora: AgentLog[] = [];
  const leido = await seguir({
    trabajo: pedir<IntakeResponse>(`${ruta(admin_token)}/intake`, {
      method: "POST",
      body,
      signal,
      segundos: 120,
    }),
    consultar: () => panel(admin_token, signal),
    signal,
    alAvanzar: ({ logs, guests }) => {
      bitacora = logs;
      // Si llegan por partes, la gente ya sentada cambia de silla.
      const yaSeSabeQuienVa = logs.some((l) => l.agent === "extractor" && l.action === "fin");
      alAvanzar({ bitacora: logs, invitados: yaSeSabeQuienVa ? guests : [] });
    },
  });
  return { ...leido, adminToken: admin_token, bitacora };
};

const publicarDeVerdad: Publicar = async (token, answers, { signal, alAvanzar }) => {
  // Lo de antes de publicar ya se vio.
  const { logs: antes } = await panel(token, signal);
  const ultimo = antes.at(-1)?.id ?? 0;
  return seguir({
    trabajo: pedir<PublishResponse>(`${ruta(token)}/publish`, {
      json: { answers } satisfies PublishRequest,
      signal,
      segundos: 120,
    }),
    consultar: () => panel(token, signal),
    desde: ultimo,
    signal,
    alAvanzar: ({ logs, guests }) => alAvanzar({ bitacora: logs, invitados: guests }),
  });
};

export const leerPlan = CON_EJEMPLOS ? ejemplos.leerPlan : leerDeVerdad;
export const publicar = CON_EJEMPLOS ? ejemplos.publicar : publicarDeVerdad;
