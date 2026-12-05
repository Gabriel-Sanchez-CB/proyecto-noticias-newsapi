const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/news.js");
const { buildNewsUrl, mapArticles, parseParams, validate } = handler;

const originalFetch = globalThis.fetch;
const originalKey = process.env.NEWS_API_KEY;

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: "",
    setHeader(name, value) {
      this.headers[name] = value;
    },
    end(chunk) {
      this.body = chunk;
    },
  };
}

function mockFetch(status, payload) {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => payload,
    };
  };
  return calls;
}

beforeEach(() => {
  process.env.NEWS_API_KEY = "clave-de-prueba";
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.NEWS_API_KEY;
  else process.env.NEWS_API_KEY = originalKey;
});

test("parseParams usa valores por defecto", () => {
  assert.deepEqual(parseParams("/api/news"), {
    q: "",
    category: "general",
    country: "mx",
  });
});

test("validate rechaza categorías, países y búsquedas no válidas", () => {
  assert.match(validate({ q: "", category: "magia", country: "mx" }), /Categoría/);
  assert.match(validate({ q: "", category: "general", country: "es" }), /País/);
  assert.match(validate({ q: "x".repeat(101), category: "general", country: "mx" }), /más de 100/);
  assert.equal(validate({ q: "", category: "general", country: "mx" }), null);
});

test("buildNewsUrl usa top-headlines sin búsqueda", () => {
  const url = buildNewsUrl({ q: "", category: "technology", country: "ar" });
  assert.equal(url.pathname, "/v2/top-headlines");
  assert.equal(url.searchParams.get("country"), "ar");
  assert.equal(url.searchParams.get("category"), "technology");
  assert.equal(url.searchParams.has("apiKey"), false, "la clave no debe ir en la URL");
});

test("buildNewsUrl usa everything en español cuando hay búsqueda", () => {
  const url = buildNewsUrl({ q: "inteligencia artificial", category: "general", country: "mx" });
  assert.equal(url.pathname, "/v2/everything");
  assert.equal(url.searchParams.get("q"), "inteligencia artificial");
  assert.equal(url.searchParams.get("language"), "es");
});

test("mapArticles descarta artículos eliminados y sin título o enlace", () => {
  const result = mapArticles({
    articles: [
      { title: "Noticia buena", url: "https://ejemplo.com/a", source: { name: "Diario" }, urlToImage: "https://ejemplo.com/i.jpg", description: "Resumen", publishedAt: "2026-01-01T00:00:00Z" },
      { title: "[Removed]", url: "https://ejemplo.com/b" },
      { title: "Sin enlace" },
      { title: "Sin fuente ni imagen", url: "https://ejemplo.com/c" },
    ],
  });
  assert.equal(result.length, 2);
  assert.deepEqual(result[0], {
    title: "Noticia buena",
    description: "Resumen",
    url: "https://ejemplo.com/a",
    imageUrl: "https://ejemplo.com/i.jpg",
    source: "Diario",
    publishedAt: "2026-01-01T00:00:00Z",
  });
  assert.equal(result[1].source, "Fuente desconocida");
  assert.equal(result[1].imageUrl, "");
});

test("handler responde 405 para métodos distintos de GET", async () => {
  const res = mockRes();
  await handler({ method: "POST", url: "/api/news" }, res);
  assert.equal(res.statusCode, 405);
});

test("handler responde 400 con categoría inválida y no llama a News API", async () => {
  const calls = mockFetch(200, {});
  const res = mockRes();
  await handler({ method: "GET", url: "/api/news?category=x" }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(calls.length, 0);
});

test("handler responde 500 si falta NEWS_API_KEY", async () => {
  delete process.env.NEWS_API_KEY;
  const calls = mockFetch(200, {});
  const res = mockRes();
  await handler({ method: "GET", url: "/api/news" }, res);
  assert.equal(res.statusCode, 500);
  assert.match(JSON.parse(res.body).error, /NEWS_API_KEY/);
  assert.equal(calls.length, 0);
});

test("handler envía la clave en el encabezado y devuelve artículos limpios", async () => {
  const calls = mockFetch(200, {
    status: "ok",
    articles: [{ title: "Titular", url: "https://ejemplo.com/t", source: { name: "X" } }, { title: "[Removed]", url: "https://ejemplo.com/r" }],
  });
  const res = mockRes();
  await handler({ method: "GET", url: "/api/news?country=mx&category=sports" }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(calls[0].options.headers["X-Api-Key"], "clave-de-prueba");
  assert.ok(!calls[0].url.includes("clave-de-prueba"));
  const body = JSON.parse(res.body);
  assert.equal(body.articles.length, 1);
  assert.equal(body.articles[0].title, "Titular");
  assert.match(res.headers["Cache-Control"], /s-maxage/);
});

test("handler devuelve 429 cuando News API limita las peticiones", async () => {
  mockFetch(429, { message: "rate limited" });
  const res = mockRes();
  await handler({ method: "GET", url: "/api/news" }, res);
  assert.equal(res.statusCode, 429);
});

test("handler devuelve 502 cuando News API responde con error distinto", async () => {
  mockFetch(401, { message: "Your API key is invalid." });
  const res = mockRes();
  await handler({ method: "GET", url: "/api/news" }, res);
  assert.equal(res.statusCode, 502);
  assert.match(JSON.parse(res.body).error, /401/);
});

test("handler devuelve 502 si no hay conexión", async () => {
  globalThis.fetch = async () => {
    throw new Error("sin red");
  };
  const res = mockRes();
  await handler({ method: "GET", url: "/api/news" }, res);
  assert.equal(res.statusCode, 502);
});
