// Servidor local para probar el proyecto sin instalar Vercel CLI.
// Sirve los archivos estáticos y expone /api/news igual que en Vercel.
// Uso: npm start   y luego abrir http://localhost:3000

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const newsHandler = require("./api/news.js");

const PORT = Number(process.env.PORT) || 3000;

// Lista blanca de archivos públicos: nada fuera de esta lista se puede leer.
const STATIC_FILES = {
  "/": { file: "index.html", type: "text/html; charset=utf-8" },
  "/index.html": { file: "index.html", type: "text/html; charset=utf-8" },
  "/styles.css": { file: "styles.css", type: "text/css; charset=utf-8" },
  "/app.js": { file: "app.js", type: "text/javascript; charset=utf-8" },
};

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");

  if (pathname === "/api/news") {
    return newsHandler(req, res);
  }

  const asset = STATIC_FILES[pathname];
  if (!asset) {
    res.statusCode = 404;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end("No encontrado");
  }

  fs.readFile(path.join(__dirname, asset.file), (err, content) => {
    if (err) {
      res.statusCode = 500;
      return res.end("Error al leer el archivo");
    }
    res.setHeader("Content-Type", asset.type);
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`Servidor listo en http://localhost:${PORT}`);
  if (!process.env.NEWS_API_KEY) {
    console.log("Aviso: NEWS_API_KEY no está definida; /api/news responderá con error.");
  }
});
