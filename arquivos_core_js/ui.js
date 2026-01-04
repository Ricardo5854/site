// ================================
// MODULE V6.3 - UI.JS (TRADUTOR DE CONTEXTO)
// Funções de gerenciamento de UI (Extraído de app.js)
// ATUALIZADO: Suporte a aba de Finanças (Budget) e Logs
// ================================

// === THEME MANAGEMENT ===
const appThemes = ["dark-elite", "blue-ocean", "red-sentinel", "matrix-cyber"];
// Rastreia módulos já carregados
const loadedModules = new Set();
// Referência global para o popup
let selectionPopup = null;


/**
 * Aplica o tema visual ao body e carrega/descarrega o fundo Matrix.
 */
function applyTheme(themeName) {
  if (!appThemes.includes(themeName)) {
    themeName = appThemes[0]; // Volta ao padrão se o tema for inválido
  }

  // 1. Define o atributo de dados no body (o CSS faz o resto)
  document.body.dataset.theme = themeName;

  // 2. Salva a configuração
  if (typeof appData !== 'undefined' && appData.settings) {
    appData.settings.theme = themeName;
  }

  // 3. Força a recarga do conteúdo da aba ATUAL
  const currentTab = localStorage.getItem("lastTab") || "dashboard";
  loadTabContent(currentTab, true); // O 'true' impede o log

  console.log(`🎨 Tema aplicado: ${themeName}`);
}

/**
 * Alterna para o próximo tema da lista.
 */
function toggleTheme() {
  const currentTheme = (typeof appData !== 'undefined' && appData.settings) ? appData.settings.theme : "dark-elite";
  let currentIndex = appThemes.indexOf(currentTheme);

  // Avança para o próximo tema (ou volta ao início)
  currentIndex = (currentIndex + 1) % appThemes.length;

  const newTheme = appThemes[currentIndex];
  applyTheme(newTheme);
  
  if (typeof saveDataToStorage === 'function') saveDataToStorage();

  showToast(`Tema alterado para: ${newTheme}`, "info");
}

// === TAB NAVIGATION ===

/**
 * Alterna a visibilidade das abas.
 */
function switchTab(tabName) {
  document
    .querySelectorAll(".tab-content")
    .forEach((tab) => tab.classList.remove("active"));
  document
    .querySelectorAll(".nav-btn")
    .forEach((btn) => btn.classList.remove("active"));

  const tab = document.getElementById(tabName);
  const navBtn = document.querySelector(`[data-tab="${tabName}"]`);

  if (tab) tab.classList.add("active");
  if (navBtn) navBtn.classList.add("active");

  loadTabContent(tabName);
  localStorage.setItem("lastTab", tabName);
}

/**
 * Helper para carregar scripts de módulo dinamicamente.
 */
async function loadModule(moduleName) {
  // dashboard.js e matrix.js já são carregados no index.html (padrão)
  if (moduleName === "dashboard" || moduleName === "matrix") {
    loadedModules.add(moduleName);
  }
  
  if (loadedModules.has(moduleName)) return true;
  
  try {
    console.log(`📥 Carregando módulo: ${moduleName}...`);
    // Usa import() dinâmico para carregar o módulo
    await import(`../arquivos_modulos_js/${moduleName}.js`);
    loadedModules.add(moduleName);
    console.log(`✅ Módulo ${moduleName}.js carregado com sucesso.`);
    return true;
  } catch (err) {
    console.error(`❌ Falha ao carregar módulo ${moduleName}:`, err);
    showToast(`Erro ao carregar aba: ${moduleName}`, 'error');
    return false;
  }
}


/**
 * Carrega o conteúdo dinâmico da aba selecionada.
 */
