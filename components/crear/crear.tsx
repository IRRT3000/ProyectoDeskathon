"use client";

import { Alegreya_Sans } from "next/font/google";
import { useRef, useState, type FormEvent } from "react";
import { sentados } from "@/components/mesa/gente";
import { Mesa } from "@/components/mesa/mesa";
import type { IntakeResponse } from "@/lib/schema";
import { ErrorLegible, leerPlan, type Avance, type Plan } from "./api";
import { Icono, Plato } from "./iconos";
import { reducirImagen } from "./imagen";
import { pasos } from "./pasos";
import { Portada } from "./portada";
import css from "./crear.module.css";

const letra = Alegreya_Sans({ weight: ["400", "500", "700", "800", "900"], subsets: ["latin"] });

type Origen = Plan["tipo"];
type Estado =
  | { paso: "inicio" }
  | { paso: "escribir" }
  | { paso: "leyendo"; origen: Origen; avance: Avance }
  | { paso: "listo"; resultado: IntakeResponse }
  | { paso: "error"; origen: Origen; mensaje: string };

const SIN_AVANCE: Avance = { bitacora: [], invitados: [] };

/** Al cambiar de pantalla, el lector anuncia el título nuevo en vez de perderse. */
const enfocar = (titulo: HTMLHeadingElement | null) => titulo?.focus({ preventScroll: true });

export function Crear() {
  const [estado, setEstado] = useState<Estado>({ paso: "inicio" });
  const [texto, setTexto] = useState("");
  const [falta, setFalta] = useState(false);
  const archivo = useRef<HTMLInputElement>(null);
  const trabajo = useRef<AbortController>(null);

  function ir(nuevo: Estado) {
    setEstado(nuevo);
    window.scrollTo(0, 0);
  }

  async function empezar(origen: Origen, preparar: () => Promise<Plan>) {
    trabajo.current?.abort();
    const control = new AbortController();
    trabajo.current = control;
    ir({ paso: "leyendo", origen, avance: SIN_AVANCE });
    try {
      const plan = await preparar();
      control.signal.throwIfAborted();
      const resultado = await leerPlan(plan, {
        signal: control.signal,
        alAvanzar: (avance) => {
          if (!control.signal.aborted) setEstado({ paso: "leyendo", origen, avance });
        },
      });
      if (!control.signal.aborted) ir({ paso: "listo", resultado });
    } catch (error) {
      if (control.signal.aborted) return;
      const mensaje =
        error instanceof ErrorLegible
          ? error.message
          : "Algo falló de nuestro lado. Inténtalo otra vez en un momento.";
      ir({ paso: "error", origen, mensaje });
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
    const plan = texto.trim();
    if (!plan) {
      setFalta(true);
      document.getElementById("plan")?.focus();
      return;
    }
    void empezar("texto", async () => ({ tipo: "texto", texto: plan }));
  }

  function cancelar() {
    trabajo.current?.abort();
    ir({ paso: "inicio" });
  }

  const botonSubir = (nombre: string) => (
    <button type="button" className={css.principal} onClick={() => archivo.current?.click()}>
      <Icono nombre="subir" />
      {nombre}
    </button>
  );
  const botonEscribir = (nombre: string) => (
    <button type="button" className={css.segundo} onClick={() => ir({ paso: "escribir" })}>
      <Icono nombre="lapiz" />
      {nombre}
    </button>
  );

  return (
    <main className={`${css.pagina} ${letra.className}`}>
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
        <div className={css.columna}>
          <p className={css.marca}>EVENTO.AI</p>
          <Portada />
          <div className={css.margen}>
            <h1 className={css.titulo}>
              Sube el chat del grupo <br />y sale tu evento
            </h1>
            <p className={css.entrada}>Los que ya dijeron que sí entran solos.</p>
            <div className={css.botones}>
              {botonSubir("Subir captura")}
              {botonEscribir("Escribirlo")}
            </div>
            <p className={css.nota}>No necesitas cuenta.</p>
          </div>
        </div>
      )}

      {estado.paso === "escribir" && (
        <div className={css.columna}>
          <p className={css.marca}>EVENTO.AI</p>
          <form className={css.margen} onSubmit={enviarTexto} noValidate>
            <h1 className={css.titulo}>
              <label htmlFor="plan">Escribe el plan</label>
            </h1>
            <p id="plan-ayuda" className={css.entrada}>
              Di qué van a hacer, cuándo, dónde y quién ya dijo que sí. También puedes pegar los
              mensajes del chat.
            </p>
            <textarea
              id="plan"
              className={css.texto}
              rows={8}
              maxLength={6000}
              autoFocus
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                setFalta(false);
              }}
              aria-invalid={falta}
              aria-describedby={falta ? "plan-falta" : "plan-ayuda"}
            />
            {falta && (
              <p id="plan-falta" role="alert" className={css.falta}>
                Falta escribir el plan.
              </p>
            )}
            <div className={css.botones}>
              <button type="submit" className={css.principal}>
                Crear evento
              </button>
              <button type="button" className={css.segundo} onClick={cancelar}>
                Regresar
              </button>
            </div>
          </form>
        </div>
      )}

      {estado.paso === "leyendo" && (
        <Leyendo avance={estado.avance} origen={estado.origen} alCancelar={cancelar} />
      )}

      {estado.paso === "listo" && <Listo resultado={estado.resultado} alEmpezar={cancelar} />}

      {estado.paso === "error" && (
        <div className={css.columna}>
          <p className={css.marca}>EVENTO.AI</p>
          <Mesa
            lugares={6}
            centro={null}
            alto={290}
            id="error"
            etiqueta="Mesa vacía con seis sillas"
          />
          <div className={css.margen}>
            <h1 ref={enfocar} tabIndex={-1} className={css.tituloGrande}>
              {estado.origen === "imagen"
                ? "No se pudo leer la captura"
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
              ) : (
                <>
                  <button
                    type="button"
                    className={css.principal}
                    onClick={() => ir({ paso: "escribir" })}
                  >
                    <Icono nombre="lapiz" />
                    Corregir el texto
                  </button>
                  <button
                    type="button"
                    className={css.segundo}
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
      )}
    </main>
  );
}

