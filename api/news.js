// Función serverless (Vercel). Hace de intermediario entre el frontend y News API.
// La clave NEWS_API_KEY vive solo en el servidor: nunca llega al navegador.

const NEWS_API_BASE = "https://newsapi.org/v2";

const CATEGORIES = [
  "general",
  "business",
  "technology",
  "science",
  "health",
  "sports",
  "entertainment",
];
const COUNTRIES = ["mx", "ar", "co", "us"];
const MAX_QUERY_LENGTH = 100;
const PAGE_SIZE = 20;

function parseParams(rawUrl) {
  const { searchParams } = new URL(rawUrl, "http://localhost");
  return {
    q: (searchParams.get("q") || "").trim(),
    category: searchParams.get("category") || "general",
    country: searchParams.get("country") || "mx",
  };
}

function validate({ q, category, country }) {
  if (q.length > MAX_QUERY_LENGTH) {
    return `La búsqueda no puede tener más de ${MAX_QUERY_LENGTH} caracteres.`;
  }
  if (!CATEGORIES.includes(category)) return "Categoría no válida.";
  if (!COUNTRIES.includes(country)) return "País no válido.";
  return null;
}

// Si hay texto de búsqueda usamos /everything (noticias en español).
// Si no, usamos /top-headlines filtrando por país y categoría.
function buildNewsUrl({ q, category, country }) {
  if (q) {
    const url = new URL(`${NEWS_API_BASE}/everything`);
    url.searchParams.set("q", q);
    url.searchParams.set("language", "es");
    url.searchParams.set("sortBy", "publishedAt");
    url.searchParams.set("pageSize", String(PAGE_SIZE));
    return url;
  }
  const url = new URL(`${NEWS_API_BASE}/top-headlines`);
  url.searchParams.set("country", country);
  url.searchParams.set("category", category);
  url.searchParams.set("pageSize", String(PAGE_SIZE));
  return url;
}

// Convierte la respuesta de News API en una lista limpia para la web.
// News API marca como "[Removed]" los artículos que ya no tienen contenido.
function mapArticles(payload) {
  return (payload.articles || [])
    .filter((a) => a && a.title && a.title !== "[Removed]" && a.url)
    .map((a) => ({
      title: a.title,
      description: a.description || "",
      url: a.url,
      imageUrl: a.urlToImage || "",
      source: (a.source && a.source.name) || "Fuente desconocida",
      publishedAt: a.publishedAt || "",
    }));
}

function send(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  for (const [name, value] of Object.entries(headers)) {
    res.setHeader(name, value);
  }
  res.end(JSON.stringify(body));
}

async function handler(req, res) {
  if (req.method && req.method !== "GET") {
    return send(res, 405, { error: "Método no permitido." }, { Allow: "GET" });
  }

  const params = parseParams(req.url);
  const problem = validate(params);
  if (problem) return send(res, 400, { error: problem });

  const apiKey = process.env.NEWS_API_KEY;
  if (!apiKey) {
    return send(res, 500, {
      error: "Falta configurar la variable NEWS_API_KEY en el servidor.",
    });
  }

  try {
    const upstream = await fetch(buildNewsUrl(params), {
      headers: { "X-Api-Key": apiKey },
    });
    const payload = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      const detail = payload.message || "sin detalle";
      const status = upstream.status === 429 ? 429 : 502;
      return send(res, status, {
        error: `News API respondió con error ${upstream.status}: ${detail}`,
      });
    }

    return send(
      res,
      200,
      { articles: mapArticles(payload) },
      { "Cache-Control": "s-maxage=900, stale-while-revalidate=300" }
    );
  } catch (err) {
    return send(res, 502, { error: "No se pudo conectar con News API." });
  }
}

module.exports = handler;
module.exports.parseParams = parseParams;
module.exports.validate = validate;
module.exports.buildNewsUrl = buildNewsUrl;
module.exports.mapArticles = mapArticles;
