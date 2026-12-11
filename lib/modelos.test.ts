import assert from "node:assert/strict";
import { test } from "node:test";
import { NoObjectGeneratedError } from "ai";
import {
  ejecutarConModelo,
  MODELO_PRINCIPAL,
  MODELO_RESPALDO,
  nombreModeloActivo,
} from "./modelos";
import { CORS_HEADERS, respuestaOptions } from "./api-utils";

test("respuestaOptions responde HTTP 200 con encabezados CORS para Deska", () => {
  const res = respuestaOptions();
  assert.equal(res.status, 200);
  assert.equal(
    res.headers.get("Access-Control-Allow-Origin"),
    CORS_HEADERS["Access-Control-Allow-Origin"],
  );
  assert.ok(res.headers.get("Access-Control-Allow-Methods")?.includes("OPTIONS"));
});

test("ejecutarConModelo usa Gemini directo cuando ANTHROPIC_API_KEY no existe o viene vacía con comillas", async () => {
  const prevAnt = process.env.ANTHROPIC_API_KEY;
  const prevGoo = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  process.env.ANTHROPIC_API_KEY = '""';
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = "test-google-key";

  try {
    assert.equal(nombreModeloActivo(), MODELO_RESPALDO);
    const vistos: string[] = [];
    const res = await ejecutarConModelo("test", async (cfg) => {
      vistos.push(cfg.nombreModelo);
      assert.equal(cfg.maxRetries, 1);
      assert.deepEqual(cfg.providerOptions, {
        google: { thinkingConfig: { thinkingLevel: "minimal" } },
      });
      return "ok";
    });
    assert.equal(res, "ok");
    assert.deepEqual(vistos, [MODELO_RESPALDO]);
  } finally {
    if (prevAnt === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = prevAnt;
    if (prevGoo === undefined) delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    else process.env.GOOGLE_GENERATIVE_AI_API_KEY = prevGoo;
  }
});

test("ejecutarConModelo cae a Gemini ante cualquier error del modelo principal", async () => {
  const prevAnt = process.env.ANTHROPIC_API_KEY;
  const prevGoo = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  process.env.ANTHROPIC_API_KEY = "test-anthropic-key";
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = "test-google-key";

  try {
    const vistos: string[] = [];
    const res = await ejecutarConModelo("test", async (cfg) => {
      vistos.push(cfg.nombreModelo);
      if (cfg.nombreModelo === MODELO_PRINCIPAL) {
        assert.deepEqual(cfg.providerOptions, {
          anthropic: { effort: "low" },
        });
        throw new Error("429 Too Many Requests");
      }
      return "respaldo-ok";
    });
    assert.equal(res, "respaldo-ok");
    assert.deepEqual(vistos, [MODELO_PRINCIPAL, MODELO_RESPALDO]);
  } finally {
    if (prevAnt === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = prevAnt;
    if (prevGoo === undefined) delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    else process.env.GOOGLE_GENERATIVE_AI_API_KEY = prevGoo;
  }
});

test("ejecutarConModelo espera solo el tiempo que se le pide", async () => {
  const prevAnt = process.env.ANTHROPIC_API_KEY;
  const prevGoo = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  process.env.ANTHROPIC_API_KEY = "test-anthropic-key";
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = "test-google-key";

  try {
    const vencio = await ejecutarConModelo(
      "test",
      async (cfg) => {
        // Este temporizador mantiene viva la prueba mientras vence la señal.
        await new Promise((listo) => setTimeout(listo, 100));
        return cfg.abortSignal.aborted;
      },
      10,
    );
    assert.equal(vencio, true);
  } finally {
    if (prevAnt === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = prevAnt;
    if (prevGoo === undefined) delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    else process.env.GOOGLE_GENERATIVE_AI_API_KEY = prevGoo;
  }
});

test("ejecutarConModelo reintenta una vez cuando ocurre NoObjectGeneratedError", async () => {
  const prevAnt = process.env.ANTHROPIC_API_KEY;
  const prevGoo = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  process.env.ANTHROPIC_API_KEY = "";
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = "test-google-key";

  try {
    let intentos = 0;
    const res = await ejecutarConModelo("test", async () => {
      intentos += 1;
      if (intentos === 1) {
        throw new NoObjectGeneratedError({
          message: "invalid object",
          text: "{",
          response: {
            id: "r1",
            timestamp: new Date(),
            modelId: MODELO_RESPALDO,
          },
          usage: {
            inputTokens: 1,
            inputTokenDetails: {
              noCacheTokens: 1,
              cacheReadTokens: 0,
              cacheWriteTokens: 0,
            },
            outputTokens: 1,
            outputTokenDetails: {
              textTokens: 1,
              reasoningTokens: 0,
            },
            totalTokens: 2,
          },
          finishReason: "stop",
        });
      }
      return "recuperado";
    });
    assert.equal(res, "recuperado");
    assert.equal(intentos, 2);
  } finally {
    if (prevAnt === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = prevAnt;
    if (prevGoo === undefined) delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    else process.env.GOOGLE_GENERATIVE_AI_API_KEY = prevGoo;
  }
});
