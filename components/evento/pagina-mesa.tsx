"use client";

import Link from "next/link";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import { ambienteDe } from "@/components/mesa/acomodo";
import { enfocar } from "@/components/mesa/enfocar";
import { Escena } from "@/components/mesa/escena";
import base from "@/components/mesa/hoja.module.css";
import { letra, letraGala } from "@/components/mesa/letra";
import { Palomita } from "@/components/panel/iconos";
import { esRecien, useLlave } from "@/components/panel/llave";
import {
  enlacePublico,
  invitacion,
  porWhatsApp,
} from "@/components/panel/textos";
import {
  ZONA_HORARIA,
  type GuestStatus,
  type PublicEvent,
  type RsvpRequest,
} from "@/lib/schema";
import { useDatos, type Dato as UnDato, type Datos } from "./al-dia";
import { cuantosVan, ErrorApi, ErrorLegible, responder, useAlDia } from "./api";
import { enlaceCalendario } from "./calendario";
import { Cuenta, useFalta } from "./cuenta";
import { Formulario } from "./formulario";
import { guardar, useGuardado } from "./guardado";
import { Llegar, useMapa } from "./llegar";
import { juntar, leToca } from "./reparto";
import css from "./pagina-mesa.module.css";

/** Frases que invitan a confirmar: en una fiesta que ya pasó no se muestran. */
const INVITA = /confirm|aparta|no faltes|ap[uú]ntate|te esperamos|cuenta con/i;

const personas = (n: number) =>
  n === 1 ? "Ya va 1 persona" : `Ya van ${n} personas`;

