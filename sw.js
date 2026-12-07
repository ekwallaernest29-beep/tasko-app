// Service Worker TASKO : fonctionnement hors ligne (périmètre : /tasko-app/).
// Le numéro de version et la liste des fichiers sont écrits après chaque build par scripts/precache.mjs.
const PREFIX = 'tasko-cache-'
const VERSION = "48ec32cda3"
const CACHE = PREFIX + VERSION
const FILES = JSON.parse("[\"assets/index-DJX93qAz.js\",\"assets/index-eCDGXXSi.css\",\"index.html\",\"logo-192.png\",\"logo-512.png\",\"manifest.webmanifest\",\"mystic-crystal.svg\",\"mystic-dreambook.svg\",\"mystic-oracle.webp\"]")
const SCOPE = self.registration.scope
const SHELL = new URL('index.html', SCOPE).href

// Installation : tous les fichiers de l'application sont mis en cache d'un coup.
// Si un seul échoue, l'installation échoue et l'ancienne version reste en place.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new URL(file, SCOPE).href)))
      .then(() => self.skipWaiting()),
  )
})

// Activation : suppression des anciennes versions du cache TASKO uniquement.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return
  // Ouverture de l'application : toujours la coquille en cache (fonctionne sans connexion).
  if (request.mode === 'navigate') {
    event.respondWith(caches.match(SHELL).then((cached) => cached || fetch(request)))
    return
  }
  // Fichiers : cache d'abord, réseau en secours (et mémorisé).
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        }),
    ),
  )
})
