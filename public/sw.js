// Минимальный service worker. Задача — не сложное офлайн-кэширование
// (данные всё равно живут в Supabase и нужны сеть), а сделать так,
// чтобы браузер/телефон посчитал приложение "устанавливаемым" и показал
// экран установки. Дополнительно кэширует последнюю открытую страницу,
// чтобы при потере связи не было белого экрана.

const CACHE_NAME = "finance-os-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
