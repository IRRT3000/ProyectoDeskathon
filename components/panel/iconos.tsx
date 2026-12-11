export const Palomita = () => (
  <svg aria-hidden viewBox="0 0 28 28" fill="none">
    <circle cx="14" cy="14" r="12.5" fill="#2A1410" stroke="#FFF8EA" strokeWidth="2.5" />
    <path
      pathLength="1"
      d="M8.5 14.5l3.7 3.7L19.5 11"
      stroke="#fff"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const Regreso = () => (
  <svg aria-hidden viewBox="0 0 22 22" fill="none">
    <path
      d="M8 4L3.5 8.5 8 13M4 8.5h9a5 5 0 010 10h-3"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** El plato con tres puntos: alguien está trabajando. */
export const Pensando = ({ clase }: { clase: string }) => (
  <svg aria-hidden className={clase} viewBox="0 0 28 28" fill="none">
    <circle cx="15" cy="15.5" r="12" fill="#2A1410" fillOpacity=".22" />
    <circle cx="13" cy="13" r="12" fill="#FFF8EA" stroke="#2A1410" strokeWidth="2" />
    {[8, 13, 18].map((x, i) => (
      <circle key={x} style={{ animationDelay: `${i * 0.16}s` }} cx={x} cy="13" r="1.7" fill="#2A1410" />
    ))}
  </svg>
);
