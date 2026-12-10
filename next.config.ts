import type { NextConfig } from "next";

// cacheComponents queda apagado a propósito: casi todas nuestras páginas
// muestran datos en vivo y no ganan nada con esa capa de caché.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