async function loadTabContent(tabName, isThemeChange = false) {
  if (!isThemeChange) {
    console.log(`📂 Abrindo aba: ${tabName}`);
  }

  // Gerencia o fundo Matrix
  if (document.body.dataset.theme === "matrix-cyber") {
    if (typeof startMatrixBackground === "function") {
      startMatrixBackground(); // Liga o fundo matrix
    } else {
      if (await loadModule('matrix')) startMatrixBackground();
    }
  } else {
    if (typeof stopMatrixBackground === "function") {
      stopMatrixBackground(); // Desliga o fundo matrix
    }
  }

  // Chama a função de renderização da aba específica
  try {
    switch (tabName) {
      case "dashboard":
        if (typeof updateDashboard === "function") updateDashboard();
        break;
      
      // ✅ NOVO: Case para Finanças
      case "budget":
        if (await loadModule('budget')) window.renderBudgetTab();
        break;

      case "schedule":
        if (await loadModule('schedule')) window.renderSchedule();
        break;
      case "pomodoro":
        if (await loadModule('pomodoro')) {
          window.updatePomodoroDisplay();
          window.renderPomodoroHistory();
        }
        break;
      case "flashcards":
        if (await loadModule('flashcards')) {
          window.updateFlashcardStats();
          window.renderFlashcardCategories();
          window.hideFlashcardForm();
        }
        break;
      case "labs":
        if (await loadModule('labs')) {
          window.renderLabsTab();
          window.hideLabForm();
        }
        break;
      case "projects":
        if (await loadModule('projects')) {
          window.renderProjectsTab();
          window.hideProjectForm();
        }
        break;
      case "notes":
        if (await loadModule('notes')) {
          window.renderNotesTab();
          window.hideNoteForm();
        }
        break;
      case "errors":
        if (await loadModule('errors')) {
          window.renderErrorsTab();
          window.hideErrorForm();
        }
        break;
      case "jobs":
        if (await loadModule('jobs')) {
          window.renderJobsTab();
          window.hideJobForm();
        }
        break;
      case "languages":
        if (await loadModule('languages')) window.renderLanguageTab();
        break;
      case "resources":
        if (await loadModule('resources')) {
          window.renderResourcesTab();
          window.hideResourceForm();
        }
        break;
      case "mindmap":
        if (await loadModule('mindmap')) window.initMindmap();
        break;
      case "analytics":
        if (await loadModule('analytics')) window.renderAnalyticsDashboard();
        break;
      case "roadmap":
        if (await loadModule('roadmap')) window.renderRoadmapTimeline();
        break;
      case "goals":
        if (await loadModule('goals')) {
          window.renderGoalsProgress();
          window.hideGoalForm();
        }
        break;
      case "settings":
        if (await loadModule('settings')) window.renderSettingsPanel();
        break;
      case "achievements":
        if (await loadModule('achievements')) window.renderAllAchievements();
        break;
    }
  } catch (err) {
     console.error(`Erro crítico ao renderizar aba ${tabName}:`, err);
  }
}

// === EVENT LISTENERS ===
function setupEventListeners() {
  // Tab navigation
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      if(typeof saveDataToStorage === 'function') {
          saveDataToStorage().then(() => showToast("💾 Dados salvos manualmente", "info"));
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "/") {
      e.preventDefault();
      toggleAIChat();
    }
    if (e.key === "Escape") {
      closeAllModals();
    }
  });

  // Lógica de Event Delegation (Acordeão Genérico)
  document.body.addEventListener("click", function (e) {
    const header = e.target.closest(
      ".lab-header, .project-header, .note-header, .error-header, .job-header, .resource-header, .goal-header"
    );
    if (!header) return;
    const actionButton = e.target.closest(".btn-icon, .actions, a, input, label"); 
    if (actionButton) return;
    const parentItem = header.closest(
      ".lab-item, .project-item, .note-card, .error-item, .job-item, .resource-item, .goal-item"
    );
    if (!parentItem) return;
    
    if (parentItem.classList.contains('note-card')) return;

    const body = parentItem.querySelector(
      ".lab-body, .project-body, .note-body, .error-body, .job-body, .resource-body, .goal-body"
    );
    if (body) {
      body.classList.toggle("open");
    }
  });

  initTextSelectionPopup();
  document.addEventListener('mouseup', handleTextSelection);

  console.log("⌨️ Event listeners configurados");
}

// === UI HELPERS ===

function showLoading(message = "Carregando...") {
  const screen = document.getElementById("loadingScreen");
  const status = screen?.querySelector(".loading-status");
  if (screen) {
    screen.style.display = 'flex'; 
    screen.classList.remove("hidden");
  }
  if (status) status.textContent = message;
}

function hideLoading() {
  const screen = document.getElementById("loadingScreen");
  if (screen) {
    screen.classList.add("hidden");
    setTimeout(() => {
        if (screen.classList.contains("hidden")) {
            screen.style.display = 'none';
        }
    }, 500);
  }
}

function showToast(message, type = "info") {
  const toast = document.getElementById("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.className = `toast show toast-${type}`;

  if (toast.timer) clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

function toggleAIChat() {
  const sidebar = document.getElementById("aiChatSidebar");
  if (!sidebar) return;

  if (sidebar.classList.contains("open")) {
    if (typeof stopSpeaking === "function") {
      stopSpeaking();
    }
  }

  sidebar.classList.toggle("open");
}

async function toggleLang() {
    if(typeof appData !== 'undefined' && appData.settings) {
        appData.settings.lang = appData.settings.lang === "pt-BR" ? "en" : "pt-BR";
        if(typeof saveDataToStorage === 'function') await saveDataToStorage();
        showToast(`Idioma alterado para: ${appData.settings.lang}`, "info");
    }
}

function closeAllModals() {
  document.getElementById("aiChatSidebar")?.classList.remove("open");

  document.querySelectorAll(".inline-form.open").forEach((form) => {
    form.classList.remove("open");
  });

  document.querySelectorAll(".modal.open").forEach((modal) => {
    modal.classList.remove("open");
  });

  if (typeof window.closeZoomModal === "function") window.closeZoomModal();
  
  const notifPanel = document.getElementById("notificationPanel");
  if (notifPanel) notifPanel.classList.remove("open");
  
  hideTextSelectionPopup();
}

function showLoadingSkeleton(containerId, count = 3, isGrid = false) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!isGrid) {
    container.style.display = "flex";
    container.style.flexDirection = "column";
    container.style.gap = "1.5rem";
  } else {
    container.style.display = "grid";
    container.style.flexDirection = ""; 
  }

  let skeletonHTML = "";
  for (let i = 0; i < count; i++) {
    skeletonHTML += `
      <div class="card-loading-skeleton">
        <div class="skeleton-header">
          <div class="skeleton-title"></div>
          <div class="skeleton-badge"></div>
        </div>
      </div>
    `;
  }
  container.innerHTML = skeletonHTML;
}

