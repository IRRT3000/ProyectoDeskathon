import { mesa, type OpcionesMesa } from "./kit.mjs";
import css from "./mesa.module.css";

/**
 * La mesa vista desde arriba. El dibujo lo arma kit.mjs, que escapa los nombres.
 * `entrada`: la gente se sienta una por una al aparecer.
 * `acercar`: tu silla se arrima a la mesa.
 */
export function Mesa({
  entrada = false,
  acercar = false,
  ...opciones
}: OpcionesMesa & { entrada?: boolean; acercar?: boolean }) {
  return (
    <div
      className={`${css.mesa} ${entrada ? css.entrada : ""} ${acercar ? css.acercar : ""}`}
      dangerouslySetInnerHTML={{ __html: mesa(opciones) }}
    />
  );
}
