"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { fiestaPrevia } from "@/components/mesa/acomodo";
import { enfocar } from "@/components/mesa/enfocar";
import { Escena } from "@/components/mesa/escena";
import { Privacidad } from "./privacidad";
import base from "@/components/mesa/hoja.module.css";
import { letra } from "@/components/mesa/letra";
import {
  guardarLlave,
  leerUltimo,
  marcarRecien,
  olvidarPanel,
  recordarUltimo,
  useUltimoPanel,
} from "@/components/panel/llave";
import type { Answer } from "@/lib/schema";
import { ErrorApi } from "@/components/api";
import {
  ErrorLegible,
  leerPlan,
  publicar,
  type Avance,
  type Borrador,
  type Plan,
} from "./api";
import { Icono } from "./iconos";
import { reducirImagen } from "./imagen";
import { Portada } from "./portada";
import { Preguntas } from "./preguntas";
import { juntar, type Contestado } from "./respuestas";
import { Trabajando } from "./trabajando";
import { dictadoDelNavegador, puedeGrabar } from "./voz";
import { Voz } from "./hablar";
import css from "./crear.module.css";

type Origen = Plan["tipo"];
type Estado =
  | { paso: "inicio"; regreso?: boolean }
  | { paso: "escribir" }
  | { paso: "voz" }
  | { paso: "leyendo"; origen: Origen; avance: Avance }
  | { paso: "preguntas"; borrador: Borrador; aviso?: string }
  | { paso: "publicando"; avance: Avance; titulo: string | null; descripcion: string | null }
  | { paso: "error"; origen: Origen; mensaje: string };

const MAXIMO_TEXTO = 20_000;
const SIN_AVANCE: Avance = { bitacora: [], invitados: [] };

const sinCambios = () => () => {};
/** Si el celular puede oír. En el servidor no se sabe: el botón sale hasta que carga. */
const tieneMicrofono = () => Boolean(dictadoDelNavegador()) || puedeGrabar();

const mensajeDe = (error: unknown) =>
  error instanceof ErrorLegible
    ? error.message
    : "Algo falló de nuestro lado. Inténtalo otra vez en un momento.";

