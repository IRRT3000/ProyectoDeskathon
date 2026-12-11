import type { CSSProperties } from "react";
import { Archivo, Bowlby_One } from "next/font/google";
import type { PublicEvent } from "@/lib/schema";
import { tintas } from "./colores";
import { enlaceMapa, fechaLarga, horaCorta, lugar } from "./formato";
import { AIRE_ACENTO, enLineas, unaLinea, type Linea } from "./letrero";
import css from "./fiesta.module.css";

const cartel = Bowlby_One({ weight: "400", subsets: ["latin"], variable: "--font-cartel" });
const texto = Archivo({ subsets: ["latin"] });

const tamano = (linea: Linea, i = 0) =>
  ({ "--t": linea.cqw, "--i": i, "--aire": linea.acento ? AIRE_ACENTO : 0 }) as CSSProperties;

/** Plantilla "fiesta": un cartel a dos tintas, como los de lucha libre y de baile. */
export function Fiesta({ evento }: { evento: PublicEvent }) {
  const { design, bring_items, attending } = evento;
  const t = tintas(design.primary, design.accent);
  const donde = lugar(evento.place_name, evento.address);
  const fecha = unaLinea(fechaLarga(evento.date));
  const hora = unaLinea(horaCorta(evento.time), 13, 76);
  const colores = {
    "--primary": t.primary,
    "--accent": t.accent,
    "--papel": "#ffffff",
    "--tinta": t.tinta,
    "--sobre-primary": t.sobrePrimary,
    "--sobre-accent": t.sobreAccent,
    "--titulo": t.titulo,
    "--sombra": t.sombra,
  } as CSSProperties;

  return (
    <main className={`${css.pagina} ${cartel.variable} ${texto.className}`} style={colores}>
      <header className={css.cartel}>
        <div className={css.hoja}>
          <div className={css.ancho}>
            <h1 className={`${css.letrero} ${css.titulo}`}>
              {enLineas(evento.title).map((linea, i) => (
                <span key={i} style={tamano(linea, i)}>
                  {linea.texto}{" "}
                </span>
              ))}
            </h1>
          </div>
        </div>

        <div className={css.cuando}>
          <div className={css.hoja}>
            <div className={css.ancho}>
              <p className={css.letrero}>
                <span style={tamano(fecha)}>{fecha.texto}</span>
              </p>
              <div className={css.hora}>
                <p className={css.letrero}>
                  <span style={tamano(hora)}>{hora.texto}</span>
                </p>
                <span className={css.emoji} aria-hidden>
                  {design.emoji}
                </span>
              </div>
              {evento.end_time && (
                <p className="font-semibold">Hasta las {horaCorta(evento.end_time)}</p>
              )}
            </div>
          </div>
        </div>

        <div className={`${css.hoja} ${css.donde}`}>
          <p className="min-w-0 text-lg leading-snug">
            <strong className="block text-xl leading-tight text-balance">{donde.nombre}</strong>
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
      </header>

      <div className={`${css.hoja} ${css.detalles}`}>
        {attending > 0 && (
          <p className="text-2xl font-bold">
            {attending === 1 ? "Ya va 1 persona" : `Ya van ${attending} personas`}
            {evento.full && <span className="block text-lg font-medium">Ya no hay lugar</span>}
          </p>
        )}

        <section className="grid gap-3 text-lg leading-relaxed">
          <h2 className="text-3xl leading-tight font-extrabold text-balance">{design.headline}</h2>
          <p>{design.tagline}</p>
          {evento.description && <p>{evento.description}</p>}
        </section>

        {bring_items.length > 0 && (
          <section className="text-lg">
            <h2 className="mb-2 text-2xl font-extrabold">Qué llevar</h2>
            <ul className="grid list-disc gap-1 pl-5">
              {bring_items.map((cosa) => (
                <li key={cosa}>{cosa}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
