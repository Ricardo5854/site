// ================================
// MODULE V6.1 - LANGUAGES.JS (CORRIGIDO)
// Lógica da nova aba "Centro de Idiomas"
// CORREÇÃO: Bug de duplicação de flashcard
// ================================

let languageSpeechRecognition;
let isLanguageMicActive = false;

// --- INICIALIZAÇÃO E RENDERIZAÇÃO ---

/**
 * Função principal chamada quando a aba "Idiomas" é aberta.
 */
function renderLanguageTab() {
  console.log("📚 Renderizando Centro de Idiomas...");
  loadLanguageMission();
  updateLanguageReviewCount();
  setupLanguageSpeechRecognition();

  // Garante que o estado de prática seja resetado ao trocar de aba
  const practiceContainer = document.getElementById("langPracticeContent");
  if (practiceContainer) {
    practiceContainer.innerHTML =
      '<p class="text-muted">Selecione um modo de prática (Pronúncia ou Escrita) acima para começar.</p>';
  }
}

/**
 * Carrega a missão diária de idiomas.
 */
function loadLanguageMission() {
  const container = document.getElementById("langMissionContent");
  const progressEl = document.getElementById("langMissionProgress");
  if (!container || !progressEl) return;

  // Lógica de exemplo (pode ser expandida)
  const today = new Date().toISOString().split("T")[0];
  const missionId = "lang_review_10";
  const missionKey = `langMission_${missionId}_${today}`;
  let isCompleted = localStorage.getItem(missionKey) === "true";

  const mission = {
    id: missionId,
    title: "🎯 Revisar 10 Palavras",
    desc: "Use a Fila de Revisão ou o Modo Estudo para revisar 10 flashcards de idiomas.",
    xp: 25,
    check: () => {
      const langCategories = getLanguageCategories();
      const reviewedTodayCount = (appData.flashcards || []).filter(
        (c) =>
          langCategories.includes(c.category) &&
          c.lastReviewed &&
          c.lastReviewed.startsWith(today)
      ).length;
      return reviewedTodayCount >= 10;
    },
  };

  // Se a missão não estava completa, checa agora
  if (!isCompleted) {
    isCompleted = mission.check();
    if (isCompleted) {
      localStorage.setItem(missionKey, "true");
      // addXP (de app.js/stats.js) deve estar disponível globalmente
      if (typeof addXP === "function") {
        addXP(mission.xp, "Desafio de Idiomas: " + mission.title);
      }
      if (typeof showToast === "function") {
        showToast("🏆 Desafio de Idiomas completo!", "success");
      }
    }
  }

  container.innerHTML = `
    <div class="mission-item ${isCompleted ? "completed" : ""}">
      <input type="checkbox" class="mission-checkbox" ${
        isCompleted ? "checked" : ""
      } disabled>
      <div class="mission-content">
        <div class="mission-title">${mission.title}</div>
        <div class="mission-desc">${mission.desc}</div>
      </div>
      <div class="mission-reward">
        <i class="fas fa-star"></i> +${mission.xp} XP
      </div>
    </div>
  `;

  progressEl.textContent = isCompleted ? "1/1" : "0/1";
}

// --- INTEGRAÇÃO COM FLASHCARDS ---

/**
 * Helper para pegar todas as categorias que parecem ser de idiomas
 */
function getLanguageCategories() {
  const categories = (appData.flashcards || []).map((c) => c.category);
  const uniqueCategories = [...new Set(categories)];
  // Filtra categorias comuns que *não* são idiomas
  const blockList = [
    "Sem Categoria",
    "Redes",
    "Web Security",
    "Linux",
    "Windows",
    "Nmap", // Exemplo de outra categoria
    "Burp Suite",
  ];
  return uniqueCategories.filter(
    (c) => c && !blockList.includes(c) && isNaN(c)
  );
}

/**
 * Atualiza o contador de palavras/frases a revisar.
 */
function updateLanguageReviewCount() {
  const reviewEl = document.getElementById("langReviewCount");
  if (!reviewEl) return;

  const langCategories = getLanguageCategories();
  const now = Date.now();
  const toReviewCount =
    appData.flashcards?.filter(
      (c) =>
        langCategories.includes(c.category) && (c.nextReview || 0) <= now
    ).length || 0;

  reviewEl.textContent = toReviewCount;
}

/**
 * Inicia o modo de revisão (do flashcards.js) focado apenas em idiomas.
 */
