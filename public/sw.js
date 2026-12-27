// Keep game data and streaming radio outside the worker's cache.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          '<!doctype html><html lang="pt-PT"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>INVICTA</title><body style="background:#102634;color:ivory;font:18px system-ui;padding:8vw"><h1>INVICTA</h1><p>Liga-te à Internet para carregar o Porto.</p><a style="color:coral" href="/">Tentar novamente</a></body></html>',
          { headers: { "Content-Type": "text/html; charset=utf-8" } },
        ),
    ),
  );
});
