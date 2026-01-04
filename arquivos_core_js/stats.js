// ================================
// MODULE V6.0 - STATS.JS (NOVO)
// Funções de gerenciamento de estatísticas (Extraído de app.js)
// ATUALIZADO: Coleta de dados para Heatmap
// ================================

// === STATS CALCULATION ===

/**
 * Calcula o nível do usuário com base no XP total.
 */
function calculateUserLevel() {
  // ✅ CORREÇÃO: Fallback para garantir que userStats não seja undefined
  const userStats = appData.user || {};
  const totalXP = userStats.totalXP || 0;

  const xp = totalXP;
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
  const prevLevelXP = Math.pow(level - 1, 2) * 100;
  const nextLevelXP = Math.pow(level, 2) * 100;

  appData.user.level = level;
  appData.user.xp = xp - prevLevelXP;
  appData.user.xpToNext = nextLevelXP - prevLevelXP;

  return level;
}

/**
 * Adiciona XP ao usuário e verifica level up.
 */
function addXP(amount, reason) {
  if (amount <= 0) return;

  const oldLevel = appData.user.level;
  appData.user.totalXP = (appData.user.totalXP || 0) + amount;
  calculateUserLevel();

  showXPGain(amount, reason);

  if (appData.user.level > oldLevel) {
    showToast(
      `🎉 LEVEL UP! Agora você é Level ${appData.user.level}!`,
      "success"
    );
    // Adiciona notificação in-app (se a função existir)
    if (typeof addInAppNotification === "function") {
      addInAppNotification(
        "fas fa-arrow-up",
        "Level Up!",
        `Você alcançou o Nível ${appData.user.level}!`
      );
    }
  }

  updateAllStats();
  saveDataToStorage(); // Função de storage.js
}

/**
 * Helper para mostrar o toast de ganho de XP.
 */
function showXPGain(amount, reason) {
  showToast(`+${amount} XP: ${reason}`, "success"); // Função de ui.js
}

// === STREAK MANAGEMENT ===

/**
 * Verifica se o streak foi quebrado ou mantido.
 */
function checkAndUpdateStreak() {
  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];

  if (!appData.streakDates || appData.streakDates.length === 0) {
    appData.user.streak = 0;
    return;
  }

  appData.streakDates.sort();
  const lastDate = appData.streakDates[appData.streakDates.length - 1];

  if (lastDate === today) {
    return; // Streak já atualizado para hoje
  }

  if (lastDate === yesterday) {
    return; // Streak mantido, esperando marcação de hoje
  }

  // Se a última data marcada for antes de ontem
  if (lastDate < yesterday) {
    if (appData.user.streak > 0) {
      const brokenStreak = appData.user.streak;
      appData.user.streak = 0;
      showToast(
        `⚠️ Seu streak de ${brokenStreak} dias foi quebrado! Comece de novo hoje.`,
        "error"
      );
      if (typeof addInAppNotification === "function") {
        addInAppNotification(
          "fas fa-heart-broken",
          "Streak Quebrado",
          `Seu streak de ${brokenStreak} dias foi perdido. Marque hoje como completo para iniciar um novo!`
        );
      }
      saveDataToStorage();
      updateAllStats();
    }
  }
}

/**
 * Marca o dia atual como completo, atualiza streak e dá XP.
 */
async function markDayComplete() {
  const today = new Date().toISOString().split("T")[0];

  if (!appData.streakDates.includes(today)) {
    appData.streakDates.push(today);
    appData.streakDates.sort();

    const yesterday = new Date(Date.now() - 86400000)
      .toISOString()
      .split("T")[0];
    if (appData.streakDates.includes(yesterday)) {
      appData.user.streak++;
    } else {
      appData.user.streak = 1;
    }

    if (appData.user.streak > appData.user.maxStreak) {
      appData.user.maxStreak = appData.user.streak;
    }

    addXP(50, "Dia completo");
    showToast(`🔥 Dia marcado! Streak: ${appData.user.streak} dias`, "success");

    updateAllStats();
    if (typeof renderStreakCalendar === "function") renderStreakCalendar(); // de dashboard.js
    if (typeof checkAchievements === "function") checkAchievements(); // de achievements.js
    if (typeof renderDailyMissions === "function") renderDailyMissions(); // de dashboard.js

    if (appData.settings.useSupabase && window.supabase) {
      // (Ainda precisa da função específica do Supabase para salvar a data)
      // await markStreakDateInSupabase(today);
    }

    await saveDataToStorage();
  } else {
    showToast("✅ Hoje já está marcado!", "info");
  }
}

