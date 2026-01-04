// ================================
// MODULE V5.3.4 - POMODORO.JS
// Lógica da aba Pomodoro (CORREÇÃO FORMULÁRIO - Nenhuma necessária)
// ================================

// === POMODORO LOGIC ===
let pomodoroTimer = null;
let pomodoroSecondsRemaining = (appData.settings.pomodoroFocus || 25) * 60;
let pomodoroCurrentState = "focus";
let pomodoroRunning = false;
let pomodoroCycle = 0;

function startPomodoro() {
  if (pomodoroRunning) return;

  pomodoroRunning = true;
  const startBtn = document.getElementById("startBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  if (startBtn) startBtn.disabled = true;
  if (pauseBtn) pauseBtn.disabled = false;

  if (pomodoroSecondsRemaining <= 0) {
    resetPomodoro(); // Reseta se o tempo tiver acabado
  }

  updatePomodoroDisplay();

  pomodoroTimer = setInterval(() => {
    if (pomodoroSecondsRemaining <= 0) {
      handlePomodoroCompletion();
    } else {
      pomodoroSecondsRemaining--;
      updatePomodoroDisplay();
    }
  }, 1000);
  showToast(`Pomodoro iniciado (${pomodoroCurrentState})! Foco total!`, "info");
}

function pausePomodoro() {
  if (!pomodoroRunning) return;

  pomodoroRunning = false;
  clearInterval(pomodoroTimer);

  const startBtn = document.getElementById("startBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  if (startBtn) startBtn.disabled = false;
  if (pauseBtn) pauseBtn.disabled = true;
  showToast("Pomodoro pausado.", "info");
}

function resetPomodoro() {
  pausePomodoro();
  pomodoroCurrentState = "focus";
  pomodoroSecondsRemaining = (appData.settings.pomodoroFocus || 25) * 60;
  updatePomodoroDisplay();
  showToast("Pomodoro resetado.", "info");
}

function updatePomodoroDisplay() {
  const minutes = Math.floor(pomodoroSecondsRemaining / 60);
  const seconds = pomodoroSecondsRemaining % 60;
  const display = document.getElementById("timerDisplay");
  const label = document.getElementById("timerLabel");

  if (display) {
    display.textContent = `${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}`;
  }
  if (label) {
    switch (pomodoroCurrentState) {
      case "focus":
        label.textContent = "Foco";
        break;
      case "shortBreak":
        label.textContent = "Pausa Curta";
        break;
      case "longBreak":
        label.textContent = "Pausa Longa";
        break;
    }
  }

  let totalSecondsInState;
  switch (pomodoroCurrentState) {
    case "focus":
      totalSecondsInState = (appData.settings.pomodoroFocus || 25) * 60;
      break;
    case "shortBreak":
      totalSecondsInState = (appData.settings.pomodoroShortBreak || 5) * 60;
      break;
    case "longBreak":
      totalSecondsInState = (appData.settings.pomodoroLongBreak || 15) * 60;
      break;
    default:
      totalSecondsInState = (appData.settings.pomodoroFocus || 25) * 60;
  }
  
  // Garante que totalSecondsInState não seja zero para evitar divisão por zero
  if (totalSecondsInState === 0) totalSecondsInState = (appData.settings.pomodoroFocus || 25) * 60;

  const progressPercent =
    totalSecondsInState > 0
      ? (totalSecondsInState - pomodoroSecondsRemaining) / totalSecondsInState
      : 0;
  const circumference = 565; // (2 * Math.PI * 90)
  const progressOffset = circumference - progressPercent * circumference;

  const progressCircle = document.getElementById("timerProgress");
  if (progressCircle) {
    progressCircle.style.strokeDashoffset = progressOffset;
    if (pomodoroCurrentState === "focus") {
      progressCircle.style.stroke = "var(--accent-cyber)";
    } else {
      progressCircle.style.stroke = "var(--accent-blue)";
    }
  }
}

function handlePomodoroCompletion() {
  clearInterval(pomodoroTimer);
  pomodoroRunning = false;

  playSoundNotification();

  if (pomodoroCurrentState === "focus") {
    pomodoroCycle++;
    const completedPomodoro = {
      date: new Date().toISOString(),
      duration: appData.settings.pomodoroFocus || 25,
      completed: true,
    };
    if (!appData.pomodoros) appData.pomodoros = [];
    appData.pomodoros.push(completedPomodoro);

    addXP(25, "Pomodoro de foco completo");
    showToast("🎉 Pomodoro completo! Hora da pausa!", "success");
    showPomodoroNotification("🎉 Pomodoro completo! Hora da pausa!");

    if (pomodoroCycle % 4 === 0) {
      pomodoroCurrentState = "longBreak";
      pomodoroSecondsRemaining =
        (appData.settings.pomodoroLongBreak || 15) * 60;
    } else {
      pomodoroCurrentState = "shortBreak";
      pomodoroSecondsRemaining =
        (appData.settings.pomodoroShortBreak || 5) * 60;
    }

    if (appData.settings.useSupabase && window.supabase) {
      // Assumindo que savePomodoroToSupabase será definido em supabase-config.js ou app.js
      if(typeof savePomodoroToSupabase === 'function') {
        savePomodoroToSupabase(completedPomodoro);
      }
    }

    if(typeof checkAchievements === 'function') checkAchievements();
  } else {
    pomodoroCurrentState = "focus";
    pomodoroSecondsRemaining = (appData.settings.pomodoroFocus || 25) * 60;
    showToast("Pausa terminada! De volta ao foco!", "info");
    showPomodoroNotification("Pausa terminada! De volta ao foco!");
  }

  renderPomodoroHistory();
  if(typeof updateAllStats === 'function') updateAllStats();
  if(typeof renderDailyMissions === 'function') renderDailyMissions();
  saveDataToStorage();
  
  const startBtn = document.getElementById("startBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  if (startBtn) startBtn.disabled = false;
  if (pauseBtn) pauseBtn.disabled = true;
  updatePomodoroDisplay();

}

function renderPomodoroHistory() {
  const historyContainer = document.getElementById("pomodoroHistory");
  if (!historyContainer) return;

  const today = new Date().toISOString().split("T")[0];
  const todayPomodoros = (appData.pomodoros || []).filter(
    (p) => p.date && p.date.startsWith(today) && p.completed
  );

  const pomodorosTodayEl = document.getElementById("pomodorosToday");
  const pomodorosTotalEl = document.getElementById("pomodorosTotal");

  if (pomodorosTodayEl) pomodorosTodayEl.textContent = todayPomodoros.length;
  if (pomodorosTotalEl)
    pomodorosTotalEl.textContent = (appData.pomodoros || []).filter(
      (p) => p.completed
    ).length;

  if (todayPomodoros.length === 0) {
    historyContainer.innerHTML =
      '<p class="text-muted">Nenhum pomodoro hoje ainda.</p>';
    return;
  }

  historyContainer.innerHTML = todayPomodoros
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .map((p) => {
      const time = new Date(p.date).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      });
      return `<div class="history-item"><span class="time">${time}</span> - Foco (${p.duration} min)</div>`;
    })
    .join("");
}

function updatePomodoroSettings() {
  const focusTime = parseInt(document.getElementById("focusTime")?.value) || 25;
  const shortBreak =
    parseInt(document.getElementById("shortBreak")?.value) || 5;
  const longBreak = parseInt(document.getElementById("longBreak")?.value) || 15;
  const sound = document.getElementById("pomodoroSound")?.value || "bell";
  
  appData.settings.pomodoroFocus = focusTime;
  appData.settings.pomodoroShortBreak = shortBreak;
  appData.settings.pomodoroLongBreak = longBreak;
  appData.settings.sound = sound !== "none";

  if (!pomodoroRunning) {
    if (pomodoroCurrentState === "focus") {
      pomodoroSecondsRemaining = focusTime * 60;
    } else if (pomodoroCurrentState === "shortBreak") {
      pomodoroSecondsRemaining = shortBreak * 60;
    } else {
      pomodoroSecondsRemaining = longBreak * 60;
    }
    updatePomodoroDisplay();
  }

  saveDataToStorage();
  showToast("Configurações do Pomodoro salvas.", "info");
}

function playSoundNotification() {
  if (appData.settings.sound) {
    try {
      const audioContext = new (window.AudioContext ||
        window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
      gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);

      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (e) {
      console.warn("Não foi possível tocar o som de notificação:", e);
    }
  }
}

function showPomodoroNotification(message) {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }
  new Notification("Security Roadmap Pro", {
    body: message,
    icon: "icon-192.png",
    tag: "pomodoro-alert",
  });
}

// === EXPORTS ===
window.startPomodoro = startPomodoro;
window.pausePomodoro = pausePomodoro;
window.resetPomodoro = resetPomodoro;
window.renderPomodoroHistory = renderPomodoroHistory;
window.updatePomodoroSettings = updatePomodoroSettings;
window.updatePomodoroDisplay = updatePomodoroDisplay;
window.showPomodoroNotification = showPomodoroNotification;

console.log("✅ Módulo Pomodoro (v5.3.4 - Correção Forms) carregado.");