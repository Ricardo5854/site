// ================================
// MODULE V5.3.4 - FLASHCARDS.JS
// Lógica da aba Flashcards (CORREÇÃO FORMULÁRIO E ANIMAÇÕES)
// ================================

let currentReviewCards = [];
let currentCardIndex = 0;
let isStudyMode = false;
let currentFlippedCard = false;
// (Esta variável global é usada pelo index.html para o botão de deletar)
window.currentStudyCardId = null;

function updateFlashcardStats() {
  const totalCards = appData.flashcards?.length || 0;
  const now = Date.now();
  const toReviewCount =
    appData.flashcards?.filter((c) => (c.nextReview || 0) <= now).length || 0;
  const masteredCount =
    appData.flashcards?.filter((c) => (c.interval || 0) >= 7).length || 0;
  const todayStr = new Date().toISOString().split("T")[0];
  const reviewedTodayCount =
    appData.flashcards?.filter(
      (c) => c.lastReviewed && c.lastReviewed.startsWith(todayStr)
    ).length || 0;

  const totalEl = document.getElementById("totalCards");
  const reviewEl = document.getElementById("cardsToReview");
  const reviewCountBtnEl = document.getElementById("reviewCount");
  const masteredEl = document.getElementById("masteredCards");
  const reviewedTodayEl = document.getElementById("reviewedToday");

  if (totalEl) totalEl.textContent = totalCards;
  if (reviewEl) reviewEl.textContent = toReviewCount;
  if (reviewCountBtnEl) reviewCountBtnEl.textContent = toReviewCount;
  if (masteredEl) masteredEl.textContent = masteredCount;
  if (reviewedTodayEl) reviewedTodayEl.textContent = reviewedTodayCount;
}

function renderFlashcardCategories() {
  const container = document.getElementById("categoriesGrid");
  const filterInput = document.getElementById("flashcardCategoryFilter");
  if (!container) return;

  // 1. Mostrar o "Skeleton Loading" (layout de grid)
  // Usamos 8 skeletons para preencher a grade
  showLoadingSkeleton("categoriesGrid", 8, true); 

  // 2. Atrasar a renderização real
  setTimeout(() => {
    const filterTerm = filterInput ? filterInput.value.toLowerCase() : "";
    const categories = {};

    (appData.flashcards || []).forEach((card) => {
      const cat = card.category || "Sem Categoria";
      if (!filterTerm || cat.toLowerCase().includes(filterTerm)) {
        if (!categories[cat]) categories[cat] = [];
        categories[cat].push(card);
      }
    });

    const sortedCategories = Object.entries(categories).sort((a, b) =>
      a[0].localeCompare(b[0])
    );

    if (sortedCategories.length === 0) {
      container.innerHTML = `<p class="text-muted text-center" style="grid-column: 1 / -1;">Nenhuma categoria encontrada ${
        filterTerm ? "com esse filtro" : "ainda"
      }.</p>`;
      return;
    }

    container.innerHTML = sortedCategories
      .map(
        ([cat, cards]) => `
          <div class="category-card fade-in-item" onclick="startStudyMode('${cat}')" title="Estudar categoria '${cat}'">
              <div class="category-icon">${cat
                .substring(0, 2)
                .toUpperCase()}</div>
              <div class="category-name">${cat}</div>
              <div class="category-count">${cards.length} cards</div>
              <div class="category-actions" onclick="event.stopPropagation()">
                  <button class="btn-icon btn-sm" onclick="viewCategoryCards('${cat}')" title="Ver Cards">
                      <i class="fas fa-eye"></i>
                  </button>
              </div>
          </div>
      `
      )
      .join("");

    // 3. Aplicar a animação de fade-in em cascata (Stagger)
    applyStaggeredFadeIn("categoriesGrid", ".category-card");
  }, 250); // 250ms de delay
}

