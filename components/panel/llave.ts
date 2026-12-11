import { recordar, useRecuerdo } from "@/components/memoria";

/**
 * La llave del panel: quien la tenga puede cambiar el evento. Se queda en el celular de quien
 * organiza para enseñarle "Ir a mi panel" en la página de su evento.
 */
const llave = (slug: string) => `evento-ai:panel:${slug}`;

export const guardarLlave = (slug: string, adminToken: string) => recordar(llave(slug), adminToken);

export const useLlave = (slug: string) => useRecuerdo(llave(slug));