// === STATS UPDATE (UI) ===

/**
 * Atualiza todos os elementos visuais de estatísticas no app.
 */
function updateAllStats() {
  // ✅ CORREÇÃO: Garante que os objetos base existam antes de serem usados
  appData.user = appData.user || {};
  appData.progress = appData.progress || {};
  // ✅ CORREÇÃO: Garante que a meta principal exista ao atualizar
  appData.progress.goals = appData.progress.goals || {};
  appData.progress.goals.main = appData.progress.goals.main || {
    title: "Primeira Vaga (Dez 2026)",
    desc: "Conquistar a primeira vaga como Pentester Jr. (PJ, Remoto, R$ 7k-10k)",
  };

  calculateUserLevel();

  // Header
  const headerStreak = document.getElementById("headerStreak");
  const headerLabs = document.getElementById("headerLabs");
  const headerHours = document.getElementById("headerHours");
  const headerLevel = document.getElementById("headerLevel");
  if (headerStreak) headerStreak.textContent = appData.user.streak || 0;
  if (headerLabs)
    headerLabs.textContent = appData.progress.totalLabs || 0;
  if (headerHours)
    headerHours.textContent = Math.round(appData.progress.totalHours || 0);
  if (headerLevel) headerLevel.textContent = appData.user.level || 1;

  // Quick Stats Bar
  const todayHoursEl = document.getElementById("todayHours");
  const weekHoursEl = document.getElementById("weekHours");
  const currentXPEl = document.getElementById("currentXP");
  if (todayHoursEl)
    todayHoursEl.textContent = `${(appData.progress.todayHours || 0).toFixed(
      1
    )}h`;
  if (weekHoursEl)
    weekHoursEl.textContent = `${(appData.progress.weekHours || 0).toFixed(
      1
    )}h/20h`;
  if (currentXPEl)
    currentXPEl.textContent = `${appData.user.xp || 0}/${
      appData.user.xpToNext || 100
    }`;

  // Dashboard Stats
  const dashStreak = document.getElementById("dashStreak");
  const dashLabs = document.getElementById("dashLabs");
  const dashHours = document.getElementById("dashHours");
  const dashXP = document.getElementById("dashXP");
  if (dashStreak) dashStreak.textContent = appData.user.streak || 0;
  if (dashLabs) dashLabs.textContent = appData.progress.totalLabs || 0;
  if (dashHours)
    dashHours.textContent = `${Math.round(appData.progress.totalHours || 0)}h`;
  if (dashXP) dashXP.textContent = appData.user.totalXP || 0;

  updateProgressBars();

  const personalityInput = document.getElementById("settingAIPersonality");
  if (personalityInput) {
    if (!appData.user) appData.user = {};
    personalityInput.value = appData.user.personality_notes || "";
  }
}

/**
 * Atualiza as barras de progresso.
 */
function updateProgressBars() {
  // Python (ex: 60 aulas)
  const pythonTotal = 60;
  const pythonPercent = Math.min(
    100,
    Math.round(((appData.progress.pythonProgress || 0) / pythonTotal) * 100)
  );
  updateProgressBar("pythonBar", "pythonPercent", pythonPercent);

  // Labs (ex: meta de 150)
  const labsTotal = 150;
  const labsPercent = Math.min(
    100,
    Math.round(((appData.progress.totalLabs || 0) / labsTotal) * 100)
  );
  updateProgressBar("labsBar", "labsPercent", labsPercent);

  // eJPT Prep (percentual direto)
  updateProgressBar("ejptBar", "ejptPercent", appData.progress.ejptProgress || 0);

  // Carreira (baseado no tempo, 15 meses = 100%)
  const monthsElapsed = calculateMonthsSinceStart();
  const careerTotalMonths = 15;
  const careerPercent = Math.min(
    100,
    Math.round((monthsElapsed / careerTotalMonths) * 100)
  );
  appData.progress.careerProgress = careerPercent;
  updateProgressBar("careerBar", "careerPercent", careerPercent);
  updateProgressBar("careerGoalBar", null, careerPercent); // Barra da aba "Metas"
}

