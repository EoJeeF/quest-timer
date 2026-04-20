self.addEventListener('install', event => {
  event.waitUntil(
    caches.open('quest-cache-v2').then(cache => {
      return cache.addAll([
        './',
        './index.html',
        './app.js',
        './manifest.json',
        './bg1.jpg',
        './bg2.jpg',
        './bg3.jpg',
        './icon.png'
      ]).catch(() => {
        return cache.addAll([
          './',
          './index.html',
          './app.js',
          './manifest.json'
        ]);
      });
    })
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(response => response || fetch(event.request))
  );
});