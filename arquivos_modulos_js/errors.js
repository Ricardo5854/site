// ================================
// MODULE V5.3.4 - ERRORS.JS
// Lógica da aba Erros (80/20) (CORREÇÃO FORMULÁRIO E ANIMAÇÕES)
// ================================

function renderErrorsTab() {
  const logContainer = document.getElementById("errorsLog");
  if (!logContainer) return;

  // 1. Mostrar o "Skeleton Loading"
  showLoadingSkeleton("errorsLog", 3);

  // 2. Atrasar a renderização real
  setTimeout(() => {
    const filterSelect = document.getElementById("errorFilterReviewed");
    const filterValue = filterSelect ? filterSelect.value : "";
    
    const filteredErrors = (appData.errors || [])
      .filter((error) => {
        if (filterValue === "") return true;
        const isReviewed = error.reviewed || false;
        return (
          (filterValue === "true" && isReviewed) ||
          (filterValue === "false" && !isReviewed)
        );
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    if (filteredErrors.length === 0) {
      logContainer.innerHTML = `<p class="text-muted text-center" style="grid-column: 1 / -1;">Nenhum erro encontrado ${
        filterValue !== "" ? "com esse filtro" : "ainda"
      }. Use o método 80/20!</p>`;
      return;
    }

    logContainer.innerHTML = filteredErrors
      .map(
        (error) => `
          <div class="error-item fade-in-item">
              <div class="error-header">
                  <h4>${error.topic || "Erro sem tópico"}</h4>
                   <div class="actions">
                       <button class="btn-icon" onclick="event.stopPropagation(); editError(${
                         error.id
                       })" title="Editar"><i class="fas fa-edit"></i></button>
                      <button class="btn-icon" onclick="event.stopPropagation(); deleteError(${
                        error.id
                      })" title="Excluir"><i class="fas fa-trash-alt"></i></button>
                  </div>
                   <span class="error-tag ${
                     error.reviewed ? "revisado" : "pendente"
                   }">
                      ${error.reviewed ? "Revisado" : "Pendente"}
                  </span>
              </div>
              <div class="error-body" id="errorBody-${error.id}">
                   <div class="error-section">
                      <h5>O que aconteceu? (Erro)</h5>
                      <p>${
                        error.what
                          ? error.what.replace(/\n/g, "<br>")
                          : "Não descrito."
                      }</p>
                  </div>
                   <div class="error-section">
                      <h5>Por que aconteceu? (Causa Raiz)</h5>
                      <p>${
                        error.why
                          ? error.why.replace(/\n/g, "<br>")
                          : "Não analisado."
                      }</p>
                  </div>
                  <div class="error-section">
                      <h5>Ação Corretiva / Aprendizado</h5>
                      <p>${
                        error.action
                          ? error.action.replace(/\n/g, "<br>")
                          : "Não definido."
                      }</p>
                  </div>
                   <div class="error-section">
                      <h5>Revisar em:</h5>
                      <p>${
                        error.reviewDate
                          ? new Date(error.reviewDate).toLocaleDateString("pt-BR")
                          : "Não definida."
                      }</p>
                  </div>
                  <button class="btn btn-sm ${
                    error.reviewed ? "btn-secondary" : "btn-success"
                  }" onclick="toggleErrorReviewed(${error.id})">
                      <i class="fas ${
                        error.reviewed ? "fa-undo" : "fa-check"
                      }"></i> ${
          error.reviewed ? "Marcar como Pendente" : "Marcar como Revisado"
        }
                  </button>
              </div>
          </div>
      `
      )
      .join("");

    // 3. Aplicar a animação de fade-in em cascata (Stagger)
    applyStaggeredFadeIn("errorsLog", ".error-item");
  }, 250); // 250ms de delay
}

function showErrorForm(id = null) {
  const form = document.getElementById("errorForm");
  if (form) form.classList.add("open"); // ✅ CORREÇÃO v5.3.4

  const title = document.getElementById("errorFormTitle");
  const errorIdInput = document.getElementById("errorId");
  const topicInput = document.getElementById("errorTopic");
  const whatText = document.getElementById("errorWhat");
  const whyText = document.getElementById("errorWhy");
  const actionText = document.getElementById("errorAction");
  const reviewDateInput = document.getElementById("errorReviewDate");

  if (
    !form ||
    !title ||
    !errorIdInput ||
    !topicInput ||
    !whatText ||
    !whyText ||
    !actionText ||
    !reviewDateInput
  )
    return;

  const reviewDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const defaultReviewDateStr = reviewDate.toISOString().split("T")[0];

  if (id) {
    const error = appData.errors.find((e) => e.id === id);
    if (!error) return;
    title.innerHTML = '<i class="fas fa-edit"></i> Editar Erro';
    errorIdInput.value = error.id;
    topicInput.value = error.topic;
    whatText.value = error.what;
    whyText.value = error.why;
    actionText.value = error.action;
    reviewDateInput.value = error.reviewDate || defaultReviewDateStr;
  } else {
    title.innerHTML = '<i class="fas fa-plus"></i> Registrar Novo Erro';
    errorIdInput.value = "";
    topicInput.value = "";
    whatText.value = "";
    whyText.value = "";
    actionText.value = "";
    reviewDateInput.value = defaultReviewDateStr;
  }
}

function hideErrorForm() {
  const form = document.getElementById("errorForm");
  if (form) form.classList.remove("open"); // ✅ CORREÇÃO v5.3.4
}

function saveError() {
  const id = document.getElementById("errorId").value;
  const topic = document.getElementById("errorTopic").value.trim();
  const what = document.getElementById("errorWhat").value.trim();
  const why = document.getElementById("errorWhy").value.trim();
  const action = document.getElementById("errorAction").value.trim();
  const reviewDate = document.getElementById("errorReviewDate").value;

  if (!topic || !what) {
    showToast("O tópico e a descrição do erro são obrigatórios.", "error");
    return;
  }
  if (!reviewDate) {
    showToast("A data de revisão é obrigatória.", "error");
    return;
  }

  const errorData = {
    id: id ? parseInt(id) : Date.now(),
    topic,
    what,
    why,
    action,
    reviewDate,
    reviewed: id
      ? appData.errors.find((e) => e.id === parseInt(id)).reviewed
      : false,
    createdAt: id
      ? appData.errors.find((e) => e.id === parseInt(id)).createdAt
      : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (id) {
    const index = appData.errors.findIndex((e) => e.id === errorData.id);
    if (index > -1) {
      appData.errors[index] = errorData;
    }
  } else {
    if (!appData.errors) appData.errors = [];
    appData.errors.push(errorData);
    addXP(15, "Erro registrado (80/20)");
  }

  if (appData.settings.useSupabase && window.supabase) {
    saveErrorToSupabase(errorData);
  }

  saveDataToStorage();
  renderErrorsTab();
  hideErrorForm();
  checkAchievements(); // <-- VERIFICA CONQUISTAS DE ERRO
  showToast(`Erro sobre "${topic}" ${id ? "atualizado" : "salvo"}!`, "success");
}

function editError(id) {
  showErrorForm(id);
}

function deleteError(id) {
  const error = appData.errors.find((e) => e.id === id);
  if (!error) return;

  if (
    confirm(
      `Tem certeza que deseja excluir o registro de erro sobre "${error.topic}"?`
    )
  ) {
    appData.errors = appData.errors.filter((e) => e.id !== id);

    if (appData.settings.useSupabase && window.supabase) {
      deleteItemFromSupabase("errors", id);
    }

    saveDataToStorage();
    renderErrorsTab();
    showToast(`Registro de erro excluído.`, "success");
  }
}

function toggleErrorReviewed(id) {
  const index = appData.errors.findIndex((e) => e.id === id);
  if (index > -1) {
    appData.errors[index].reviewed = !appData.errors[index].reviewed;
    appData.errors[index].updatedAt = new Date().toISOString();

    if (appData.settings.useSupabase && window.supabase) {
      updateItemInSupabase("errors", id, {
        reviewed: appData.errors[index].reviewed,
      });
    }

    saveDataToStorage();
    renderErrorsTab();
    
    // Atualiza o card de Foco 80/20 no Dashboard, se a função existir
    if (typeof renderFocusCard === 'function') {
        renderFocusCard();
    }
    
    checkAchievements(); // <-- VERIFICA CONQUISTAS DE REVISÃO
    showToast(
      `Status de revisão ${
        appData.errors[index].reviewed
          ? "marcado como Revisado"
          : "marcado como Pendente"
      }.`,
      "info"
    );
  }
}

// === EXPORTS ===
window.renderErrorsTab = renderErrorsTab;
window.showErrorForm = showErrorForm;
window.hideErrorForm = hideErrorForm;
window.saveError = saveError;
window.editError = editError;
window.deleteError = deleteError;
window.toggleErrorReviewed = toggleErrorReviewed;

console.log("✅ Módulo Erros (v5.3.4 - Correção Forms) carregado.");