function Leyendo({
  avance,
  origen,
  alCancelar,
}: {
  avance: Avance;
  origen: Origen;
  alCancelar: () => void;
}) {
  const gente = sentados(avance.invitados);
  const hay = gente.length > 0;
  const renglones = pasos(avance.bitacora);
  return (
    <>
      <div className={css.columna}>
        <div className={css.margen}>
          <h1 ref={enfocar} tabIndex={-1} className={css.titulo}>
            {hay
              ? "Estamos sentando a los que dijeron que sí"
              : origen === "imagen"
                ? "Estamos leyendo tu captura"
                : "Estamos leyendo tu plan"}
          </h1>
          <p className={css.entrada}>Si falta algún dato, te lo preguntamos.</p>
        </div>
        <Mesa
          key={hay ? "llena" : "vacia"}
          personas={gente}
          lugares={7}
          centro={null}
          alto={330}
          letra={18}
          id="leyendo"
          entrada
        />
      </div>
      <div className={css.hoja}>
        <div className={`${css.columna} ${css.margen}`}>
          <ul role="status" className={css.pasos}>
            {renglones.map((paso) => (
              <li key={paso.agente}>
                <Plato listo={paso.listo} />
                <div>
                  <strong>{paso.agente}</strong>
                  <p>{paso.detalle}</p>
                </div>
              </li>
            ))}
            {!renglones.length && (
              <li>
                <Plato listo={false} />
                <p>Preparando todo</p>
              </li>
            )}
          </ul>
          <button type="button" className={css.contorno} onClick={alCancelar}>
            Cancelar
          </button>
        </div>
      </div>
    </>
  );
}

/** Provisional: ian-3 pone aquí las preguntas. */
function Listo({ resultado, alEmpezar }: { resultado: IntakeResponse; alEmpezar: () => void }) {
  const gente = sentados(resultado.guests);
  const faltan = resultado.questions.length;
  return (
    <>
      <div className={css.columna}>
        <div className={css.margen}>
          <h1 ref={enfocar} tabIndex={-1} className={css.titulo}>
            {resultado.event.title ?? "Ya casi está tu evento"}
          </h1>
          <p className={css.entrada}>
            {gente.length === 1 ? "Ya va 1 persona." : `Ya van ${gente.length} personas.`}
          </p>
        </div>
        <Mesa personas={gente} centro="botana" alto={300} letra={17} id="listo" />
      </div>
      <div className={css.hoja}>
        <div className={`${css.columna} ${css.margen}`}>
          <h2 className={css.subtitulo}>
            {faltan === 0
              ? "Ya está todo para publicarlo"
              : faltan === 1
                ? "Falta 1 dato"
                : `Faltan ${faltan} datos`}
          </h2>
          <ul className={css.preguntas}>
            {resultado.questions.map((q) => (
              <li key={q.field}>{q.text}</li>
            ))}
          </ul>
          <button type="button" className={css.contorno} onClick={alEmpezar}>
            Empezar de nuevo
          </button>
        </div>
      </div>
    </>
  );
}
