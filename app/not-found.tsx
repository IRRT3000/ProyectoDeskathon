import { SinPagina } from "@/components/mesa/sin-pagina";

// Aquí `metadata` sí cuenta; un <title> suelto pierde contra el de la app.
export const metadata = { title: "No encontramos esta página" };

export default function NoEncontrada() {
  return (
    <SinPagina titulo="No encontramos esta página">
      Revisa que el enlace esté completo, sin letras de más ni de menos.
    </SinPagina>
  );
}
