import { mesa, type OpcionesMesa } from "./kit.mjs";
import css from "./mesa.module.css";

/**
 * La mesa vista desde arriba. El dibujo lo arma kit.mjs, que escapa los nombres.
 * `entrada`: la gente se sienta una por una al aparecer.
 */
export function Mesa({ entrada = false, ...opciones }: OpcionesMesa & { entrada?: boolean }) {
  return (
    <div
      className={`${css.mesa} ${entrada ? css.entrada : ""}`}
      dangerouslySetInnerHTML={{ __html: mesa(opciones) }}
    />
  );
}