/**
 * Helper para atualizar uma barra de progresso individual.
 */
function updateProgressBar(barId, percentId, percent) {
  const bar = document.getElementById(barId);
  const percentEl = document.getElementById(percentId);
  const safePercent = Math.max(0, Math.min(100, percent || 0));

  if (bar) {
    bar.style.width = `${safePercent}%`;
    if (barId === "careerGoalBar") {
      bar.textContent = `${safePercent}%`;
    }
  }
  if (percentEl) {
    percentEl.textContent = `${safePercent}%`;
  }
}

/**
 * Calcula o número de meses desde a criação da conta.
 */
function calculateMonthsSinceStart() {
  const startDate = appData.metadata.created
    ? new Date(appData.metadata.created)
    : new Date();
  const today = new Date();
  let months = (today.getFullYear() - startDate.getFullYear()) * 12;
  months -= startDate.getMonth();
  months += today.getMonth();
  return months <= 0 ? 0 : months;
}

// === STUDY LOGGING ===

/**
 * Adiciona um novo log de estudo.
 * ✅ ATUALIZADO: Salva a hora (0-23) para o Heatmap.
 */
async function addStudyLog(activity, duration) {
  const log = {
    id: Date.now(),
    activity: activity,
    duration: duration, // Duração em minutos
    date: new Date().toISOString(),
    // ✅ Feature (Heatmap): Salva a hora
    hour: new Date().getHours() // Salva a hora (0-23)
  };

  if (!appData.dailyLogs) appData.dailyLogs = [];
  appData.dailyLogs.push(log);

  const hours = duration / 60;
  appData.progress.totalHours = (appData.progress.totalHours || 0) + hours;

  calculateTodayAndWeekHours();

  addXP(Math.round(duration / 2), "Estudo registrado");

  updateAllStats();
  if (typeof renderDailyMissions === "function") renderDailyMissions(); // de dashboard.js

  if (typeof renderStreakCalendar === "function") {
    renderStreakCalendar(); // de dashboard.js
  }
  
  // ✅ Feature (Heatmap): Atualiza o heatmap se a aba estiver ativa
  if (typeof window.renderActivityHeatmap === "function" && localStorage.getItem("lastTab") === "analytics") {
      window.renderActivityHeatmap();
  }

  if (appData.settings.useSupabase && window.supabase) {
    // A função saveDailyLogToSupabase será definida em supabase-config.js
    if (typeof saveDailyLogToSupabase === "function")
      await saveDailyLogToSupabase(log);
  }

  await saveDataToStorage();
  showToast(`✅ ${duration}min de ${activity} registrados!`, "success");
}

/**
 * (Re)Calcula o total de horas de hoje e da semana.
 */
function calculateTodayAndWeekHours() {
  const today = new Date().toISOString().split("T")[0];
  const weekStart = getWeekStartDate(new Date());

  let todayMinutes = 0;
  let weekMinutes = 0;

  (appData.dailyLogs || []).forEach((log) => {
    if (!log.date) return;
    const logDate = new Date(log.date);
    const logDateStr = logDate.toISOString().split("T")[0];
    const duration = log.duration || 0;

    if (logDateStr === today) {
      todayMinutes += duration;
    }
    if (logDate >= weekStart) {
      weekMinutes += duration;
    }
  });

  appData.progress.todayHours = todayMinutes / 60;
  appData.progress.weekHours = weekMinutes / 60;
}

/**
 * Helper para obter o início da semana (Segunda-feira).
 */
function getWeekStartDate(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Ajusta para segunda-feira
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// === EXPORTS ===
window.calculateUserLevel = calculateUserLevel;
window.addXP = addXP;
window.showXPGain = showXPGain;
window.checkAndUpdateStreak = checkAndUpdateStreak;
window.markDayComplete = markDayComplete;
window.updateAllStats = updateAllStats;
window.updateProgressBars = updateProgressBars;
window.updateProgressBar = updateProgressBar;
window.calculateMonthsSinceStart = calculateMonthsSinceStart;
window.addStudyLog = addStudyLog;
window.calculateTodayAndWeekHours = calculateTodayAndWeekHours;
window.getWeekStartDate = getWeekStartDate;

console.log("✅ Módulo Stats (v6.0 - com Heatmap Data) carregado.");