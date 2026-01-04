// ================================
// MODULE V5.3.8 - GOALS.JS
// CORREÇÃO FINAL: Forçando a Animação de Entrada (fadeIn) no Tema Matrix
// ================================

function renderGoalsProgress() {
  const mainGoalTitle = document.getElementById("mainGoalTitle");
  const mainGoalDesc = document.getElementById("mainGoalDesc");

  // ✅ CORRIGIDO: Garante que os dados do app.js sejam usados
  if (mainGoalTitle)
    mainGoalTitle.textContent = appData.progress.goals.main.title;
  if (mainGoalDesc) mainGoalDesc.textContent = appData.progress.goals.main.desc;

  // Atualiza a barra de progresso da meta principal (que usa a careerProgress)
  if (typeof updateProgressBar === 'function') {
      updateProgressBar("careerGoalBar", null, appData.progress.careerProgress || 0);
  }

  const goalsList = document.getElementById("shortTermGoals");
  if (!goalsList) return;

  const shortTermGoals = appData.progress.goals.shortTerm || [];

  if (shortTermGoals.length === 0) {
    goalsList.innerHTML =
      '<p class="text-muted text-center">Nenhuma meta de curto prazo definida.</p>';
    return;
  }

  // ✅ CORREÇÃO CRÍTICA: Adicionamos a classe 'fade-in-item' novamente ao HTML gerado (Req 2)
  goalsList.innerHTML = shortTermGoals
    .sort((a, b) => (a.completed ? 1 : -1) - (b.completed ? 1 : -1) || (b.createdAt || 0) - (a.createdAt || 0))
    .map(
      (goal) => `
        <div class="goal-item ${goal.completed ? "completed" : ""} fade-in-item">
            <div class="goal-header">
                <h4>
                    <input type="checkbox" id="goal-${goal.id}" ${
        goal.completed ? "checked" : ""
      } onchange="toggleGoalCompleted(${goal.id}, this.checked)" onclick="event.stopPropagation()">
                    <label for="goal-${goal.id}" onclick="event.stopPropagation()">${goal.title}</label>
                </h4>
                <div class="goal-actions">
                    <button class="btn-icon" onclick="event.stopPropagation(); editGoal(${
                      goal.id
                    })" title="Editar"><i class="fas fa-edit"></i></button>
                    <button class="btn-icon" onclick="event.stopPropagation(); deleteGoal(${
                      goal.id
                    })" title="Excluir"><i class="fas fa-trash-alt"></i></button>
                </div>
            </div>
            <div class="goal-body" id="goalBody-${goal.id}">
                <p>${
                  goal.description
                    ? goal.description.replace(/\n/g, "<br>")
                    : "<i>Nenhuma descrição fornecida.</i>"
                }</p>
            </div>
        </div>
    `
    )
    .join("");
  
  // ✅ CORREÇÃO CRÍTICA: Chama a função que inicia o fade-in.
  applyStaggeredFadeIn("shortTermGoals", ".goal-item"); 
}

function showGoalForm(id = null) {
// ... (restante das funções inalterado) ...
  const form = document.getElementById("goalForm");
  if (form) form.classList.add("open");
  
  const goalIdInput = document.getElementById("goalId");
  const titleInput = document.getElementById("goalTitle");
  const descTextarea = document.getElementById("goalDesc"); // Novo campo

  if (!goalIdInput || !titleInput || !descTextarea) return;

  if (id) {
    // Editando
    const goal = appData.progress.goals.shortTerm.find((g) => g.id === id);
    if (!goal) return;
    goalIdInput.value = goal.id;
    titleInput.value = goal.title;
    descTextarea.value = goal.description || ""; // Preenche a descrição
  } else {
    // Novo
    goalIdInput.value = "";
    titleInput.value = "";
    descTextarea.value = "";
  }
}

function hideGoalForm() {
  const form = document.getElementById("goalForm");
  if (form) form.classList.remove("open");
  
  // Limpa os campos
  const goalIdInput = document.getElementById("goalId");
  const titleInput = document.getElementById("goalTitle");
  const descTextarea = document.getElementById("goalDesc");
  if (goalIdInput) goalIdInput.value = "";
  if (titleInput) titleInput.value = "";
  if (descTextarea) descTextarea.value = "";
}

function saveGoal() {
  const id = document.getElementById("goalId").value;
  const title = document.getElementById("goalTitle").value.trim();
  const description = document.getElementById("goalDesc").value.trim(); // ✅ Lendo o novo campo

  if (!title) {
    showToast("O título da meta é obrigatório.", "error");
    return;
  }

  if (id) {
    // Atualizar
    const index = appData.progress.goals.shortTerm.findIndex((g) => g.id === parseInt(id));
    if (index > -1) {
      appData.progress.goals.shortTerm[index].title = title;
      appData.progress.goals.shortTerm[index].description = description;
      appData.progress.goals.shortTerm[index].updatedAt = new Date().toISOString();
      showToast(`Meta "${title}" atualizada!`, "success");
    }
  } else {
    // Criar Novo
    const newGoal = {
      id: Date.now(),
      title: title,
      description: description, 
      completed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (!appData.progress.goals.shortTerm) {
      appData.progress.goals.shortTerm = [];
    }
    appData.progress.goals.shortTerm.push(newGoal);
    addXP(10, "Nova meta definida");
    checkAchievements();
    showToast(`Meta "${title}" adicionada!`, "success");
  }

  saveDataToStorage();
  renderGoalsProgress();
  hideGoalForm();
}

// Função para editar (abre o formulário)
function editGoal(id) {
  showGoalForm(id);
  document.getElementById("goalForm")?.scrollIntoView({ behavior: "smooth" });
}

function toggleGoalCompleted(id, isCompleted) {
  const goalIndex = appData.progress.goals.shortTerm.findIndex(
    (g) => g.id === id
  );
  if (goalIndex > -1) {
    appData.progress.goals.shortTerm[goalIndex].completed = isCompleted;

    if (isCompleted) {
      addXP(
        50,
        `Meta "${appData.progress.goals.shortTerm[goalIndex].title}" concluída`
      );
      showToast(
        `🎉 Meta "${appData.progress.goals.shortTerm[goalIndex].title}" concluída!`,
        "success"
      );
    } else {
      showToast(
        `Meta "${appData.progress.goals.shortTerm[goalIndex].title}" marcada como pendente.`,
        "info"
      );
    }

    saveDataToStorage();
    renderGoalsProgress();
    checkAchievements();
  }
}

function deleteGoal(id) {
  const goal = appData.progress.goals.shortTerm.find((g) => g.id === id);
  if (!goal) return;

  if (confirm(`Tem certeza que deseja excluir a meta "${goal.title}"?`)) {
    appData.progress.goals.shortTerm = appData.progress.goals.shortTerm.filter(
      (g) => g.id !== id
    );

    saveDataToStorage();
    renderGoalsProgress();
    showToast(`Meta "${goal.title}" excluída.`, "success");
  }
}

// === EXPORTS ===
window.renderGoalsProgress = renderGoalsProgress;
window.showGoalForm = showGoalForm;
window.hideGoalForm = hideGoalForm;
window.saveGoal = saveGoal;
window.toggleGoalCompleted = toggleGoalCompleted;
window.deleteGoal = deleteGoal;
window.editGoal = editGoal; 

console.log("✅ Módulo Metas (v5.3.8 - Correção Final de Visibilidade Matrix) carregado.");