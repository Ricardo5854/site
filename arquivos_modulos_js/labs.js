// ================================
// MODULE V5.3.3 - LABS.JS
// Lógica da aba Labs (COM ANIMAÇÕES 'PREMIUM')
// ✅ CORREÇÃO: renderDailyMissions agora é chamado corretamente
// ================================

function renderLabsTab() {
  const container = document.getElementById("labsGrid");
  if (!container) return;

  // 1. Mostrar o "Skeleton Loading" imediatamente
  showLoadingSkeleton("labsGrid", 3);

  // 2. Atrasar a renderização real para que a animação de loading seja visível
  setTimeout(() => {
    const searchInput = document.getElementById("labsSearch");
    const filterStatus = document.getElementById("labFilterStatus");
    const filterDifficulty = document.getElementById("labFilterDifficulty");

    const searchTerm = searchInput ? searchInput.value.toLowerCase() : "";
    const statusFilter = filterStatus ? filterStatus.value : "";
    const difficultyFilter = filterDifficulty ? filterDifficulty.value : "";

    const filteredLabs = (appData.labs || [])
      .filter((lab) => {
        const nameMatch =
          !searchTerm ||
          lab.name.toLowerCase().includes(searchTerm) ||
          (lab.platform && lab.platform.toLowerCase().includes(searchTerm));
        const statusMatch = !statusFilter || lab.status === statusFilter;
        const difficultyMatch =
          !difficultyFilter || lab.difficulty === difficultyFilter;
        return nameMatch && statusMatch && difficultyMatch;
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    if (filteredLabs.length === 0) {
      container.innerHTML = `<p class="text-muted text-center" style="grid-column: 1 / -1;">Nenhum lab encontrado ${
        searchTerm || statusFilter || difficultyFilter
          ? "com esses filtros"
          : "ainda"
      }.</p>`;
      return;
    }

    container.innerHTML = filteredLabs
      .map(
        (lab) => `
          <div class="lab-item fade-in-item">
              <div class="lab-header">
                  <div class="lab-header-main">
                      <h4>${lab.name || "Sem nome"}</h4>
                      <span class="lab-platform">${lab.platform || "--"}</span>
                  </div>
                  <div class="lab-header-tags">
                       <span class="difficulty-badge ${lab.difficulty}">${
          lab.difficulty || "N/A"
        }</span>
                       <span class="status-badge ${
                         lab.status ? lab.status.toLowerCase() : ""
                       }">${lab.status || "N/A"}</span>
                  </div>
                  <div class="actions">
                      <button class="btn-icon" onclick="event.stopPropagation(); editLab(${
                        lab.id
                      })" title="Editar"><i class="fas fa-edit"></i></button>
                      <button class="btn-icon" onclick="event.stopPropagation(); deleteLab(${
                        lab.id
                      })" title="Excluir"><i class="fas fa-trash-alt"></i></button>
                  </div>
              </div>
              <div class="lab-body" id="labBody-${lab.id}">
                   <div class="lab-section">
                      <h5>Anotações (Write-up)</h5>
                      <p>${
                        lab.notes
                          ? lab.notes.replace(/\n/g, "<br>")
                          : "Nenhuma anotação registrada."
                      }</p>
                  </div>
                  ${
                    lab.completedDate
                      ? `<div class="lab-section">
                          <h5>Data Conclusão</h5>
                          <p>${new Date(lab.completedDate).toLocaleDateString(
                            "pt-BR"
                          )}</p>
                         </div>`
                      : ""
                  }
              </div>
          </div>
      `
      )
      .join("");

    // 3. Aplicar a animação de fade-in em cascata (Stagger)
    applyStaggeredFadeIn("labsGrid", ".lab-item");
  }, 250); // 250ms de delay para o efeito ser visível
}

function showLabForm(id = null) {
  const form = document.getElementById("labForm");
  if (form) form.classList.add("open"); // Usa a classe 'open' para animar

  const title = document.getElementById("labFormTitle");
  const labIdInput = document.getElementById("labId");
  const nameInput = document.getElementById("labName");
  const platformInput = document.getElementById("labPlatform");
  const difficultySelect = document.getElementById("labDifficulty");
  const statusSelect = document.getElementById("labStatus");
  const completedDateInput = document.getElementById("labCompletedDate");
  const notesTextarea = document.getElementById("labNotes");

  if (
    !form ||
    !title ||
    !labIdInput ||
    !nameInput ||
    !platformInput ||
    !difficultySelect ||
    !statusSelect ||
    !completedDateInput ||
    !notesTextarea
  )
    return;

  if (id) {
    const lab = appData.labs.find((l) => l.id === id);
    if (!lab) return;
    title.innerHTML = '<i class="fas fa-edit"></i> Editar Lab';
    labIdInput.value = lab.id;
    nameInput.value = lab.name;
    platformInput.value = lab.platform;
    difficultySelect.value = lab.difficulty;
    statusSelect.value = lab.status;
    notesTextarea.value = lab.notes;
    completedDateInput.value = lab.completedDate || "";
    toggleCompletedDate(lab.status);
  } else {
    title.innerHTML = '<i class="fas fa-plus"></i> Adicionar Novo Lab';
    labIdInput.value = "";
    nameInput.value = "";
    platformInput.value = "HackTheBox";
    difficultySelect.value = "Fácil";
    statusSelect.value = "Pendente";
    notesTextarea.value = "";
    completedDateInput.value = "";
    toggleCompletedDate("Pendente");
  }
}

function hideLabForm() {
  const form = document.getElementById("labForm");
  if (form) form.classList.remove("open"); // Usa a classe 'open' para animar
}

function saveLab() {
  const id = document.getElementById("labId").value;
  const name = document.getElementById("labName").value.trim();
  const platform = document.getElementById("labPlatform").value.trim();
  const difficulty = document.getElementById("labDifficulty").value;
  const status = document.getElementById("labStatus").value;
  const notes = document.getElementById("labNotes").value.trim();
  const completedDate =
    status === "Completo"
      ? document.getElementById("labCompletedDate").value
      : null;

  if (!name) {
    showToast("O nome do lab é obrigatório.", "error");
    return;
  }

  const labData = {
    id: id ? parseInt(id) : Date.now(),
    name,
    platform,
    difficulty,
    status,
    notes,
    completedDate,
    createdAt: id
      ? appData.labs.find((l) => l.id === parseInt(id)).createdAt
      : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (id) {
    const index = appData.labs.findIndex((l) => l.id === labData.id);
    if (index > -1) {
      appData.labs[index] = labData;
    }
  } else {
    if (!appData.labs) appData.labs = [];
    appData.labs.push(labData);
    addXP(20, "Novo lab adicionado");
  }

  appData.progress.totalLabs = appData.labs.filter(
    (l) => l.status === "Completo"
  ).length;

  if (appData.settings.useSupabase && window.supabase) {
    saveLabToSupabase(labData);
  }

  saveDataToStorage();
  renderLabsTab();
  hideLabForm();
  updateAllStats();
  
  // ✅ CORREÇÃO: Chamada segura para renderDailyMissions
  // Verifica se existe no objeto window antes de chamar
  if (typeof window.renderDailyMissions === 'function') {
    try {
      window.renderDailyMissions();
    } catch (error) {
      console.warn('⚠️ Erro ao atualizar missões:', error);
    }
  } else if (typeof checkMissionProgress === 'function') {
    try {
      checkMissionProgress();
    } catch (error) {
      console.warn('⚠️ Erro ao verificar progresso de missões:', error);
    }
  }
  
  checkAchievements(); // <-- VERIFICA CONQUISTAS DE LAB
  showToast(`Lab "${name}" ${id ? "atualizado" : "salvo"}!`, "success");
}

function editLab(id) {
  showLabForm(id);
}

function deleteLab(id) {
  const lab = appData.labs.find((l) => l.id === id);
  if (!lab) return;

  if (confirm(`Tem certeza que deseja excluir o lab "${lab.name}"?`)) {
    appData.labs = appData.labs.filter((l) => l.id !== id);
    appData.progress.totalLabs = appData.labs.filter(
      (l) => l.status === "Completo"
    ).length;

    if (appData.settings.useSupabase && window.supabase) {
      deleteItemFromSupabase("labs", id);
    }

    saveDataToStorage();
    renderLabsTab();
    updateAllStats();
    showToast(`Lab "${lab.name}" excluído.`, "success");
  }
}

function toggleCompletedDate(status) {
  const dateGroup = document.getElementById("labCompletedDateGroup");
  if (dateGroup) {
    dateGroup.style.display = status === "Completo" ? "block" : "none";
    if (status === "Completo") {
      const dateInput = document.getElementById("labCompletedDate");
      if (dateInput && !dateInput.value) {
        dateInput.valueAsDate = new Date();
      }
    }
  }
}

// === EXPORTS ===
window.renderLabsTab = renderLabsTab;
window.showLabForm = showLabForm;
window.hideLabForm = hideLabForm;
window.saveLab = saveLab;
window.editLab = editLab;
window.deleteLab = deleteLab;
window.toggleCompletedDate = toggleCompletedDate;

console.log("✅ Módulo Labs (v5.3.3 - correção renderDailyMissions) carregado");