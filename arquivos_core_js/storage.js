// ================================
// MODULE V6.0 - STORAGE.JS (NOVO)
// Funções de gerenciamento de dados (LocalStorage)
// (Extraído de app.js e settings.js)
// ================================

// === Funções extraídas de app.js ===

function loadDataFromStorage() {
  try {
    const saved = localStorage.getItem("securityRoadmapData_v3");
    if (saved) {
      const parsed = JSON.parse(saved);
      // Usa deepMerge para preservar a estrutura padrão
      appData = deepMerge(appData, parsed);

      // Garante que arrays e objetos críticos existem após o merge para evitar erros
      appData.labs = appData.labs || [];
      appData.projects = appData.projects || [];
      appData.notes = appData.notes || [];
      appData.flashcards = appData.flashcards || [];
      appData.errors = appData.errors || [];
      appData.dailyLogs = appData.dailyLogs || [];
      appData.schedule = appData.schedule || [];
      appData.jobs = appData.jobs || [];
      appData.resources = appData.resources || [];
      appData.streakDates = appData.streakDates || [];
      appData.achievements = appData.achievements || [];
      appData.pomodoros = appData.pomodoros || [];
      appData.metadata.claimedAchievements =
        appData.metadata.claimedAchievements || [];
      // Garante que a estrutura de metas exista
      appData.progress.goals = appData.progress.goals || {};
      appData.progress.goals.shortTerm = appData.progress.goals.shortTerm || [];
      // ✅ CORREÇÃO: Garante que a meta principal exista ao carregar
      appData.progress.goals.main = appData.progress.goals.main || {
        title: "Primeira Vaga (Dez 2026)",
        desc: "Conquistar a primeira vaga como Pentester Jr. (PJ, Remoto, R$ 7k-10k)",
      };

      console.log("📦 Dados locais carregados:", appData);
    } else {
      console.log("📝 Nenhum dado local encontrado. Iniciando do zero.");
    }
  } catch (error) {
    console.error("❌ Erro ao carregar dados locais:", error);
    localStorage.removeItem("securityRoadmapData_v3");
    // showToast é definido em ui.js, que pode não estar pronto ainda no primeiro load
    // Por isso, é melhor logar ou usar alert aqui.
    // showToast("Erro ao ler dados locais. Resetando para padrão.", "error");
    console.error("Erro ao ler dados locais. Resetando para padrão.");
  }
}

async function saveDataToStorage() {
  try {
    appData.metadata.lastSync = new Date().toISOString();
    localStorage.setItem("securityRoadmapData_v3", JSON.stringify(appData));
    console.log("💾 Dados locais salvos");

    if (appData.settings.useSupabase && window.supabase) {
      if (typeof updateUserStatsInSupabase === "function") {
        await updateUserStatsInSupabase(appData.user, appData.progress);
        console.log("☁️ Stats sincronizadas com Supabase");
      }
    }
  } catch (error) {
    console.error("❌ Erro ao salvar dados:", error);
    if(typeof showToast === 'function') showToast("Erro ao salvar dados!", "error");
  }
}

function deepMerge(target, source) {
  target = target || {};
  for (const key in source) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      const sourceValue = source[key];
      const targetValue = target[key];

      if (
        sourceValue &&
        typeof sourceValue === "object" &&
        !Array.isArray(sourceValue) &&
        targetValue &&
        typeof targetValue === "object" &&
        !Array.isArray(targetValue)
      ) {
        target[key] = deepMerge(targetValue, sourceValue);
      } else {
        if (sourceValue !== undefined) {
          target[key] = sourceValue;
        }
      }
    }
  }
  return target;
}

function startAutoSave() {
  setInterval(() => {
    saveDataToStorage();
  }, 30000); // Salva a cada 30s

  window.addEventListener("beforeunload", saveDataToStorage);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      saveDataToStorage();
    }
  });
}

// === Funções extraídas de settings.js ===

function exportData() {
  try {
    const dataStr = JSON.stringify(appData, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `security_roadmap_backup_${
      new Date().toISOString().split("T")[0]
    }.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Dados exportados com sucesso!", "success");
  } catch (error) {
    console.error("Erro ao exportar dados:", error);
    showToast("Falha ao exportar dados.", "error");
  }
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const importedData = JSON.parse(e.target.result);
      if (
        !importedData ||
        typeof importedData !== "object" ||
        !importedData.metadata ||
        !importedData.user
      ) {
        throw new Error(
          "Arquivo JSON inválido ou não corresponde à estrutura esperada."
        );
      }

      if (
        confirm(
          "⚠️ ATENÇÃO: Isso substituirá TODOS os seus dados atuais pelos dados do arquivo. Deseja continuar?"
        )
      ) {
        appData = deepMerge(appData, importedData);
        // Chama funções globais (que estarão em stats.js e ui.js)
        if (typeof calculateUserLevel === "function") calculateUserLevel();
        if (typeof checkAndUpdateStreak === "function") checkAndUpdateStreak();
        if (typeof calculateTodayAndWeekHours === "function")
          calculateTodayAndWeekHours();
        if (typeof updateAllStats === "function") updateAllStats();
        if (typeof loadTabContent === "function") {
          const currentTab = localStorage.getItem("lastTab") || "dashboard";
          loadTabContent(currentTab);
        }

        saveDataToStorage();
        showToast(
          "Dados importados com sucesso! A página pode precisar ser recarregada.",
          "success"
        );
      }
    } catch (error) {
      console.error("Erro ao importar dados:", error);
      showToast(`Falha ao importar dados: ${error.message}`, "error");
    } finally {
      event.target.value = null;
    }
  };
  reader.readAsText(file);
}

function resetAllData() {
  if (
    confirm(
      "⚠️ ATENÇÃO MÁXIMA: Isso apagará TODOS os seus dados salvos localmente (progresso, labs, notas, etc.) e resetará o aplicativo para o estado inicial. Esta ação NÃO PODE ser desfeita. Deseja continuar?"
    )
  ) {
    if (
      confirm(
        "ÚTIMA CONFIRMAÇÃO: Tem certeza ABSOLUTA que deseja resetar TUDO?"
      )
    ) {
      localStorage.clear();
      showToast(
        "Todos os dados locais foram resetados. Recarregando...",
        "warning"
      );
      setTimeout(() => location.reload(), 1500);
    }
  }
}

// === EXPORTS ===
window.loadDataFromStorage = loadDataFromStorage;
window.saveDataToStorage = saveDataToStorage;
window.deepMerge = deepMerge;
window.startAutoSave = startAutoSave;
window.exportData = exportData;
window.importData = importData;
window.resetAllData = resetAllData;

console.log("✅ Módulo Storage (v6.0) carregado.");