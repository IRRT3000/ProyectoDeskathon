import { MAX_UPLOAD_BYTES } from "@/lib/schema";

const LADO_MAXIMO = 1600;

/** Medidas finales, sin agrandar imágenes pequeñas. */
export function medidas(ancho: number, alto: number) {
  const escala = Math.min(1, LADO_MAXIMO / Math.max(ancho, alto));
  return {
    ancho: Math.max(1, Math.round(ancho * escala)),
    alto: Math.max(1, Math.round(alto * escala)),
  };
}

/** Reduce la captura en el celular antes de enviarla. Lanza un error si no se puede abrir. */
export async function reducirImagen(archivo: File): Promise<Blob> {
  const original = await createImageBitmap(archivo);
  const { ancho, alto } = medidas(original.width, original.height);
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  const pincel = lienzo.getContext("2d");
  if (!pincel) throw new Error("Este navegador no puede preparar la imagen");
  // El JPEG no guarda transparencia: sin esto, lo transparente sale negro.
  pincel.fillStyle = "#ffffff";
  pincel.fillRect(0, 0, ancho, alto);
  pincel.drawImage(original, 0, 0, ancho, alto);
  original.close();

  for (const calidad of [0.85, 0.6]) {
    const blob = await new Promise<Blob | null>((listo) =>
      lienzo.toBlob(listo, "image/jpeg", calidad),
    );
    if (blob && blob.size <= MAX_UPLOAD_BYTES) return blob;
  }
  throw new Error("La imagen sigue pesando demasiado");
}