export function Crear() {
  const [estado, setEstado] = useState<Estado>({ paso: "inicio" });
  const [texto, setTexto] = useState("");
  const [falta, setFalta] = useState<string | null>(null);
  const [contestado, setContestado] = useState<Contestado>({});
  const ultimo = useUltimoPanel();
  const conVoz = useSyncExternalStore(sinCambios, tieneMicrofono, () => false);
  const router = useRouter();
  const archivo = useRef<HTMLInputElement>(null);
  const trabajo = useRef<AbortController>(null);

  /** Lo que se leyó y no se ha publicado: se puede seguir sin leer el plan otra vez. */
  const [pendiente, setPendiente] = useState<Borrador | null>(null);
  /** Ya se publicó y solo falta que abra su página. */
  const publicado = useRef<string>(null);

  function ir(nuevo: Estado) {
    // Todos los pasos ocupan un solo lugar en el historial: Atrás regresa al inicio y no saca de la app.
    if (nuevo.paso !== "inicio" && !window.history.state?.creando) {
      window.history.pushState({ creando: true }, "");
    }
    if (nuevo.paso === "preguntas") setPendiente(nuevo.borrador);
    mostrar(nuevo);
  }

  function mostrar(nuevo: Estado) {
    setEstado(nuevo);
    window.scrollTo(0, 0);
  }

  const alMoverse = useEffectEvent((creando: boolean) => {
    if (estado.paso === "publicando") {
      // Ya no se puede detener: se queda aquí hasta que abra la página.
      if (!creando) window.history.pushState({ creando: true }, "");
      // Si ya se estaba abriendo, Atrás lo canceló: se pide otra vez cuando Next termine de regresar.
      const slug = publicado.current;
      if (slug) setTimeout(() => router.replace(`/e/${slug}`));
      return;
    }
    if (creando) {
      mostrar(pendiente ? { paso: "preguntas", borrador: pendiente } : { paso: "escribir" });
    } else {
      trabajo.current?.abort();
      mostrar({ paso: "inicio", regreso: true });
    }
  });
  useEffect(() => {
    const oir = (e: PopStateEvent) => alMoverse(Boolean(e.state?.creando));
    window.addEventListener("popstate", oir);
    return () => window.removeEventListener("popstate", oir);
  }, []);

  async function empezar(origen: Origen, preparar: () => Promise<Plan>) {
    trabajo.current?.abort();
    const control = new AbortController();
    trabajo.current = control;
    // Un avance que llega tarde no debe tapar la pantalla siguiente.
    let trabajando = true;
    ir({ paso: "leyendo", origen, avance: SIN_AVANCE });
    try {
      const plan = await preparar();
      control.signal.throwIfAborted();
      const borrador = await leerPlan(plan, {
        signal: control.signal,
        alAvanzar: (avance) => {
          if (trabajando && !control.signal.aborted) {
            setEstado({ paso: "leyendo", origen, avance });
          }
        },
      });
      trabajando = false;
      if (control.signal.aborted) return;
      setContestado({});
      ir({ paso: "preguntas", borrador });
    } catch (error) {
      trabajando = false;
      if (!control.signal.aborted) ir({ paso: "error", origen, mensaje: mensajeDe(error) });
    }
  }

  async function publicarEvento(borrador: Borrador, respuestas: Answer[]) {
    const control = new AbortController();
    trabajo.current = control;
    let trabajando = true;
    publicado.current = null;
    const titulo = respuestas.find((r) => r.field === "title")?.value ?? borrador.event.title;
    // Desde antes de publicar: si la página se cierra a medio camino, el panel no se pierde.
    const anterior = leerUltimo();
    const guardarPanel = (slug: string) => {
      guardarLlave(slug, borrador.adminToken);
      recordarUltimo(slug, titulo ?? "mi evento");
    };
    const noSePublico = () => {
      if (anterior) recordarUltimo(anterior.slug, anterior.titulo);
      else olvidarPanel(borrador.adminToken);
    };
    guardarPanel(borrador.event.slug);
    const descripcion = borrador.event.description;
    ir({ paso: "publicando", titulo, descripcion, avance: { bitacora: [], invitados: borrador.guests } });
    try {
      const respuesta = await publicar(borrador.adminToken, respuestas, {
        signal: control.signal,
        alAvanzar: (avance) => {
          if (trabajando) setEstado({ paso: "publicando", titulo, descripcion, avance });
        },
      });
      trabajando = false;
      if (respuesta.published) {
        guardarPanel(respuesta.slug);
        marcarRecien(respuesta.slug);
        publicado.current = respuesta.slug;
        // Desde la invitación, Atrás lleva al inicio y no a unas preguntas ya contestadas.
        router.replace(`/e/${respuesta.slug}`);
      } else {
        noSePublico();
        // Lo ya contestado sigue a la vista y se vuelve a enviar junto con lo que falta.
        const questions = juntar(borrador.questions, respuesta.questions);
        ir({
          paso: "preguntas",
          borrador: { ...borrador, questions },
          aviso: "Todavía falta un dato para publicar.",
        });
      }
    } catch (error) {
      trabajando = false;
      // Sin respuesta (se fue la señal) no se sabe: quizá sí se publicó y se conserva su panel.
      if (error instanceof ErrorApi) noSePublico();
      ir({ paso: "preguntas", borrador, aviso: mensajeDe(error) });
    }
  }

  function subir(imagen: File | undefined) {
    if (!imagen) return;
    void empezar("imagen", async () => {
      try {
        if (!imagen.type.startsWith("image/")) throw new Error("No es una imagen");
        return { tipo: "imagen", imagen: await reducirImagen(imagen) };
      } catch {
        throw new ErrorLegible(
          "Ese archivo no se pudo abrir como imagen. Toma la captura otra vez o escribe el plan con tus palabras.",
        );
      }
    });
  }

  function enviarTexto(e: FormEvent) {
    e.preventDefault();
    mandarTexto();
  }

  /** También lo usa la voz: si algo falta, se corrige en "Escribirlo". */
  function mandarTexto() {
    const plan = texto.trim();
    if (!plan || plan.length > MAXIMO_TEXTO) {
      setFalta(
        plan
          ? "Es demasiado texto. Deja solo los mensajes donde se pusieron de acuerdo."
          : "Falta escribir el plan.",
      );
      if (estado.paso === "escribir") document.getElementById("plan")?.focus();
      else ir({ paso: "escribir" });
      return;
    }
    void empezar("texto", async () => ({ tipo: "texto", texto: plan }));
  }

  function enviarAudio(audio: Blob) {
    void empezar("audio", async () => ({ tipo: "audio", audio }));
  }

  function cancelar() {
    // Es lo mismo que el botón Atrás del celular.
    window.history.back();
  }

  const botonSubir = (nombre: string) => (
    <button type="button" className={base.principal} onClick={() => archivo.current?.click()}>
      <Icono nombre="subir" />
      {nombre}
    </button>
  );
  const botonEscribir = (nombre: string) => (
    <button type="button" className={base.contorno} onClick={() => ir({ paso: "escribir" })}>
      <Icono nombre="lapiz" />
      {nombre}
    </button>
  );
  const botonVoz = (nombre: string) => (
    <button type="button" className={base.contorno} onClick={() => ir({ paso: "voz" })}>
      <Icono nombre="microfono" />
      {nombre}
    </button>
  );

  return (
    <main className={`${base.pagina} ${letra.className}`}>
      <input
        ref={archivo}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          subir(e.target.files?.[0]);
          // Permite volver a elegir la misma captura después de un error.
          e.target.value = "";
        }}
      />

      {estado.paso === "inicio" && (
        <>
          <p className={css.marca}>EVENTO.AI</p>
          <Portada yaVisto={estado.regreso ?? false} />
          <div className={base.hoja}>
            <div className={base.columna}>
              <h1
                ref={estado.regreso ? enfocar : undefined}
                tabIndex={-1}
                className={base.titulo}
              >
                Sube el chat del grupo y sale tu evento
              </h1>
              <p className={css.entrada}>Los que ya dijeron que sí entran solos.</p>
              <div className={base.pie}>{botonSubir("Subir captura")}</div>
              {conVoz ? (
                <div className={css.par}>
                  {botonEscribir("Escribirlo")}
                  {botonVoz("Grabar voz")}
                </div>
              ) : (
                botonEscribir("Escribirlo")
              )}
              {pendiente ? (
                <button
                  type="button"
                  className={css.miPanel}
                  onClick={() => ir({ paso: "preguntas", borrador: pendiente })}
                >
                  <span>Seguir con {pendiente.event.title ?? "mi evento"}</span>
                </button>
              ) : null}
              {/* Si se fue la señal al publicar, quizá sí se publicó: salen los dos. */}
              {ultimo && (!pendiente || ultimo.token === pendiente.adminToken) && (
                <Link href={`/panel/${ultimo.token}`} prefetch={false} className={css.miPanel}>
                  <span>Ir al panel de {ultimo.titulo}</span>
                </Link>
              )}
              <Privacidad />
            </div>
          </div>
        </>
      )}

      {estado.paso === "escribir" && (
        <div className={`${base.columna} ${css.escribir}`}>
          <p className={css.nombre}>EVENTO.AI</p>
          <form onSubmit={enviarTexto} noValidate>
            <h1 className={base.tituloLargo}>
              <label htmlFor="plan">Escribe el plan</label>
            </h1>
            <p id="plan-ayuda" className={css.entrada}>
              Di qué van a hacer, cuándo, dónde y quién ya dijo que sí. También puedes pegar los
              mensajes del chat.
            </p>
            <textarea
              id="plan"
              className={`${base.campo} ${css.texto}`}
              rows={8}
              placeholder="Carne asada el sábado 19 a las 5 en el parque. Van Beto y Mariana con su novio."
              autoFocus
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                setFalta(null);
              }}
              aria-invalid={falta !== null}
              aria-describedby={falta ? "plan-falta" : "plan-ayuda"}
            />
            {falta && (
              <p id="plan-falta" role="alert" className={base.falta}>
                {falta}
              </p>
            )}
            <div className={css.botones}>
              <button type="submit" className={base.principal}>
                Crear evento
              </button>
              <button type="button" className={base.contorno} onClick={cancelar}>
                Regresar
              </button>
            </div>
            <Privacidad conCuenta={false} />
          </form>
        </div>
      )}

      {estado.paso === "voz" && (
        <Voz
          texto={texto}
          alCambiarTexto={(nuevo) => {
            setTexto(nuevo);
            setFalta(null);
          }}
          alEnviarTexto={mandarTexto}
          alEnviarAudio={enviarAudio}
          alEscribir={() => mostrar({ paso: "escribir" })}
          alRegresar={cancelar}
        />
      )}

      {estado.paso === "leyendo" && (
        <Trabajando
          titulo={
            estado.avance.invitados.some((g) => g.status === "si")
              ? "Estamos sentando a los que dijeron que sí"
              : estado.origen === "imagen"
                ? "Estamos leyendo tu captura"
                : estado.origen === "audio"
                  ? "Estamos escuchando tu nota de voz"
                  : "Estamos leyendo tu plan"
          }
          entrada="Si falta algún dato, te lo preguntamos."
          // De una captura todavía no se sabe qué es: se queda la mesa del inicio.
          fiesta={estado.origen === "texto" ? fiestaPrevia(null, texto) : undefined}
          avance={estado.avance}
          alCancelar={cancelar}
        />
      )}

      {estado.paso === "preguntas" && (
        <Preguntas
          borrador={estado.borrador}
          aviso={estado.aviso}
          contestado={contestado}
          alContestar={(field, valor) => setContestado((c) => ({ ...c, [field]: valor }))}
          alPublicar={(respuestas) => void publicarEvento(estado.borrador, respuestas)}
        />
      )}

      {estado.paso === "publicando" && (
        <Trabajando
          titulo="Estamos armando la página de tu evento"
          entrada="Al terminar se abre sola."
          fiesta={fiestaPrevia(estado.titulo, estado.descripcion)}
          avance={estado.avance}
        />
      )}

      {estado.paso === "error" && (
        <>
          <p className={css.marca}>EVENTO.AI</p>
          <Escena ambiente="dia" gente={0} alto="42svh" etiqueta="La mesa, sin nadie" />
          <div className={base.hoja}>
            <div className={base.columna}>
              <h1 ref={enfocar} tabIndex={-1} className={base.tituloLargo}>
                {estado.origen === "imagen"
                  ? "No se pudo leer la captura"
                  : estado.origen === "audio"
                    ? "No se pudo escuchar la nota"
                    : "No se pudo leer el plan"}
              </h1>
              <p role="alert" className={css.entrada}>
                {estado.mensaje}
              </p>
              <div className={css.botones}>
                {estado.origen === "imagen" ? (
                  <>
                    {botonSubir("Subir otra captura")}
                    {botonEscribir("Escribirlo")}
                  </>
                ) : estado.origen === "audio" ? (
                  <>
                    <button
                      type="button"
                      className={base.principal}
                      onClick={() => ir({ paso: "voz" })}
                    >
                      <Icono nombre="microfono" />
                      Grabar otra vez
                    </button>
                    {botonEscribir("Escribirlo")}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className={base.principal}
                      onClick={() => ir({ paso: "escribir" })}
                    >
                      <Icono nombre="lapiz" />
                      Corregir el texto
                    </button>
                    <button
                      type="button"
                      className={base.contorno}
                      onClick={() => archivo.current?.click()}
                    >
                      <Icono nombre="subir" />
                      Subir captura
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
