const form = document.querySelector("#search-form");
const countryInput = document.querySelector("#country");
const categoryInput = document.querySelector("#category");
const queryInput = document.querySelector("#query");
const statusEl = document.querySelector("#status");
const resultsEl = document.querySelector("#results");

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}

function formatDate(isoDate) {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
}

// Se crea cada elemento con createElement/textContent (nunca innerHTML),
// así un título raro de una noticia no puede inyectar HTML en la página.
function createCard(article) {
  const card = document.createElement("article");
  card.className = "card";

  if (article.imageUrl) {
    const img = document.createElement("img");
    img.src = article.imageUrl;
    img.alt = "";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => img.remove());
    card.append(img);
  }

  const body = document.createElement("div");
  body.className = "card-body";

  const title = document.createElement("h2");
  const link = document.createElement("a");
  link.href = article.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = article.title;
  title.append(link);

  const description = document.createElement("p");
  description.textContent = article.description;

  const meta = document.createElement("p");
  meta.className = "meta";
  const date = formatDate(article.publishedAt);
  meta.textContent = date ? `${article.source} · ${date}` : article.source;

  body.append(title, description, meta);
  card.append(body);
  return card;
}

function renderArticles(articles) {
  resultsEl.replaceChildren();
  if (articles.length === 0) {
    setStatus("No se encontraron noticias con esos filtros.");
    return;
  }
  setStatus(`${articles.length} noticias encontradas.`);
  resultsEl.append(...articles.map(createCard));
}

async function loadNews() {
  const params = new URLSearchParams({
    country: countryInput.value,
    category: categoryInput.value,
  });
  const query = queryInput.value.trim();
  if (query) params.set("q", query);

  setStatus("Cargando noticias…");
  resultsEl.replaceChildren();

  try {
    const response = await fetch(`/api/news?${params.toString()}`);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `Error ${response.status}`);
    }
    renderArticles(data.articles || []);
  } catch (err) {
    setStatus(`No se pudieron cargar las noticias: ${err.message}`, true);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  loadNews();
});

loadNews();