function startLanguageReview() {
  const langCategories = getLanguageCategories();
  if (langCategories.length === 0) {
    showToast("Nenhum flashcard de idioma encontrado. Adicione alguns!", "info");
    return;
  }

  // Filtra os cards para revisão
  const now = Date.now();
  // Pega referências das funções globais de flashcards.js
  const globalCurrentReviewCards = window.currentReviewCards;
  const globalIsStudyMode = window.isStudyMode;
  const globalCurrentCardIndex = window.currentCardIndex;
  const globalSetupReviewUI = window.setupReviewUI;
  const globalShowCard = window.showCard;
  const globalSwitchTab = window.switchTab;

  if (
    !globalCurrentReviewCards ||
    !globalSetupReviewUI ||
    !globalShowCard ||
    !globalSwitchTab
  ) {
    console.error(
      "Erro: Funções essenciais de flashcards.js não estão no escopo global."
    );
    showToast("Erro ao iniciar revisão. Verifique console.", "error");
    return;
  }

  const cardsToReview = (appData.flashcards || [])
    .filter(
      (c) =>
        langCategories.includes(c.category) && (c.nextReview || 0) <= now
    )
    .sort(() => Math.random() - 0.5);

  if (cardsToReview.length === 0) {
    showToast("🎉 Nenhum card de idioma para revisar agora!", "success");
    return;
  }

  // Seta as variáveis globais do flashcards.js
  window.currentReviewCards = cardsToReview;
  window.isStudyMode = false;
  window.currentCardIndex = 0;

  globalSetupReviewUI(false);
  globalShowCard(0);

  // Mostra a aba de Flashcards
  globalSwitchTab("flashcards");
  // Rola para a área de revisão
  document.getElementById("reviewArea")?.scrollIntoView({ behavior: "smooth" });
}

/**
 * Salva um novo flashcard de idioma vindo do "Vocabulário Rápido".
 * ✅ CORREÇÃO: Limpa os campos do formulário principal de flashcards após o salvamento
 * para evitar duplicação acidental.
 */
async function saveLanguageFlashcard() {
  const frontInput = document.getElementById("langFront");
  const backInput = document.getElementById("langBack");
  const categoryInput = document.getElementById("langCategory");

  if (!frontInput || !backInput || !categoryInput) return;

  const front = frontInput.value.trim();
  const back = backInput.value.trim();
  const category = categoryInput.value.trim() || "Inglês"; // Padrão "Inglês"

  if (!front || !back) {
    showToast("A palavra e a tradução são obrigatórias.", "error");
    return;
  }

  // Chama a função global de salvar flashcard (de flashcards.js)
  if (typeof window.saveFlashcard !== "function") {
    showToast("Erro: Função saveFlashcard() não encontrada.", "error");
    return;
  }

  // Garante que o formulário principal esteja escondido
  if (typeof window.hideFlashcardForm === "function") {
    window.hideFlashcardForm();
  }

  // Seta os valores no formulário principal de flashcard (se ele não estiver aberto)
  const mainForm = document.getElementById("flashcardForm");
  if (!mainForm || !mainForm.classList.contains("open")) {
    // Referências aos campos do formulário principal
    const mainIdInput = document.getElementById("flashcardId");
    const mainCategoryInput = document.getElementById("flashcardCategory");
    const mainFrontInput = document.getElementById("flashcardFront");
    const mainBackInput = document.getElementById("flashcardBack");

    if (!mainIdInput || !mainCategoryInput || !mainFrontInput || !mainBackInput) {
        showToast("Erro: Formulário principal de flashcards não encontrado.", "error");
        return;
    }

    // Popula o formulário principal
    mainIdInput.value = ""; // Força a criação de um novo card
    mainCategoryInput.value = category;
    mainFrontInput.value = front;
    mainBackInput.value = back;
    
    // Chama o save global
    await window.saveFlashcard();

    // --- ✅ INÍCIO DA CORREÇÃO ---
    // Limpa os campos do formulário principal para evitar duplicação
    mainIdInput.value = "";
    mainCategoryInput.value = "";
    mainFrontInput.value = "";
    mainBackInput.value = "";
    // --- FIM DA CORREÇÃO ---

  } else {
     showToast("Por favor, feche o formulário de flashcard principal antes de usar o atalho.", "warning");
     return;
  }

  // Limpa os campos do formulário rápido (da aba Idiomas)
  frontInput.value = "";
  backInput.value = "";

  // Atualiza os contadores
  updateLanguageReviewCount();
  if (typeof updateFlashcardStats === "function") {
    updateFlashcardStats();
  }

  showToast(`'${front}' salvo em '${category}'!`, "success");
}

// --- PRÁTICA INTERATIVA COM RIAS ---

/**
 * Configura o reconhecimento de fala (apenas para esta aba).
 */
function setupLanguageSpeechRecognition() {
  if ("SpeechRecognition" in window || "webkitSpeechRecognition" in window) {
    languageSpeechRecognition = new (window.SpeechRecognition ||
      window.webkitSpeechRecognition)();
    languageSpeechRecognition.continuous = false;
    languageSpeechRecognition.interimResults = false;
    languageSpeechRecognition.lang = "en-US"; // Foco em Inglês por padrão

    languageSpeechRecognition.onstart = () => {
      isLanguageMicActive = true;
      const micBtn = document.getElementById("langPracticeMicBtn");
      if (micBtn) {
        micBtn.innerHTML = '<i class="fas fa-wave-square"></i> Ouvindo...';
        micBtn.classList.add("listening");
      }
    };

    languageSpeechRecognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      checkLanguagePronunciation(transcript);
    };

    languageSpeechRecognition.onerror = (event) => {
      console.error("Erro no reconhecimento de fala (Idiomas):", event.error);
      if (event.error === "not-allowed") {
        showToast("Permissão de microfone negada.", "error");
      }
      stopLanguageMic();
    };

    languageSpeechRecognition.onend = () => {
      stopLanguageMic();
    };
  } else {
    console.warn("Reconhecimento de fala não suportado neste navegador.");
  }
}

