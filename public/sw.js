// DoctorCorpo GO — Service Worker (manual, sem plugin)
// Registrado APENAS nas páginas /client — não cacheia /admin nem /login.
const CACHE = "doctorcorpo-client-v4";
const STATIC_ASSETS = ["/manifest.json", "/og_image.png", "/apple-touch-icon.png", "/logo.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Áreas restritas, manifesto dinâmico, APIs do Supabase e weserv.nl: nunca cachear
  if (
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/login") ||
    url.pathname.startsWith("/manifest.webmanifest") ||
    url.hostname.endsWith(".supabase.co") ||
    url.hostname === "images.weserv.nl"
  ) return;

  // Navegações: NetworkFirst (conteúdo SSR sempre atual), fallback pro cache offline
  if (request.mode === "navigate") {
    if (!url.pathname.startsWith("/client")) return;
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match("/client");
        })
    );
    return;
  }

  // Assets estáticos (JS/CSS/imagens/fontes locais): CacheFirst
  const isStatic =
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/assets/") ||
      request.destination === "image" ||
      request.destination === "style" ||
      request.destination === "script" ||
      request.destination === "font");

  if (isStatic) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetched = fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
        return cached || fetched;
      })
    );
    return;
  }
});
