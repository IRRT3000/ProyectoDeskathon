import type { Metadata } from "next";
import "./globals.css";

const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const description = "Sube la captura del chat donde planean la fiesta y recibe la página del evento.";

export const metadata: Metadata = {
  // WhatsApp pide la foto del enlace con la dirección completa.
  metadataBase: new URL(dominio ? `https://${dominio}` : "http://localhost:3000"),
  title: "EVENTO.AI",
  description,
  openGraph: {
    title: "EVENTO.AI",
    description,
    siteName: "EVENTO.AI",
    locale: "es_MX",
    type: "website",
    images: [{ url: "/mesa/dia/vista.jpg", width: 1200, height: 630, alt: "Una mesa con amigos" }],
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX">
      <body>{children}</body>
    </html>
  );
}
