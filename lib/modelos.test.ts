import assert from "node:assert/strict";
import { test } from "node:test";
import { NoObjectGeneratedError } from "ai";
import {
  ejecutarConModelo,
  MODELO_PRINCIPAL,
  MODELO_RESPALDO,
} from "./modelos";

test("ejecutarConModelo usa Gemini directo cuando falta ANTHROPIC_API_KEY", async () => {
  const prevAnt = process.env.ANTHROPIC_API_KEY;
  const prevGoo = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  process.env.ANTHROPIC_API_KEY = "";
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = "test-google-key";

  try {
    const vistos: string[] = [];
    const res = await ejecutarConModelo("test", async (cfg) => {
      vistos.push(cfg.nombreModelo);
      assert.equal(cfg.maxRetries, 1);
      assert.equal(cfg.providerOptions, undefined);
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
