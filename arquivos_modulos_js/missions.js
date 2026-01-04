// ================================================
// MISSIONS.JS V1.0 - Sistema Completo de Missões
// ================================================
// ✅ Missões Ativas: Geradas automaticamente
// ✅ Missão Prioritária: Apenas pela Rias (1 requisição)
// ✅ Modal: Todas as missões (disponíveis + completas)
// ✅ Integração: Labs, Flashcards, Notas, Erros, Projetos, Idiomas
// ✅ XP automático ao completar
// ================================================

// ====================================
// TEMPLATES DE MISSÕES AUTOMÁTICAS
// ====================================

const MISSION_TEMPLATES = {
  // === LABS ===
  lab_medium: [
    {
      title: "Domínio de Labs Intermediários",
      description: "Complete 3 labs de dificuldade média para aprimorar suas habilidades práticas",
      type: "lab_completion",
      difficulty: "medium",
      goal_value: 3,
      xp: 150
    },
    {
      title: "Especialista em Penetration Testing",
      description: "Complete 5 labs para se tornar um especialista em testes de penetração",
      type: "lab_completion",
      difficulty: "medium",
      goal_value: 5,
      xp: 200
    },
    {
      title: "Jornada do Hacker Ético",
      description: "Resolva 2 labs para aprimorar suas técnicas de hacking ético",
      type: "lab_completion",
      difficulty: "medium",
      goal_value: 2,
      xp: 120
    }
  ],
  
  lab_hard: [
    {
      title: "Desafio Supremo: Labs Avançados",
      description: "Conclua 3 labs de alta dificuldade e prove sua maestria técnica",
      type: "lab_completion",
      difficulty: "hard",
      goal_value: 3,
      xp: 300
    },
    {
      title: "Elite Hacker: 5 Labs Difíceis",
      description: "Enfrente 5 labs complexos e alcance o nível elite",
      type: "lab_completion",
      difficulty: "hard",
      goal_value: 5,
      xp: 450
    }
  ],
  
  // === FLASHCARDS ===
  flashcard_medium: [
    {
      title: "Mestre da Memória",
      description: "Revise 20 flashcards para consolidar seu conhecimento",
      type: "flashcard_review",
      difficulty: "medium",
      goal_value: 20,
      xp: 100
    },
    {
      title: "Revisão Estratégica",
      description: "Complete 30 flashcards e fortaleça sua retenção",
      type: "flashcard_review",
      difficulty: "medium",
      goal_value: 30,
      xp: 140
    }
  ],
  
  flashcard_hard: [
    {
      title: "Campeão de Revisão",
      description: "Revise 50 flashcards em um dia para domínio total",
      type: "flashcard_review",
      difficulty: "hard",
      goal_value: 50,
      xp: 250
    }
  ],
  
  // === NOTAS ===
  notes_medium: [
    {
      title: "Documentador Profissional",
      description: "Crie 5 notas técnicas bem estruturadas",
      type: "note_taking",
      difficulty: "medium",
      goal_value: 5,
      xp: 120
    },
    {
      title: "Biblioteca do Conhecimento",
      description: "Adicione 10 notas para construir sua base de conhecimento",
      type: "note_taking",
      difficulty: "medium",
      goal_value: 10,
      xp: 180
    }
  ],
  
  notes_hard: [
    {
      title: "Enciclopédia Pessoal",
      description: "Crie 15 notas técnicas detalhadas",
      type: "note_taking",
      difficulty: "hard",
      goal_value: 15,
      xp: 280
    }
  ],
  
  // === ERROS ===
  errors_medium: [
    {
      title: "Exterminador de Bugs",
      description: "Resolva 3 erros rastreados",
      type: "error_tracking",
      difficulty: "medium",
      goal_value: 3,
      xp: 130
    },
    {
      title: "Debugger Expert",
      description: "Corrija 5 erros e mantenha seu código limpo",
      type: "error_tracking",
      difficulty: "medium",
      goal_value: 5,
      xp: 190
    }
  ],
  
  errors_hard: [
    {
      title: "Mestre da Depuração",
      description: "Resolva 8 erros complexos",
      type: "error_tracking",
      difficulty: "hard",
      goal_value: 8,
      xp: 320
    }
  ],
  
  // === PROJETOS ===
  projects_medium: [
    {
      title: "Construtor de Projetos",
      description: "Crie 2 novos projetos práticos",
      type: "project_creation",
      difficulty: "medium",
      goal_value: 2,
      xp: 160
    },
    {
      title: "Portfolio em Expansão",
      description: "Adicione 3 projetos ao seu portfólio",
      type: "project_creation",
      difficulty: "medium",
      goal_value: 3,
      xp: 220
    }
  ],
  
  projects_hard: [
    {
      title: "Arquiteto de Soluções",
      description: "Desenvolva 5 projetos complexos",
      type: "project_creation",
      difficulty: "hard",
      goal_value: 5,
      xp: 400
    }
  ],
  
  // === IDIOMAS ===
  languages_medium: [
    {
      title: "Poliglota Tech",
      description: "Pratique 3 idiomas para melhorar comunicação técnica",
      type: "language_practice",
      difficulty: "medium",
      goal_value: 3,
      xp: 140
    }
  ],
  
  languages_hard: [
    {
      title: "Mestre Multilíngue",
      description: "Domine 5 idiomas para documentação internacional",
      type: "language_practice",
      difficulty: "hard",
      goal_value: 5,
      xp: 300
    }
  ],
  
  // === HORAS DE ESTUDO ===
  study_medium: [
    {
      title: "Maratona de Estudos",
      description: "Acumule 10 horas de estudo dedicado",
      type: "study_hours",
      difficulty: "medium",
      goal_value: 10,
      xp: 150
    },
    {
      title: "Dedicação Extrema",
      description: "Estude por 15 horas e comprove sua determinação",
      type: "study_hours",
      difficulty: "medium",
      goal_value: 15,
      xp: 200
    }
  ],
  
  study_hard: [
    {
      title: "Guerreiro do Conhecimento",
      description: "Alcance 25 horas de estudo intensivo",
      type: "study_hours",
      difficulty: "hard",
      goal_value: 25,
      xp: 350
    }
  ]
};

