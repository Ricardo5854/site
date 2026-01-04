// ================================
// SECURITY ROADMAP PRO V6.1 - APP.JS
// Core Application Logic
// Correção V6.1: Ajuste na chamada de inicialização do Dashboard (v8.0 compatibility)
// ================================

// === GLOBAL STATE ===
var appData = {
  user: {
    name: "Ricardo",
    totalXP: 0,
    level: 1,
    xpToNext: 100,
    streak: 0,
    maxStreak: 0,
    personality_notes: "",
  },
  progress: {
    totalHours: 0,
    todayHours: 0,
    weekHours: 0,
    totalLabs: 0,
    pythonProgress: 0,
    ejptProgress: 0,
    careerProgress: 0,
    goals: {
      main: {
        title: "Primeira Vaga (Dez 2026)",
        desc: "Conquistar a primeira vaga como Pentester Jr. (PJ, Remoto, R$ 7k-10k)",
      },
      shortTerm: [],
    },
  },
  settings: {
    lang: "pt-BR",
    theme: "dark-elite",
    pomodoroFocus: 25,
    pomodoroShortBreak: 5,
    pomodoroLongBreak: 15,
    sound: true,
    useSupabase: localStorage.getItem("useSupabase") === "true",
  },
  metadata: {
    created: null,
    lastSync: null,
    lastMissionBonus: null,
    claimedAchievements: [],
    langPracticeSpeakCount: 0,
    langPracticeWriteCount: 0,
    mindmapsGenerated: 0,
    riasCommandsUsed: 0,
    riasQuizzesGenerated: 0,
    portfoliosGenerated: 0,
    langScenariosCompleted: 0,
    langPathItemsCompleted: 0,
  },
  labs: [],
  projects: [],
  notes: [],
  flashcards: [],
  errors: [],
  dailyLogs: [],
  schedule: [],
  jobs: [],
  resources: [],
  streakDates: [],
  pomodoros: [],
  achievements: [],
  dailyMissions: [], // Mantido para compatibilidade, mas o v8 usa customMissions
  customMissions: [], // Novo v8
  notifications: [],
};

const firebaseConfig = {
  apiKey: "AIzaSyDMJTYxuOdTeOI3DTibYbhJU-TjzhHG-eQ",
  authDomain: "site-ea400.firebaseapp.com",
  projectId: "site-ea400",
  storageBucket: "site-ea400.firebasestorage.app",
  messagingSenderId: "1024785117519",
  appId: "1:1024785117519:web:783a072f357fbd33ac553a",
};
let messaging = null; 
window.aiFileBuffer = [];
let isAppInitialized = false;

// === INITIALIZATION ===
async function initializeApp() {
  if (isAppInitialized) {
    console.warn("⚠️ App já inicializado. Ignorando chamada duplicada.");
    return;
  }
  isAppInitialized = true;

  console.log("🚀 Inicializando Security Roadmap Pro v6.1 (Corrigido)...");

  try {
    showLoading("Carregando dados...");
    loadDataFromStorage();
    applyTheme(appData.settings.theme);

    if (!appData.metadata.created) {
      appData.metadata.created = new Date().toISOString();
    }

    // === ONLINE/OFFLINE CHECK ===
    let connectionOnline = false;
    if (typeof initSupabase === "function") {
      await initSupabase();
      if (window.supabaseClient) { // Usa a variável corrigida
        const { data: { session } } = await window.supabaseClient.auth.getSession();
        if (session) {
          console.log("✅ Conexão Supabase verificada. Modo Online.");
          connectionOnline = true;
        }
      }
    }

    if (connectionOnline) {
      appData.settings.useSupabase = true;
      localStorage.setItem("useSupabase", "true");
      if (typeof loadAllDataFromSupabase === "function") {
        await loadAllDataFromSupabase();
      }
    } else {
      appData.settings.useSupabase = false;
      localStorage.setItem("useSupabase", "false");
      showToast("Sem conexão com a nuvem. Usando modo offline.", "info");
    }

    // Inicializa Módulos
    if (typeof initFirebase === 'function') await initFirebase();
    if (typeof initNotificationPanel === 'function') initNotificationPanel();

    // Setup UI
    const lastTab = localStorage.getItem("lastTab") || "dashboard";
    document.querySelectorAll(".tab-content").forEach((tab) => tab.classList.remove("active"));
    document.getElementById(lastTab)?.classList.add("active");
    
    setupEventListeners(); 
    
    // Setup IA
    if (typeof initAIFileUpload === "function") initAIFileUpload();
    if (typeof window.initVoiceFeatures === "function") window.initVoiceFeatures();
    if (typeof window.initChatSessions === "function") await window.initChatSessions();
    if (typeof window.initDraggableChat === "function") window.initDraggableChat();
    if (typeof window.setupChatInputFixed === "function") window.setupChatInputFixed();

    requestNotificationPermission();
    if (typeof startAutoSave === 'function') startAutoSave();

    // Calcula Stats
    if (typeof checkAndUpdateStreak === 'function') checkAndUpdateStreak();
    if (typeof calculateTodayAndWeekHours === 'function') calculateTodayAndWeekHours();
    if (typeof updateAllStats === 'function') updateAllStats();
    
    // === CORREÇÃO DASHBOARD ===
    // v8.0 usa updateDashboard, não generateDailyMissions
    if (typeof updateDashboard === "function") {
        console.log("Inicializando Dashboard v8.0...");
        await updateDashboard(); 
    } else if (typeof generateDailyMissions === "function") {
        // Fallback para versões antigas se o arquivo não tiver sido atualizado
        generateDailyMissions(); 
    }
    
    // Carrega Conquistas
    await loadModule('achievements');
    if (typeof checkAchievements === "function") checkAchievements();

    if (typeof updateNotificationBadge === 'function') updateNotificationBadge();

    hideLoading();
    showToast("✨ Bem-vindo de volta! Pronto para estudar?", "success");
    
    // Inicializa conteúdo da aba atual
    if (typeof loadTabContent === 'function') loadTabContent(lastTab);

    runProactiveRiasChecks();

  } catch (error) {
    console.error("❌ Erro CRÍTICO ao inicializar:", error);
    if(typeof hideLoading === 'function') hideLoading();
  }
}

function runProactiveRiasChecks() {
  setTimeout(async () => {
    if (typeof addInAppNotification !== 'function') return; 

    try {
      await loadModule('errors');
      await loadModule('labs');
      await loadModule('schedule');

      const pendingErrors = (appData.errors || []).filter(e => !e.reviewed);
      if (pendingErrors.length > 3) {
          addInAppNotification("fas fa-exclamation-triangle", "Foco 80/20", `Notei que você tem ${pendingErrors.length} erros pendentes.`);
      }

      const today = new Date().toISOString().split('T')[0];
      const todayTasks = (appData.schedule || []).filter(s => s.date === today && s.hour >= new Date().getHours());
      if (todayTasks.length > 0) {
            addInAppNotification("fas fa-calendar-check", "Foco no Cronograma", `Você tem ${todayTasks.length} tarefa(s) agendada(s).`);
      }
    } catch (e) {
      console.error("Erro Rias Proativa:", e);
    }
  }, 3000);
}

async function handleLogout() {
  if (window.supabaseClient) {
    await window.supabaseClient.auth.signOut();
  }
  localStorage.clear();
  sessionStorage.clear();
  window.location.href = "login.html";
}

window.initializeApp = initializeApp;
window.handleLogout = handleLogout;
window.runProactiveRiasChecks = runProactiveRiasChecks;

console.log("✅ App.js (v6.1 - Corrigido) carregado.");