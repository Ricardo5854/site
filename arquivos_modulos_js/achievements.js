// ================================
// MODULE V7.0 - ACHIEVEMENTS.JS (EXPANSÃO MASSIVA)
// Lógica da aba Conquistas (Total: 59 conquistas)
// ================================

function checkAchievements() {
  const achievementsList = [
    // --- NÍVEL & STREAK (6) ---
    {
      id: "level_5",
      name: "⭐ Recruta",
      desc: "Alcance o level 5",
      xp: 50,
      check: () => appData.user.level >= 5,
    },
    {
      id: "level_10",
      name: "🌟 Agente",
      desc: "Alcance o level 10",
      xp: 100,
      check: () => appData.user.level >= 10,
    },
    {
      id: "level_20",
      name: "🎖️ Veterano",
      desc: "Alcance o level 20",
      xp: 200,
      check: () => appData.user.level >= 20,
    },
    {
      id: "level_50",
      name: "💀 Elite",
      desc: "Alcance o level 50. Você é uma lenda.",
      xp: 1000,
      check: () => appData.user.level >= 50,
    },
    {
      id: "week_streak",
      name: "🔥 Semana Quente",
      desc: "Mantenha um streak de 7 dias",
      xp: 100,
      check: () => appData.user.streak >= 7,
    },
    {
      id: "month_streak",
      name: "🏆 Imparável",
      desc: "Mantenha um streak de 30 dias",
      xp: 300,
      check: () => appData.user.streak >= 30,
    },

    // --- LABS (8) ---
    {
      id: "first_lab",
      name: "🔬 Primeiro Lab",
      desc: "Complete seu primeiro lab",
      xp: 50,
      check: () => appData.progress.totalLabs >= 1,
    },
    {
      id: "10_labs",
      name: "💪 10 Labs",
      desc: "Complete 10 labs",
      xp: 100,
      check: () => appData.progress.totalLabs >= 10,
    },
    {
      id: "50_labs",
      name: "🎯 50 Labs",
      desc: "Complete 50 labs",
      xp: 250,
      check: () => appData.progress.totalLabs >= 50,
    },
    {
      id: "100_labs",
      name: "🏴‍☠️ Mestre dos Labs",
      desc: "Complete 100 labs. Uau.",
      xp: 500,
      check: () => appData.progress.totalLabs >= 100,
    },
    {
      id: "first_lab_easy",
      name: "👟 Primeiro Passo",
      desc: "Complete seu primeiro lab 'Fácil'",
      xp: 20,
      check: () => (appData.labs || []).some(l => l.status === 'Completo' && l.difficulty === 'Fácil'),
    },
    {
      id: "first_lab_medium",
      name: "🧗 Desafiante",
      desc: "Complete seu primeiro lab 'Médio'",
      xp: 50,
      check: () => (appData.labs || []).some(l => l.status === 'Completo' && l.difficulty === 'Médio'),
    },
    {
      id: "first_lab_hard",
      name: "🤯 Insistente",
      desc: "Complete seu primeiro lab 'Difícil'",
      xp: 100,
      check: () => (appData.labs || []).some(l => l.status === 'Completo' && l.difficulty === 'Difícil'),
    },
    {
      id: "first_lab_insane",
      name: "🔥 Lenda Viva",
      desc: "Complete seu primeiro lab 'Insano'",
      xp: 300,
      check: () => (appData.labs || []).some(l => l.status === 'Completo' && l.difficulty === 'Insano'),
    },

    // --- HORAS E TEMPO (4) ---
    {
      id: "10_hours",
      name: "⏰ Dedicado",
      desc: "Estude 10 horas",
      xp: 50,
      check: () => appData.progress.totalHours >= 10,
    },
    {
      id: "100_hours",
      name: "⏳ Investido",
      desc: "Estude 100 horas",
      xp: 150,
      check: () => appData.progress.totalHours >= 100,
    },
    {
      id: "500_hours",
      name: "⌛ Mestre do Tempo",
      desc: "Estude 500 horas",
      xp: 500,
      check: () => appData.progress.totalHours >= 500,
    },
    {
      id: "night_owl",
      name: "🦉 Coruja Noturna",
      desc: "Estude depois da meia-noite",
      xp: 50,
      check: () => checkNightOwl(),
    },

    // --- FLASHCARDS (6) ---
    {
      id: "10_cards",
      name: "📚 10 Cards",
      desc: "Crie 10 flashcards",
      xp: 20,
      check: () => (appData.flashcards || []).length >= 10,
    },
    {
      id: "50_cards",
      name: "🧠 50 Cards",
      desc: "Crie 50 flashcards",
      xp: 50,
      check: () => (appData.flashcards || []).length >= 50,
    },
    {
      id: "100_cards",
      name: "🗃️ Arquivista",
      desc: "Crie 100 flashcards",
      xp: 100,
      check: () => (appData.flashcards || []).length >= 100,
    },
    {
      id: "first_review",
      name: "💡 Primeira Revisão",
      desc: "Complete sua primeira sessão de revisão (SM-2)",
      xp: 30,
      check: () => (appData.flashcards || []).some(c => c.reviews > 0),
    },
    {
      id: "100_reviews",
      name: "🔄 Mestre da Memória",
      desc: "Revise 100 cards (total de revisões SM-2)",
      xp: 100,
      check: () => (appData.flashcards || []).reduce((sum, c) => sum + (c.reviews || 0), 0) >= 100,
    },
    {
      id: "first_mastered",
      name: "🎓 Dominado",
      desc: "Domine seu primeiro card (intervalo > 7 dias)",
      xp: 50,
      check: () => (appData.flashcards || []).some(c => (c.interval || 0) >= 7),
    },

    // --- POMODORO (4) ---
    {
      id: "first_pomodoro",
      name: "🍅 Foco Inicial",
      desc: "Complete seu primeiro Pomodoro",
      xp: 25,
      check: () =>
        (appData.pomodoros || []).filter((p) => p.completed).length >= 1,
    },
    {
      id: "10_pomodoros",
      name: "⏱️ Focado",
      desc: "Complete 10 Pomodoros",
      xp: 50,
      check: () =>
        (appData.pomodoros || []).filter((p) => p.completed).length >= 10,
    },
    {
      id: "50_pomodoros",
      name: "🧘 Mestre do Foco",
      desc: "Complete 50 Pomodoros",
      xp: 150,
      check: () =>
        (appData.pomodoros || []).filter((p) => p.completed).length >= 50,
    },
    {
      id: "100_pomodoros",
      name: "⌛ Zen",
      desc: "Complete 100 Pomodoros",
      xp: 300,
      check: () =>
        (appData.pomodoros || []).filter((p) => p.completed).length >= 100,
    },

    // --- PROJETOS, ERROS, NOTAS (8) ---
    {
      id: "first_project",
      name: "💻 Construtor",
      desc: "Adicione seu primeiro projeto",
      xp: 40,
      check: () => (appData.projects || []).length >= 1,
    },
    {
      id: "5_projects",
      name: "🛠️ Engenheiro",
      desc: "Adicione 5 projetos ao seu portfólio",
      xp: 100,
      check: () => (appData.projects || []).length >= 5,
    },
    {
      id: "first_error",
      name: "💡 Lição Aprendida",
      desc: "Registre seu primeiro erro (80/20)",
      xp: 30,
      check: () => (appData.errors || []).length >= 1,
    },
    {
      id: "10_errors",
      name: "🧐 Analista",
      desc: "Registre 10 erros",
      xp: 50,
      check: () => (appData.errors || []).length >= 10,
    },
    {
      id: "error_reviewed",
      name: "🔄 Revisor",
      desc: "Revise um erro registrado",
      xp: 50,
      check: () => (appData.errors || []).some((e) => e.reviewed),
    },
    {
      id: "all_errors_reviewed",
      name: "✅ Log Limpo",
      desc: "Revise TODOS os erros pendentes",
      xp: 150,
      check: () => (appData.errors || []).length > 0 && (appData.errors || []).every((e) => e.reviewed),
    },
    {
      id: "first_note",
      name: "📝 Anotado!",
      desc: "Crie sua primeira nota rápida",
      xp: 20,
      check: () => (appData.notes || []).length >= 1,
    },
    {
      id: "50_notes",
      name: "✒️ Escriba",
      desc: "Crie 50 notas",
      xp: 100,
      check: () => (appData.notes || []).length >= 50,
    },

    // --- METAS & VAGAS (5) ---
    {
      id: "first_goal",
      name: "🗺️ Na Mira",
      desc: "Defina sua primeira meta de curto prazo",
      xp: 20,
      check: () => (appData.progress.goals.shortTerm || []).length >= 1,
    },
    {
      id: "goal_completed",
      name: "🏁 Meta Batida!",
      desc: "Complete uma meta de curto prazo",
      xp: 100,
      check: () =>
        (appData.progress.goals.shortTerm || []).some((g) => g.completed),
    },
    {
      id: "5_goals_completed",
      name: "🎯 Caçador de Metas",
      desc: "Complete 5 metas de curto prazo",
      xp: 150,
      check: () =>
        (appData.progress.goals.shortTerm || []).filter((g) => g.completed).length >= 5,
    },
    {
      id: "first_job",
      name: "👔 Primeiro Passo",
      desc: "Registre sua primeira aplicação de vaga",
      xp: 30,
      check: () => (appData.jobs || []).length >= 1,
    },
    {
      id: "job_offer",
      name: "🎉 Contratado!",
      desc: "Receba sua primeira oferta de vaga",
      xp: 1000,
      check: () => (appData.jobs || []).some(j => j.status === 'Oferta Recebida'),
    },

    // --- OUTROS (INTEGRAÇÃO) (10) ---
    {
      id: "all_missions_day_1",
      name: "💯 Missão Cumprida!",
      desc: "Complete todas as missões diárias em um dia",
      xp: 100,
      check: () => !!appData.metadata.lastMissionBonus,
    },
    {
      id: "first_log",
      name: "✍️ Diarista",
      desc: "Use o 'Log Rápido' pela primeira vez",
      xp: 10,
      check: () => (appData.dailyLogs || []).length >= 1,
    },
    {
      id: "first_resource",
      name: "📚 Bibliotecário",
      desc: "Salve seu primeiro item na Biblioteca",
      xp: 20,
      check: () => (appData.resources || []).length >= 1,
    },
    {
      id: "10_resources",
      name: "🏺 Curador",
      desc: "Salve 10 itens na Biblioteca",
      xp: 50,
      check: () => (appData.resources || []).length >= 10,
    },
    {
      id: "first_mindmap",
      name: "🕸️ Construtor de Mapas",
      desc: "Gere seu primeiro Mind Map",
      xp: 30,
      check: () => (appData.metadata.mindmapsGenerated || 0) >= 1, // (Precisamos adicionar isso)
    },
    {
      id: "first_writeup",
      name: "📑 Documentador",
      desc: "Use o template de Write-up em uma nota",
      xp: 40,
      check: () => (appData.notes || []).some(n => n.content.includes("## 🔍 1. RECONHECIMENTO")),
    },
    {
      id: "first_rias_command",
      name: "🤝 Braço Direito",
      desc: "Peça para a Rias executar uma ação (ex: 'adicionar lab')",
      xp: 50,
      check: () => (appData.metadata.riasCommandsUsed || 0) >= 1, // (Precisamos adicionar isso)
    },
    {
      id: "first_rias_quiz",
      name: "🪄 Mágica da Rias",
      desc: "Gere um Quiz (Flashcards) de um arquivo",
      xp: 75,
      check: () => (appData.metadata.riasQuizzesGenerated || 0) >= 1, // (Precisamos adicionar isso)
    },
    {
      id: "first_portfolio",
      name: "🌐 Exibicionista",
      desc: "Gere seu Portfólio HTML pela primeira vez",
      xp: 50,
      check: () => (appData.metadata.portfoliosGenerated || 0) >= 1, // (Precisamos adicionar isso)
    },
    {
      id: "first_sync",
      name: "☁️ Na Nuvem",
      desc: "Ative a sincronização com Supabase",
      xp: 100,
      check: () => appData.settings.useSupabase,
    },

    // --- IDIOMAS (8) ---
    {
      id: "lang_first_card",
      name: "🗣️ Poliglota (Iniciante)",
      desc: "Crie seu primeiro flashcard de idioma",
      xp: 20,
      check: () => (appData.flashcards || []).some(c => getLanguageCategories().includes(c.category)),
    },
    {
      id: "lang_100_cards",
      name: "🌎 Fluente",
      desc: "Crie 100 flashcards de idioma",
      xp: 100,
      check: () => (appData.flashcards || []).filter(c => getLanguageCategories().includes(c.category)).length >= 100,
    },
    {
      id: "lang_first_review",
      name: "💬 Praticante",
      desc: "Revise 10 flashcards de idioma (SM-2)",
      xp: 40,
      check: () => (appData.flashcards || []).filter(c => getLanguageCategories().includes(c.category) && (c.reviews || 0) > 0).length >= 10,
    },
    {
      id: "lang_first_mission",
      name: "🌍 Desafio Internacional",
      desc: "Complete um Desafio do Dia de Idioma",
      xp: 50,
      check: () => checkLanguageMission(), // (Precisamos adicionar isso)
    },
    {
      id: "lang_pronunciation",
      name: "🎤 Articulado",
      desc: "Use a prática de pronúncia 5 vezes",
      xp: 30,
      check: () => (appData.metadata.langPracticeSpeakCount || 0) >= 5,
    },
    {
      id: "lang_writing",
      name: "✍️ Correspondente",
      desc: "Use a prática de escrita 5 vezes",
      xp: 30,
      check: () => (appData.metadata.langPracticeWriteCount || 0) >= 5,
    },
    {
      id: "lang_scenario",
      name: "🎭 Ator",
      desc: "Complete seu primeiro cenário de conversação",
      xp: 75,
      check: () => (appData.metadata.langScenariosCompleted || 0) >= 1, // (Precisamos adicionar isso)
    },
    {
      id: "lang_path",
      name: "🗺️ Explorador",
      desc: "Complete sua primeira lição da Trilha Adaptativa",
      xp: 50,
      check: () => (appData.metadata.langPathItemsCompleted || 0) >= 1, // (Precisamos adicionar isso)
    },
  ];

  // Adiciona 'check' para novas conquistas que precisam de helpers
  if (!achievementsList.find(a => a.id === 'lang_first_mission').check) {
    achievementsList.find(a => a.id === 'lang_first_mission').check = checkLanguageMission;
  }
  
  // Atualiza a lista global de conquistas
  appData.achievements = achievementsList.map((ach) => ({
    ...ach,
    unlocked: ach.check(),
    claimed: isAchievementClaimed(ach.id),
  }));

  renderAchievements(); // Renderiza o widget do dashboard

  // Verifica se há novas conquistas para notificar e dar XP
  appData.achievements.forEach((ach) => {
    if (ach.unlocked && !ach.claimed) {
      showToast(`🏆 Conquista desbloqueada: ${ach.name}!`, "success");
      addXP(ach.xp, `Conquista: ${ach.name}`);
      claimAchievement(ach.id); // Marca como resgatada
    }
  });
}

