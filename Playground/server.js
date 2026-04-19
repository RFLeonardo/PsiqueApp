const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");
const {
  patients,
  buildPatientSummary,
  buildAutomationForPatient,
  buildDashboard,
  buildOverview
} = require("./lib/data");

const PORT = process.env.PORT || 3000;

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload, null, 2));
}

function serveFile(response, filePath) {
  const extensionMap = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8"
  };

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Archivo no encontrado");
      return;
    }

    response.writeHead(200, {
      "Content-Type": extensionMap[path.extname(filePath)] || "text/plain; charset=utf-8"
    });
    response.end(content);
  });
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (request.method === "GET" && url.pathname === "/api/overview") {
    sendJson(response, 200, buildOverview());
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/dashboard") {
    sendJson(response, 200, buildDashboard());
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/patients") {
    sendJson(response, 200, patients.map(buildPatientSummary));
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/automations") {
    sendJson(response, 200, patients.flatMap(buildAutomationForPatient));
    return;
  }

  const routeMap = {
    "/": "index.html",
    "/clientes.html": "clientes.html",
    "/tareas.html": "tareas.html",
    "/seguimientos.html": "seguimientos.html",
    "/retencion.html": "retencion.html",
    "/tiempo-real.html": "tiempo-real.html",
    "/styles.css": "styles.css",
    "/app.js": "app.js"
  };

  const relativePath = routeMap[url.pathname] || url.pathname.replace(/^\/+/, "");
  const filePath = path.join(__dirname, "public", relativePath);
  serveFile(response, filePath);
});

server.listen(PORT, () => {
  console.log(`Servidor activo en http://localhost:${PORT}`);
});