function applyStaggeredFadeIn(containerId, itemSelector) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const items = container.querySelectorAll(itemSelector);
  items.forEach((item, index) => {
    item.style.animationDelay = `${index * 0.05}s`;
  });
}

// ================================================
// === FEATURE #11: SELEÇÃO DE TEXTO ===
// ================================================

function initTextSelectionPopup() {
  if (document.getElementById("textSelectionPopup")) return; 

  const popup = document.createElement("div");
  popup.id = "textSelectionPopup";
  popup.className = "text-selection-popup"; 

  const button = document.createElement("button");
  button.id = "analyzeTextBtn";
  button.className = "btn btn-primary btn-sm";
  button.innerHTML = '<i class="fas fa-spell-check"></i> Analisar vocabulário';
  
  button.addEventListener("click", (e) => {
    e.stopPropagation();
    analyzeSelectedText();
  });

  popup.appendChild(button);
  document.body.appendChild(popup);
  selectionPopup = popup;
}

function handleTextSelection(e) {
  setTimeout(() => {
    const selection = window.getSelection();
    
    const ignoredParents = e.target.closest(
      'input, textarea, #aiChatSidebar, #textSelectionPopup, .CodeMirror'
    );

    if (ignoredParents) {
      hideTextSelectionPopup();
      return;
    }

    if (selection && !selection.isCollapsed && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const selectedText = range.toString().trim();
      
      if (selectedText.length > 2 && selectedText.length < 200) { 
        showTextSelectionPopup(range);
      } else {
        hideTextSelectionPopup();
      }
    } else {
      if (!e.target.closest("#textSelectionPopup")) {
        hideTextSelectionPopup();
      }
    }
  }, 10);
}

function showTextSelectionPopup(range) {
  if (!selectionPopup) return;
  
  const selectedText = range.toString().trim();
  selectionPopup.dataset.text = selectedText; 

  const rect = range.getBoundingClientRect();
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
  const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;

  let top = rect.top + scrollTop - selectionPopup.offsetHeight - 8;
  let left = rect.left + scrollLeft + (rect.width / 2) - (selectionPopup.offsetWidth / 2);
  
  if (top < scrollTop + 10) top = rect.bottom + scrollTop + 8;
  if (left < scrollLeft + 10) left = scrollLeft + 10;
  if (left + selectionPopup.offsetWidth > scrollLeft + window.innerWidth - 10) {
      left = scrollLeft + window.innerWidth - selectionPopup.offsetWidth - 10;
  }

  selectionPopup.style.top = `${top}px`;
  selectionPopup.style.left = `${left}px`;
  selectionPopup.classList.add("visible");
}

function hideTextSelectionPopup() {
  if (selectionPopup) {
    selectionPopup.classList.remove("visible");
  }
}

function analyzeSelectedText() {
  const text = selectionPopup?.dataset.text;
  if (!text) return;

  const prompt = `
    Rias, por favor, analise o vocabulário a seguir que eu selecionei: "${text}"

    1.  Diga se é um termo técnico de hacking (ex: 'Stack Pointers', 'SQL Injection') ou vocabulário comum em inglês (ex: 'Idiosyncratic', 'Therefore').
    2.  Se for técnico, crie um flashcard técnico (Pergunta/Resposta) para ele na categoria "Pentest".
    3.  Se for inglês, crie um flashcard de idioma (Palavra/Tradução) para ele na categoria "Inglês".
    4.  Use a ferramenta \`create_flashcard\` para fazer isso.
    5.  Seja breve na sua resposta de confirmação.
  `;

  if (typeof window.askAI === 'function') {
    window.askAI(prompt);
  } else {
    showToast("Erro: Função askAI() não encontrada.", "error");
  }

  hideTextSelectionPopup();
  window.getSelection()?.removeAllRanges(); 
}

// === EXPORTS ===
window.applyTheme = applyTheme;
window.toggleTheme = toggleTheme;
window.switchTab = switchTab;
window.loadTabContent = loadTabContent;
window.loadModule = loadModule;
window.setupEventListeners = setupEventListeners;
window.showLoading = showLoading;
window.hideLoading = hideLoading;
window.showToast = showToast;
window.toggleAIChat = toggleAIChat;
window.toggleLang = toggleLang;
window.closeAllModals = closeAllModals;
window.showLoadingSkeleton = showLoadingSkeleton;
window.applyStaggeredFadeIn = applyStaggeredFadeIn;

window.initTextSelectionPopup = initTextSelectionPopup;
window.handleTextSelection = handleTextSelection;
window.showTextSelectionPopup = showTextSelectionPopup;
window.hideTextSelectionPopup = hideTextSelectionPopup;
window.analyzeSelectedText = analyzeSelectedText;

console.log("✅ Módulo UI (v6.3 - Com Finanças) carregado.");