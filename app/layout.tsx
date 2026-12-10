import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EVENTO.AI",
  description:
    "Sube la captura del chat donde planean la fiesta y recibe la página del evento.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX">
      <body>{children}</body>
    </html>
  );
}
