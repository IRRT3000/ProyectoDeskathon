import Link from "next/link";
import { useState } from "react";
import { esGenerico } from "@/components/evento/formato";
import { seQuitaron } from "@/components/evento/reparto";
import { enfocar } from "@/components/mesa/enfocar";
import base from "@/components/mesa/hoja.module.css";
import type { ChatResponse, Event } from "@/lib/schema";
import { Pensando } from "./iconos";
import { direccionDeAntes, porWhatsApp } from "./textos";
import css from "./panel.module.css";
import globo from "./quienes.module.css";

const ES_HORA = /^\d{1,2}:\d{2} [ap]\.m\.$/;

/** En «Qué llevar» solo se tacha lo que se quitó: lo que sigue en la lista no se ve como borrado. */
function deAntes({ label, before, after }: ChatResponse["changes"][number]): string | null {
  if (!before || label !== "Qué llevar") return before;
  return seQuitaron(before, after).join(", ") || null;
}

/** Para que "5:00" no quede en un renglón y "p.m." en otro. */
export const junta = (texto: string) => texto.replace(/ (?=[ap]\.m\.)/g, " ");

/** «¿va Beto?» es una pregunta, no un cambio: no decir que se está cambiando algo. */
export const esPregunta = (texto: string) => /^\s*¿|\?\s*$/.test(texto);

export function Trabajando({ pedido, tarda }: { pedido: string; tarda: boolean }) {
  return (
    <>
      <p className={`${css.pedido} ${css.pedidoGrande}`}>«{pedido}»</p>
      <div className={css.anfitrion}>
        <Pensando clase={css.pensando} />
        <div>
          <h1 ref={enfocar} tabIndex={-1}>
            Anfitrión
          </h1>
          <p role="status">
            {tarda ? "Sigue en eso. No cierres esta página." : esPregunta(pedido) ? "Buscando la respuesta" : "Haciendo tu cambio"}
          </p>
        </div>
      </div>
    </>
  );
}

/** Lo que preguntó, citado en chico, y la respuesta como plática: no es un regaño. */
export const Respuesta = ({ pedido, texto }: { pedido: string; texto: string }) => (
  <>
    <h1 ref={enfocar} tabIndex={-1} className={css.cita}>
      «{pedido}»
    </h1>
    <p role="status" className={css.respuesta}>
      {junta(texto)}
    </p>
  </>
);

/** Lo nuevo junto a lo anterior, y el aviso listo para el grupo. */
export function Resultado({
  pedido,
  chat: { changes, reply, whatsapp_text: aviso },
  evento,
  enlace,
  publica,
  alVolver,
  alDarDireccion,
}: {
  pedido: string;
  chat: ChatResponse;
  evento: Event;
  enlace: string;
  /** La dirección de la invitación, si ya está publicada. */
  publica: string | null;
  alVolver: () => void;
  /** Abre la barra para escribir la dirección que falta. */
  alDarDireccion: () => void;
}) {
  const [primero, ...otros] = changes
    .filter((c) => c.before !== c.after)
    .map((c) => ({ ...c, before: deAntes(c) }));
  // El cupo y "Casa del organizador" no salen en la invitación.
  const noSeVe = changes.every(
    (c) => c.label === "Cupo" || (c.label === "Lugar" && esGenerico(c.after) && evento.address !== c.after),
  );
  const sigue = direccionDeAntes({ changes, reply }, evento);
  const volver = (clase: string) => (
    <button type="button" className={clase} onClick={alVolver}>
      Volver al panel
    </button>
  );
  return (
    <>
      {primero ? (
        <>
          <p className={css.pedido}>«{pedido}»</p>
          {primero.label !== "Hora" && (
            <p className={css.que} aria-hidden>
              {primero.label}
            </p>
          )}
          <div className={css.ahora}>
            <h1 ref={enfocar} tabIndex={-1} data-hora={ES_HORA.test(primero.after) || undefined}>
              <span className="sr-only">{primero.label}: </span>
              {primero.after}
            </h1>
            {primero.before && (
              <del data-largo={!ES_HORA.test(primero.before) || undefined}>
                <span className="sr-only">Antes: </span>
                {primero.before}
              </del>
            )}
          </div>
        </>
      ) : (
        <Respuesta pedido={pedido} texto={reply} />
      )}
      {otros.map(({ label, before, after }) => (
        <div key={label} className={css.tambien}>
          <h2>{label}</h2>
          <p>{after}</p>
          {before && <p className={css.antes}>Antes: {before}</p>}
        </div>
      ))}
      {primero && <p className={css.dicho}>{junta(reply)}</p>}
      {sigue && (
        <>
          {!sigue.yaLoDijo && (
            <p className={css.dicho}>
              El mapa todavía lleva a <b>{sigue.direccion}</b>.
            </p>
          )}
          <button type="button" className={`${base.contorno} ${css.direccion}`} onClick={alDarDireccion}>
            Escribir la dirección nueva
          </button>
        </>
      )}
      {primero && publica && (
        <p className={css.quedo}>
          {noSeVe ? "Ya quedó guardado." : "Ya cambió en la invitación."}
          {aviso && " Falta avisarle al grupo."}
        </p>
      )}
      {aviso ? (
        <>
          <section className={css.aviso}>
            <h2>Así le llega al grupo</h2>
            <div className={globo.globo}>
              {junta(aviso)}
              <span className={css.enlaceDelAviso}>{enlace}</span>
            </div>
          </section>
          <div className={base.pie}>
            <a
              className={base.principal}
              target="_blank"
              rel="noopener noreferrer"
              href={porWhatsApp(aviso, enlace)}
            >
              Avisar por WhatsApp
            </a>
          </div>
          <div className={css.volver}>{volver(base.contorno)}</div>
          {primero && publica && <VerInvitacion a={publica} />}
        </>
      ) : (
        <>
          <div className={base.pie}>{volver(base.principal)}</div>
          {primero && publica && <VerInvitacion a={publica} />}
        </>
      )}
    </>
  );
}

/** Siempre es la página pública: nunca lleva la llave del panel. */
export const VerInvitacion = ({ a }: { a: string }) => (
  <p className={css.ver}>
    <Link href={a} prefetch={false} className={base.enlace}>
      Ver la invitación
    </Link>
  </p>
);

/** "Copiar el enlace de mi panel". Si el celular no deja copiar, lo muestra. */
export function MiEnlace({ token }: { token: string }) {
  const [estado, setEstado] = useState<"nada" | "copiado" | "a mano">("nada");
  const enlace = `${location.origin}/panel/${token}`;
  async function copiar() {
    try {
      await navigator.clipboard.writeText(enlace);
      setEstado("copiado");
    } catch {
      setEstado("a mano");
    }
  }
  return (
    <section className={css.mio}>
      <button type="button" className={base.enlace} onClick={() => void copiar()}>
        <span role="status">{estado === "copiado" ? "Enlace copiado" : "Copiar el enlace de mi panel"}</span>
      </button>
      <p>Guárdalo solo para ti. Quien lo tenga puede cambiar tu evento.</p>
      {estado === "a mano" && (
        <input
          ref={(campo) => {
            campo?.select();
            campo?.scrollIntoView({ block: "center" });
          }}
          readOnly
          value={enlace}
          aria-label="Enlace de mi panel"
        />
      )}
    </section>
  );
}
