// ===================================
// FIREBASE CLOUD MESSAGING - SERVICE WORKER
// Este arquivo DEVE estar no diretório raiz e se chamar firebase-messaging-sw.js
// CORREÇÃO: Alterado ícone de fallback para Imagens/Rias.jpg
// ===================================

// Importa os scripts do Firebase necessários
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

// Configuração do Firebase (Deve ser idêntica à do app.js)
const firebaseConfig = {
  apiKey: "AIzaSyDMJTYxuOdTeOI3DTibYbhJU-TjzhHG-eQ",
  authDomain: "site-ea400.firebaseapp.com",
  projectId: "site-ea400",
  storageBucket: "site-ea400.firebasestorage.app",
  messagingSenderId: "1024785117519",
  appId: "1:1024785117519:web:783a072f357fbd33ac553a"
};

// Inicializa o Firebase e o Messaging
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const messaging = firebase.messaging();

// === LIFECYCLE EVENTS ===

self.addEventListener('install', (e) => {
  console.log('SW FCM: install');
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  console.log('SW FCM: activate');
  e.waitUntil(self.clients.claim());
});

// === BACKGROUND MESSAGE HANDLER ===

messaging.onBackgroundMessage((payload) => {
  console.log('📬 Background message received:', payload);
  
  // Utiliza os dados da notificação ou fornece valores padrão
  const notificationTitle = payload.notification?.title || 'Security Roadmap Pro';
  // ✅ CORREÇÃO: Aponta para um ícone que existe
  const notificationOptions = {
    body: payload.notification?.body || 'Nova notificação do IA Mentor',
    icon: payload.notification?.icon || 'Imagens/Rias.jpg',
    badge: 'Imagens/Rias.jpg',
    tag: 'ai-notif',
    data: payload.data || {},
    // Exibe um botão para interagir
    actions: [
      { action: 'open', title: 'Abrir Aplicativo' },
      { action: 'close', title: 'Fechar' }
    ]
  };
  
  // Mostra a notificação nativa
  self.registration.showNotification(notificationTitle, notificationOptions);
});

// === NOTIFICATION CLICK HANDLER ===

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  
  // Se a ação for 'open' ou se não houver ação definida, abre a janela principal
  if (e.action === 'open' || !e.action) {
    e.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true })
        .then((list) => {
          for (let client of list) {
            // Tenta focar em uma janela existente
            if (client.url.includes(self.location.origin) && 'focus' in client) {
              return client.focus();
            }
          }
          // Se nenhuma janela estiver aberta, abre uma nova
          if (clients.openWindow) return clients.openWindow('/');
        })
    );
  }
});

console.log('✅ SW FCM Configuração carregada.');