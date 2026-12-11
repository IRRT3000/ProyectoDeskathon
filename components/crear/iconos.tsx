const TRAZOS = {
  subir: "M10 14V3.5M5.5 7.5L10 3l4.5 4.5M3.5 17h13",
  lapiz: "M4 16l1-4L14 3l3 3-9 9z",
  microfono: "M7 5.5a3 3 0 016 0v4a3 3 0 01-6 0zM4.5 10a5.5 5.5 0 0011 0M10 15.5V18",
  sinMicrofono: "M7 5.5a3 3 0 016 0v4a3 3 0 01-6 0zM4.5 10a5.5 5.5 0 0011 0M10 15.5V18M3 3l14 14",
};

export function Icono({ nombre }: { nombre: keyof typeof TRAZOS }) {
  return (
    <svg aria-hidden width="22" height="22" viewBox="0 0 20 20" fill="none">
      <path
        d={TRAZOS[nombre]}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Plato con palomita: listo. Plato con puntos: sigue en eso. */
export function Plato({ listo }: { listo: boolean }) {
  return (
    <svg aria-hidden width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="15" cy="15.5" r="12" fill="#2A1410" fillOpacity=".22" />
      <circle
        cx="13"
        cy="13"
        r="12"
        fill={listo ? "#2A1410" : "#FFF8EA"}
        stroke="#2A1410"
        strokeWidth="2"
      />
      <path
        d={listo ? "M8 13.5l3.5 3.5L18 10" : "M8 13h0M13 13h0M18 13h0"}
        stroke={listo ? "#FFFFFF" : "#2A1410"}
        strokeWidth={listo ? 2.6 : 3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
