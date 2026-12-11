"use client";

import Link from "next/link";
import { useState, type ComponentProps, type ReactNode } from "react";
import { ambienteDe } from "@/components/mesa/acomodo";
import { enfocar } from "@/components/mesa/enfocar";
import { Escena } from "@/components/mesa/escena";
import base from "@/components/mesa/hoja.module.css";
import { letra, letraGala } from "@/components/mesa/letra";
import type { GuestStatus, PublicEvent, RsvpRequest } from "@/lib/schema";
import { ErrorApi, responder } from "./api";
import { enlaceCalendario } from "./calendario";
import { fechaLarga, horaCorta, lugar, mayuscula } from "./formato";
import { Formulario } from "./formulario";
import { guardar, useGuardado } from "./guardado";
import { Llegar, useMapa } from "./llegar";
import { useLlave } from "@/components/panel/llave";
import css from "./pagina-mesa.module.css";

const personas = (n: number) => (n === 1 ? "Ya va 1 persona" : `Ya van ${n} personas`);

/** La página del evento: una mesa en 3D con un lugar esperándote. */
export function PaginaMesa({ slug, evento }: { slug: string; evento: PublicEvent }) {
  const guardado = useGuardado(slug);
  /** Solo la tiene el celular de quien organiza. */
  const llave = useLlave(slug);
  const mapa = useMapa(evento.address);
  /** Con qué respuesta se abrió el formulario. `null` = está cerrado. */
  const [contestando, setContestando] = useState<GuestStatus | null>(null);
  const [yaHabiaDicho, setYaHabiaDicho] = useState(false);
  const [cerrado, setCerrado] = useState(!evento.rsvp_open);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  /** true desde el primer cambio de vista: al abrir la página no se mueve el foco. */
  const [movido, setMovido] = useState(false);
  /** El total después de contestar. `null` = no ha contestado en esta visita. */
  const [total, setTotal] = useState<number | null>(null);
  /** Cuántos había cuando acaba de apartar su lugar. `undefined` = no hay nada que celebrar. */
  const [celebrar, setCelebrar] = useState<number>();

  // Quien ya dijo que sí siempre cuenta, aunque el total venga atrasado.
  const mios = guardado?.status === "si" ? guardado.party_size : 0;
  const van = total ?? Math.max(evento.attending, mios);
  const fiesta = ambienteDe(evento.design, evento.title);
  const titulo = `${base.titulo} ${fiesta.ambiente === "gala" ? `${letraGala.className} ${css.gala}` : ""}`;

  function cambiarVista(cambio: () => void) {
    setAviso(null);
    cambio();
    setMovido(true);
    window.scrollTo(0, 0);
  }

  async function enviar(respuesta: Omit<RsvpRequest, "rsvp_token">) {
    setEnviando(true);
    setAviso(null);
    try {
      const { rsvp_token, attending } = await responder(
        { slug, full: evento.full, attending: evento.attending },
        { ...respuesta, rsvp_token: guardado?.rsvp_token ?? null },
      );
      guardar(slug, { ...respuesta, rsvp_token });
      cambiarVista(() => {
        setTotal(attending);
        // Cambiar cuántos van no es apartar lugar: la mesa solo se acomoda.
        setCelebrar(respuesta.status === "si" && guardado?.status !== "si" ? van : undefined);
        setContestando(null);
      });
    } catch (error) {
      if (error instanceof ErrorApi && error.codigo === "confirmaciones_cerradas") {
        cambiarVista(() => {
          setCerrado(true);
          setContestando(null);
          // Se queda a la vista lo que ya tenía guardado.
          if (guardado) setAviso("Ya se cerraron las respuestas. Tu cambio no se guardó.");
        });
      } else {
        setAviso(
          error instanceof ErrorApi
            ? error.message
            : "No se pudo enviar. Revisa tu conexión e inténtalo otra vez.",
        );
      }
    } finally {
      setEnviando(false);
    }
  }

  function contestar(status: GuestStatus) {
    setAviso(null);
    setCelebrar(undefined);
    setContestando(status);
    setMovido(true);
  }

  const cerrarFormulario = () =>
    cambiarVista(() => {
      setContestando(null);
      setYaHabiaDicho(false);
    });
  const donde = lugar(evento.place_name, evento.address);
  const formulario = contestando && (
    <Formulario
      inicial={{ ...guardado, status: contestando }}
      enviando={enviando}
      aviso={aviso}
      alEnviar={(respuesta) => void enviar(respuesta)}
      alCancelar={cerrarFormulario}
    />
  );

  // La mesa es la misma en todas las vistas: por eso tu silla puede moverse de una a otra.
  let mesa: Pick<ComponentProps<typeof Escena>, "gente" | "tu" | "celebrar">;
  let contenido: ReactNode;
  if (guardado) {
    const { status } = guardado;
    mesa =
      status === "si"
        ? { gente: Math.max(0, van - 1), tu: "sentado", celebrar }
        : { gente: van, tu: status === "talvez" ? "talvez" : "nadie" };
    contenido = formulario ?? (
      <>
        <h1 ref={movido ? enfocar : undefined} tabIndex={-1} className={titulo}>
          {status === "si"
            ? "Ya tienes lugar"
            : status === "talvez"
              ? "Anotado: tal vez"
              : "Gracias por avisar"}
        </h1>
        {status === "si" ? (
          van > 1 ? (
            <Van cuantos={van} contigo nuevo={celebrar !== undefined} />
          ) : (
            <p className={css.entrada}>Eres la primera persona en apartar lugar.</p>
          )
        ) : (
          <p className={css.entrada}>
            {cerrado
              ? "Ya se cerraron las respuestas."
              : status === "talvez"
                ? "Cuando sepas si vas, entra otra vez a este enlace y cambia tu respuesta."
                : "Quedó anotado que no puedes ir. Si cambian tus planes, cambia tu respuesta."}
          </p>
        )}
        <p role="alert" className={base.falta}>
          {aviso}
        </p>
        {cerrado && (
          <p className={css.entrada}>Si cambiaron tus planes, escríbele a quien te invitó.</p>
        )}
        <Cuando evento={evento} />
        {status === "si" && (
          <>
            <div className={base.pie}>
              <Calendario slug={slug} evento={evento} />
            </div>
            <Llegar address={evento.address} mapa={mapa} pegado />
            <Llevar cosas={evento.bring_items} />
          </>
        )}
        {!cerrado && (
          <div className={status === "si" ? css.cambiar : base.pie}>
            <button
              type="button"
              className={status === "si" ? base.enlace : base.principal}
              onClick={() => contestar(status)}
            >
              Cambiar mi respuesta
            </button>
          </div>
        )}
      </>
    );
  } else if (cerrado || (evento.full && !yaHabiaDicho)) {
    const mensaje = cerrado
      ? `¡Hola! Vi que ya se cerraron las respuestas de "${evento.title}". ¿Todavía puedo ir?`
      : `¡Hola! Vi que ya no hay lugar en "${evento.title}". ¿Me avisas si se libera uno?`;
    mesa = { gente: van };
    contenido = (
      <>
        <h1 ref={movido ? enfocar : undefined} tabIndex={-1} className={titulo}>
          {cerrado ? "Ya no se puede confirmar" : "Ya no hay lugar"}
        </h1>
        <p className={css.entrada}>
          {cerrado
            ? `${van ? `${personas(van)} y se` : "Se"} cerraron las respuestas. Si quieres ir, escríbele a quien te invitó.`
            : `${personas(van)} y es el máximo. Pregúntale a quien te invitó si se libera un lugar.`}
        </p>
        <Cuando evento={evento} />
        <div className={base.pie}>
          <a
            className={base.principal}
            href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Escribirle a quien me invitó
          </a>
        </div>
        {!cerrado && (
          <button
            type="button"
            className={base.contorno}
            onClick={() => {
              setYaHabiaDicho(true);
              contestar("si");
            }}
          >
            Yo ya había dicho que sí
          </button>
        )}
      </>
    );
  } else {
    mesa = { gente: van, tu: "libre" };
    contenido = formulario ?? (
      <>
        <h1
          ref={movido ? enfocar : undefined}
          tabIndex={-1}
          className={`${titulo} ${evento.title.length > 32 ? `${base.tituloLargo} ${css.largo}` : ""}`}
        >
          {evento.title}
        </h1>
        <FechaYHora evento={evento} />
        <p className={css.donde}>
          {[donde.nombre, donde.detalle].filter(Boolean).join(", ")}
        </p>
        {van > 0 && <Van cuantos={van} />}
        <div className={base.pie}>
          <button type="button" className={base.principal} onClick={() => contestar("si")}>
            Apartar mi lugar
          </button>
        </div>
        <div className={css.otros}>
          <button type="button" className={base.contorno} onClick={() => contestar("talvez")}>
            Tal vez
          </button>
          <button type="button" className={base.contorno} onClick={() => contestar("no")}>
            No puedo
          </button>
        </div>
        <section className={css.detalles}>
          <h2>{evento.design.headline}</h2>
          <p>{evento.description ?? evento.design.tagline}</p>
        </section>
        <Llegar address={evento.address} mapa={mapa} />
        <Llevar cosas={evento.bring_items} />
      </>
    );
  }

  return (
    <main className={`${base.pagina} ${letra.className}`} data-ambiente={fiesta.ambiente}>
      <Escena
        {...fiesta}
        {...mesa}
        entrada="camara"
        alto="100svh - 19rem"
        etiqueta={describir(mesa.gente as number, mesa.tu)}
      />
      {llave && (
        <Link href={`/panel/${llave}`} prefetch={false} className={css.miPanel}>
          Ir a mi panel
        </Link>
      )}
      <div className={base.hoja}>
        <div className={base.columna}>
          {contenido}
          <footer className={css.firma}>Hecho con EVENTO.AI</footer>
        </div>
      </div>
    </main>
  );
}