/** La página del evento: una mesa en 3D con un lugar esperándote. */
export function PaginaMesa({
  slug,
  evento: inicial,
}: {
  slug: string;
  evento: PublicEvent;
}) {
  /** Con qué respuesta se abrió el formulario. `null` = está cerrado. */
  const [contestando, setContestando] = useState<GuestStatus | null>(null);
  const evento = useAlDia(slug, inicial, contestando !== null);
  const guardado = useGuardado(slug);
  /** Solo la tiene el celular de quien organiza. */
  const llave = useLlave(slug);
  const zona = evento.timezone || ZONA_HORARIA;
  const yaPaso =
    useFalta(evento.date, evento.time, evento.end_time, zona).falta?.tipo ===
    "paso";
  const [recien] = useState(() => esRecien(slug));
  const mapa = useMapa(evento.address);
  const { datos, aviso: cambio } = useDatos(evento);
  // Quien organiza ya sabe qué cambió: solo lee lo de ahora.
  const cuando = llave ? sinMarcas(datos) : datos;
  const [yaHabiaDicho, setYaHabiaDicho] = useState(false);
  /** Nos enteramos al contestar; vale hasta que el evento vuelve a leerse, por si se reabren. */
  const [cerroAhora, setCerroAhora] = useState<PublicEvent | null>(null);
  const cerrado = !evento.rsvp_open || cerroAhora === evento;
  const sinLugar = cerrado || evento.full;
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  /** true desde el primer cambio de vista: al abrir la página no se mueve el foco. */
  const [movido, setMovido] = useState(false);
  /** Cuántos quedaron al contestar; vale hasta que el evento vuelve a leerse. `null` = no ha contestado en esta visita. */
  const [total, setTotal] = useState<{ van: number; de: PublicEvent } | null>(
    null,
  );
  /** Cuántos había cuando acaba de apartar su lugar. `undefined` = no hay nada que celebrar. */
  const [celebrar, setCelebrar] = useState<number>();

  // Quien ya dijo que sí siempre cuenta, aunque el total venga atrasado.
  const mios = guardado?.status === "si" ? guardado.party_size : 0;
  const van =
    total?.de === evento
      ? total.van
      : Math.max(cuantosVan(evento, guardado), mios);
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

  // Si se cerró o se llenó mientras la veía, el botón que iba a tocar ya no está: el foco va al título.
  const [alAbrir] = useState({ cerrado, lleno: evento.full });
  const hoja = useRef<HTMLDivElement>(null);
  /** Título, fecha, lugar y cuántos van: lo que debe verse sin bajar. */
  const cabeza = useRef<HTMLDivElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const estaba = useRef(sinLugar);
  useEffect(() => {
    if (estaba.current === sinLugar) return;
    estaba.current = sinLugar;
    if (document.activeElement === document.body)
      enfocar(hoja.current?.querySelector("h1") ?? null);
  }, [sinLugar]);

  const yaNadieMas = (
    <p className={css.entrada}>
      {cerrado
        ? "Las respuestas ya están cerradas."
        : "Ya no hay lugar para más personas."}
    </p>
  );

  function cambiarVista(cambio: () => void) {
    setAviso(null);
    cambio();
    setMovido(true);
    window.scrollTo(0, 0);
  }

  async function enviar(
    respuesta: Omit<RsvpRequest, "rsvp_token">,
    cuantos: number,
  ) {
    setEnviando(true);
    setAviso(null);
    try {
      const { rsvp_token, attending } = await responder(
        { slug, full: evento.full, attending: evento.attending },
        { ...respuesta, rsvp_token: guardado?.rsvp_token ?? null },
      );
      guardar(slug, { ...respuesta, rsvp_token, cuantos });
      cambiarVista(() => {
        setTotal({ van: attending, de: evento });
        // Cambiar cuántos van no es apartar lugar: la mesa solo se acomoda.
        setCelebrar(
          respuesta.status === "si" && guardado?.status !== "si"
            ? van
            : undefined,
        );
        setContestando(null);
      });
    } catch (error) {
      if (
        error instanceof ErrorApi &&
        error.codigo === "confirmaciones_cerradas"
      ) {
        cambiarVista(() => {
          setCerroAhora(evento);
          setContestando(null);
          // Se queda a la vista lo que ya tenía guardado.
          if (guardado)
            setAviso("Ya se cerraron las respuestas. Tu cambio no se guardó.");
        });
      } else {
        setAviso(
          error instanceof ErrorLegible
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
      evento={evento}
      tenia={guardado}
      motivo={guardado ? "cambiar" : evento.full ? "confirmar" : "nuevo"}
      inicial={{
        ...guardado,
        party_size: guardado?.cuantos ?? guardado?.party_size,
        status: contestando,
      }}
      enviando={enviando}
      aviso={aviso}
      alEnviar={(respuesta, cuantos) => void enviar(respuesta, cuantos)}
      alCancelar={cerrarFormulario}
    />
  );

  // La mesa es la misma en todas las vistas: por eso tu silla puede moverse de una a otra.
  let mesa: Pick<ComponentProps<typeof Escena>, "gente" | "tu" | "celebrar">;
  let contenido: ReactNode;
  /** La invitación sin contestar: la mesa cede lo que haga falta para que lo importante quepa arriba de la barra. */
  let invitar = false;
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
            <h1
              ref={movido ? enfocar : undefined}
              tabIndex={-1}
              className={titulo}
            >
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
                <p className={css.entrada}>
                  Eres la primera persona en apartar lugar.
                </p>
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
          <p className={css.entrada}>
            Si cambiaron tus planes, escríbele a quien te invitó.
          </p>
        )}
        {status !== "no" && (
          <TeToca cosas={leToca(evento.bring_items, guardado.name)} />
        )}
        <Cuando titulo={evento.title} datos={cuando} />
        {llave && (
          <>
            {sinLugar && (!cerrado || status === "si") && yaNadieMas}
            <Organiza
              llave={llave}
              slug={slug}
              evento={evento}
              sinLugar={sinLugar}
            >
              {!cerrado && (
                <button
                  type="button"
                  className={base.contorno}
                  onClick={() => contestar(status)}
                >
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
            <div className={css.barra}>
              <Calendario slug={slug} evento={evento} clase={base.principal} />
            </div>
            <Llegar address={evento.address} mapa={mapa} pegado />
            <Llevar cosas={evento.bring_items} />
          </>
        )}
        {!llave && !cerrado && (
          <div className={status === "si" ? css.cambiar : css.barra}>
            <button
              type="button"
              className={status === "si" ? base.enlace : base.principal}
              onClick={() => contestar(status)}
            >
              Cambiar mi respuesta
            </button>
          </div>
        )}
        {/* Quien todavía lo piensa necesita saber dónde es y qué le piden. */}
        {!llave && status === "talvez" && (
          <>
            <Llegar address={evento.address} mapa={mapa} pegado={!cerrado} />
            <Llevar cosas={evento.bring_items} />
          </>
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
        <Cuando titulo={evento.title} datos={cuando} />
        <div className={css.barra}>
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
    // Si ya pasó, no hay silla esperándote: ya no se puede apartar.
    mesa = { gente: van, tu: sinLugar || yaPaso ? undefined : "libre" };
    invitar = !llave && !formulario;
    contenido = formulario ?? (
      <>
        {novedad ? (
          <>
            {yaQuedo}
            <Cuando titulo={evento.title} datos={cuando} />
          </>
        ) : (
          <div ref={cabeza}>
            <h1
              ref={movido ? enfocar : undefined}
              tabIndex={-1}
              className={`${titulo} ${evento.title.length > 32 ? `${base.tituloLargo} ${css.largo}` : ""}`}
            >
              {evento.title}
            </h1>
            <FechaYHora datos={cuando} />
            <Donde datos={cuando} />
            <Cuenta
              fecha={evento.date}
              hora={evento.time}
              fin={evento.end_time}
              zona={evento.timezone || ZONA_HORARIA}
              direccion={evento.address}
              organiza={Boolean(llave)}
            />
            {van > 0 && <Van cuantos={van} />}
          </div>
        )}
        {llave ? (
          <>
            {sinLugar && yaNadieMas}
            <Organiza
              llave={llave}
              slug={slug}
              evento={evento}
              sinLugar={sinLugar}
            >
              {!cerrado && (
                <button
                  type="button"
                  className={base.contorno}
                  onClick={() => contestar("si")}
                >
                  {evento.full ? "Yo ya había dicho que sí" : "Yo también voy"}
                </button>
              )}
            </Organiza>
          </>
        ) : (
          <>
            <div ref={barra} className={css.barra}>
              {yaPaso ? (
                <p className={css.entrada}>Ya no se puede apartar lugar.</p>
              ) : (
                <>
                  <button
                    type="button"
                    className={base.principal}
                    onClick={() => contestar("si")}
                  >
                    Apartar mi lugar
                  </button>
                  <div className={css.otros}>
                    <button
                      type="button"
                      className={base.enlace}
                      onClick={() => contestar("talvez")}
                    >
                      Tal vez
                    </button>
                    <button
                      type="button"
                      className={base.enlace}
                      onClick={() => contestar("no")}
                    >
                      No puedo
                    </button>
                  </div>
                </>
              )}
            </div>
          </>
        )}
        <section className={css.detalles}>
          {!(yaPaso && INVITA.test(evento.design.headline)) && (
            <h2>{evento.design.headline}</h2>
          )}
          {(() => {
            const texto = evento.description ?? evento.design.tagline;
            return yaPaso && INVITA.test(texto) ? null : <p>{texto}</p>;
          })()}
        </section>
        <Llegar address={evento.address} mapa={mapa} />
        <Llevar cosas={evento.bring_items} />
      </>
    );
  }

  useCabe(invitar, hoja, cabeza, barra);

  return (
    <main
      className={`${base.pagina} ${letra.className} ${invitar ? css.cabe : ""}`}
      data-ambiente={fiesta.ambiente}
    >
      <Escena
        {...fiesta}
        {...mesa}
        entrada="camara"
        alto={
          invitar
            ? "100svh - var(--encima) - var(--escena-aire)"
            : llave
              ? "100svh - 22rem"
              : "100svh - 19rem"
        }
        etiqueta={describir(
          mesa.gente as number,
          mesa.tu,
          fiesta.ambiente === "partido",
        )}
      />
      <div ref={hoja} className={base.hoja}>
        <div className={base.columna}>
          {contenido}
          <p role="status" className="sr-only">
            {[
              !llave && cambio,
              cerrado && !alAbrir.cerrado && "Ya se cerraron las respuestas",
              evento.full && !alAbrir.lleno && "Ya no hay lugar",
            ]
              .filter(Boolean)
              .join(". ")}
          </p>
          <footer className={css.firma}>Hecho con EVENTO.AI</footer>
        </div>
      </div>
    </main>
  );
}

/**
 * Mide lo que va debajo de la mesa (la cabeza de la hoja y la barra) y se lo descuenta a la escena.
 * Si la escena ya está en su mínimo y aún no cabe, el título baja de tamaño.
 */
function useCabe(
  activo: boolean,
  hoja: RefObject<HTMLDivElement | null>,
  cabeza: RefObject<HTMLDivElement | null>,
  barra: RefObject<HTMLDivElement | null>,
) {
  useLayoutEffect(() => {
    const papel = hoja.current;
    const caja = cabeza.current;
    const pie = barra.current;
    const escena = papel?.previousElementSibling;
    const pagina = papel?.parentElement;
    const titulo = caja?.querySelector("h1");
    if (
      !activo ||
      !papel ||
      !caja ||
      !pie ||
      !pagina ||
      !titulo ||
      !(escena instanceof HTMLElement)
    )
      return;
    let vivo = true;
    const acomodar = () => {
      if (!vivo) return;
      titulo.style.fontSize = "";
      let tam = parseFloat(getComputedStyle(titulo).fontSize);
      // La barra lleva margen arriba y un degradado que sube sobre lo de atrás: se cuentan para que no tapen el conteo.
      const aire = () =>
        parseFloat(getComputedStyle(pie).marginTop) +
        (parseFloat(getComputedStyle(pie, "::before").height) || 0);
      const sobra = () => {
        const encima =
          caja.getBoundingClientRect().bottom -
          papel.getBoundingClientRect().top +
          pie.offsetHeight +
          aire();
        pagina.style.setProperty("--encima", `${Math.ceil(encima)}px`);
        return escena.offsetHeight + encima > window.innerHeight + 1;
      };
      while (sobra() && tam > 26) {
        tam -= 1;
        titulo.style.fontSize = `${tam}px`;
      }
    };
    acomodar();
    // Al siguiente cuadro: si se acomoda dentro del aviso de tamaño, el navegador se queja de un ciclo.
    let cuadro = 0;
    const pedir = () => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(acomodar);
    };
    const observador = new ResizeObserver(pedir);
    observador.observe(caja);
    observador.observe(pie);
    window.addEventListener("resize", pedir);
    void document.fonts?.ready.then(pedir);
    return () => {
      vivo = false;
      cancelAnimationFrame(cuadro);
      observador.disconnect();
      window.removeEventListener("resize", pedir);
      pagina.style.removeProperty("--encima");
      titulo.style.fontSize = "";
    };
  }, [activo, hoja, cabeza, barra]);
}

function describir(
  gente: number,
  tu: ComponentProps<typeof Escena>["tu"],
  cancha = false,
): string {
  if (cancha) {
    const jugando = gente
      ? `Una cancha con ${gente === 1 ? "1 persona" : `${gente} personas`} jugando`
      : "Una cancha vacía";
    if (tu === "sentado") return `${jugando} y tú, saludando`;
    if (tu === "talvez") return `${jugando} y tu balón, en tal vez`;
    if (tu === "libre") return `${jugando} y un balón que te espera: tu lugar`;
    return jugando;
  }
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
      <b
        key={cuantos}
        data-nuevo={(nuevo && cuantos === alAbrir) || undefined}
        data-vivo={cuantos !== alAbrir || undefined}
      >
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
      href={porWhatsApp(
        invitacion(evento),
        enlacePublico(location.origin, slug),
      )}
      target="_blank"
      rel="noopener noreferrer"
    >
      Compartir por WhatsApp
    </a>
  );
  return (
    <>
      <div className={css.barra}>
        {sinLugar ? panel(base.principal) : compartir(base.principal)}
      </div>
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

/** Aparece sola si quien organiza lo reparte con la página abierta. */
function TeToca({ cosas }: { cosas: string[] }) {
  const que = juntar(cosas);
  const [alAbrir] = useState(que);
  return (
    <div role="status">
      {que && (
        <p
          key={que}
          className={css.toca}
          data-nuevo={que !== alAbrir || undefined}
        >
          Te toca llevar <strong>{que}</strong>
        </p>
      )}
    </div>
  );
}

const sinMarcas = (datos: Datos) =>
  Object.fromEntries(
    Object.entries(datos).map(([que, { ahora }]) => [que, { ahora }]),
  ) as Datos;

/** Un dato que pudo cambiar con la página abierta: se tacha el de antes y entra el nuevo, marcado. */
function Dato({ ahora, antes, quieto }: UnDato) {
  if (antes === undefined) return ahora;
  if (!ahora && quieto) return null;
  return (
    <span key={ahora} className={css.cambio} data-quieto={quieto || undefined}>
      {antes && (
        <del aria-hidden>
          <s>{antes}</s>
        </del>
      )}
      {ahora && <ins>{ahora}</ins>}
    </span>
  );
}

const FechaYHora = ({ datos: { fecha, hora, fin } }: { datos: Datos }) => (
  <p className={css.cuando}>
    <Dato {...fecha} />{" "}
    <span className={css.junto}>
      <Dato {...hora} />
    </span>
    {(fin.ahora || fin.antes) && (
      <>
        {" "}
        <span className={css.junto}>
          <Dato {...fin} />
        </span>
      </>
    )}
  </p>
);

const Donde = ({ datos }: { datos: Datos }) => (
  <p className={css.donde}>
    <Dato {...datos.lugar} />
  </p>
);

const Cuando = ({ titulo, datos }: { titulo: string; datos: Datos }) => (
  <div className={css.resumen}>
    <p className={css.nombre}>{titulo}</p>
    <FechaYHora datos={datos} />
    <Donde datos={datos} />
  </div>
);