function stopLanguageMic() {
  isLanguageMicActive = false;
  const micBtn = document.getElementById("langPracticeMicBtn");
  if (micBtn) {
    micBtn.innerHTML = '<i class="fas fa-microphone"></i> Tentar Novamente';
    micBtn.classList.remove("listening");
  }
}

/**
 * Altera a UI para o modo de prática selecionado.
 */
function languagePractice(mode) {
  const container = document.getElementById("langPracticeContent");
  if (!container) return;

  if (mode === "pronunciation") {
    container.innerHTML = `
      <div class="practice-prompt" id="langPracticePrompt">
        Rias: "Vamos praticar! Pressione o botão e diga: <strong>'The quick brown fox jumps over the lazy dog.'</strong>"
      </div>
      <button class="practice-mic-btn" id="langPracticeMicBtn" onclick="toggleLanguageMic()">
        <i class="fas fa-microphone"></i> Pressione para Falar
      </button>
      <div id="langPracticeResult" class="mt-2"></div>
    `;
  } else if (mode === "writing") {
    container.innerHTML = `
      <div class="practice-prompt" id="langPracticePrompt">
        Rias: "Vamos escrever! Descreva o que você fez ontem em 3-4 frases em inglês. Quando terminar, pedirei para eu corrigir."
      </div>
      <textarea id="langPracticeTextarea" class="practice-textarea" placeholder="Escreva seu texto aqui..."></textarea>
      <button class="btn btn-primary" onclick="checkLanguageWriting()">
        <i class="fas fa-check"></i> Pedir Correção da Rias
      </button>
    `;
  }
}

/**
 * Inicia ou para o microfone.
 */
function toggleLanguageMic() {
  if (!languageSpeechRecognition) {
    showToast("Reconhecimento de fala não é suportado no seu navegador.", "error");
    return;
  }
  if (isLanguageMicActive) {
    languageSpeechRecognition.stop();
  } else {
    try {
      languageSpeechRecognition.start();
    } catch (e) {
      console.error("Erro ao iniciar microfone:", e);
      showToast("Erro ao iniciar microfone. Tente de novo.", "error");
    }
  }
}

/**
 * Envia a transcrição da pronúncia para a Rias.
 */
function checkLanguagePronunciation(transcript) {
  const promptEl = document.getElementById("langPracticePrompt");
  const resultEl = document.getElementById("langPracticeResult");
  if (!promptEl || !resultEl) return;

  const targetText =
    promptEl.querySelector("strong")?.textContent ||
    "The quick brown fox jumps over the lazy dog.";

  resultEl.innerHTML = `<p class="text-muted">Você disse: "<em>${transcript}</em>"</p>`;

  // Envia para a Rias analisar
  const riasPrompt = `
    Meu aluno está praticando pronúncia em inglês.
    A frase alvo era: "${targetText}"
    A transcrição do que ele disse foi: "${transcript}"
    
    Por favor, avalie a transcrição. Seja curto e encorajador.
    - Se estiver perfeito, elogie.
    - Se estiver próximo, aponte o que pode melhorar (ex: "Quase perfeito! A palavra 'lazy' soou um pouco como 'lessy'").
    - Se estiver muito diferente, peça para ele tentar de novo.
    
    Responda em português.
  `;
  window.askAI(riasPrompt);
}

/**
 * Envia o texto escrito para a Rias.
 */
function checkLanguageWriting() {
  const textarea = document.getElementById("langPracticeTextarea");
  if (!textarea) return;

  const userText = textarea.value.trim();
  if (userText.length < 10) {
    showToast("Escreva um pouco mais antes de pedir a correção.", "warning");
    return;
  }

  // Envia para a Rias analisar
  // ✅ *** CORREÇÃO DE SINTAXE APLICADA AQUI ***
  const riasPrompt = `
    Meu aluno está praticando escrita em inglês.
    Por favor, corrija o texto abaixo.
    
    REGRAS DA CORREÇÃO:
    1.  Responda em português.
    2.  Seja gentil e encorajadora (ex: "Ótimo trabalho!").
    3.  Liste os erros e as correções de forma clara (use markdown de lista ou \`code\`).
    4.  Dê uma breve explicação do "porquê" do erro principal.
    5.  Não reescreva o texto inteiro, apenas aponte as correções.
    
    Texto do Aluno:
    ---
    ${userText}
    ---
  `;
  window.askAI(riasPrompt);
}

// --- EXPORTS ---
window.renderLanguageTab = renderLanguageTab;
window.saveLanguageFlashcard = saveLanguageFlashcard;
window.startLanguageReview = startLanguageReview;
window.languagePractice = languagePractice;
window.toggleLanguageMic = toggleLanguageMic;
window.checkLanguagePronunciation = checkLanguagePronunciation;
window.checkLanguageWriting = checkLanguageWriting;

console.log("✅ Módulo Idiomas (v6.1 - Correção de Duplicação) carregado.");