function describir(gente: number, tu: ComponentProps<typeof Escena>["tu"]): string {
  const mesa = `Una mesa con ${gente === 1 ? "1 persona" : `${gente || "ninguna"} persona${gente ? "s" : ""}`}`;
  if (tu === "sentado") return `${mesa} y tú, en tu lugar`;
  if (tu === "talvez") return `${mesa} y tu silla, en tal vez`;
  return tu === "libre" ? `${mesa} y una silla libre: tu lugar` : mesa;
}

function Van({
  cuantos,
  contigo = false,
  nuevo = false,
}: {
  cuantos: number;
  contigo?: boolean;
  /** El número acaba de cambiar por ti. */
  nuevo?: boolean;
}) {
  return (
    <p className={css.van}>
      <b data-nuevo={nuevo || undefined}>{cuantos}</b>{" "}
      {cuantos === 1 ? "ya dijo que sí" : "ya dijeron que sí"}
      {contigo && ", contigo"}
    </p>
  );
}

/** Android abre Google Calendar con todo lleno. Los demás reciben el archivo del evento. */
const Calendario = ({ slug, evento }: { slug: string; evento: PublicEvent }) => (
  <a
    className={base.principal}
    href={`/e/${slug}/calendario`}
    onClick={(e) => {
      if (!/Android/i.test(navigator.userAgent)) return;
      e.preventDefault();
      window.open(
        enlaceCalendario(evento, `${location.origin}/e/${slug}`),
        "_blank",
        "noopener,noreferrer",
      );
    }}
  >
    Guardar en mi calendario
  </a>
);

const Llevar = ({ cosas }: { cosas: string[] }) =>
  cosas.length > 0 && (
    <section className={css.detalles}>
      <h2>Qué llevar</h2>
      <ul>
        {cosas.map((cosa) => (
          <li key={cosa}>{cosa}</li>
        ))}
      </ul>
    </section>
  );

const FechaYHora = ({ evento: { date, time, end_time } }: { evento: PublicEvent }) => (
  <p className={css.cuando}>
    {mayuscula(fechaLarga(date))}, <span className={css.junto}>{horaCorta(time)}</span>
    {end_time && (
      <>
        {" "}
        <span className={css.junto}>a {horaCorta(end_time)}</span>
      </>
    )}
  </p>
);

function Cuando({ evento }: { evento: PublicEvent }) {
  const donde = lugar(evento.place_name, evento.address);
  return (
    <div className={css.resumen}>
      <p className={css.nombre}>{evento.title}</p>
      <FechaYHora evento={evento} />
      <p className={css.donde}>{[donde.nombre, donde.detalle].filter(Boolean).join(", ")}</p>
    </div>
  );
}
