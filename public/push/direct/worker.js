self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));

self.addEventListener('push', event => {
  let message = {};
  try {
    message = event.data?.json() || {};
  } catch {
    // Une notification visible est toujours affichée pour un push reçu.
  }
  event.waitUntil(self.registration.showNotification(message.titre || 'La Chatte FC', {
    body: message.texte || 'Une notification du club est disponible.',
    icon: '/icon-192.png',
    tag: 'lachattefc-pilote-direct',
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const profil = new URL('/?onglet=vestiaire', self.location.origin).href;
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existante = fenetres.find(fenetre => new URL(fenetre.url).origin === self.location.origin);
    if (existante) {
      try {
        const ouverte = await existante.navigate(profil);
        if (ouverte) return ouverte.focus();
      } catch {
        // Certains navigateurs exigent une nouvelle fenêtre lors du clic.
      }
    }
    return self.clients.openWindow(profil);
  })());
});