function viewCategoryCards(category) {
  const cards = appData.flashcards.filter((c) => c.category === category);

  if (cards.length === 0) {
    showToast(`Nenhum card na categoria "${category}"`, "info");
    return;
  }

  let html = `
    <div style="max-height: 400px; overflow-y: auto;">
      <h3 style="color: var(--accent-cyber); margin-bottom: 1rem;">📚 ${category} (${cards.length} cards)</h3>
      <div style="display: flex; flex-direction: column; gap: 0.75rem;">
  `;

  cards.forEach((card) => {
    html += `
      <div style="background: var(--bg-tertiary); padding: 1rem; border-radius: 8px; border: 1px solid rgba(161,161,170,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
          <strong style="color: var(--text-primary);">${card.front.substring(
            0,
            50
          )}${card.front.length > 50 ? "..." : ""}</strong>
          <button class="btn-icon btn-sm" onclick="deleteFlashcard(${
            card.id
          })" title="Excluir" style="flex-shrink: 0;">
            <i class="fas fa-trash"></i>
          </button>
        </div>
        <p style="color: var(--text-muted); font-size: 0.85rem; margin: 0;">${card.back.substring(
          0,
          80
        )}${card.back.length > 80 ? "..." : ""}</p>
      </div>
    `;
  });

  html += `
      </div>
    </div>
  `;
  
  // Assumindo que showModal está em app.js (precisamos verificar isso)
  if(typeof showModal === 'function') {
      showModal(`Categoria: ${category}`, html);
  } else {
      alert(cards.map(c => c.front).join('\n'));
  }
}

function showFlashcardForm(id = null) {
  const form = document.getElementById("flashcardForm");
  if (form) form.classList.add("open"); // ✅ CORREÇÃO v5.3.4

  const cardIdInput = document.getElementById("flashcardId");
  const categoryInput = document.getElementById("flashcardCategory");
  const frontText = document.getElementById("flashcardFront");
  const backText = document.getElementById("flashcardBack");

  if (!form || !cardIdInput || !categoryInput || !frontText || !backText)
    return;

  if (id) {
    const card = appData.flashcards.find((c) => c.id === id);
    if (!card) return;
    cardIdInput.value = card.id;
    categoryInput.value = card.category;
    frontText.value = card.front;
    backText.value = card.back;
  } else {
    cardIdInput.value = "";
    categoryInput.value = "";
    frontText.value = "";
    backText.value = "";
  }
}

function hideFlashcardForm() {
  const form = document.getElementById("flashcardForm");
  if (form) form.classList.remove("open"); // ✅ CORREÇÃO v5.3.4
}

