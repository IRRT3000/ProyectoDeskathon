import { Alegreya, Alegreya_Sans } from "next/font/google";

export const letra = Alegreya_Sans({
  weight: ["400", "500", "700", "800", "900"],
  subsets: ["latin"],
});

/** Solo para los títulos de las fiestas elegantes. */
export const letraGala = Alegreya({
  weight: "700",
  subsets: ["latin"],
  preload: false,
  variable: "--letra-gala",
});