// ================================
// HELPER FUNCTIONS (NOVAS E ANTIGAS)
// ================================

function checkNightOwl() {
  return (appData.pomodoros || []).some((p) => {
    if (!p.date) return false;
    try {
      const hour = new Date(p.date).getHours();
      return hour >= 0 && hour < 6;
    } catch (e) {
      return false;
    }
  });
}

function isAchievementClaimed(id) {
  return appData.metadata.claimedAchievements?.includes(id) || false;
}

function claimAchievement(id) {
  if (!appData.metadata.claimedAchievements) {
    appData.metadata.claimedAchievements = [];
  }
  if (!appData.metadata.claimedAchievements.includes(id)) {
    appData.metadata.claimedAchievements.push(id);
    const achIndex = appData.achievements.findIndex((a) => a.id === id);
    if (achIndex > -1) {
      appData.achievements[achIndex].claimed = true;
    }
    saveDataToStorage();
  }
}

// Renderiza o widget do Dashboard
function renderAchievements() {
  const container = document.getElementById("achievementsGrid");
  if (!container) return;

  const recentAchievements = (appData.achievements || [])
    .filter((a) => a.unlocked)
    .sort((a, b) => {
      const aClaimedIndex = (
        appData.metadata.claimedAchievements || []
      ).indexOf(a.id);
      const bClaimedIndex = (
        appData.metadata.claimedAchievements || []
      ).indexOf(b.id);
      if (aClaimedIndex === -1 && bClaimedIndex === -1) return 0;
      if (aClaimedIndex === -1) return -1;
      if (bClaimedIndex === -1) return 1;
      return bClaimedIndex - aClaimedIndex;
    })
    .slice(0, 6); // Limita a 6 no widget

  if (recentAchievements.length === 0) {
    container.innerHTML =
      '<p class="text-muted text-center" style="font-size: 0.85rem;">Nenhuma conquista desbloqueada ainda.</p>';
    return;
  }

  container.innerHTML = recentAchievements
    .map(
      (ach) => `
        <div class="achievement-item ${ach.unlocked ? "" : "locked"}" title="${
        ach.desc
      } (+${ach.xp} XP)">
            <div class="achievement-icon">${
              ach.name.match(/\p{Emoji}/u)?.[0] || ach.name[0]
            }</div>
            <div class="achievement-name">${ach.name}</div>
            ${
              !ach.claimed
                ? '<span class="new-achievement-badge">Nova!</span>'
                : ""
            }
        </div>
    `
    )
    .join("");
}

