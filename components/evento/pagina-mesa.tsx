"use client";

import Link from "next/link";
import { useState, type ComponentProps, type ReactNode } from "react";
import { ambienteDe } from "@/components/mesa/acomodo";
import { enfocar } from "@/components/mesa/enfocar";
import { Escena } from "@/components/mesa/escena";
import base from "@/components/mesa/hoja.module.css";
import { letra, letraGala } from "@/components/mesa/letra";
import { Palomita } from "@/components/panel/iconos";
import { esRecien, useLlave } from "@/components/panel/llave";
import { enlacePublico, invitacion, porWhatsApp } from "@/components/panel/textos";
import type { GuestStatus, PublicEvent, RsvpRequest } from "@/lib/schema";
import { useCambio, type Cambio } from "./al-dia";
import { cuantosVan, ErrorApi, responder, useAlDia } from "./api";
import { enlaceCalendario } from "./calendario";
import { fechaLarga, horaCorta, lugar, mayuscula } from "./formato";
import { Formulario } from "./formulario";
import { guardar, useGuardado } from "./guardado";
import { Llegar, useMapa } from "./llegar";
import css from "./pagina-mesa.module.css";

const personas = (n: number) => (n === 1 ? "Ya va 1 persona" : `Ya van ${n} personas`);

/** La página del evento: una mesa en 3D con un lugar esperándote. */
export function PaginaMesa({ slug, evento: inicial }: { slug: string; evento: PublicEvent }) {
  /** Con qué respuesta se abrió el formulario. `null` = está cerrado. */
  const [contestando, setContestando] = useState<GuestStatus | null>(null);
  const evento = useAlDia(slug, inicial, contestando !== null);
  const guardado = useGuardado(slug);
  /** Solo la tiene el celular de quien organiza. */
  const llave = useLlave(slug);
  const [recien] = useState(() => esRecien(slug));
  const mapa = useMapa(evento.address);
  const visto = useCambio(evento);
  // Quien organiza ya sabe qué cambió.
  const cambio = llave ? null : visto;
  const [yaHabiaDicho, setYaHabiaDicho] = useState(false);
  const [cerroAhora, setCerroAhora] = useState(false);
  const cerrado = !evento.rsvp_open || cerroAhora;
  const sinLugar = cerrado || evento.full;
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  /** true desde el primer cambio de vista: al abrir la página no se mueve el foco. */
  const [movido, setMovido] = useState(false);
  /** Cuántos quedaron al contestar; vale hasta que el evento vuelve a leerse. `null` = no ha contestado en esta visita. */
  const [total, setTotal] = useState<{ van: number; de: PublicEvent } | null>(null);
  /** Cuántos había cuando acaba de apartar su lugar. `undefined` = no hay nada que celebrar. */
  const [celebrar, setCelebrar] = useState<number>();

  // Quien ya dijo que sí siempre cuenta, aunque el total venga atrasado.
  const mios = guardado?.status === "si" ? guardado.party_size : 0;
  const van = total?.de === evento ? total.van : Math.max(cuantosVan(evento, guardado), mios);
  const fiesta = ambienteDe(evento.design, evento.title);
  const titulo = `${base.titulo} ${fiesta.ambiente === "gala" ? `${letraGala.className} ${css.gala}` : ""}`;

  /** Lo acaba de publicar y todavía no contesta: primero la noticia. */
  const novedad = Boolean(llave) && recien && total === null && !sinLugar;
  const yaQuedo = (
    <>
      <h1 ref={enfocar} tabIndex={-1} className={`${titulo} ${css.quedo}`}>
        ¡Ya quedó!
        <Palomita />
      </h1>
      <p className={css.entrada}>Mándala al grupo para que confirmen.</p>
    </>
  );

  const yaNadieMas = (
    <p className={css.entrada}>
      {cerrado ? "Las respuestas ya están cerradas." : "Ya no hay lugar para más personas."}
    </p>
  );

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
        setTotal({ van: attending, de: evento });
        // Cambiar cuántos van no es apartar lugar: la mesa solo se acomoda.
        setCelebrar(respuesta.status === "si" && guardado?.status !== "si" ? van : undefined);
        setContestando(null);
      });
    } catch (error) {
      if (error instanceof ErrorApi && error.codigo === "confirmaciones_cerradas") {
        cambiarVista(() => {
          setCerroAhora(true);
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
  const formulario = contestando && (
    <Formulario
      motivo={guardado ? "cambiar" : evento.full ? "confirmar" : "nuevo"}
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
        {novedad ? (
          yaQuedo
        ) : (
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
          </>
        )}
        <p role="alert" className={base.falta}>
          {aviso}
        </p>
        {cerrado && !llave && (
          <p className={css.entrada}>Si cambiaron tus planes, escríbele a quien te invitó.</p>
        )}
        <Cuando evento={evento} cambio={cambio} />
        {llave && (
          <>
            {sinLugar && (!cerrado || status === "si") && yaNadieMas}
            <Organiza llave={llave} slug={slug} evento={evento} sinLugar={sinLugar}>
              {!cerrado && (
                <button type="button" className={base.contorno} onClick={() => contestar(status)}>
                  Cambiar mi respuesta
                </button>
              )}
            </Organiza>
            <Llegar address={evento.address} mapa={mapa} />
            <Llevar cosas={evento.bring_items} />
            {status === "si" && (
              <div className={css.cambiar}>
                <Calendario slug={slug} evento={evento} clase={base.contorno} />
              </div>
            )}
          </>
        )}
        {!llave && status === "si" && (
          <>
            <div className={base.pie}>
              <Calendario slug={slug} evento={evento} clase={base.principal} />
            </div>
            <Llegar address={evento.address} mapa={mapa} pegado />
            <Llevar cosas={evento.bring_items} />
          </>
        )}
        {!llave && !cerrado && (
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
  } else if (!llave && (cerrado || (evento.full && !yaHabiaDicho))) {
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
        <Cuando evento={evento} cambio={cambio} />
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
    mesa = { gente: van, tu: sinLugar ? undefined : "libre" };
    contenido = formulario ?? (
      <>
        {novedad ? (
          <>
            {yaQuedo}
            <Cuando evento={evento} cambio={cambio} />
          </>
        ) : (
          <>
            <h1
              ref={movido ? enfocar : undefined}
              tabIndex={-1}
              className={`${titulo} ${evento.title.length > 32 ? `${base.tituloLargo} ${css.largo}` : ""}`}
            >
              {evento.title}
            </h1>
            <FechaYHora evento={evento} cambio={cambio} />
            <Donde evento={evento} cambio={cambio} />
            {van > 0 && <Van cuantos={van} />}
          </>
        )}
        {llave ? (
          <>
            {sinLugar && yaNadieMas}
            <Organiza llave={llave} slug={slug} evento={evento} sinLugar={sinLugar}>
              {!cerrado && (
                <button type="button" className={base.contorno} onClick={() => contestar("si")}>
                  {evento.full ? "Yo ya había dicho que sí" : "Yo también voy"}
                </button>
              )}
            </Organiza>
          </>
        ) : (
          <>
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
          </>
        )}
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
        alto={llave ? "100svh - 22rem" : "100svh - 19rem"}
        etiqueta={describir(mesa.gente as number, mesa.tu)}
      />
      <div className={base.hoja}>
        <div className={base.columna}>
          {contenido}
          <p role="status" className="sr-only">
            {cambio &&
              `Cambió el evento: ${fechaLarga(evento.date)}, ${horaCorta(evento.time)}, ${dondeEs(evento)}`}
          </p>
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
  const [alAbrir] = useState(cuantos);
  return (
    <p className={css.van}>
      <b key={cuantos} data-nuevo={nuevo || undefined} data-vivo={cuantos !== alAbrir || undefined}>
        {cuantos}
      </b>{" "}
      {cuantos === 1 ? "ya dijo que sí" : "ya dijeron que sí"}
      {contigo && ", contigo"}
    </p>
  );
}

/** Quien organiza primero comparte; el panel y su propio lugar quedan a un lado. */
function Organiza({
  llave,
  slug,
  evento,
  sinLugar,
  children,
}: {
  llave: string;
  slug: string;
  evento: PublicEvent;
  /** Ya nadie más puede contestar: lo que sirve es el panel. */
  sinLugar: boolean;
  /** Su propia respuesta, si todavía se puede cambiar. */
  children: ReactNode;
}) {
  const panel = (clase: string) => (
    <Link className={clase} href={`/panel/${llave}`} prefetch={false}>
      Ir a mi panel
    </Link>
  );
  // El mensaje lleva la dirección pública, nunca la llave.
  const compartir = (clase: string) => (
    <a
      className={clase}
      href={porWhatsApp(invitacion(evento), enlacePublico(location.origin, slug))}
      target="_blank"
      rel="noopener noreferrer"
    >
      Compartir por WhatsApp
    </a>
  );
  return (
    <>
      <div className={base.pie}>{sinLugar ? panel(base.principal) : compartir(base.principal)}</div>
      <div className={css.organiza}>
        {sinLugar ? compartir(base.contorno) : panel(base.contorno)}
        {children}
      </div>
    </>
  );
}

/** Android abre Google Calendar con todo lleno. Los demás reciben el archivo del evento. */
const Calendario = ({
  slug,
  evento,
  clase,
}: {
  slug: string;
  evento: PublicEvent;
  clase: string;
}) => (
  <a
    className={clase}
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

const fechaDe = ({ date }: PublicEvent) => mayuscula(fechaLarga(date));
const finDe = ({ end_time }: PublicEvent) => (end_time ? `a ${horaCorta(end_time)}` : "");
function dondeEs({ place_name, address }: PublicEvent) {
  const { nombre, detalle } = lugar(place_name, address);
  return [nombre, detalle].filter(Boolean).join(", ");
}

type Datos = { evento: PublicEvent; cambio: Cambio | null };

/** Un dato que pudo cambiar con la página abierta: se tacha el de antes y entra el nuevo, marcado. */
function Dato({ de, evento, cambio }: Datos & { de: (evento: PublicEvent) => string }) {
  const ahora = de(evento);
  const antes = cambio && de(cambio.antes);
  if (!cambio || antes === ahora) return ahora;
  return (
    <span key={ahora} className={css.cambio} data-quieto={cambio.quieto || undefined}>
      <del aria-hidden>{antes}</del>
      <ins>{ahora}</ins>
    </span>
  );
}

const FechaYHora = ({ evento, cambio }: Datos) => (
  <p className={css.cuando}>
    <Dato de={fechaDe} evento={evento} cambio={cambio} />,{" "}
    <span className={css.junto}>
      <Dato de={(e) => horaCorta(e.time)} evento={evento} cambio={cambio} />
    </span>
    {evento.end_time && (
      <>
        {" "}
        <span className={css.junto}>
          <Dato de={finDe} evento={evento} cambio={cambio} />
        </span>
      </>
    )}
  </p>
);

const Donde = (datos: Datos) => (
  <p className={css.donde}>
    <Dato de={dondeEs} {...datos} />
  </p>
);

const Cuando = (datos: Datos) => (
  <div className={css.resumen}>
    <p className={css.nombre}>{datos.evento.title}</p>
    <FechaYHora {...datos} />
    <Donde {...datos} />
  </div>
);
