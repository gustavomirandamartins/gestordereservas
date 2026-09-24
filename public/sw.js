// Service Worker - Gestor de Reservas
const CACHE_NAME = 'gestor-reservas-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Listener para eventos de Notificação Push Remota
self.addEventListener('push', (event) => {
  let data = {
    title: 'Gestor de Reservas',
    body: 'Alerta de Check-in / Check-out',
    icon: '/icon-192.png',
    badge: '/favicon-32x32.png',
    tag: 'gestor-alert',
    url: '/'
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch (err) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || '/icon-192.png',
    badge: data.badge || '/favicon-32x32.png',
    tag: data.tag || 'gestor-alert',
    data: { url: data.url || '/' },
    vibrate: [200, 100, 200],
    requireInteraction: true
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Listener para mensagens vindas do App cliente (ex: agendamentos e notificações locais disparadas via SW)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const { title, options } = event.data;
    event.waitUntil(
      self.registration.showNotification(title, {
        icon: '/icon-192.png',
        badge: '/favicon-32x32.png',
        vibrate: [200, 100, 200],
        tag: options?.tag || 'gestor-reminder',
        data: options?.data || { url: '/' },
        ...options
      })
    );
  }
});

// Ao clicar na notificação, abre ou foca no app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
