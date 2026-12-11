/** Único archivo que habla con la API del panel. */
import { CON_EJEMPLOS, ErrorApi, ErrorLegible, pedir } from "@/components/api";
import type { ChatRequest, ChatResponse, PanelResponse } from "@/lib/schema";
import * as ejemplos from "./falsos";

export { ErrorApi, ErrorLegible };

const ruta = (token: string) => `/api/panel/${encodeURIComponent(token)}`;

export const cargarPanel: (token: string) => Promise<PanelResponse> = CON_EJEMPLOS
  ? ejemplos.cargarPanel
  : (token) => pedir(ruta(token), { segundos: 10 });

export const pedirCambio: (token: string, message: string) => Promise<ChatResponse> = CON_EJEMPLOS
  ? ejemplos.pedirCambio
  : (token, message) =>
      pedir(`${ruta(token)}/chat`, { json: { message } satisfies ChatRequest, segundos: 120 });
