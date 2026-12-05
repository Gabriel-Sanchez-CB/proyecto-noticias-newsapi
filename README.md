# 📰 Noticias del día con News API

Página web de noticias que muestra titulares por país y categoría, y permite buscar noticias en español. Los datos vienen de [News API](https://newsapi.org). La clave de la API se guarda solo en el servidor, nunca en el navegador.

## Demo

- Repositorio: https://github.com/Gabriel-Sanchez-CB/proyecto-noticias-newsapi
- Aplicación desplegada en Vercel: _(pegar aquí el enlace de Vercel)_

## Tecnologías

- **Frontend:** HTML, CSS y JavaScript sin frameworks.
- **Backend:** una función serverless de Node.js (`api/news.js`) que se ejecuta en Vercel.
- **Datos:** News API (endpoints `top-headlines` y `everything`).
- **Pruebas:** `node:test` integrado en Node.js (sin dependencias externas).

## Funcionalidades

- Titulares por **país** (México, Argentina, Colombia, Estados Unidos) y **categoría** (general, negocios, tecnología, ciencia, salud, deportes, entretenimiento).
- **Búsqueda** de noticias en español por palabra clave. Si escribes una búsqueda, se usa en lugar de los filtros de país y categoría.
- Tarjetas con imagen, título, resumen, fuente y fecha. Las noticias sin imagen se muestran sin ella.
- Diseño adaptable a celular y modo oscuro automático.

## Estructura del proyecto

```
proyecto1-noticias-newsapi/
├── api/
│   └── news.js          # Función serverless: valida la petición y llama a News API
├── test/
│   └── news.test.js     # Pruebas de la función (News API se simula, no se llama de verdad)
├── index.html           # Página principal
├── styles.css           # Estilos
├── app.js               # Lógica del frontend: pide las noticias y las dibuja
├── dev-server.js        # Servidor local para probar sin instalar Vercel CLI
├── package.json         # Scripts: start y test
├── .env.example         # Plantilla de variables de entorno (sin clave real)
├── .gitignore           # Evita subir .env, node_modules y archivos de Vercel
└── README.md
```

## Requisitos

- [Node.js](https://nodejs.org) versión 22 o superior.
- Una clave de News API (gratuita).

## 1. Obtener la clave de News API

1. Regístrate en <https://newsapi.org/register>.
2. Entra a tu cuenta; en el panel aparece tu **API Key**.
3. Cópiala. La usarás en los pasos siguientes.

> La clave es personal. No la escribas en el código ni la subas a GitHub.

## 2. Ejecutar en tu computadora

```bash
# 1. Entra a la carpeta del proyecto
cd proyecto1-noticias-newsapi

# 2. Crea tu archivo .env a partir de la plantilla
cp .env.example .env
```

Abre `.env` y reemplaza el valor por tu clave:

```
NEWS_API_KEY=tu_clave_real
```

Después inicia el servidor local:

```bash
# 3. Inicia el servidor
npm start
```

Abre <http://localhost:3000> en el navegador.

Para correr las pruebas:

```bash
npm test
```

## 3. Publicar en Vercel

1. Sube el proyecto a un repositorio de GitHub (el archivo `.env` no se sube gracias a `.gitignore`).
2. Entra a <https://vercel.com>, inicia sesión y pulsa **Add New… → Project**.
3. Elige el repositorio y pulsa **Import**.
4. Deja la configuración por defecto (no hace falta comando de build ni de salida).
5. Antes de desplegar, abre **Environment Variables** y agrega:
   - **Name:** `NEWS_API_KEY`
   - **Value:** tu clave de News API
6. Pulsa **Deploy**. Vercel te dará un enlace público (`https://tu-proyecto.vercel.app`).

Si cambias la clave después, actualiza la variable en Vercel y vuelve a desplegar.

## Cómo funciona

1. El navegador llama a `/api/news?country=mx&category=technology` (o con `q=` para buscar).
2. La función `api/news.js` valida los parámetros con listas permitidas y responde con error 400 si no son válidos.
3. La función llama a News API enviando la clave en el encabezado `X-Api-Key`.
4. Devuelve solo los campos necesarios y descarta los artículos que News API marca como `[Removed]`.
5. La respuesta se guarda en caché 15 minutos (`Cache-Control`) para no gastar peticiones de más.

## Solución de problemas

| Mensaje | Causa probable |
|---|---|
| `Falta configurar la variable NEWS_API_KEY` | No creaste `.env` (en local) o no agregaste la variable en Vercel. |
| `News API respondió con error 401` | La clave está mal copiada o es inválida. |
| `News API respondió con error 429` | Se superó el límite de peticiones del plan. Espera o revisa tu plan. |
| Funciona en local pero no en Vercel | Revisa que la variable `NEWS_API_KEY` esté en el entorno de **Production** y vuelve a desplegar. |

**Nota sobre el plan gratuito:** News API tiene límites de peticiones y de antigüedad de los artículos, y su plan gratuito está pensado sobre todo para desarrollo. Si en Vercel aparece un error al pedir noticias, revisa los términos y planes de News API.