// Renderiza a página completa da aba "Achievements"
function renderAllAchievements() {
  const container = document.getElementById("allAchievementsGrid");
  if (!container) return;

  // 1. Mostrar o "Skeleton Loading" (layout de grid)
  showLoadingSkeleton("allAchievementsGrid", 12, true);

  // 2. Atrasar a renderização real
  setTimeout(() => {
    checkAchievements(); // Garante que os dados estão atualizados

    const allAchievements = appData.achievements || [];

    if (allAchievements.length === 0) {
      container.innerHTML =
        '<p class="text-muted text-center">Nenhuma conquista definida.</p>';
      return;
    }

    allAchievements.sort((a, b) => (b.unlocked ? 1 : 0) - (a.unlocked ? 1 : 0));

    container.innerHTML = allAchievements
      .map(
        (ach) => `
        <div class="achievement-item fade-in-item ${
          ach.unlocked ? "" : "locked"
        }" title="${ach.desc} ${
          ach.unlocked
            ? `(+${ach.xp} XP - ${ach.claimed ? "Resgatado" : "Disponível"})`
            : ""
        }">
             <div class="achievement-icon">${
               ach.name.match(/\p{Emoji}/u)?.[0] || ach.name[0]
             }</div>
            <div class="achievement-name">${ach.name}</div>
            <div class="achievement-desc">${ach.desc}</div>
             ${
               ach.unlocked
                 ? `<span class="unlocked-badge"><i class="fas fa-check"></i> Desbloqueado</span>`
                 : ""
             }
            ${
              ach.unlocked && !ach.claimed
                ? '<span class="new-achievement-badge">Nova!</span>'
                : ""
            }
        </div>
    `
      )
      .join("");

    // 3. Aplicar a animação de fade-in em cascata (Stagger)
    applyStaggeredFadeIn("allAchievementsGrid", ".achievement-item");
  }, 250); // 250ms de delay
}