// ====================================
// SISTEMA DE GERAÇÃO AUTOMÁTICA
// ====================================

class MissionManager {
  constructor() {
    this.MIN_ACTIVE_MISSIONS = 5;
    this.MAX_ACTIVE_MISSIONS = 8;
    this.usedTemplates = new Set();
  }
  
  /**
   * Inicializa missões automáticas se necessário
   */
  initialize() {
    if (!appData.customMissions) {
      appData.customMissions = [];
    }
    
    // Separa missões por tipo
    const missions = appData.customMissions;
    const priorityMissions = missions.filter(m => m.isPriority);
    const activeMissions = missions.filter(m => !m.isPriority && !m.is_completed);
    
    console.log(`📊 Missões - Prioritárias: ${priorityMissions.length}, Ativas: ${activeMissions.length}`);
    
    // Gera missões ativas se necessário
    if (activeMissions.length < this.MIN_ACTIVE_MISSIONS) {
      const needed = this.MIN_ACTIVE_MISSIONS - activeMissions.length;
      this.generateActiveMissions(needed);
    }
  }
  
  /**
   * Gera missões ativas automaticamente
   */
  generateActiveMissions(count = 1) {
    console.log(`🎯 Gerando ${count} missões ativas...`);
    
    const allTemplates = [];
    for (const category in MISSION_TEMPLATES) {
      allTemplates.push(...MISSION_TEMPLATES[category].map(t => ({...t, category})));
    }
    
    // Remove templates já usados
    const availableTemplates = allTemplates.filter(t => {
      const key = `${t.category}_${t.title}`;
      return !this.usedTemplates.has(key);
    });
    
    // Se não há templates disponíveis, reseta
    if (availableTemplates.length === 0) {
      this.usedTemplates.clear();
      return this.generateActiveMissions(count);
    }
    
    // Seleciona templates aleatórios
    for (let i = 0; i < count && i < availableTemplates.length; i++) {
      const randomIndex = Math.floor(Math.random() * availableTemplates.length);
      const template = availableTemplates.splice(randomIndex, 1)[0];
      
      const mission = {
        id: Date.now() + i,
        title: template.title,
        description: template.description,
        type: template.type,
        difficulty: template.difficulty,
        goal_value: template.goal_value,
        current_progress: 0,
        xp: template.xp,
        is_completed: false,
        is_claimed: false,
        isPriority: false,
        date: new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      appData.customMissions.push(mission);
      this.usedTemplates.add(`${template.category}_${template.title}`);
      
      console.log(`✅ Missão ativa criada: ${mission.title} (+${mission.xp} XP)`);
    }
    
    saveDataToStorage();
    this.updateUI();
  }
  
  /**
   * Verifica progresso de todas as missões
   */
  async checkProgress() {
    const missions = appData.customMissions || [];
    let updated = false;
    
    for (const mission of missions) {
      if (mission.is_completed) continue;
      
      const previousProgress = mission.current_progress || 0;
      let currentProgress = 0;
      
      // Calcula progresso baseado no tipo
      switch(mission.type) {
        case 'lab_completion':
          currentProgress = (appData.labs || []).filter(l => l.status === 'Completo').length;
          break;
          
        case 'study_hours':
          currentProgress = Math.floor(appData.progress?.totalHours || 0);
          break;
          
        case 'flashcard_review':
          const today = new Date().toISOString().split('T')[0];
          currentProgress = (appData.flashcards || []).filter(c => {
            return c.lastReview && c.lastReview.startsWith(today);
          }).length;
          break;
          
        case 'goal_completion':
          currentProgress = (appData.progress?.goals?.shortTerm || []).filter(g => g.completed).length;
          break;
          
        case 'project_creation':
          currentProgress = (appData.projects || []).length;
          break;
          
        case 'note_taking':
          currentProgress = (appData.notes || []).length;
          break;
          
        case 'error_tracking':
          currentProgress = (appData.errors || []).filter(e => e.status === 'Resolvido').length;
          break;
          
        case 'language_practice':
          currentProgress = (appData.languages || []).filter(l => l.practiced).length;
          break;
          
        default:
          currentProgress = mission.current_progress || 0;
      }
      
      mission.current_progress = currentProgress;
      
      // Detecta progresso
      if (currentProgress > previousProgress) {
        updated = true;
        console.log(`📈 ${mission.title}: ${previousProgress} → ${currentProgress}/${mission.goal_value}`);
      }
      
      // Completa missão
      if (currentProgress >= mission.goal_value && !mission.is_completed) {
        mission.is_completed = true;
        mission.is_claimed = true;
        updated = true;
        
        // Adiciona XP
        if (typeof addXP === 'function') {
          addXP(mission.xp, `Missão completada: ${mission.title}`);
        }
        
        // Verifica conquistas
        if (typeof checkAchievements === 'function') {
          checkAchievements();
        }
        
        showToast(`🎉 Missão Completada!\n${mission.title}\n+${mission.xp} XP`, 'success');
        console.log(`✅ COMPLETOU: ${mission.title} (+${mission.xp} XP)`);
        
        // Gera nova missão ativa automaticamente se não for prioritária
        if (!mission.isPriority) {
          setTimeout(() => {
            this.generateActiveMissions(1);
            showToast('🆕 Nova missão ativa disponível!', 'info');
          }, 2000);
        }
      }
    }
    
    if (updated) {
      saveDataToStorage();
      this.updateUI();
    }
    
    return updated;
  }
  
  /**
   * Cria missão prioritária via Rias
   */
  async requestPriorityMission() {
    showToast("🤖 Abrindo chat com Rias para criar missão prioritária...", 'info');
    
    if (typeof toggleAIChat === 'function') {
      toggleAIChat();
      
      setTimeout(() => {
        const chatInput = document.getElementById('aiChatInput');
        if (chatInput) {
          const prompt = `Crie UMA missão prioritária desafiadora usando a função addCustomMission. Analise meu progresso (labs: ${(appData.labs || []).filter(l => l.status === 'Completo').length}, horas: ${Math.floor(appData.progress?.totalHours || 0)}, level: ${appData.user?.level || 1}) e crie algo alcançável mas estimulante. IMPORTANTE: Marque como isPriority: true e defina XP entre 200-500.`;
          
          chatInput.value = prompt;
          
          if (typeof sendAIChatMessage === 'function') {
            setTimeout(() => {
              sendAIChatMessage();
              showToast("💬 Rias está criando sua missão prioritária...", 'info');
            }, 300);
          }
        }
      }, 500);
    }
  }
  
  /**
   * Obtém missão prioritária atual
   */
  getPriorityMission() {
    const missions = appData.customMissions || [];
    return missions.find(m => m.isPriority && !m.is_completed) || null;
  }
  
  /**
   * Obtém missões ativas (não prioritárias)
   */
  getActiveMissions(limit = 5) {
    const missions = appData.customMissions || [];
    return missions.filter(m => !m.isPriority && !m.is_completed).slice(0, limit);
  }
  
  /**
   * Obtém missões completadas
   */
  getCompletedMissions() {
    const missions = appData.customMissions || [];
    return missions.filter(m => m.is_completed).sort((a, b) => {
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
  }
  
  /**
   * Obtém missão por ID
   */
  getMissionById(id) {
    const missions = appData.customMissions || [];
    return missions.find(m => m.id == id) || null;
  }
  
  /**
   * Atualiza UI do dashboard
   */
  updateUI() {
    if (typeof renderHeroMission === 'function') {
      renderHeroMission();
    }
    if (typeof renderActiveMissions === 'function') {
      renderActiveMissions();
    }
  }
}

// ====================================
// MODAL DE TODAS AS MISSÕES
// ====================================

function openAllMissionsModal() {
  if (window.allMissionsModalOpen) {
    window.allMissionsModalOpen.remove();
  }
  
  const manager = window.missionManager;
  const activeMissions = (appData.customMissions || []).filter(m => !m.is_completed);
  const completedMissions = manager.getCompletedMissions();
  
  const modal = document.createElement('div');
  modal.className = 'all-missions-modal-overlay';
  modal.innerHTML = `
    <div class="all-missions-modal-content glass-panel">
      <div class="all-missions-header">
        <h2><i class="fas fa-list-check"></i> Todas as Missões</h2>
        <button class="btn-icon" onclick="closeAllMissionsModal()">
          <i class="fas fa-times"></i>
        </button>
      </div>
      
      <div class="all-missions-tabs">
        <button class="tab-btn active" onclick="switchAllMissionsTab('active')">
          <i class="fas fa-clock"></i>
          Ativas (${activeMissions.length})
        </button>
        <button class="tab-btn" onclick="switchAllMissionsTab('completed')">
          <i class="fas fa-check-circle"></i>
          Completas (${completedMissions.length})
        </button>
      </div>
      
      <div class="all-missions-body">
        <div id="activeMissionsTab" class="missions-tab-content active">
          ${renderMissionsList(activeMissions, false)}
        </div>
        <div id="completedMissionsTab" class="missions-tab-content">
          ${renderMissionsList(completedMissions, true)}
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  window.allMissionsModalOpen = modal;
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeAllMissionsModal();
  });
}

function closeAllMissionsModal() {
  if (window.allMissionsModalOpen) {
    window.allMissionsModalOpen.remove();
    window.allMissionsModalOpen = null;
  }
}

function switchAllMissionsTab(tab) {
  // Atualiza botões
  document.querySelectorAll('.all-missions-tabs .tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  event.target.closest('.tab-btn').classList.add('active');
  
  // Atualiza conteúdo
  document.querySelectorAll('.missions-tab-content').forEach(content => {
    content.classList.remove('active');
  });
  
  if (tab === 'active') {
    document.getElementById('activeMissionsTab').classList.add('active');
  } else {
    document.getElementById('completedMissionsTab').classList.add('active');
  }
}

function renderMissionsList(missions, isCompleted) {
  if (missions.length === 0) {
    return `
      <div class="missions-empty">
        <i class="fas fa-inbox"></i>
        <p>${isCompleted ? 'Nenhuma missão completada ainda' : 'Nenhuma missão ativa'}</p>
      </div>
    `;
  }
  
  return missions.map((mission, index) => {
    const progress = Math.min(Math.round((mission.current_progress / mission.goal_value) * 100), 100);
    
    const typeIcons = {
      'lab_completion': 'fa-flask',
      'study_hours': 'fa-clock',
      'flashcard_review': 'fa-brain',
      'goal_completion': 'fa-bullseye',
      'project_creation': 'fa-diagram-project',
      'note_taking': 'fa-sticky-note',
      'error_tracking': 'fa-bug',
      'language_practice': 'fa-language'
    };
    
    const difficultyColors = {
      'medium': '#fbbf24',
      'hard': '#ef4444'
    };
    
    return `
      <div class="mission-card-item ${isCompleted ? 'completed' : ''}" 
           onclick="openMissionModal('${mission.id}')" 
           style="animation-delay: ${index * 0.05}s;">
        <div class="mission-card-header">
          <div class="mission-card-icon" style="background: ${isCompleted ? 'rgba(16, 185, 129, 0.2)' : 'rgba(220, 20, 60, 0.2)'};">
            <i class="fas ${typeIcons[mission.type] || 'fa-star'}"></i>
          </div>
          <div class="mission-card-info">
            <h4>${mission.title}</h4>
            <p>${mission.description || 'Sem descrição'}</p>
          </div>
          ${mission.isPriority ? '<span class="priority-badge">PRIORITÁRIA</span>' : ''}
        </div>
        
        <div class="mission-card-body">
          <div class="mission-card-stats">
            <div class="stat-item">
              <i class="fas fa-chart-line"></i>
              <span>${mission.current_progress}/${mission.goal_value}</span>
            </div>
            <div class="stat-item">
              <i class="fas fa-star"></i>
              <span>${mission.xp} XP</span>
            </div>
            <div class="stat-item" style="color: ${difficultyColors[mission.difficulty] || '#888'};">
              <i class="fas fa-signal"></i>
              <span>${mission.difficulty === 'medium' ? 'Média' : 'Alta'}</span>
            </div>
          </div>
          
          ${!isCompleted ? `
            <div class="mission-card-progress">
              <div class="progress-bar-mini">
                <div class="progress-fill-mini" style="width: ${progress}%"></div>
              </div>
              <span class="progress-text-mini">${progress}%</span>
            </div>
          ` : `
            <div class="mission-completed-badge-small">
              <i class="fas fa-check-circle"></i>
              <span>COMPLETA</span>
            </div>
          `}
        </div>
      </div>
    `;
  }).join('');
}

// ====================================
// MODAL DE DETALHES DA MISSÃO
// ====================================

function openMissionModal(missionId) {
  const manager = window.missionManager;
  const mission = manager.getMissionById(missionId);
  
  if (!mission) {
    showToast("⚠️ Missão não encontrada", 'warning');
    return;
  }
  
  if (window.missionModalOpen) {
    window.missionModalOpen.remove();
  }
  
  const progress = Math.min(Math.round((mission.current_progress / mission.goal_value) * 100), 100);
  
  const typeIcons = {
    'lab_completion': 'fa-flask',
    'study_hours': 'fa-clock',
    'flashcard_review': 'fa-brain',
    'goal_completion': 'fa-bullseye',
    'project_creation': 'fa-diagram-project',
    'note_taking': 'fa-sticky-note',
    'error_tracking': 'fa-bug',
    'language_practice': 'fa-language'
  };
  
  const typeNames = {
    'lab_completion': 'Labs',
    'study_hours': 'Horas de Estudo',
    'flashcard_review': 'Revisão de Flashcards',
    'goal_completion': 'Conclusão de Metas',
    'project_creation': 'Criação de Projetos',
    'note_taking': 'Anotações',
    'error_tracking': 'Rastreamento de Erros',
    'language_practice': 'Prática de Idiomas'
  };
  
  const modal = document.createElement('div');
  modal.className = 'mission-modal-overlay';
  modal.innerHTML = `
    <div class="mission-modal-content glass-panel">
      <div class="mission-modal-header">
        <div class="mission-modal-icon" style="background: ${mission.is_completed ? 'rgba(16, 185, 129, 0.2)' : 'rgba(220, 20, 60, 0.2)'};">
          <i class="fas ${typeIcons[mission.type] || 'fa-star'}"></i>
        </div>
        <div class="mission-modal-title-area">
          <h2>${mission.title}</h2>
          <div class="mission-modal-badges">
            <span class="mission-type-badge">${typeNames[mission.type] || mission.type}</span>
            ${mission.isPriority ? '<span class="priority-badge">PRIORITÁRIA</span>' : ''}
          </div>
        </div>
        <button class="mission-modal-close btn-icon" onclick="closeMissionModal()">
          <i class="fas fa-times"></i>
        </button>
      </div>
      
      <div class="mission-modal-body">
        <div class="mission-description-box">
          <h4><i class="fas fa-align-left"></i> Descrição</h4>
          <p>${mission.description || 'Sem descrição disponível.'}</p>
        </div>
        
        <div class="mission-progress-box">
          <h4><i class="fas fa-chart-line"></i> Progresso</h4>
          <div class="progress-stats">
            <div class="progress-stat">
              <span class="progress-stat-label">Atual</span>
              <strong class="progress-stat-value">${mission.current_progress}</strong>
            </div>
            <div class="progress-stat">
              <span class="progress-stat-label">Meta</span>
              <strong class="progress-stat-value">${mission.goal_value}</strong>
            </div>
            <div class="progress-stat">
              <span class="progress-stat-label">Conclusão</span>
              <strong class="progress-stat-value">${progress}%</strong>
            </div>
          </div>
          <div class="progress-bar-v18">
            <div class="progress-fill-v18 animated-bar" style="width: ${progress}%"></div>
          </div>
        </div>
        
        <div class="mission-stats-grid">
          <div class="mission-stat-box">
            <h4><i class="fas fa-gift"></i> Recompensa</h4>
            <div class="reward-display">
              <i class="fas fa-star"></i>
              <strong>${mission.xp} XP</strong>
            </div>
          </div>
          
          <div class="mission-stat-box">
            <h4><i class="fas fa-signal"></i> Dificuldade</h4>
            <div class="difficulty-display ${mission.difficulty}">
              <strong>${mission.difficulty === 'medium' ? 'Média' : 'Alta'}</strong>
            </div>
          </div>
        </div>
        
        ${mission.date ? `
          <div class="mission-date-box">
            <h4><i class="fas fa-calendar"></i> Criada em</h4>
            <p>${new Date(mission.date).toLocaleDateString('pt-BR')}</p>
          </div>
        ` : ''}
      </div>
      
      <div class="mission-modal-footer">
        ${mission.is_completed ? `
          <div class="mission-completed-badge">
            <i class="fas fa-check-circle"></i>
            <span>MISSÃO COMPLETADA!</span>
          </div>
        ` : `
          <button class="btn-neon btn-secondary" onclick="closeMissionModal()">
            <span>Fechar</span>
          </button>
        `}
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  window.missionModalOpen = modal;
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeMissionModal();
  });
}

function closeMissionModal() {
  if (window.missionModalOpen) {
    window.missionModalOpen.remove();
    window.missionModalOpen = null;
  }
}

// ====================================
// INICIALIZAÇÃO E EXPORTS
// ====================================

// Cria instância global
window.missionManager = new MissionManager();

// Exports
window.openMissionModal = openMissionModal;
window.closeMissionModal = closeMissionModal;
window.openAllMissionsModal = openAllMissionsModal;
window.closeAllMissionsModal = closeAllMissionsModal;
window.switchAllMissionsTab = switchAllMissionsTab;

// Função para ser chamada por labs, flashcards, etc
window.checkMissionProgress = function() {
  if (window.missionManager) {
    return window.missionManager.checkProgress();
  }
  return Promise.resolve(false);
};

console.log("✅ Sistema de Missões V1.0 carregado!");