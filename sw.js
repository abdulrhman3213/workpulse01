const CACHE_NAME = 'pulsework-v2';
const ASSETS = [
  './index.html',
  './manifest.json',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.map(k => k !== CACHE_NAME && caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then(res => res || fetch(e.request)));
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'START_BACKGROUND_TIMER') {
    const { durationMs, category, subtopic } = e.data.payload;
    setTimeout(() => {
      self.registration.showNotification('Focus Block Completed! 🎯', {
        body: `Session for ${category} ${subtopic ? '(' + subtopic + ')' : ''} has ended and was logged automatically.`,
        icon: 'https://cdn-icons-png.flaticon.com/512/3652/3652191.png',
        vibrate: [200, 100, 200, 100, 200],
        requireInteraction: true,
        data: { category, durationMs, subtopic }
      });

      self.clients.matchAll().then(clients => {
        clients.forEach(client => {
          client.postMessage({
            type: 'TIMER_FINISHED_BACKGROUND',
            payload: { category, durationMs, subtopic }
          });
        });
      });
    }, durationMs);
  }
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(clients => {
      for (let client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('./index.html');
    })
  );
});