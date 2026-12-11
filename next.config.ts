import type { NextConfig } from "next";

// cacheComponents queda apagado a propósito: casi todas nuestras páginas
// muestran datos en vivo y no ganan nada con esa capa de caché.
const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL:
      process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "",
  },
  // Sin X-Frame-Options: Deska muestra la app dentro de su panel.
  async headers() {
    const privado = [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "Referrer-Policy", value: "no-referrer" },
    ];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      { source: "/e/:path*", headers: privado },
      { source: "/panel/:path*", headers: privado },
      { source: "/api/:path*", headers: privado },
    ];
  },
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
