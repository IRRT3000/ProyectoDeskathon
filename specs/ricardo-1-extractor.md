# ricardo-1: Extractor

**Estado:** Por aprobar
**Responsable:** Ricardo

## Qué hace

Recibe texto o la captura de un chat y devuelve los datos del evento y lo que respondió cada persona. Si algo no aparece en el chat, lo deja vacío.

## Listo cuando

`npm run probar:extractor` procesa `pruebas/chat-carne-asada.png`, compara con `extraccionEsperada` y muestra qué coincide:

- [ ] Sábado 19 (no el viernes que se descartó), hora "17:00" y marcada como supuesta
- [ ] Las 6 personas con su respuesta: Mariana son 2, Karla son 3, Sofi "talvez", Luis "no"
- [ ] `place_name` es "el parque" y `address` es `null`
- [ ] Acierta en 3 corridas seguidas. El título puede variar
- [ ] Con un texto que no habla de ningún evento, no inventa nada
- [ ] Si el modelo falla, reintenta una vez y después lanza un error claro

## Usa del contrato

`Extraction` y `WhenMention`. Datos: `extraccionEsperada`.

## Cómo

- Agente en `lib/agentes/extractor.ts`; nombre del modelo en `lib/modelos.ts`.
- AI SDK con `Output.object` y `claude-opus-5-5`. Si solo hay llave de Gemini, `gemini-3.8-flash`.
- El comando lee las llaves de `.env.local`.

## No incluye

Rutas de API, base de datos, calcular la fecha real ni hacer preguntas (ricardo-2), notas de voz.

## Dudas

Ninguna.
