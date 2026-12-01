// Service Worker - Gestor de Reservas (Web Push em Segundo Plano - iOS & Android)
const SW_VERSION = "gestor-reservas-push-v2";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Listener para Notificações Push Remotas (acorda o dispositivo mesmo com o app fechado)
self.addEventListener("push", (event) => {
  let payload = {
    title: "Gestor de Reservas",
    body: "Novo alerta de Check-in / Check-out",
    icon: "/icon-192.png",
    badge: "/favicon-32x32.png",
    tag: "gestor-alert",
    url: "/",
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") {
        payload = { ...payload, ...parsed };
      }
    } catch (_err) {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  const options = {
    body: payload.body,
    icon: payload.icon || "/icon-192.png",
    badge: payload.badge || "/favicon-32x32.png",
    tag: payload.tag || "gestor-alert",
    renotify: true,
    data: { url: payload.url || "/" },
  };

  event.waitUntil(
    self.registration.showNotification(payload.title, options)
  );
});

// Re-registra automaticamente caso o navegador/Apple APNs rotacione a assinatura Push
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const res = await fetch("/api/push/config");
        if (!res.ok) return;
        const { publicKey } = await res.json();
        if (!publicKey) return;

        const padding = "=".repeat((4 - (publicKey.length % 4)) % 4);
        const base64 = (publicKey + padding)
          .replace(/-/g, "+")
          .replace(/_/g, "/");
        const rawData = atob(base64);
        const applicationServerKey = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; i++) {
          applicationServerKey[i] = rawData.charCodeAt(i);
        }

        const newSub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });

        await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription: newSub.toJSON() }),
        });
      } catch (_err) {
        // Silencioso: será ressincronizado na próxima abertura do app
      }
    })()
  );
});

// Mensagens locais vindas do app cliente
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SHOW_NOTIFICATION") {
    const { title, options } = event.data;
    event.waitUntil(
      self.registration.showNotification(title, {
        icon: "/icon-192.png",
        badge: "/favicon-32x32.png",
        tag: options?.tag || "gestor-reminder",
        data: options?.data || { url: "/" },
        ...options,
      })
    );
  }
});

// Ao tocar na notificação, abre ou traz o app para frente
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if ("focus" in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
