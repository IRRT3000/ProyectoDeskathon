"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { ambienteDe, comidaDeDia } from "@/components/mesa/acomodo";
import { enfocar } from "@/components/mesa/enfocar";
import { Escena } from "@/components/mesa/escena";
import base from "@/components/mesa/hoja.module.css";
import { letra, letraGala } from "@/components/mesa/letra";
import { leer, recordar } from "@/components/memoria";
import { fechaLarga, horaCorta, lugar, mayuscula } from "@/components/evento/formato";
import type { ChatResponse, Event, Guest, PanelResponse } from "@/lib/schema";
import { cargarPanel, ErrorApi, ErrorLegible, pedirCambio } from "./api";
import { publicar } from "@/components/crear/api";
import { Bitacora } from "./bitacora";
import { junta, MiEnlace, Respuesta, Resultado, Trabajando, VerInvitacion } from "./cambio";
import { Palomita, Pensando } from "./iconos";
import { guardarLlave, olvidarPanel, recordarUltimo, yaNoEsRecien } from "./llave";
import { comoEstaban, interpretarVisto, loVisto, ponerMesa } from "./mesa";
import { fotosNuevas, MesaPanel } from "./mesa-panel";
import { mover, quieto } from "./movimiento";
import { comoRecordar, Quienes } from "./quienes";
import { pistaDeReparto, Reparto } from "./reparto";
import {
  comoVan,
  ejemplosPara,
  enlacePublico,
  horasClaras,
  invitacion,
  noticia,
  porWhatsApp,
  titular,
  verEjemplos,
} from "./textos";
import css from "./panel.module.css";

const CADA = 5_000;
const llaveVisto = (slug: string) => `evento-ai:visto:${slug}`;

