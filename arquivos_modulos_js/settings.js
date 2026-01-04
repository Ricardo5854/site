// ================================
// MODULE V5.3.4 - SETTINGS.JS
// Lógica da aba Configurações (Nenhuma correção de form necessária)
// ================================

function renderSettingsPanel() {
  console.log("⚙️ Renderizando Configurações...");
  const nameInput = document.getElementById("settingName");
  const useSupabaseCheckbox = document.getElementById("settingUseSupabase");
  const migrateButton = document.getElementById("migrateButton");

  if (nameInput) nameInput.value = appData.user.name;
  if (useSupabaseCheckbox) {
    useSupabaseCheckbox.checked = appData.settings.useSupabase;
  }
  if (migrateButton) {
    migrateButton.disabled = !(appData.settings.useSupabase && window.supabase);
  }
}

function updateSettings() {
  const nameInput = document.getElementById("settingName");
  if (nameInput) appData.user.name = nameInput.value.trim() || "Estudante";

  saveDataToStorage();
  showToast("Configurações salvas.", "info");
  updateAllStats();
}

async function toggleSupabase(useSupabase) {
  appData.settings.useSupabase = useSupabase;
  localStorage.setItem("useSupabase", useSupabase);
  const migrateButton = document.getElementById("migrateButton");

  if (useSupabase) {
    showToast(
      "Supabase ativado. Recarregue a página para conectar ou migre os dados locais.",
      "info"
    );
    if (!window.supabase) {
      await initSupabase();
    }
    if (migrateButton) migrateButton.disabled = !window.supabase;
  } else {
    showToast("Supabase desativado. Usando apenas salvamento local.", "info");
    if (migrateButton) migrateButton.disabled = true;
  }
  await saveDataToStorage();
}

async function runMigration() {
  if (!appData.settings.useSupabase || !window.supabase) {
    showToast("Ative o Supabase e garanta a conexão antes de migrar.", "error");
    return;
  }
  if (
    confirm(
      "⚠️ ATENÇÃO: Isso enviará TODOS os seus dados locais (Labs, Notas, etc.) para a nuvem Supabase. Dados existentes na nuvem com o mesmo ID podem ser sobrescritos. Deseja continuar?"
    )
  ) {
    await migrateToSupabase();
  }
}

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
        calculateUserLevel();
        checkAndUpdateStreak();
        calculateTodayAndWeekHours();
        updateAllStats();
        const currentTab = localStorage.getItem("lastTab") || "dashboard";
        loadTabContent(currentTab);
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
        "ÚLTIMA CONFIRMAÇÃO: Tem certeza ABSOLUTA que deseja resetar TUDO?"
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
window.renderSettingsPanel = renderSettingsPanel;
window.updateSettings = updateSettings;
window.toggleSupabase = toggleSupabase;
window.runMigration = runMigration;
window.exportData = exportData;
window.importData = importData;
window.resetAllData = resetAllData;

console.log("✅ Módulo Configurações (v5.3.4 - Correção Forms) carregado.");