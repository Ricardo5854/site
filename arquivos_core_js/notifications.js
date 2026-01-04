// ================================
// MODULE V6.0 - NOTIFICATIONS.JS (NOVO)
// Lógica de Firebase (FCM) e Painel de Notificações In-App
// ================================

// (firebaseConfig e messaging são definidos em app.js)

/**
 * Injeta o HTML do painel de notificações no body.
 * Chamado por initializeApp() em app.js
 */
function initNotificationPanel() {
  const panelHtml = `
    <div class="notification-panel" id="notificationPanel">
      <div class="notification-header">
        <h3>Notificações</h3>
        <button class="btn-icon btn-sm" onclick="toggleNotifications()">
          <i class="fas fa-times"></i>
        </button>
      </div>
      <div class="notification-list" id="notificationList">
        </div>
      <div class="notification-footer">
        <button class="btn btn-secondary btn-sm" onclick="clearAllNotifications()">
          Limpar Tudo
        </button>
      </div>
    </div>
  `;
  // Insere o painel no 'app-wrapper' para garantir que esteja dentro do contexto correto
  document.getElementById("app-wrapper").insertAdjacentHTML("beforeend", panelHtml);
}

/**
 * Abre ou fecha o painel de notificações.
 * Substitui a função placeholder que estava em ui.js/app.js
 */
function toggleNotifications() {
  const panel = document.getElementById("notificationPanel");
  if (!panel) return;

  const isOpen = panel.classList.toggle("open");
  if (isOpen) {
    renderNotificationPanel();
    markNotificationsAsRead();
  }
}

/**
 * Adiciona uma nova notificação ao appData e atualiza o badge.
 * Esta é a função que a Rias e outros módulos devem chamar.
 * @param {string} icon - Classe do Font Awesome (ex: "fas fa-star")
 * @param {string} title - O título da notificação
 * @param {string} message - O corpo da notificação
 */
function addInAppNotification(icon, title, message) {
  if (!appData.notifications) {
    appData.notifications = [];
  }

  const newNotification = {
    id: Date.now(),
    icon: icon, 
    title: title,
    message: message,
    date: new Date().toISOString(),
    read: false,
  };

  // Adiciona no início da lista
  appData.notifications.unshift(newNotification);

  // Limita a 50 notificações
  if (appData.notifications.length > 50) {
    appData.notifications.pop();
  }

  updateNotificationBadge();
  saveDataToStorage(); // Salva o estado

  // Se o painel estiver aberto, re-renderiza
  if (document.getElementById("notificationPanel")?.classList.contains("open")) {
    renderNotificationPanel();
  }
}

/**
 * Renderiza o conteúdo do painel de notificações.
 */
function renderNotificationPanel() {
  const list = document.getElementById("notificationList");
  if (!list) return;

  if (!appData.notifications || appData.notifications.length === 0) {
    list.innerHTML =
      '<p class="notification-empty">Nenhuma notificação ainda.</p>';
    return;
  }

  list.innerHTML = appData.notifications
    .map(
      (notif) => `
    <div class="notification-item ${notif.read ? "read" : ""}">
      <div class="notification-icon ${notif.icon.split(' ')[0]}">
        <i class="${notif.icon}"></i>
      </div>
      <div class="notification-content">
        <h4>${notif.title}</h4>
        <p>${notif.message}</p>
        <span class="notification-date">${formatTimeAgo(notif.date)}</span>
      </div>
    </div>
  `
    )
    .join("");
}

/**
 * Atualiza o contador (badge) no ícone do header.
 */
function updateNotificationBadge() {
  const badge = document.getElementById("notifCount");
  if (!badge) return;

  const unreadCount = (appData.notifications || []).filter(
    (n) => !n.read
  ).length;
  
  badge.textContent = unreadCount;
  if (unreadCount > 0) {
    badge.style.display = "block";
  } else {
    badge.style.display = "none";
  }
}

/**
 * Marca todas as notificações como lidas ao abrir o painel.
 */
function markNotificationsAsRead() {
  if (!appData.notifications) return;
  
  let changed = false;
  appData.notifications.forEach((notif) => {
    if (!notif.read) {
      notif.read = true;
      changed = true;
    }
  });

  if (changed) {
    updateNotificationBadge();
    saveDataToStorage();
  }
}

/**
 * Limpa todas as notificações do painel.
 */
function clearAllNotifications() {
  if (confirm("Limpar todas as notificações?")) {
    appData.notifications = [];
    renderNotificationPanel();
    updateNotificationBadge();
    saveDataToStorage();
  }
}

/**
 * Helper para formatar o tempo (ex: "há 5 min").
 */
function formatTimeAgo(dateString) {
  const now = new Date();
  const date = new Date(dateString);
  const seconds = Math.floor((now - date) / 1000);

  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + "a atrás";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + "m atrás";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + "d atrás";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + "h atrás";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + "min atrás";
  return "agora mesmo";
}