/** Abre el panel y lo mantiene al día. */
export function Panel({ token }: { token: string }) {
  const [panel, setPanel] = useState<PanelResponse | null>(null);
  const [fallo, setFallo] = useState<{ noexiste: boolean; mensaje: string } | null>(null);
  const turno = useRef(0);

  const actualizar = useCallback(async () => {
    const mio = ++turno.current;
    try {
      const nuevo = await cargarPanel(token);
      if (mio !== turno.current) return;
      // Si nada cambió se queda el mismo, para no volver a acomodar la mesa.
      setPanel((antes) => (JSON.stringify(antes) === JSON.stringify(nuevo) ? antes : nuevo));
      setFallo(null);
      guardarLlave(nuevo.event.slug, token);
      yaNoEsRecien();
      if (nuevo.event.state === "publicado" && nuevo.event.title) {
        recordarUltimo(nuevo.event.slug, nuevo.event.title);
      }
    } catch (error) {
      if (mio !== turno.current) return;
      const noexiste = error instanceof ErrorApi && error.codigo === "no_encontrado";
      if (noexiste) olvidarPanel(token);
      setFallo(
        error instanceof ErrorLegible
          ? { noexiste, mensaje: error.message }
          : { noexiste: false, mensaje: "Revisa tu conexión. Tu evento sigue igual." },
      );
    }
  }, [token]);

  useEffect(() => {
    let reloj: ReturnType<typeof setTimeout>;
    let vivo = true;
    async function seguir() {
      clearTimeout(reloj);
      if (document.visibilityState === "visible") await actualizar();
      clearTimeout(reloj);
      if (vivo) reloj = setTimeout(() => void seguir(), CADA);
    }
    const alVolver = () => document.visibilityState === "visible" && void seguir();
    void seguir();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      vivo = false;
      clearTimeout(reloj);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [actualizar]);

  if (fallo?.noexiste) {
    return (
      <SinPanel>
        <h1 ref={enfocar} tabIndex={-1} className={base.titulo}>
          No encontramos este panel
        </h1>
        <p className={css.novedad}>Revisa que el enlace esté completo, sin letras de más ni de menos.</p>
        <Link className={`${base.principal} ${css.compartir}`} href="/">
          Crear un evento
        </Link>
      </SinPanel>
    );
  }
  // Con el panel ya abierto, una falla de señal no lo tapa: se vuelve a intentar sola.
  if (!panel) {
    return (
      <SinPanel>
        {fallo ? (
          <>
            <h1 ref={enfocar} tabIndex={-1} className={base.titulo}>
              No pudimos abrir tu panel
            </h1>
            <p className={css.novedad}>{fallo.mensaje}</p>
            <button
              type="button"
              className={`${base.principal} ${css.compartir}`}
              onClick={() => {
                setFallo(null);
                void actualizar();
              }}
            >
              Intentar otra vez
            </button>
          </>
        ) : (
          <div className={css.anfitrion}>
            <Pensando clase={css.pensando} />
            <h1 role="status">Abriendo tu panel</h1>
          </div>
        )}
      </SinPanel>
    );
  }
  return <Abierto token={token} panel={panel} actualizar={actualizar} />;
}

/** Antes de saber de qué evento es, la mesa de día. */
function SinPanel({ children }: { children: ReactNode }) {
  return (
    <main className={`${base.pagina} ${letra.className} ${css.sola}`} data-ambiente="dia">
      <Escena ambiente="dia" gente={[]} alto="100svh - 19rem" etiqueta="Una mesa puesta, sin nadie" />
      <div className={base.hoja}>
        <div className={base.columna}>{children}</div>
      </div>
    </main>
  );
}

/** Con esto empieza lo que se escribe al tocar "Escribir la dirección nueva". */
const DIRECCION = "La dirección es ";

type Cambio = { modo: "cambio"; pedido: string; chat: ChatResponse };
type Vista =
  | { modo: "panel" }
  /** `pendiente` = falta la dirección de ese cambio, y el grupo todavía no lo sabe. */
  | { modo: "escribiendo"; respuesta?: string; pedido?: string; repartir?: true; pendiente?: Cambio }
  | { modo: "trabajando"; pedido: string; tarda: boolean }
  | Cambio;

function Abierto({
  token,
  panel: { event, guests, logs },
  actualizar,
}: {
  token: string;
  panel: PanelResponse;
  actualizar: () => Promise<void>;
}) {
  const [vista, setVista] = useState<Vista>({ modo: "panel" });
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  /** `mesa` es lo dibujado y `dichos`, lo que cuentan los textos: cambian al caer el último plato. */
  const [{ mesa, dichos }, setGente] = useState(() => {
    const visto = interpretarVisto(leer(llaveVisto(event.slug)));
    const antes = comoEstaban(guests, visto);
    return { mesa: ponerMesa(antes, undefined, visto?.asientos), dichos: antes };
  });
  /** Ya había abierto este panel: lo primero que se mueve pasó mientras no estaba. */
  const [regresa] = useState(mesa.invitados !== guests);
  const [novedad, setNovedad] = useState<string | null>(null);
  const [seVe, setSeVe] = useState(true);
  /** En reposo, los ejemplos no caben sin tapar «Compartir» y «Ver la invitación». */
  const [apretado, setApretado] = useState(false);

  const pagina = useRef<HTMLElement>(null);
  const marco = useRef<HTMLDivElement>(null);
  const hoja = useRef<HTMLDivElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  /** Dónde estaban la hoja y la barra antes de cambiar, para deslizarlas desde ahí. */
  const antes = useRef<{ hoja: number; barra: number; desde: Vista["modo"] }>(null);

  /** Al volver al panel, ir directo al recordatorio. */
  const irARecordar = useRef(false);

  const { modo } = vista;
  const fiesta = event.design
    ? ambienteDe(event.design, event.title)
    : { ambiente: "dia" as const, comida: comidaDeDia(event.title) };
  const { ambiente } = fiesta;
  const gala = ambiente === "gala" ? letraGala.className : "";
  const publicado = event.state === "publicado";
  const enlace = enlacePublico(location.origin, event.slug);

  const medir = () => {
    antes.current = {
      hoja: hoja.current!.getBoundingClientRect().top,
      barra: barra.current!.offsetHeight,
      desde: modo,
    };
  };
  function irA(nueva: Vista) {
    medir();
    if (modo === "panel" && nueva.modo !== "panel") setNovedad(null);
    setVista(nueva);
  }

  function verRecordatorio() {
    const titulo = document.getElementById("recordar");
    titulo?.focus({ preventScroll: true });
    titulo?.scrollIntoView({ block: "start", behavior: quieto() ? "auto" : "smooth" });
  }
  /** Abre la barra ya lista para escribir. El foco va en el mismo toque: si no, iPhone no saca el teclado. */
  function escribir(nueva: Vista, inicio: string) {
    flushSync(() => {
      setAviso(null);
      setTexto(inicio);
      irA(nueva);
    });
    campo.current?.focus();
    campo.current?.setSelectionRange(inicio.length, inicio.length);
  }

  // Todo queda en su lugar final de una vez: solo se deslizan la hoja y la barra.
  useLayoutEffect(() => {
    const previo = antes.current;
    antes.current = null;
    if (!previo) return;
    if (previo.desde !== modo) pagina.current!.scrollTop = 0;
    if (irARecordar.current && modo === "panel") {
      irARecordar.current = false;
      const titulo = document.getElementById("recordar");
      titulo?.focus({ preventScroll: true });
      titulo?.scrollIntoView({ block: "start" });
      return;
    }
    if (quieto()) return;
    // Si la hoja iba más arriba de la pantalla, sale desde la orilla.
    const salida = previo.desde === modo ? previo.hoja : Math.max(previo.hoja, 0);
    const viaje = salida - hoja.current!.getBoundingClientRect().top;
    if (Math.abs(viaje) > 1) {
      marco.current!.dataset.desliza = "";
      const baja = mover(hoja.current, [{ transform: `translateY(${viaje}px)` }, { transform: "none" }], {
        duration: 420,
      });
      if (baja) baja.onfinish = () => delete marco.current?.dataset.desliza;
    }
    const crece = barra.current!.offsetHeight - previo.barra;
    if (crece > 0 && previo.barra) {
      mover(barra.current, [{ transform: `translateY(${crece}px)` }, { transform: "none" }], { duration: 320 });
    }
  }, [modo, mesa.vez]);

  useEffect(() => {
    const observador = new IntersectionObserver(([e]) => setSeVe(e.intersectionRatio >= 0.5), {
      root: pagina.current,
      threshold: 0.5,
    });
    observador.observe(marco.current!);
    return () => observador.disconnect();
  }, []);

  // La barra (o el pie del resultado) se queda pegada abajo: al bajar hasta algo, que quede arriba de
  // ella. Y en reposo, si con los ejemplos ya no se ven enteros «Compartir» y «Ver la invitación», se
  // esconden los ejemplos; vuelven al abrir el cuadro.
  useLayoutEffect(() => {
    const p = pagina.current!;
    const h = hoja.current!;
    const b = barra.current!;
    const pie = h.querySelector<HTMLElement>(`.${base.pie}`);
    const fila = b.querySelector<HTMLElement>(`.${css.ejemplos}`);
    const arriba = (el: HTMLElement) => {
      let y = 0;
      for (let e: HTMLElement | null = el; e && e !== p; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
      return y;
    };
    const medirBarra = () => {
      p.style.setProperty("--barra", `${b.offsetHeight || pie?.offsetHeight || 0}px`);
      if (modo !== "panel") return;
      const clave = h.querySelector<HTMLElement>(`.${css.atajos}`) ?? h.querySelector<HTMLElement>(`.${css.compartir}`);
      if (!clave) return setApretado(false);
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      // La barra sin la fila de ejemplos, más lo que mide esa fila: así no cambia al esconderla.
      const conEjemplos = b.offsetHeight - (fila?.offsetHeight ?? 0) + 3.375 * rem;
      setApretado(arriba(clave) + clave.offsetHeight > p.clientHeight - conEjemplos);
    };
    medirBarra();
    const observador = new ResizeObserver(medirBarra);
    for (const el of [p, h, b, pie]) if (el) observador.observe(el);
    return () => observador.disconnect();
  }, [modo]);

  useEffect(() => {
    recordar(llaveVisto(event.slug), JSON.stringify(loVisto(mesa)));
  }, [event.slug, mesa]);

  const decir = (ahora: Guest[], ausente: boolean, desde = dichos) => {
    const nueva = noticia(desde, ahora, ausente);
    if (nueva) setNovedad(nueva);
    setGente((g) => ({ ...g, dichos: ahora }));
  };

  /** Alguien contestó. Si se está escribiendo, espera; si la mesa no se ve, primero cambian los textos. */
  const ponerAlDia = useEffectEvent(async (sigue: () => boolean) => {
    if (!seVe) {
      // Se cuenta desde lo último que se vio, para juntar a quienes confirmen mientras lee abajo.
      if (dichos !== guests) decir(guests, regresa && mesa.vez === 0, mesa.invitados);
      return;
    }
    const nueva = ponerMesa(guests, mesa);
    const fotos = fotosNuevas(nueva, fiesta).map((src) => {
      const foto = new Image();
      foto.src = src;
      return foto.decode();
    });
    await Promise.race([Promise.allSettled(fotos), new Promise((listo) => setTimeout(listo, 2000))]);
    if (!sigue()) return;
    medir();
    setGente((g) => ({ ...g, mesa: nueva }));
  });
  const atrasada = mesa.invitados !== guests;
  useEffect(() => {
    if (modo !== "panel" || !atrasada) return;
    let sigue = true;
    const reloj = setTimeout(() => void ponerAlDia(() => sigue), 500);
    return () => {
      sigue = false;
      clearTimeout(reloj);
    };
  }, [modo, atrasada, guests, seVe]);

  // La noticia dura 6 segundos a la vista.
  useEffect(() => {
    if (!novedad || modo !== "panel" || !seVe) return;
    const reloj = setTimeout(() => setNovedad(null), 6000);
    return () => clearTimeout(reloj);
  }, [novedad, modo, seVe]);

  // Con el teclado abierto en iPhone, la página mide lo que de verdad se ve.
  useEffect(() => {
    const v = window.visualViewport;
    if (!v || !matchMedia("(pointer: coarse)").matches) return;
    const ajustar = () => {
      pagina.current?.style.setProperty("--visto", `${v.height}px`);
      if (pagina.current) pagina.current.style.translate = `0 ${v.offsetTop}px`;
    };
    ajustar();
    v.addEventListener("resize", ajustar);
    v.addEventListener("scroll", ajustar);
    return () => {
      v.removeEventListener("resize", ajustar);
      v.removeEventListener("scroll", ajustar);
    };
  }, []);

  const tarda = modo === "trabajando";
  useEffect(() => {
    if (!tarda) return;
    const reloj = setTimeout(
      () => setVista((v) => (v.modo === "trabajando" ? { ...v, tarda: true } : v)),
      8000,
    );
    return () => clearTimeout(reloj);
  }, [tarda]);

  const pendiente = vista.modo === "escribiendo" ? vista.pendiente : undefined;

  function salir(destino: Vista = pendiente ?? { modo: "panel" }) {
    setAviso(null);
    // Un cambio a medias se queda escrito; lo que el Anfitrión ya contestó se borró al contestar.
    if (texto.trim() === DIRECCION.trim()) setTexto("");
    campo.current?.blur();
    irA(destino);
  }

  async function enviar() {
    const pedido = texto.trim();
    if (!pedido || pedido === DIRECCION.trim()) {
      setAviso(pedido ? "Falta la dirección." : "Escribe qué quieres cambiar.");
      campo.current?.focus();
      return;
    }
    setAviso(null);
    campo.current?.blur();
    irA({ modo: "trabajando", pedido, tarda: false });
    try {
      const dijo = await pedirCambio(token, pedido);
      const chat = {
        ...dijo,
        reply: horasClaras(dijo.reply),
        whatsapp_text: dijo.whatsapp_text && horasClaras(dijo.whatsapp_text),
      };
      void actualizar();
      medir();
      if (chat.changes.length || chat.whatsapp_text) {
        // El lugar y su dirección se avisan juntos: el primer aviso no se pierde.
        chat.whatsapp_text =
          [pendiente?.chat.whatsapp_text, chat.whatsapp_text].filter(Boolean).join(" ") || null;
        setTexto("");
        setVista({ modo: "cambio", pedido, chat });
      } else {
        // Solo contestó: la respuesta queda arriba, la barra sigue abierta y el cuadro, vacío.
        setTexto("");
        setVista({ modo: "escribiendo", respuesta: chat.reply, pedido, pendiente });
      }
    } catch (error) {
      medir();
      // De una vez, para que el campo ya esté a la vista y pueda recibir el foco.
      flushSync(() => {
        setVista({ modo: "escribiendo", pendiente });
        setAviso(
          error instanceof ErrorApi
            ? error.message
            : "Se cortó la conexión. Revisa arriba si el cambio ya se hizo antes de enviarlo otra vez.",
        );
      });
      campo.current?.focus();
      void actualizar();
    }
  }

  const van = comoVan(dichos);
  /** Solo si todavía pueden contestar. */
  const aQuien = publicado && event.rsvp_open ? comoRecordar(dichos) : null;
  const repartir = vista.modo === "escribiendo" && vista.repartir;
  const respuesta = vista.modo === "escribiendo" && !!vista.respuesta;
  const conEjemplos = verEjemplos(texto, { repartir: !!repartir, pendiente: !!pendiente, respuesta });

  /** Escribe el ejemplo en el cuadro y deja el cursor al final, sin enviarlo. */
  function usarEjemplo(ejemplo: string) {
    if (modo === "panel") return escribir({ modo: "escribiendo" }, ejemplo);
    flushSync(() => {
      setAviso(null);
      setTexto(ejemplo);
    });
    campo.current?.focus();
    campo.current?.setSelectionRange(ejemplo.length, ejemplo.length);
  }
  return (
    <main
      ref={pagina}
      className={`${base.pagina} ${letra.className} ${css.panel}`}
      data-ambiente={ambiente}
      data-modo={modo}
      data-apretado={apretado || undefined}
    >
      <div ref={marco} className={css.marco}>
        <div className={css.evento}>
          <div>
            <p className={gala}>{event.title ?? "Tu evento"}</p>
            {event.date && (
              <p>
                {mayuscula(fechaLarga(event.date))}
                {event.time && (
                  <>
                    , <b>{horaCorta(event.time)}</b>
                  </>
                )}
              </p>
            )}
          </div>
        </div>
        <MesaPanel
          {...fiesta}
          mesa={mesa}
          dichos={dichos}
          alGolpe={() => decir(mesa.invitados, regresa && mesa.vez === 1)}
        />
      </div>

      <div ref={hoja} className={`${base.hoja} ${css.hoja}`}>
        <div className={base.columna}>
          {vista.modo === "panel" && (
            <>
              <Titular texto={titular(dichos)} clase={`${base.titulo} ${gala} ${gala && css.gala}`} />
              {novedad ? (
                <p key={novedad} className={`${css.novedad} ${css.comoVan}`} data-nueva>
                  <Palomita />
                  <span>{novedad}</span>
                </p>
              ) : (
                <p className={`${css.novedad} ${css.comoVan}`}>
                  <span>
                    {van ??
                      (ambiente === "partido"
                        ? "Cada persona que diga que sí entra a la cancha."
                        : "Cada persona que diga que sí se sienta en esta mesa.")}
                  </span>
                </p>
              )}
              {publicado ? (
                <>
                  {!event.rsvp_open && <p className={css.novedad}>Las respuestas ya están cerradas.</p>}
                  <a
                    className={`${base.principal} ${css.compartir}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    href={porWhatsApp(invitacion(event), enlace)}
                  >
                    Compartir por WhatsApp
                  </a>
                  <div className={css.atajos}>
                    <VerInvitacion a={`/e/${event.slug}`} />
                    {aQuien && (
                      <p className={css.ver}>
                        <button type="button" className={base.enlace} onClick={verRecordatorio}>
                          {aQuien.corto}
                        </button>
                      </p>
                    )}
                  </div>
                  {dichos.length > 0 && (
                    <div className={gala && `${letraGala.variable} ${css.titulosGala}`}>
                      <Quienes
                        evento={event}
                        invitados={dichos}
                        asientos={mesa.acomodo.asientos}
                        ambiente={ambiente}
                        enlace={enlace}
                        abierto={event.rsvp_open}
                      />
                    </div>
                  )}
                </>
              ) : (
                <Terminar token={token} actualizar={actualizar} />
              )}
              <div className={gala && `${letraGala.variable} ${css.titulosGala}`}>
                {publicado && (
                  <Reparto
                    cosas={event.bring_items}
                    invitados={dichos}
                    alRepartir={() => escribir({ modo: "escribiendo", repartir: true }, "")}
                  />
                )}
                <Bitacora logs={logs} />
              </div>
              <MiEnlace token={token} />
            </>
          )}
          {vista.modo === "escribiendo" &&
            (vista.respuesta ? (
              <>
                <Respuesta pedido={vista.pedido ?? ""} texto={vista.respuesta} />
                {aQuien && (
                  <p className={css.trasRespuesta}>
                    <button
                      type="button"
                      className={base.enlace}
                      onClick={() => {
                        irARecordar.current = true;
                        salir({ modo: "panel" });
                      }}
                    >
                      {aQuien.largo}
                    </button>
                  </p>
                )}
              </>
            ) : (
              <AsiEsta evento={event} gala={gala} />
            ))}
          {vista.modo === "trabajando" && <Trabajando {...vista} />}
          {vista.modo === "cambio" && (
            <Resultado
              pedido={vista.pedido}
              // Sin página publicada, el enlace del aviso no abriría nada.
              chat={publicado ? vista.chat : { ...vista.chat, whatsapp_text: null }}
              evento={event}
              enlace={enlace}
              publica={publicado ? `/e/${event.slug}` : null}
              alVolver={() => irA({ modo: "panel" })}
              alDarDireccion={() => escribir({ modo: "escribiendo", pendiente: vista }, DIRECCION)}
            />
          )}
        </div>
      </div>

      <div ref={barra} className={css.barra}>
        <form
          noValidate
          className={base.columna}
          onSubmit={(e) => {
            e.preventDefault();
            void enviar();
          }}
        >
          <label htmlFor="cambio">{repartir ? "¿Quién lleva qué?" : "¿Qué quieres cambiar?"}</label>
          <span className={css.campo}>
            <textarea
              ref={campo}
              id="cambio"
              rows={1}
              maxLength={500}
              enterKeyHint="send"
              autoComplete="off"
              aria-describedby="falta"
              aria-invalid={aviso ? true : undefined}
              placeholder={
                repartir
                  ? pistaDeReparto(dichos)
                  : modo !== "escribiendo"
                    ? "¿Qué quieres cambiar?"
                    : pendiente
                      ? "Cámbialo a las 6"
                      : undefined
              }
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                setAviso(null);
              }}
              onFocus={() => {
                if (modo === "panel") irA({ modo: "escribiendo" });
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") salir();
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void enviar();
                }
              }}
            />
            <Lapiz />
          </span>
          <p id="falta" role="alert" className={base.falta}>
            {aviso}
          </p>
          {/* Se pliegan, sin brincar, mientras hay texto o junto a una respuesta. Al tocarlos, el campo no pierde el foco. */}
          <div className={css.ejemplos} data-oculto={!conEjemplos || undefined} inert={!conEjemplos}>
            <div onPointerDown={(e) => e.preventDefault()}>
              {ejemplosPara(event.time).map((ejemplo) => (
                <button key={ejemplo} type="button" onClick={() => usarEjemplo(ejemplo)}>
                  {ejemplo}
                </button>
              ))}
            </div>
          </div>
          {/* Al tocarlos, el campo no pierde el foco y el teclado no brinca. */}
          <div className={css.botones} onPointerDown={(e) => e.preventDefault()}>
            <button type="button" className={base.contorno} onClick={() => salir()}>
              {pendiente ? "Regresar" : vista.modo === "escribiendo" && vista.respuesta ? "Volver al panel" : "Cancelar"}
            </button>
            <button type="submit" className={base.principal}>
              Enviar cambio
            </button>
          </div>
        </form>
      </div>
      <p role="status" className="sr-only">
        {novedad}
      </p>
    </main>
  );
}

/** El número brinca cuando cambia. */
/** Si publicar se cortó (señal, pestaña cerrada), aquí se termina sin volver a empezar. */
function Terminar({ token, actualizar }: { token: string; actualizar: () => Promise<void> }) {
  const router = useRouter();
  const [estado, setEstado] = useState<{ trabajando: boolean; aviso: string | null }>({
    trabajando: false,
    aviso: null,
  });

  async function terminar() {
    setEstado({ trabajando: true, aviso: null });
    try {
      const respuesta = await publicar(token, [], {
        signal: new AbortController().signal,
        alAvanzar: () => {},
      });
      if (respuesta.published) {
        router.push(`/e/${encodeURIComponent(respuesta.slug)}`);
        return;
      }
      const falta = respuesta.questions[0]?.text ?? "Falta un dato.";
      setEstado({ trabajando: false, aviso: `${falta} Escríbelo abajo y vuelve a intentarlo.` });
    } catch (error) {
      setEstado({
        trabajando: false,
        aviso: error instanceof ErrorLegible ? error.message : "Se cortó la conexión. Inténtalo otra vez.",
      });
    }
    void actualizar();
  }

  return (
    <>
      <p className={css.dicho}>Tu página todavía no está publicada.</p>
      <button
        type="button"
        className={`${base.principal} ${css.compartir}`}
        aria-disabled={estado.trabajando}
        onClick={() => !estado.trabajando && void terminar()}
      >
        {estado.trabajando ? "Publicando…" : "Terminar y publicar"}
      </button>
      {estado.aviso && (
        <p className={css.dicho} role="status">
          {estado.aviso}
        </p>
      )}
    </>
  );
}

function Titular({ texto, clase }: { texto: string; clase: string }) {
  const [, inicio, numero, final] = /^(\D*)(\d+)(.*)$/.exec(texto) ?? [];
  const [primero] = useState(numero);
  return (
    <h1 ref={enfocar} tabIndex={-1} className={clase}>
      {numero ? (
        <>
          {inicio}
          <span key={numero} className={css.numero} data-nuevo={numero !== primero || undefined}>
            {numero}
          </span>
          {final}
        </>
      ) : (
        texto
      )}
    </h1>
  );
}

/** Lo que se puede cambiar, a la vista mientras se escribe. */
function AsiEsta({ evento, gala }: { evento: Event; gala: string }) {
  const donde = evento.address && lugar(evento.place_name, evento.address);
  const datos = [
    [
      "Cuándo",
      evento.date &&
        [
          mayuscula(fechaLarga(evento.date)),
          evento.time &&
            junta(horaCorta(evento.time) + (evento.end_time ? ` a ${horaCorta(evento.end_time)}` : "")),
        ]
          .filter(Boolean)
          .join(", "),
    ],
    ["Dónde", donde && [donde.nombre, donde.detalle].filter(Boolean).join(", ")],
    ["Qué llevar", evento.bring_items.join(", ")],
    ["Cupo", evento.capacity && `${evento.capacity} personas`],
  ].filter(([, valor]) => valor);
  return (
    <section className={css.datos}>
      <h2 className={`${gala} ${gala && css.gala}`}>Así está tu evento</h2>
      <dl>
        {datos.map(([que, valor]) => (
          <div key={que}>
            <dt>{que}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const Lapiz = () => (
  <svg aria-hidden width="22" height="22" viewBox="0 0 20 20" fill="none">
    <path
      d="M4 16l1-4L14 3l3 3-9 9z"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
