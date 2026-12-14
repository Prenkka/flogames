/* De Floriana · Juego infantil — funcionamiento sin conexión.
   La primera vez que se abre el juego (con internet), el navegador guarda
   en el móvil la página y las fuentes. Las siguientes veces se abre al
   instante desde el móvil aunque no haya conexión, y si hay internet se
   descarga en segundo plano la versión nueva para la próxima visita.
   No hay que instalar nada: lo hace el navegador solo.
   Si cambias el juego, sube también este archivo cambiando VERSION. */
const VERSION = "floriana-juegos-v15";
const PRECARGA = ["./", "./index.html"];
/* Fuentes: valen las dos ubicaciones (juego dentro de la web: ../fonts;
   juego suelto en su propio repositorio: fonts). La que no exista se ignora. */
const FUENTES = ["DejaVuSerif.woff2", "DejaVuSerif-Bold.woff2", "DejaVuSerif-Italic.woff2"];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(PRECARGA);
    await Promise.all(FUENTES.flatMap((f) => ["../fonts/" + f, "fonts/" + f])
      .map((u) => c.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

/* Primero lo guardado (rápido y sin conexión); a la vez se actualiza. */
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const guardado = await c.match(req, { ignoreSearch: true });
    const red = fetch(req).then((r) => {
      if (r && r.ok) c.put(req, r.clone());
      return r;
    }).catch(() => null);
    if (guardado) { e.waitUntil(red); return guardado; }
    const r = await red;
    if (r) return r;
    if (req.mode === "navigate") return (await c.match("./index.html")) || Response.error();
    return Response.error();
  })());
});