// === LÓGICA DE NOTIFICAÇÕES PUSH (FIREBASE) ===
// (Funções extraídas de app.js)

async function initFirebase() {
  console.log("🔥 Init Firebase...");
  try {
    if (!window.firebase)
      await loadScript(
        "https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js"
      );
    if (!window.firebase.messaging)
      await loadScript(
        "https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js"
      );
    if (firebase.apps.length === 0) {
      firebase.initializeApp(firebaseConfig);
      console.log("✅ Firebase OK");
    }
    if ("serviceWorker" in navigator) {
      messaging = firebase.messaging();
      console.log("✅ Messaging OK");
    }
  } catch (error) {
    console.error("Erro Firebase:", error);
  }
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function getFCMToken() {
  if (!messaging) return;
  try {
    const token = await messaging.getToken({
      vapidKey:
        "BC7Ua46yZsu49CzqbHB-r1zL3CBrpckCr37gsLFM0FuXOgufOvLn8iBZFY5o1qp1IZC7NpzaYHZj3h3moJOUFF4",
    });
    if (token) {
      console.log("✅ FCM Token:", token);
      localStorage.setItem("fcmToken", token);
      if (typeof saveFCMTokenToSupabase === "function")
        await saveFCMTokenToSupabase(token);
      setupMessageListener();
      showToast("Notificações Push (Rias) ativadas!", "success");
    }
  } catch (error) {
    console.error("Erro FCM:", error);
    showToast(`Erro ao obter token FCM: ${error.message}`, "error");
  }
}

async function saveFCMTokenToSupabase(token) {
  if (!appData.settings.useSupabase || !window.supabase) return;

  const userId = sessionStorage.getItem("rias_user_id");
  if (!userId) {
    console.error(
      "saveFCMTokenToSupabase: Não foi possível encontrar o user_id no sessionStorage."
    );
    return;
  }

  try {
    const tokenData = {
      user_id: userId,
      token: token,
      device_type: getDeviceType(),
    };

    const { error } = await supabase
      .from("fcm_tokens")
      .upsert(tokenData, { onConflict: "user_id,token", ignoreDuplicates: true });

    if (error) {
      throw new Error(`Erro ao salvar token (UPSERT): ${error.message}`);
    }

    console.log("✅ Token FCM salvo/ignorado no Supabase.");
  } catch (error) {
    console.error("❌ Erro ao salvar token FCM no Supabase:", error.message);
  }
}

function getDeviceType() {
  const ua = navigator.userAgent;
  if (/(tablet|ipad)/i.test(ua)) return "tablet";
  if (/Mobile|Android/i.test(ua)) return "mobile";
  return "desktop";
}

function setupMessageListener() {
  if (!messaging) return;
  messaging.onMessage((payload) => {
    console.log("📬 Mensagem recebida (Foreground):", payload);
    const { title, body } = payload.notification || {};
    const icon = payload.data?.icon || "fas fa-brain"; // Ícone vindo da Rias

    // Adiciona à nossa UI de notificação
    addInAppNotification(icon, title || "Rias Gremory", body || "Nova mensagem");
    
    // Mostra um toast imediato
    showToast(body || "Nova notificação da Rias!", "info");
    
    // Mostra a notificação nativa (se o app estiver em segundo plano, o Service Worker (sw.js) cuida disso)
    if (document.hidden) {
        if (Notification.permission === "granted") {
            new Notification(title || "Security Roadmap Pro", {
                body: body || "Nova mensagem",
                icon: "icon-192.png",
            });
        }
    }
  });
}

function requestNotificationPermission() {
  if (!("Notification" in window)) return;
  if (Notification.permission === "granted") {
    getFCMToken();
    return;
  }
  if (Notification.permission !== "denied") {
    // Pergunta ao usuário
    Notification.requestPermission().then((permission) => {
      if (permission === "granted") {
        new Notification("Security Roadmap Pro", {
          body: "Notificações ativadas!",
          icon: "icon-192.png",
        });
        getFCMToken();
      }
    });
  }
}

// === EXPORTS ===
window.initFirebase = initFirebase;
window.loadScript = loadScript;
window.getFCMToken = getFCMToken;
window.saveFCMTokenToSupabase = saveFCMTokenToSupabase;
window.setupMessageListener = setupMessageListener;
window.requestNotificationPermission = requestNotificationPermission;

window.initNotificationPanel = initNotificationPanel;
window.toggleNotifications = toggleNotifications;
window.addInAppNotification = addInAppNotification;
window.updateNotificationBadge = updateNotificationBadge;
window.clearAllNotifications = clearAllNotifications;
window.formatTimeAgo = formatTimeAgo; // Exporta para uso em outros módulos se necessário

console.log("✅ Módulo Notifications (v6.0 - com Painel In-App) carregado.");