// ================================
// NOVOS HELPERS (v7.0)
// ================================

/**
 * Helper para a conquista de missão de idioma.
 */
function checkLanguageMission() {
  const today = new Date().toISOString().split("T")[0];
  const missionId = "lang_review_10"; // (Deve corresponder ao ID em languages.js)
  const missionKey = `langMission_${missionId}_${today}`;
  return localStorage.getItem(missionKey) === "true";
}

/**
 * Helper para pegar categorias de idioma (copiado de languages.js para evitar dependência)
 */
function getLanguageCategories() {
  const categories = (appData.flashcards || []).map((c) => c.category);
  const uniqueCategories = [...new Set(categories)];
  const blockList = [
    "Sem Categoria", "Geral", "Pentest",
    "Redes", "Web Security", "Linux", "Windows", "Nmap", "Burp Suite",
  ];
  return uniqueCategories.filter(
    (c) => c && !blockList.includes(c) && isNaN(c)
  );
}


// === EXPORTS ===
window.checkAchievements = checkAchievements;
window.renderAchievements = renderAchievements;
window.renderAllAchievements = renderAllAchievements;
window.claimAchievement = claimAchievement;
window.isAchievementClaimed = isAchievementClaimed;
window.checkNightOwl = checkNightOwl;

console.log("✅ Módulo Conquistas (v7.0 - 59 Conquistas) carregado.");