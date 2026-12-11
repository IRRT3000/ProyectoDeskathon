"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { enfocar } from "@/components/mesa/enfocar";
import { centroDeEmoji, colorBoton, contraste, type OpcionesMesa } from "@/components/mesa/kit.mjs";
import { letra } from "@/components/mesa/letra";
import { Mesa } from "@/components/mesa/mesa";
import type { PublicEvent, RsvpRequest } from "@/lib/schema";
import { ErrorApi, responder } from "./api";
import { enlaceMapa, fechaLarga, horaCorta, lugar } from "./formato";
import { Formulario } from "./formulario";
import { guardar, useGuardado } from "./guardado";
import css from "./pagina-mesa.module.css";

const personas = (n: number) => (n === 1 ? "Ya va 1 persona" : `Ya van ${n} personas`);
const mayuscula = (s: string) => s[0].toUpperCase() + s.slice(1);

/** La página del evento vista como una mesa con un lugar libre. */
export function PaginaMesa({ slug, evento }: { slug: string; evento: PublicEvent }) {
  const guardado = useGuardado(slug);
  const [editando, setEditando] = useState(false);
  const [yaHabiaDicho, setYaHabiaDicho] = useState(false);
  const [cerrado, setCerrado] = useState(!evento.rsvp_open);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  /** true desde el primer cambio de vista: al abrir la página no se mueve el foco. */
  const [movido, setMovido] = useState(false);
  /** El total después de contestar. `null` = no ha contestado en esta visita. */
  const [total, setTotal] = useState<number | null>(null);

  const { design } = evento;
  const boton = colorBoton(design.primary);
  const colores = {
    "--boton": boton.fondo,
    "--sobre-boton": boton.texto,
    // Un botón muy claro se pierde en la hoja blanca: se le pone orilla.
    "--orilla-boton": contraste(boton.fondo, "#FFFFFF") < 3 ? "var(--tinta)" : boton.fondo,
  } as CSSProperties;
  // Quien ya dijo que sí siempre cuenta, aunque el total venga atrasado.
  const mios = guardado?.status === "si" ? guardado.party_size : 0;
  const van = total ?? Math.max(evento.attending, mios);
  const mesa: OpcionesMesa = {
    primary: design.primary,
    accent: design.accent,
    centro: centroDeEmoji(design.emoji),
    id: "evento",
  };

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
        { slug, full: evento.full },
        { ...respuesta, rsvp_token: guardado?.rsvp_token ?? null },
      );
      guardar(slug, { ...respuesta, rsvp_token });
      cambiarVista(() => {
        setTotal(attending);
        setEditando(false);
      });
    } catch (error) {
      if (error instanceof ErrorApi && error.codigo === "confirmaciones_cerradas") {
        cambiarVista(() => {
          setCerrado(true);
          setEditando(false);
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

  let contenido: ReactNode;
  if (guardado && !editando) {
    const { status } = guardado;
    contenido = (
      <>
        <Encabezado>
          {status === "si" ? (
            <Mesa
              {...mesa}
              personas={Math.max(0, van - 1)}
              tuLugar="ocupado"
              tu={{ variante: "corto", camisa: "#F2A413" }}
              letra={20}
              acercar={total !== null}
            />
          ) : (
            <Mesa
              {...mesa}
              personas={van}
              alto={300}
              {...(status === "talvez" && {
                tuLugar: "libre" as const,
                letreroLibre: "Tal vez",
                platoLibre: false,
                etiqueta: "La mesa y, a un lado, tu silla: tal vez",
              })}
            />
          )}
        </Encabezado>
        <Hoja>
          <h1 ref={movido ? enfocar : undefined} tabIndex={-1} className={css.titulo}>
            {status === "si"
              ? "Listo, ya tienes tu lugar"
              : status === "talvez"
                ? "Anotado: tal vez"
                : "Gracias por avisar"}
          </h1>
          <p className={css.entrada}>
            {status === "si"
              ? `${personas(van)}, contigo.`
              : cerrado
                ? "Ya se cerraron las respuestas."
                : status === "talvez"
                  ? "Cuando sepas si vas, entra otra vez a este enlace y cambia tu respuesta."
                  : "Quedó anotado que no puedes ir. Si cambian tus planes, cambia tu respuesta."}
          </p>
          <p role="alert" className={css.falta}>
            {aviso}
          </p>
          {cerrado && (
            <p className={css.entrada}>Si cambiaron tus planes, escríbele a quien te invitó.</p>
          )}
          <Cuando evento={evento} />
          <div className={css.botones}>
            {status === "si" && (
              <a
                className={css.contorno}
                href={enlaceMapa(evento.address)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Cómo llegar
              </a>
            )}
            {!cerrado && (
              <button
                type="button"
                className={status === "si" ? css.contorno : css.principal}
                onClick={() => cambiarVista(() => setEditando(true))}
              >
                Cambiar mi respuesta
              </button>
            )}
          </div>
        </Hoja>
        <Pie llevar={status === "si" ? evento.bring_items : []} />
      </>
    );
  } else if (cerrado || (evento.full && !yaHabiaDicho && !editando)) {
    const mensaje = cerrado
      ? `¡Hola! Vi que ya se cerraron las respuestas de "${evento.title}". ¿Todavía puedo ir?`
      : `¡Hola! Vi que ya no hay lugar en "${evento.title}". ¿Me avisas si se libera uno?`;
    contenido = (
      <>
        <Encabezado>
          <Mesa {...mesa} personas={van} alto={300} />
        </Encabezado>
        <Hoja>
          <h1 ref={movido ? enfocar : undefined} tabIndex={-1} className={css.titulo}>
            {cerrado ? "Ya no se puede confirmar" : "Ya no hay lugar"}
          </h1>
          <p className={css.entrada}>
            {cerrado
              ? `${van ? `${personas(van)} y se` : "Se"} cerraron las respuestas. Si quieres ir, escríbele a quien te invitó.`
              : `${personas(van)} y es el máximo. Pregúntale a quien te invitó si se libera un lugar.`}
          </p>
          <Cuando evento={evento} />
          <div className={css.botones}>
            <a
              className={css.principal}
              href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Escribirle a quien me invitó
            </a>
            {!cerrado && (
              <button
                type="button"
                className={css.contorno}
                onClick={() => cambiarVista(() => setYaHabiaDicho(true))}
              >
                Yo ya había dicho que sí
              </button>
            )}
          </div>
        </Hoja>
        <Pie llevar={[]} />
      </>
    );
  } else {
    const donde = lugar(evento.place_name, evento.address);
    contenido = (
      <>
        <Encabezado>
          <Mesa {...mesa} personas={van} tuLugar="libre" letra={17} />
        </Encabezado>
        <Hoja>
          <h1 className={evento.title.length > 32 ? css.tituloLargo : css.titulo}>{evento.title}</h1>
          <p className={css.cuando}>
            {mayuscula(fechaLarga(evento.date))}
            <br />
            {horaCorta(evento.time)}
            {evento.end_time && (
              <>
                {", "}
                <span className="whitespace-nowrap">hasta las {horaCorta(evento.end_time)}</span>
              </>
            )}
          </p>
          <div className={css.donde}>
            <p>
              <strong>{donde.nombre}</strong>
              {donde.detalle}
            </p>
            <a
              className={css.mapa}
              href={enlaceMapa(evento.address)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Cómo llegar
            </a>
          </div>
          <Formulario
            enfocarTitulo={movido}
            titulo={van ? personas(van) : "¿Vas a ir?"}
            primary={design.primary}
            centro={centroDeEmoji(design.emoji)}
            inicial={guardado ?? (yaHabiaDicho ? { status: "si" } : undefined)}
            enviando={enviando}
            aviso={aviso}
            alEnviar={(respuesta) => void enviar(respuesta)}
            alCancelar={editando ? () => cambiarVista(() => setEditando(false)) : undefined}
          />
          <section className={css.detalles}>
            <h2>{design.headline}</h2>
            <p>{evento.description ?? design.tagline}</p>
          </section>
        </Hoja>
        <Pie llevar={evento.bring_items} />
      </>
    );
  }

  return (
    <main className={`${css.pagina} ${letra.className}`} style={colores}>
      {contenido}
    </main>
  );
}

const Encabezado = ({ children }: { children: ReactNode }) => (
  <div className={css.piso}>
    <div className={css.columna}>{children}</div>
  </div>
);

const Hoja = ({ children }: { children: ReactNode }) => (
  <div className={`${css.columna} ${css.hoja}`}>{children}</div>
);

function Cuando({ evento }: { evento: PublicEvent }) {
  const donde = lugar(evento.place_name, evento.address);
  return (
    <div className={css.resumen}>
      <p className={css.nombre}>{evento.title}</p>
      <p className={css.cuando}>
        {mayuscula(fechaLarga(evento.date))}
        <br />
        {horaCorta(evento.time)}
      </p>
      <p>{[donde.nombre, donde.detalle].filter(Boolean).join(", ")}</p>
    </div>
  );
}

function Pie({ llevar }: { llevar: string[] }) {
  return (
    <footer className={css.piso}>
      <div className={`${css.columna} ${css.pie}`}>
        {llevar.length > 0 && (
          <section>
            <h2>Qué llevar</h2>
            <ul>
              {llevar.map((cosa) => (
                <li key={cosa}>{cosa}</li>
              ))}
            </ul>
          </section>
        )}
        <p>Hecho con EVENTO.AI</p>
      </div>
    </footer>
  );
}