function saveFlashcard() {
  const id = document.getElementById("flashcardId").value;
  const category =
    document.getElementById("flashcardCategory").value.trim() ||
    "Sem Categoria";
  const front = document.getElementById("flashcardFront").value.trim();
  const back = document.getElementById("flashcardBack").value.trim();

  if (!front || !back) {
    showToast("A frente e o verso do card são obrigatórios.", "error");
    return;
  }

  const cardData = {
    id: id ? parseInt(id) : Date.now(),
    category,
    front,
    back,
    nextReview: id
      ? appData.flashcards.find((c) => c.id === parseInt(id)).nextReview
      : Date.now(),
    interval: id
      ? appData.flashcards.find((c) => c.id === parseInt(id)).interval
      : 1,
    ease: id ? appData.flashcards.find((c) => c.id === parseInt(id)).ease : 2.5,
    reviews: id
      ? appData.flashcards.find((c) => c.id === parseInt(id)).reviews
      : 0,
    lastReviewed: id
      ? appData.flashcards.find((c) => c.id === parseInt(id)).lastReviewed
      : null,
    createdAt: id
      ? appData.flashcards.find((c) => c.id === parseInt(id)).createdAt
      : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (id) {
    const index = appData.flashcards.findIndex((c) => c.id === cardData.id);
    if (index > -1) {
      appData.flashcards[index] = cardData;
    }
  } else {
    if (!appData.flashcards) appData.flashcards = [];
    appData.flashcards.push(cardData);
    addXP(10, "Flashcard criado");
  }

  if (appData.settings.useSupabase && window.supabase) {
    saveFlashcardToSupabase(cardData);
  }

  saveDataToStorage();
  updateFlashcardStats();
  renderFlashcardCategories();
  hideFlashcardForm();
  checkAchievements(); // <-- VERIFICA CONQUISTAS DE CARD
  showToast(
    `Card "${front.substring(0, 20)}..." ${id ? "atualizado" : "salvo"}!`,
    "success"
  );
}

function deleteFlashcard(id) {
  const card = appData.flashcards.find((c) => c.id === id);
  if (!card) return;

  if (confirm(`Excluir flashcard: "${card.front.substring(0, 30)}..."?`)) {
    appData.flashcards = appData.flashcards.filter((c) => c.id !== id);

    if (appData.settings.useSupabase && window.supabase) {
      deleteItemFromSupabase("flashcards", id);
    }

    saveDataToStorage();
    updateFlashcardStats();
    renderFlashcardCategories();
    showToast(`Card excluído.`, "success");

    // Se estava no modo estudo/revisão, ajusta
    if (currentReviewCards.length > 0) {
      currentReviewCards = currentReviewCards.filter((c) => c.id !== id);
      if (currentCardIndex >= currentReviewCards.length) {
        currentCardIndex = Math.max(0, currentReviewCards.length - 1);
      }
      if (currentReviewCards.length === 0) {
        endReview();
      } else {
        showCard(currentCardIndex);
      }
    }
  }
}

function startCardReview() {
  isStudyMode = false;
  currentReviewCards = (appData.flashcards || [])
    .filter((c) => (c.nextReview || 0) <= Date.now())
    .sort(() => Math.random() - 0.5);

  if (currentReviewCards.length === 0) {
    showToast("🎉 Nenhum card para revisar agora (SM-2)!", "success");
    return;
  }

  currentCardIndex = 0;
  setupReviewUI(false);
  showCard(currentCardIndex);
}

function startStudyMode(category = null) {
  isStudyMode = true;
  if (category) {
    currentReviewCards = (appData.flashcards || []).filter(
      (c) => c.category === category
    );
    if (currentReviewCards.length === 0) {
      showToast(`Nenhum card na categoria "${category}".`, "info");
      return;
    }
  } else {
    currentReviewCards = [...(appData.flashcards || [])];
    if (currentReviewCards.length === 0) {
      showToast("Nenhum flashcard criado ainda.", "info");
      return;
    }
  }

  currentReviewCards.sort(
    (a, b) =>
      (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
  );

  currentCardIndex = 0;
  setupReviewUI(true);
  showCard(currentCardIndex);
}

function toggleStudyMode(forceStudyMode = false) {
  if (forceStudyMode || !isStudyMode) {
    startStudyMode();
  } else {
    endReview();
  }
}

function setupReviewUI(studyMode) {
  const reviewArea = document.getElementById("reviewArea");
  const reviewControls = document.getElementById("reviewControls");
  const studyControls = document.getElementById("studyControls");
  const reviewModeTitle = document.getElementById("reviewModeTitle");

  if (reviewArea) reviewArea.style.display = "block";
  if (reviewModeTitle)
    reviewModeTitle.textContent = studyMode
      ? "Modo Estudo Livre"
      : "Revisão Diária (SM-2)";

  if (reviewControls)
    reviewControls.style.display = studyMode ? "none" : "none"; // Esconde até virar
  if (studyControls) studyControls.style.display = studyMode ? "flex" : "none";
}

function showCard(index) {
  if (
    !currentReviewCards ||
    currentReviewCards.length === 0 ||
    index < 0 ||
    index >= currentReviewCards.length
  ) {
    endReview();
    return;
  }

  currentCardIndex = index;
  const card = currentReviewCards[index];
  window.currentStudyCardId = card.id;

  const cardElement = document.getElementById("flashcard");
  const frontEl = document.getElementById("cardFront");
  const backEl = document.getElementById("cardBack");
  const indexEl = document.getElementById("currentCardIndex");
  const totalEl = document.getElementById("totalReviewCards");
  const hintEl = document.getElementById("flashcardHint");

  cardElement?.classList.remove("flipped");
  currentFlippedCard = false;

  if (frontEl) frontEl.innerHTML = `<p>${card.front}</p>`;
  if (backEl) backEl.innerHTML = `<p>${card.back}</p>`;

  if (indexEl) indexEl.textContent = index + 1;
  if (totalEl) totalEl.textContent = currentReviewCards.length;
  if (hintEl) hintEl.style.display = "block";

  const reviewControls = document.getElementById("reviewControls");
  if (!isStudyMode && reviewControls) {
    reviewControls.style.display = "none";
  }
  updateRatingTimes(card);
}

function flipCard() {
  const cardElement = document.getElementById("flashcard");
  const hintEl = document.getElementById("flashcardHint");
  const reviewControls = document.getElementById("reviewControls");

  cardElement?.classList.toggle("flipped");
  currentFlippedCard = !currentFlippedCard;

  if (hintEl) hintEl.style.display = "none";

  if (!isStudyMode && currentFlippedCard && reviewControls) {
    reviewControls.style.display = "flex";
  } else if (reviewControls) {
    reviewControls.style.display = "none";
  }
}

function rateCard(rating) {
  if (isStudyMode || !currentFlippedCard) return;

  const card = currentReviewCards[currentCardIndex];
  if (!card) return;

  let ease = card.ease || 2.5;
  let interval = card.interval || 1;
  let reviews = card.reviews || 0;

  if (rating >= 2) {
    if (reviews === 0) {
      interval = 1;
    } else if (reviews === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * ease);
    }
    reviews++;
    ease = ease + (0.1 - (3 - rating) * (0.08 + (3 - rating) * 0.02));
  } else {
    interval = 1;
    reviews = 0;
    ease = ease - 0.2;
  }

  ease = Math.max(1.3, ease);
  interval = Math.max(1, interval);

  const nextReviewTimestamp = Date.now() + interval * 24 * 60 * 60 * 1000;

  const cardIndexInData = appData.flashcards.findIndex((c) => c.id === card.id);
  if (cardIndexInData > -1) {
    appData.flashcards[cardIndexInData] = {
      ...appData.flashcards[cardIndexInData],
      nextReview: nextReviewTimestamp,
      interval: interval,
      ease: ease,
      reviews: reviews,
      lastReviewed: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (appData.settings.useSupabase && window.supabase) {
      updateItemInSupabase("flashcards", card.id, {
        next_review: new Date(nextReviewTimestamp).toISOString(),
        interval: interval,
        ease: ease,
        reviews: reviews,
        last_reviewed: new Date().toISOString()
      });
    }

    addXP(5, "Card revisado (SM-2)");
    saveDataToStorage();
    updateFlashcardStats();
    renderDailyMissions();
    checkAchievements(); // <-- VERIFICA CONQUISTAS DE CARD

    currentCardIndex++;
    showCard(currentCardIndex);
  } else {
    console.error("Card não encontrado em appData para atualizar.");
    showToast("Erro ao atualizar o card.", "error");
  }
}

function updateRatingTimes(card) {
  if (isStudyMode) return;

  const ease = card.ease || 2.5;
  let interval = card.interval || 1;
  let reviews = card.reviews || 0;

  let goodInterval;
  if (reviews === 0) goodInterval = 1;
  else if (reviews === 1) goodInterval = 6;
  else goodInterval = Math.round(interval * ease);
  goodInterval = Math.max(1, goodInterval);

  let easyEase = ease + 0.15;
  easyEase = Math.max(1.3, easyEase);
  let easyInterval;
  if (reviews === 0) easyInterval = 4;
  else easyInterval = Math.round(interval * easyEase);
  easyInterval = Math.max(goodInterval + 1, easyInterval);

  const hardInterval = 1;

  const formatTime = (days) => {
    if (days < 1) return "< 1d";
    if (days < 30) return `${Math.round(days)}d`;
    if (days < 365) return `${Math.round(days / 30)}m`;
    return `${Math.round(days / 365)}a`;
  };

  const hardTimeEl = document.getElementById("rateHardTime");
  const goodTimeEl = document.getElementById("rateGoodTime");
  const easyTimeEl = document.getElementById("rateEasyTime");

  if (hardTimeEl) hardTimeEl.textContent = formatTime(hardInterval);
  if (goodTimeEl) goodTimeEl.textContent = formatTime(goodInterval);
  if (easyTimeEl) easyTimeEl.textContent = formatTime(easyInterval);
}

function navigateStudyCard(direction) {
  if (!isStudyMode) return;
  const newIndex = currentCardIndex + direction;

  if (newIndex < 0) {
    showCard(currentReviewCards.length - 1);
  } else if (newIndex >= currentReviewCards.length) {
    showCard(0);
  } else {
    showCard(newIndex);
  }
}

function endReview() {
  const reviewArea = document.getElementById("reviewArea");
  if (reviewArea) reviewArea.style.display = "none";

  const mode = isStudyMode ? "Estudo Livre" : "Revisão Diária";
  const reviewedCount = isStudyMode
    ? currentReviewCards.length
    : currentCardIndex;

  if (reviewedCount > 0) {
    showToast(`📚 ${mode} finalizado! ${reviewedCount} cards vistos.`, "info");
  }

  currentReviewCards = [];
  currentCardIndex = 0;
  isStudyMode = false;
  currentFlippedCard = false;
  window.currentStudyCardId = null;

  updateFlashcardStats();
}

// === EXPORTS ===
window.updateFlashcardStats = updateFlashcardStats;
window.renderFlashcardCategories = renderFlashcardCategories;
window.showFlashcardForm = showFlashcardForm;
window.hideFlashcardForm = hideFlashcardForm;
window.saveFlashcard = saveFlashcard;
window.deleteFlashcard = deleteFlashcard;
window.viewCategoryCards = viewCategoryCards;
window.startCardReview = startCardReview;
window.startStudyMode = startStudyMode;
window.toggleStudyMode = toggleStudyMode;
window.flipCard = flipCard;
window.rateCard = rateCard;
window.navigateStudyCard = navigateStudyCard;
window.endReview = endReview;

console.log("✅ Módulo Flashcards (v5.3.4 - Correção Forms) carregado.");