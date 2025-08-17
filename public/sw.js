// Service Worker for caching and offline functionality

const CACHE_NAME = 'spinnrewards-v1.0.0';
const STATIC_CACHE_URLS = [
  '/',
  '/static/js/bundle.js',
  '/static/css/main.css',
  '/manifest.json'
];

const API_CACHE_URLS = [
  '/api/tasks',
  '/api/analytics/dashboard'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Caching static assets');
        return cache.addAll(STATIC_CACHE_URLS);
      })
      .then(() => {
        self.skipWaiting();
      })
  );
});

// Activate event - cleanup old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        self.clients.claim();
      })
  );
});

// Fetch event - serve from cache with network fallback
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Handle API requests with cache-first for specific endpoints
  if (url.pathname.startsWith('/api/')) {
    if (API_CACHE_URLS.some(path => url.pathname.startsWith(path))) {
      event.respondWith(
        caches.match(request)
          .then((cachedResponse) => {
            if (cachedResponse) {
              // Return cached version and update in background
              fetch(request)
                .then((response) => {
                  if (response.status === 200) {
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME)
                      .then((cache) => {
                        cache.put(request, responseClone);
                      });
                  }
                })
                .catch(() => {
                  // Network failed, cached version is still good
                });
              
              return cachedResponse;
            }
            
            // No cached version, fetch from network
            return fetch(request)
              .then((response) => {
                if (response.status === 200) {
                  const responseClone = response.clone();
                  caches.open(CACHE_NAME)
                    .then((cache) => {
                      cache.put(request, responseClone);
                    });
                }
                return response;
              });
          })
      );
    } else {
      // Other API requests - network first
      event.respondWith(
        fetch(request)
          .catch(() => {
            return new Response(
              JSON.stringify({ error: 'Network unavailable' }),
              {
                status: 503,
                headers: { 'Content-Type': 'application/json' }
              }
            );
          })
      );
    }
  } else {
    // Handle static assets - cache first
    event.respondWith(
      caches.match(request)
        .then((cachedResponse) => {
          return cachedResponse || fetch(request)
            .then((response) => {
              // Cache successful responses
              if (response.status === 200 && request.method === 'GET') {
                const responseClone = response.clone();
                caches.open(CACHE_NAME)
                  .then((cache) => {
                    cache.put(request, responseClone);
                  });
              }
              return response;
            })
            .catch(() => {
              // Return offline page for navigation requests
              if (request.mode === 'navigate') {
                return caches.match('/');
              }
              return new Response('Offline', { status: 503 });
            });
        })
    );
  }
});

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') {
    event.waitUntil(
      // Handle queued actions when back online
      processOfflineActions()
    );
  }
});

// Push notifications
self.addEventListener('push', (event) => {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body,
      icon: '/icon-192x192.png',
      badge: '/icon-72x72.png',
      actions: [
        {
          action: 'open',
          title: 'Open App'
        },
        {
          action: 'close',
          title: 'Close'
        }
      ]
    };

    event.waitUntil(
      self.registration.showNotification(data.title, options)
    );
  }
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'open') {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

async function processOfflineActions() {
  // Process any queued actions from IndexedDB
  try {
    // This would integrate with your offline storage strategy
    console.log('Processing offline actions');
  } catch (error) {
    console.error('Error processing offline actions:', error);
  }
}