// =====================================
// DASHBOARD V18.2 FINAL
// ✅ Modal de missão (não redireciona)
// ✅ Integração correta com RiasAPI
// ✅ Feed educacional do rias-api.js
// ✅ 100% funcional
// =====================================

let isMissionsExpanded = false;
window.missionsLoaded = false;
let dashboardWidgets = {};
let dashboardCharts = {};
let liveDataInterval = null;
let cyberIntelInterval = null;
let cyberIntelCache = { cybersec: [], tech: [] };
let lastIntelUpdate = null;
let riasMonitoringActive = false;
let newsModalOpen = null;
let missionModalOpen = null; // NOVO: Modal de missão
let currentIntelTab = 'cybersec';

// ========================================
// INICIALIZAÇÃO
// ========================================

async function updateDashboard() {
  console.log("🚀 Dashboard V18.2 FINAL - Iniciando...");
  
  showDashboardLoading();
  
  if (typeof updateAllStats === "function") updateAllStats();
  if (typeof checkAchievements === "function") checkAchievements();
  if (typeof window.initBudgetData === 'function') window.initBudgetData();
  if (typeof window.calculateBudgetTotals === 'function') window.calculateBudgetTotals();

  renderDashboardStructure();
  
  await Promise.all([
    loadDashboardWidgets(),
    loadRealMissions(),
    checkMissionProgress()
  ]);
  
  renderLeftColumn();
  renderCenterColumn();
  renderRightColumn();
  
  startLiveDataUpdates();
  startCyberIntelFeed();
  initRiasMonitoring();
  
  hideDashboardLoading();
  animateDashboardCards();
  
  if (window.riasAvatarController) {
    window.riasAvatarController.onChatEvent('dashboard_loaded');
  }
  
  console.log("✅ Dashboard V18.2 carregado!");
}

// ========================================
// ESTRUTURA DO DASHBOARD
// ========================================

function renderDashboardStructure() {
  const dashboard = document.getElementById("dashboard");
  if (!dashboard) return;
  
  const user = appData.user || {};
  const xp = user.totalXP || 0;
  const streak = user.streak || 0;
  const level = user.level || 1;
  
  dashboard.innerHTML = `
    <div class="dashboard-header-v18">
      <div class="brand-section">
        <i class="fas fa-shield-virus brand-icon"></i>
        <div>
          <h1>COMMAND CENTER</h1>
          <span class="subtitle">Security Roadmap Pro v5.0</span>
        </div>
      </div>
      <div class="header-stats-mini">
        <div class="stat-mini stat-mini-clickable glow-on-hover" title="XP Total" data-tab="dashboard">
          <i class="fas fa-star"></i>
          <span id="headerXPMini">${xp}</span>
        </div>
        <div class="stat-mini stat-mini-clickable glow-on-hover" title="Streak Atual" data-tab="dashboard">
          <i class="fas fa-fire"></i>
          <span id="headerStreakMini">${streak}</span>
        </div>
        <div class="stat-mini stat-mini-clickable glow-on-hover" title="Nível Atual" data-tab="dashboard">
          <i class="fas fa-trophy"></i>
          <span id="headerLevelMini">${level}</span>
        </div>
      </div>
    </div>

    <div class="dashboard-grid-v18">
      <div class="left-column-v18">
        <div id="leftColumnContent"></div>
      </div>
      
      <div class="center-column-v18">
        <div id="centerColumnContent"></div>
      </div>
      
      <div class="right-column-v18">
        <div id="rightColumnContent"></div>
      </div>
    </div>
  `;
  
  setTimeout(() => {
    document.querySelectorAll('.stat-mini-clickable').forEach(stat => {
      stat.addEventListener('click', () => {
        const tab = stat.getAttribute('data-tab');
        navigateToTab(tab);
      });
    });
  }, 100);
  
  updateHeaderStats();
}

// NAVEGAÇÃO INTEGRADA COM UI.JS
function navigateToTab(tabName) {
  console.log(`🔗 Navegando para: ${tabName}`);
  
  if (typeof switchTab === 'function') {
    switchTab(tabName);
  } else {
    console.warn(`⚠️ switchTab não disponível`);
    showToast(`Erro ao navegar para ${tabName}`, 'warning');
  }
}

function updateHeaderStats() {
  const xpEl = document.getElementById('headerXPMini');
  const streakEl = document.getElementById('headerStreakMini');
  const levelEl = document.getElementById('headerLevelMini');
  
  const user = appData.user || {};
  
  if (xpEl) animateValue(xpEl, 0, user.totalXP || 0, 1000);
  if (streakEl) animateValue(streakEl, 0, user.streak || 0, 800);
  if (levelEl) animateValue(levelEl, 0, user.level || 1, 600);
}

// ========================================
// COLUNA ESQUERDA (mantida igual)
// ========================================

function renderLeftColumn() {
  const container = document.getElementById("leftColumnContent");
  if (!container) return;
  
  container.innerHTML = `
    <div id="profileCard"></div>
    <div id="quickStatsCard"></div>
    <div id="skillBalanceCard"></div>
    <div id="quickActionsCard"></div>
    <div id="financialSummaryCard"></div>
    <div id="upcomingEventsCard"></div>
  `;
  
  renderProfileCard();
  renderQuickStatsCard();
  renderSkillBalanceCard();
  renderQuickActionsCard();
  renderFinancialSummaryCard();
  renderUpcomingEventsCard();
}

function renderProfileCard() {
  const container = document.getElementById("profileCard");
  if (!container) return;
  
  const user = appData.user || {};
  const userName = user.name || 'Security Expert';
  const level = user.level || 1;
  const xp = user.totalXP || 0;
  const xpToNext = user.xpToNext || 100;
  const streak = user.streak || 0;
  const maxStreak = user.maxStreak || 0;
  
  const xpProgress = Math.min((xp / xpToNext) * 100, 100);
  
  container.innerHTML = `
    <div class="glass-panel profile-card-v18 slide-in">
      <div class="avatar-box-v18">
        <div class="avatar-img-v18" style="background-image: url('Imagens/Ricardo.jpg');"></div>
        <div class="status-dot-v18 pulse-animation"></div>
        <div class="level-badge-v18 glow-badge">LVL ${level}</div>
      </div>
      <h3 class="profile-name">${userName}</h3>
      <span class="profile-role">Security Analyst</span>
      
      <div class="xp-container-v18">
        <div class="xp-label">
          <span>XP Progress</span>
          <span class="xp-value">${xp} / ${xpToNext}</span>
        </div>
        <div class="xp-bar-bg-v18">
          <div class="xp-bar-fill-v18 animated-bar" style="width: ${xpProgress}%"></div>
        </div>
      </div>
      
      <div class="streak-info-v18">
        <div class="streak-current">
          <i class="fas fa-fire fire-icon"></i>
          <div>
            <strong id="streakCurrent">${streak}</strong>
            <span>Streak Atual</span>
          </div>
        </div>
        <div class="streak-record">
          <i class="fas fa-trophy trophy-icon"></i>
          <div>
            <strong id="streakRecord">${maxStreak}</strong>
            <span>Recorde</span>
          </div>
        </div>
      </div>
    </div>
  `;
  
  setTimeout(() => {
    animateValue(document.getElementById('streakCurrent'), 0, streak, 600);
    animateValue(document.getElementById('streakRecord'), 0, maxStreak, 800);
  }, 300);
}

function renderQuickStatsCard() {
  const container = document.getElementById("quickStatsCard");
  if (!container) return;
  
  const todayHours = calculateTodayHours();
  const weekHours = calculateWeekHours();
  const totalLabs = (appData.labs || []).filter(l => l.status === 'Completo').length;
  const goals = appData.progress?.goals?.shortTerm || [];
  const completedGoals = goals.filter(g => g.completed).length;
  const totalGoals = goals.length;
  const totalHours = appData.progress?.totalHours || 0;
  
  container.innerHTML = `
    <div class="glass-panel quick-stats-v18 slide-in" style="animation-delay: 0.1s;">
      <h4 class="panel-title neon-text"><i class="fas fa-chart-line"></i> Estatísticas Rápidas</h4>
      
      <div class="stat-row-v18 hover-lift">
        <div class="stat-icon-v18" style="background: rgba(16, 185, 129, 0.1); color: #10b981;">
          <i class="fas fa-clock"></i>
        </div>
        <div class="stat-info-v18">
          <span class="stat-label-v18">Hoje</span>
          <strong class="stat-value-v18" id="todayHours">${todayHours}h</strong>
        </div>
      </div>
      
      <div class="stat-row-v18 hover-lift">
        <div class="stat-icon-v18" style="background: rgba(99, 102, 241, 0.1); color: #6366f1;">
          <i class="fas fa-calendar-week"></i>
        </div>
        <div class="stat-info-v18">
          <span class="stat-label-v18">Esta Semana</span>
          <strong class="stat-value-v18" id="weekHours">${weekHours}h</strong>
        </div>
      </div>
      
      <div class="stat-row-v18 hover-lift">
        <div class="stat-icon-v18" style="background: rgba(59, 130, 246, 0.1); color: #3b82f6;">
          <i class="fas fa-flask"></i>
        </div>
        <div class="stat-info-v18">
          <span class="stat-label-v18">Labs Completos</span>
          <strong class="stat-value-v18" id="totalLabs">${totalLabs}</strong>
        </div>
      </div>
      
      <div class="stat-row-v18 hover-lift">
        <div class="stat-icon-v18" style="background: rgba(245, 158, 11, 0.1); color: #f59e0b;">
          <i class="fas fa-bullseye"></i>
        </div>
        <div class="stat-info-v18">
          <span class="stat-label-v18">Metas</span>
          <strong class="stat-value-v18" id="goalsCount">${completedGoals}/${totalGoals}</strong>
        </div>
      </div>
      
      <div class="stat-row-v18 hover-lift">
        <div class="stat-icon-v18" style="background: rgba(139, 92, 246, 0.1); color: #8b5cf6;">
          <i class="fas fa-hourglass-half"></i>
        </div>
        <div class="stat-info-v18">
          <span class="stat-label-v18">Total de Horas</span>
          <strong class="stat-value-v18" id="totalHours">${totalHours.toFixed(1)}h</strong>
        </div>
      </div>
    </div>
  `;
}

function renderSkillBalanceCard() {
  const container = document.getElementById("skillBalanceCard");
  if (!container) return;
  
  const skills = calculateSkillBalance();
  
  const skillsHTML = Object.entries(skills).map(([name, percentage]) => {
    const colors = {
      'Red Team': 'linear-gradient(90deg, #ef4444, #f87171)',
      'Blue Team': 'linear-gradient(90deg, #3b82f6, #60a5fa)',
      'Coding': 'linear-gradient(90deg, #10b981, #34d399)',
      'Networking': 'linear-gradient(90deg, #8b5cf6, #a78bfa)'
    };
    
    return `
      <div class="skill-bar-v18">
        <div class="skill-bar-label">
          <span>${name}</span>
          <span class="skill-percentage">${percentage}%</span>
        </div>
        <div class="skill-bar-track">
          <div class="skill-bar-progress animated-bar" style="width: ${percentage}%; background: ${colors[name] || '#666'};"></div>
        </div>
      </div>
    `;
  }).join('');
  
  container.innerHTML = `
    <div class="glass-panel skill-balance-v18 slide-in" style="animation-delay: 0.2s;">
      <h4 class="panel-title neon-text"><i class="fas fa-brain"></i> Skill Balance</h4>
      ${skillsHTML}
    </div>
  `;
}

function calculateSkillBalance() {
  const labs = appData.labs || [];
  const projects = appData.projects || [];
  const flashcards = appData.flashcards || [];
  
  const redTeamKeywords = ['pentest', 'exploit', 'burp', 'metasploit', 'sql injection', 'xss', 'oscp', 'hack'];
  const blueTeamKeywords = ['soc', 'siem', 'splunk', 'incident', 'forensic', 'defense', 'monitoring'];
  const codingKeywords = ['python', 'javascript', 'code', 'script', 'programming', 'dev', 'api'];
  const networkKeywords = ['network', 'cisco', 'routing', 'firewall', 'tcp', 'wireshark', 'dns'];
  
  const countSkill = (keywords) => {
    let count = 0;
    labs.forEach(lab => {
      const text = (lab.name + ' ' + (lab.notes || '')).toLowerCase();
      if (keywords.some(kw => text.includes(kw))) count += 2;
    });
    projects.forEach(proj => {
      const text = (proj.name + ' ' + (proj.tech || '')).toLowerCase();
      if (keywords.some(kw => text.includes(kw))) count += 3;
    });
    flashcards.forEach(card => {
      const text = (card.category + ' ' + card.front).toLowerCase();
      if (keywords.some(kw => text.includes(kw))) count += 1;
    });
    return count;
  };
  
  const redTeam = countSkill(redTeamKeywords);
  const blueTeam = countSkill(blueTeamKeywords);
  const coding = countSkill(codingKeywords);
  const networking = countSkill(networkKeywords);
  const total = redTeam + blueTeam + coding + networking || 1;
  
  return {
    'Red Team': Math.round((redTeam / total) * 100),
    'Blue Team': Math.round((blueTeam / total) * 100),
    'Coding': Math.round((coding / total) * 100),
    'Networking': Math.round((networking / total) * 100)
  };
}

function renderQuickActionsCard() {
  const container = document.getElementById("quickActionsCard");
  if (!container) return;
  
  const actions = [
    { icon: 'fa-stopwatch', label: 'Pomodoro', color: '#ef4444', tab: 'pomodoro' },
    { icon: 'fa-brain', label: 'Flashcards', color: '#8b5cf6', tab: 'flashcards' },
    { icon: 'fa-flask', label: 'Labs', color: '#3b82f6', tab: 'labs' },
    { icon: 'fa-sticky-note', label: 'Notas', color: '#f59e0b', tab: 'notes' },
    { icon: 'fa-diagram-project', label: 'Projetos', color: '#10b981', tab: 'projects' },
    { icon: 'fa-calendar', label: 'Agenda', color: '#ec4899', tab: 'schedule' }
  ];
  
  const actionsHTML = actions.map((action, i) => `
    <div class="action-card-v18 glow-on-hover" data-tab="${action.tab}" style="animation-delay: ${i * 0.05}s;">
      <div class="action-icon-v18" style="background: ${action.color}20; color: ${action.color};">
        <i class="fas ${action.icon}"></i>
      </div>
      <span class="action-label-v18">${action.label}</span>
    </div>
  `).join('');
  
  container.innerHTML = `
    <div class="glass-panel quick-actions-v18 slide-in" style="animation-delay: 0.3s;">
      <h4 class="panel-title neon-text"><i class="fas fa-bolt"></i> Ações Rápidas</h4>
      <div class="actions-grid-v18">
        ${actionsHTML}
      </div>
    </div>
  `;
  
  setTimeout(() => {
    document.querySelectorAll('.action-card-v18').forEach(card => {
      card.addEventListener('click', () => {
        const tab = card.getAttribute('data-tab');
        navigateToTab(tab);
      });
    });
  }, 100);
}

function renderFinancialSummaryCard() {
  const container = document.getElementById("financialSummaryCard");
  if (!container) return;
  
  if (!appData.budget || !appData.budget.transactions) {
    container.innerHTML = '';
    return;
  }
  
  const transactions = appData.budget.transactions || [];
  const thisMonth = new Date().getMonth();
  const thisYear = new Date().getFullYear();
  
  const monthTransactions = transactions.filter(t => {
    const date = new Date(t.date);
    return date.getMonth() === thisMonth && date.getFullYear() === thisYear;
  });
  
  const income = monthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + parseFloat(t.amount), 0);
  const expense = monthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + parseFloat(t.amount), 0);
  const balance = income - expense;
  
  container.innerHTML = `
    <div class="glass-panel financial-summary-v18 slide-in" style="animation-delay: 0.4s;">
      <h4 class="panel-title neon-text"><i class="fas fa-wallet"></i> Resumo Financeiro</h4>
      
      <div class="financial-items">
        <div class="financial-item hover-lift">
          <span class="financial-label">Receitas</span>
          <strong class="financial-value income glow-text">R$ ${income.toFixed(2)}</strong>
        </div>
        <div class="financial-item hover-lift">
          <span class="financial-label">Despesas</span>
          <strong class="financial-value expense glow-text">R$ ${expense.toFixed(2)}</strong>
        </div>
        <div class="financial-item hover-lift">
          <span class="financial-label">Saldo</span>
          <strong class="financial-value ${balance >= 0 ? 'positive' : 'negative'} glow-text">R$ ${balance.toFixed(2)}</strong>
        </div>
      </div>
      
      <button class="btn-neon btn-budget" onclick="navigateToTab('budget')">
        <span>Ver Detalhes</span>
        <i class="fas fa-arrow-right"></i>
      </button>
    </div>
  `;
}

function renderUpcomingEventsCard() {
  const container = document.getElementById("upcomingEventsCard");
  if (!container) return;
  
  const schedule = appData.schedule || [];
  const now = new Date();
  
  const upcomingEvents = schedule
    .filter(event => {
      const eventDate = new Date(event.date + ' ' + event.time);
      return eventDate > now;
    })
    .sort((a, b) => {
      const dateA = new Date(a.date + ' ' + a.time);
      const dateB = new Date(b.date + ' ' + b.time);
      return dateA - dateB;
    })
    .slice(0, 4);
  
  if (upcomingEvents.length === 0) {
    container.innerHTML = '';
    return;
  }
  
  const eventsHTML = upcomingEvents.map((event, i) => {
    const timeStr = event.time || '00:00';
    
    return `
      <div class="event-item-v18 hover-lift" style="animation-delay: ${i * 0.05}s;">
        <div class="event-time">${timeStr}</div>
        <div class="event-info">
          <strong>${event.title || 'Evento'}</strong>
          <span class="event-category">${event.category || 'Geral'}</span>
        </div>
      </div>
    `;
  }).join('');
  
  container.innerHTML = `
    <div class="glass-panel upcoming-events-v18 slide-in" style="animation-delay: 0.5s;">
      <h4 class="panel-title neon-text"><i class="fas fa-clock"></i> Próximos Eventos</h4>
      <div class="events-list">
        ${eventsHTML}
      </div>
      <button class="btn-neon btn-schedule" onclick="navigateToTab('schedule')">
        <span>Ver Agenda</span>
        <i class="fas fa-arrow-right"></i>
      </button>
    </div>
  `;
}

function calculateTodayHours() {
  const today = new Date().toISOString().split('T')[0];
  const todayLogs = (appData.dailyLogs || []).filter(log => log.date === today);
  const minutes = todayLogs.reduce((sum, log) => sum + (log.duration || 0), 0);
  return (minutes / 60).toFixed(1);
}

function calculateWeekHours() {
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  weekStart.setHours(0, 0, 0, 0);
  
  const weekLogs = (appData.dailyLogs || []).filter(log => {
    const logDate = new Date(log.date);
    return logDate >= weekStart;
  });
  
  const minutes = weekLogs.reduce((sum, log) => sum + (log.duration || 0), 0);
  return (minutes / 60).toFixed(1);
}

// ========================================
// COLUNA CENTRAL - MISSÕES
// ========================================

function renderCenterColumn() {
  const container = document.getElementById("centerColumnContent");
  if (!container) return;
  
  container.innerHTML = `
    <div id="heroMissionCard"></div>
    <div id="activeMissionsCard"></div>
    <div id="cyberIntelCard"></div>
  `;
  
  renderHeroMission();
  renderActiveMissions();
  renderCyberIntelCard();
}

async function loadRealMissions() {
  if (!appData.customMissions) {
    appData.customMissions = [];
  }
  
  // Remove duplicatas
  const uniqueMissionsMap = new Map();
  appData.customMissions.forEach(mission => {
    if (mission && mission.id) {
      if (!uniqueMissionsMap.has(mission.id)) {
        uniqueMissionsMap.set(mission.id, mission);
      }
    }
  });
  
  appData.customMissions = Array.from(uniqueMissionsMap.values());
  console.log(`✅ ${appData.customMissions.length} missões carregadas do banco`);
  window.missionsLoaded = true;
}

async function checkMissionProgress() {
  const missions = appData.customMissions || [];
  let progressUpdated = false;
  
  missions.forEach(mission => {
    if (!mission || mission.is_completed) return;
    
    let currentProgress = mission.current_progress || 0;
    const previousProgress = currentProgress;
    
    try {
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
          
        default:
          currentProgress = mission.current_progress || 0;
      }
      
      mission.current_progress = currentProgress;
      
      if (currentProgress > previousProgress) {
        progressUpdated = true;
        console.log(`📈 Progresso: ${mission.title} ${previousProgress} → ${currentProgress}`);
      }
      
      if (currentProgress >= mission.goal_value && !mission.is_completed) {
        mission.is_completed = true;
        
        // NOVO: Auto-sugestão de nova missão
        setTimeout(() => {
          const userWantsNewMission = confirm("🎉 Missão completada! Quer que a Rias crie uma nova missão?");
          if (userWantsNewMission) {
            requestMissionFromRias();
          }
        }, 2000);
        progressUpdated = true;
        
        if (typeof addXP === 'function') {
          addXP(mission.xp, `Missão completada: ${mission.title}`);
        }
        
        if (typeof checkAchievements === 'function') {
          checkAchievements();
        }
        
        showToast(`🎉 Missão Completada!\n${mission.title}\n+${mission.xp} XP`, 'success');
        console.log(`✅ Missão completada: ${mission.title} (+${mission.xp} XP)`);
      }
      
    } catch (error) {
      console.error(`❌ Erro ao calcular progresso da missão ${mission.id}:`, error);
    }
  });
  
  if (progressUpdated && typeof saveDataToStorage === 'function') {
    saveDataToStorage();
  }
  
  return progressUpdated;
}

function renderHeroMission() {
  const container = document.getElementById("heroMissionCard");
  if (!container) return;
  
  const missions = appData.customMissions || [];
  const activeMissions = missions.filter(m => !m.is_completed);
  const priorityMission = activeMissions[0];
  
  if (!priorityMission) {
    container.innerHTML = `
      <div class="glass-panel hero-mission-v18 hero-empty slide-in">
        <div class="mission-tag-v18 glow-badge">PRONTO PARA COMEÇAR</div>
        <h2 class="hero-title">Nenhuma missão ativa</h2>
        <p class="hero-desc">Peça à Rias para criar missões personalizadas!</p>
        <button class="btn-neon btn-primary" onclick="requestMissionFromRias()">
          <i class="fas fa-robot"></i>
          <span>Pedir Missão à Rias</span>
        </button>
      </div>
    `;
    return;
  }
  
  const progress = Math.min(
    Math.round((priorityMission.current_progress / priorityMission.goal_value) * 100),
    100
  );
  
  container.innerHTML = `
    <div class="glass-panel hero-mission-v18 slide-in">
      <div class="mission-tag-v18 glow-badge">MISSÃO PRIORITÁRIA</div>
      <h2 class="hero-title">${priorityMission.title}</h2>
      <p class="hero-desc">${priorityMission.description || 'Complete esta missão!'}</p>
      
      <div class="mission-progress-v18">
        <div class="progress-label">
          <span>Progresso: ${priorityMission.current_progress} / ${priorityMission.goal_value}</span>
          <span class="progress-percent">${progress}%</span>
        </div>
        <div class="progress-bar-v18">
          <div class="progress-fill-v18 animated-bar" style="width: ${progress}%"></div>
        </div>
      </div>
      
      <div class="mission-actions-v18">
        <button class="btn-neon btn-primary" onclick="openMissionModal('${priorityMission.id}')">
          <i class="fas fa-eye"></i>
          <span>VER DETALHES</span>
        </button>
        <button class="btn-neon btn-secondary" onclick="requestMissionFromRias()">
          <i class="fas fa-plus"></i>
          <span>NOVA MISSÃO</span>
        </button>
      </div>
      
      <div class="mission-reward">
        <i class="fas fa-gift"></i> Recompensa: <strong class="glow-text">${priorityMission.xp} XP</strong>
      </div>
    </div>
  `;
}

function renderActiveMissions() {
  const container = document.getElementById("activeMissionsCard");
  if (!container) return;
  
  const missions = (appData.customMissions || []).filter(m => !m.is_completed).slice(1, 6);
  
  if (missions.length === 0) {
    container.innerHTML = '';
    return;
  }
  
  const missionItems = missions.map((mission, i) => {
    const progress = Math.min(
      Math.round((mission.current_progress / mission.goal_value) * 100),
      100
    );
    
    return `
      <div class="mission-item-v18 hover-lift" onclick="openMissionModal('${mission.id}')" style="animation-delay: ${i * 0.05}s;">
        <div class="mission-icon-v18">🎯</div>
        <div class="mission-info-v18">
          <h5>${mission.title}</h5>
          <div class="mission-progress-mini">
            <div class="progress-bar-mini">
              <div class="progress-fill-mini animated-bar" style="width: ${progress}%"></div>
            </div>
            <span class="progress-text-mini">${progress}%</span>
          </div>
        </div>
        <div class="mission-xp glow-text">+${mission.xp} XP</div>
        <i class="fas fa-chevron-right mission-arrow"></i>
      </div>
    `;
  }).join('');
  
  container.innerHTML = `
    <div class="glass-panel missions-list-v18 slide-in" style="animation-delay: 0.1s;">
      <div class="missions-header-v18">
        <h4 class="panel-title neon-text"><i class="fas fa-list-check"></i> Missões Ativas</h4>
       <button class="btn-neon btn-link" onclick="openAllMissionsModal()">
          <span>Ver Completas</span>
        </button>
      </div>
      <div class="missions-grid-v18">
        ${missionItems}
      </div>
    </div>
  `;
}

// ========================================
// MODAL DE MISSÃO (NOVO - Abre no dashboard)
// ========================================



function openMissionModal(missionId) {
  const mission = (appData.customMissions || []).find(m => m.id == missionId);
  if (!mission) {
    showToast("⚠️ Missão não encontrada", 'warning');
    return;
  }
  
  if (missionModalOpen) missionModalOpen.remove();
  
  const progress = Math.min(
    Math.round((mission.current_progress / mission.goal_value) * 100),
    100
  );
  
  const typeIcons = {
    'lab_completion': 'fa-flask',
    'study_hours': 'fa-clock',
    'flashcard_review': 'fa-brain',
    'goal_completion': 'fa-bullseye',
    'project_creation': 'fa-diagram-project',
    'note_taking': 'fa-sticky-note',
    'error_tracking': 'fa-bug'
  };
  
  const typeNames = {
    'lab_completion': 'Labs',
    'study_hours': 'Horas de Estudo',
    'flashcard_review': 'Revisão de Flashcards',
    'goal_completion': 'Conclusão de Metas',
    'project_creation': 'Criação de Projetos',
    'note_taking': 'Anotações',
    'error_tracking': 'Rastreamento de Erros'
  };
  
  const modal = document.createElement('div');
  modal.className = 'mission-modal-overlay';
  modal.innerHTML = `
    <div class="mission-modal-content glass-panel">
      <div class="mission-modal-header">
        <div class="mission-modal-icon">
          <i class="fas ${typeIcons[mission.type] || 'fa-star'}"></i>
        </div>
        <div class="mission-modal-title-area">
          <h2>${mission.title}</h2>
          <span class="mission-type-badge">${typeNames[mission.type] || mission.type}</span>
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
        
        <div class="mission-reward-box">
          <h4><i class="fas fa-gift"></i> Recompensa</h4>
          <div class="reward-display">
            <i class="fas fa-star"></i>
            <strong>${mission.xp} XP</strong>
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
        ${!mission.is_completed ? `
          <button class="btn-neon btn-secondary" onclick="closeMissionModal()">
            <span>Fechar</span>
          </button>
        ` : `
          <div class="mission-completed-badge">
            <i class="fas fa-check-circle"></i>
            <span>MISSÃO COMPLETADA!</span>
          </div>
        `}
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  missionModalOpen = modal;
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeMissionModal();
  });
}

function closeMissionModal() {
  if (missionModalOpen) {
    missionModalOpen.remove();
    missionModalOpen = null;
  }
}

async function requestMissionFromRias() {
  showToast("🤖 Abrindo chat com Rias...", 'info');
  
  if (typeof toggleAIChat === 'function') {
    toggleAIChat();
    
    setTimeout(() => {
      const chatInput = document.getElementById('aiChatInput');
      if (chatInput) {
        const promptText = "Crie uma missão personalizada usando a função addCustomMission. Analise meu progresso atual e crie uma missão desafiadora mas alcançável. Seja criativa!";
        
        chatInput.value = promptText;
        
        if (typeof sendAIChatMessage === 'function') {
          setTimeout(() => {
            sendAIChatMessage();
            showToast("💬 Rias está criando sua missão...", 'info');
          }, 300);
        }
      } else {
        console.warn("⚠️ Campo de input não encontrado");
        showToast("⚠️ Erro ao abrir chat", 'warning');
      }
    }, 500);
  } else {
    console.error("❌ toggleAIChat não disponível");
    showToast("❌ Chat não disponível", 'error');
  }
}

// ================================================
// PATCH DASHBOARD.JS - CYBER FEED CORRIGIDO
// ================================================
// Aplicar estas modificações no arquivo dashboard.js
// ================================================

// ========================================
// 1. ADICIONAR TÍTULO NO CYBER FEED
// ========================================

// LOCALIZAR função renderCyberIntelCard (linha ~948)
// SUBSTITUIR o innerHTML completo:

function renderCyberIntelCard() {
  const container = document.getElementById("cyberIntelCard");
  if (!container) return;
  
  container.innerHTML = `
    <div class="glass-panel cyber-intel-v18 slide-in" style="animation-delay: 0.2s;">
      <!-- ✅ TÍTULO ADICIONADO AQUI -->
      <div class="panel-title-v18">
        <h4 class="neon-text"><i class="fas fa-satellite-dish"></i> Cyber Intel Feed</h4>
      </div>
      
      <div class="intel-header-v18">
        <div class="intel-tabs-v18">
          <button class="intel-tab-btn ${currentIntelTab === 'cybersec' ? 'active' : ''}" onclick="switchIntelTab('cybersec')">
            <i class="fas fa-shield-halved"></i>
            <span>Cibersegurança</span>
          </button>
          <button class="intel-tab-btn ${currentIntelTab === 'tech' ? 'active' : ''}" onclick="switchIntelTab('tech')">
            <i class="fas fa-microchip"></i>
            <span>Tecnologia</span>
          </button>
        </div>
        <div class="intel-actions-v18">
          <button class="btn-icon glow-on-hover" onclick="refreshCyberIntel()" title="Atualizar">
            <i class="fas fa-sync-alt"></i>
          </button>
          <button class="btn-icon glow-on-hover btn-saved-news" onclick="toggleSavedNews()" title="Notícias Salvas">
            <i class="fas fa-bookmark"></i>
            <span class="saved-count-badge" id="savedNewsCount">0</span>
          </button>
          <div class="intel-badge-v18 glow-badge">
            <i class="fas fa-robot"></i>
            RIAS VERIFIED
          </div>
        </div>
      </div>
      
      <div class="intel-content-v18" id="intelContent">
        <div class="intel-empty">
          <i class="fas fa-satellite-dish" style="font-size: 3rem; opacity: 0.3; margin-bottom: 1rem;"></i>
          <p>Clique em atualizar para carregar notícias</p>
        </div>
      </div>
      
      <div id="savedNewsPanel" class="saved-news-panel" style="display: none;"></div>
    </div>
  `;
}

function switchIntelTab(tab) {
  currentIntelTab = tab;
  renderCyberIntelCard();
  fetchCyberIntel();
}

async function startCyberIntelFeed() {
  console.log("🛰️ Cyber Intel Feed inicializado (modo manual)");
  // ✅ NÃO BUSCA AUTOMATICAMENTE
  // ✅ NÃO CRIA INTERVALO AUTOMÁTICO
  // Usuário deve clicar em "atualizar" para buscar
}

// ========================================
// 3. REQUISIÇÃO ÚNICA PARA RIAS
// ========================================

// LOCALIZAR função fetchCyberIntel (linha ~1006)
// SUBSTITUIR POR:

async function fetchCyberIntel() {
  const container = document.getElementById("intelContent");
  if (!container) return;
  
  // ✅ NÃO USA CACHE - SEMPRE BUSCA NOVO
  
  container.innerHTML = `
    <div class="intel-loading">
      <i class="fas fa-spinner fa-spin"></i>
      <p>Buscando notícias com Rias...</p>
    </div>
  `;
  
  try {
    let newsData = [];
    
    // ✅ UMA ÚNICA REQUISIÇÃO PARA RIAS
    if (window.RiasAPI && typeof window.RiasAPI.searchCyberNews === 'function') {
      console.log(`📡 Buscando 5 notícias via Rias (${currentIntelTab})...`);
      
      // Prompt específico baseado na aba
      const topic = currentIntelTab === 'cybersec' 
        ? 'últimas 5 notícias sobre vulnerabilidades e ataques de cibersegurança' 
        : 'últimas 5 notícias sobre tecnologia e inovação';
      
      newsData = await window.RiasAPI.searchCyberNews(topic);
    }
    
    if (newsData && newsData.length > 0) {
      renderCyberIntel(newsData);
      console.log(`✅ ${newsData.length} notícias carregadas`);
    } else {
      throw new Error("Nenhum dado retornado");
    }
    
  } catch (error) {
    console.error("❌ Erro ao carregar feed:", error);
    container.innerHTML = `
      <div class="intel-error">
        <i class="fas fa-exclamation-triangle"></i>
        <p>Erro ao buscar notícias</p>
        <small>${error.message}</small>
        <button class="btn-neon btn-secondary" onclick="refreshCyberIntel()" style="margin-top: 1rem;">
          <span>Tentar Novamente</span>
        </button>
      </div>
    `;
  }
}

async function refreshCyberIntel() {
  const refreshBtn = document.querySelector('.btn-icon i.fa-sync-alt');
  if (refreshBtn) refreshBtn.classList.add('fa-spin');
  
  try {
    await fetchCyberIntel();
    showToast("🛰️ Feed atualizado!", 'success');
  } catch (error) {
    showToast("❌ Erro ao atualizar feed", 'error');
  } finally {
    if (refreshBtn) refreshBtn.classList.remove('fa-spin');
  }
}

function renderCyberIntel(newsArray) {
  const container = document.getElementById("intelContent");
  if (!container) return;
  
  if (!newsArray || newsArray.length === 0) {
    container.innerHTML = `
      <div class="intel-empty">
        <i class="fas fa-inbox"></i>
        <p>Nenhuma notícia disponível.</p>
      </div>
    `;
    return;
  }
  
  const newsHTML = newsArray.slice(0, 10).map((news, index) => {
    const date = new Date(news.date);
    const day = date.getDate().toString().padStart(2, '0');
    const month = date.toLocaleDateString('pt-BR', { month: 'short' }).toUpperCase();
    
    return `
      <div class="news-card-v18 hover-lift" onclick="expandNewsModal('${news.id}')" style="animation-delay: ${index * 0.05}s;">
        <div class="news-date-v18">
          <strong>${day}</strong>
          <span>${month}</span>
        </div>
        <div class="news-info-v18">
          <h5>${news.title}</h5>
          <p>${news.summary}</p>
          ${news.severity ? `<span class="news-severity ${news.severity} glow-badge">${news.severity.toUpperCase()}</span>` : ''}
        </div>
        <div class="news-action-v18">
          <i class="fas fa-chevron-right"></i>
        </div>
      </div>
    `;
  }).join('');
  
  container.innerHTML = newsHTML;
  updateSavedNewsCount();
}

function expandNewsModal(newsId) {
  const allNews = [...(cyberIntelCache.cybersec || []), ...(cyberIntelCache.tech || [])];
  const news = allNews.find(n => n.id === newsId);
  if (!news) return;
  
  if (newsModalOpen) newsModalOpen.remove();
  
  const modal = document.createElement('div');
  modal.className = 'news-modal-overlay';
  modal.innerHTML = `
    <div class="news-modal-content glass-panel">
      <div class="news-modal-header">
        <h2 class="user-select-text">${news.title}</h2>
        <button class="news-modal-close btn-icon" onclick="closeNewsModal()">
          <i class="fas fa-times"></i>
        </button>
      </div>
      
      <div class="news-modal-body">
        <div class="news-modal-meta">
          <span class="news-severity ${news.severity} glow-badge">${news.severity?.toUpperCase() || 'INFO'}</span>
          <span class="news-source user-select-text"><i class="fas fa-globe"></i> ${news.source}</span>
          <span class="news-date-full user-select-text"><i class="fas fa-calendar"></i> ${new Date(news.date).toLocaleDateString('pt-BR')}</span>
        </div>
        
        <p class="news-summary user-select-text">${news.summary}</p>
        
        ${news.url ? `<a href="${news.url}" target="_blank" class="news-link user-select-text btn-neon btn-link"><i class="fas fa-external-link-alt"></i> Ver Fonte</a>` : ''}
        
        <div class="news-modal-actions">
          <button class="btn-neon btn-secondary" onclick="riasExplainNews('${newsId}')">
            <i class="fas fa-robot"></i>
            <span>Explicar</span>
          </button>
          <button class="btn-neon btn-secondary" onclick="riasTeachNews('${newsId}')">
            <i class="fas fa-graduation-cap"></i>
            <span>Ensinar</span>
          </button>
          <button class="btn-neon btn-primary" onclick="saveNewsToLibrary('${newsId}')">
            <i class="fas fa-bookmark"></i>
            <span>Salvar</span>
          </button>
        </div>
        
        <div id="riasAnalysis-${newsId}" class="rias-analysis-container"></div>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  newsModalOpen = modal;
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeNewsModal();
  });
}

function closeNewsModal() {
  if (newsModalOpen) {
    newsModalOpen.remove();
    newsModalOpen = null;
  }
}

async function riasExplainNews(newsId) {
  const analysisContainer = document.getElementById(`riasAnalysis-${newsId}`);
  if (!analysisContainer) return;
  
  analysisContainer.innerHTML = `
    <div class="rias-thinking">
      <i class="fas fa-spinner fa-spin"></i>
      <p>Analisando...</p>
    </div>
  `;
  
  try {
    const allNews = [
      ...(cyberIntelCache.cybersec || []), 
      ...(cyberIntelCache.tech || [])
    ];
    const news = allNews.find(n => n.id === newsId);
    
    if (!news) {
      throw new Error("Notícia não encontrada no cache");
    }
    
    if (window.RiasAPI && typeof window.RiasAPI.interpretCyberNews === 'function') {
      const result = await window.RiasAPI.interpretCyberNews(newsId);
      
      if (result && result.success) {
        analysisContainer.innerHTML = `
          <div class="rias-analysis glass-panel-inner">
            <div class="rias-analysis-header neon-text">
              <i class="fas fa-robot"></i>
              <strong>Análise da Rias</strong>
            </div>
            <div class="rias-analysis-content user-select-text">
              ${result.analysis.replace(/\n/g, '<br>')}
            </div>
          </div>
        `;
      } else {
        throw new Error(result?.error || "Erro na análise");
      }
    } else {
      analysisContainer.innerHTML = `
        <div class="rias-analysis glass-panel-inner">
          <div class="rias-analysis-header neon-text">
            <i class="fas fa-robot"></i>
            <strong>Análise da Rias</strong>
          </div>
          <div class="rias-analysis-content user-select-text">
            <p><strong>Título:</strong> ${news.title}</p>
            <p><strong>Resumo:</strong> ${news.summary}</p>
            <p><strong>Severidade:</strong> ${news.severity || 'N/A'}</p>
            <p><strong>Fonte:</strong> ${news.source}</p>
          </div>
        </div>
      `;
    }
  } catch (error) {
    console.error("Erro:", error);
    analysisContainer.innerHTML = `
      <div class="rias-error">
        <i class="fas fa-exclamation-triangle"></i>
        <p>Erro ao analisar: ${error.message}</p>
      </div>
    `;
  }
}

async function riasTeachNews(newsId) {
  const allNews = [...(cyberIntelCache.cybersec || []), ...(cyberIntelCache.tech || [])];
  const news = allNews.find(n => n.id === newsId);
  if (!news) return;
  
  closeNewsModal();
  
  if (typeof toggleAIChat === 'function') {
    toggleAIChat();
    
    setTimeout(() => {
      const chatInput = document.getElementById('aiChatInput');
      if (chatInput) {
        chatInput.value = `Me ensine sobre: ${news.title}`;
        if (typeof sendAIChatMessage === 'function') {
          sendAIChatMessage();
        }
      }
    }, 500);
  }
}

async function saveNewsToLibrary(newsId) {
  const allNews = [...(cyberIntelCache.cybersec || []), ...(cyberIntelCache.tech || [])];
  const news = allNews.find(n => n.id === newsId);
  if (!news) return;
  
  const resourceData = {
    title: news.title,
    url: news.url || 'https://google.com/search?q=' + encodeURIComponent(news.title),
    category: 'Cyber Intel',
    description: news.summary,
    source: news.source,
    severity: news.severity,
    savedAt: new Date().toISOString()
  };
  
  if (window.RiasAPI && typeof window.RiasAPI.addResource === 'function') {
    const result = window.RiasAPI.addResource(
      resourceData.title,
      resourceData.url,
      resourceData.description,
      resourceData.category
    );
    
    if (result.success) {
      showToast("💾 Salvo na Biblioteca!", 'success');
      closeNewsModal();
      updateSavedNewsCount();
      
      try {
        if (window.supabase) {
          const { data: { user } } = await window.supabase.auth.getUser();
          if (user) {
            await window.supabase.from('saved_resources').upsert({
              user_id: user.id,
              news_id: news.id,
              ...resourceData
            }, { onConflict: 'user_id,news_id' });
          }
        }
      } catch (error) {
        console.warn("⚠️ Supabase indisponível:", error.message);
      }
    }
  } else {
    showToast("⚠️ Função não disponível", 'warning');
  }
}

function toggleSavedNews() {
  const panel = document.getElementById('savedNewsPanel');
  if (!panel) return;
  
  if (panel.style.display === 'none') {
    renderSavedNews();
    panel.style.display = 'block';
  } else {
    panel.style.display = 'none';
  }
}

function renderSavedNews() {
  const panel = document.getElementById('savedNewsPanel');
  if (!panel) return;
  
  const savedResources = (appData.resources || []).filter(r => r.category === 'Cyber Intel');
  
  if (savedResources.length === 0) {
    panel.innerHTML = `
      <div class="saved-news-empty">
        <i class="fas fa-inbox"></i>
        <p>Nenhuma notícia salva</p>
      </div>
    `;
    return;
  }
  
  const newsHTML = savedResources.map((resource, i) => `
    <div class="saved-news-item hover-lift" style="animation-delay: ${i * 0.05}s;">
      <div class="saved-news-info">
        <h6>${resource.title}</h6>
        <span class="saved-news-source">${resource.source || 'Cyber Intel'}</span>
      </div>
      <div class="saved-news-actions">
        <a href="${resource.url}" target="_blank" class="btn-icon" title="Abrir">
          <i class="fas fa-external-link-alt"></i>
        </a>
        <button class="btn-icon" onclick="removeSavedNews(${resource.id})" title="Excluir">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    </div>
  `).join('');
  
  panel.innerHTML = `
    <div class="saved-news-header">
      <h5><i class="fas fa-bookmark"></i> Notícias Salvas</h5>
      <button class="btn-neon btn-link" onclick="navigateToTab('resources')">
        <span>Ver Biblioteca</span>
        <i class="fas fa-arrow-right"></i>
      </button>
    </div>
    <div class="saved-news-list">
      ${newsHTML}
    </div>
  `;
}

function removeSavedNews(resourceId) {
  if (!appData.resources) return;
  
  const index = appData.resources.findIndex(r => r.id === resourceId);
  if (index !== -1) {
    appData.resources.splice(index, 1);
    saveDataToStorage();
    renderSavedNews();
    updateSavedNewsCount();
    showToast("🗑️ Notícia removida", 'success');
  }
}

function updateSavedNewsCount() {
  const countEl = document.getElementById('savedNewsCount');
  if (!countEl) return;
  
  const count = (appData.resources || []).filter(r => r.category === 'Cyber Intel').length;
  countEl.textContent = count;
}

// ========================================
// COLUNA DIREITA (mantida igual - achievements, rias, monitoring)
// [... código da coluna direita continua igual ...]
// ========================================



function renderRightColumn() {
  const container = document.getElementById("rightColumnContent");
  if (!container) return;
  
  container.innerHTML = `
    <div id="achievementsWidget"></div>
    <div id="riasInteractiveWidget"></div>
    <div id="riasMonitoringWidget"></div>
    <div id="miniScheduleWidget"></div> `;
  
  renderAchievementsWidget();
  renderRiasInteractiveWidget();
  renderRiasMonitoringWidget();
  renderMiniScheduleWidget(); // Renderiza o novo widget
}

// ✅ NOVO: WIDGET DE CRONOGRAMA MINI
function renderMiniScheduleWidget() {
    const container = document.getElementById("miniScheduleWidget");
    if (!container) return;

    // ✅ NOVO: Debug
    // console.log('📅 renderMiniScheduleWidget chamado');
    // console.log('📅 Total schedule items:', (appData.schedule || []).length);

    // Busca dados reais do cronograma
    const now = new Date();
    // console.log('📅 Data atual:', now);
    
    const schedule = (appData.schedule || [])
        .filter(item => {
            const itemDate = new Date(item.date + 'T' + (item.time || '00:00'));
            // console.log(`📅 Evento "${item.title}": ${itemDate} >= ${now}?`, itemDate >= now);
            return itemDate.toDateString() === now.toDateString() || itemDate > now; // Apenas futuros
        })
        .sort((a, b) => {
            const dateA = new Date(a.date + 'T' + (a.time || '00:00'));
            const dateB = new Date(b.date + 'T' + (b.time || '00:00'));
            return dateA - dateB;
        })
        .slice(0, 4); // Top 4

    // console.log('📅 Eventos futuros filtrados:', schedule.length);

    const eventsHTML = schedule.map(item => {
        const dateObj = new Date(item.date + 'T' + (item.time || '00:00'));
        const day = dateObj.getDate();
        const month = dateObj.toLocaleDateString('pt-BR', { month: 'short' });
        const time = item.time || ((item.hour || 0).toString().padStart(2,'0') + ':00');
        
        return `
            <div class="mini-event-item hover-lift" onclick="expandEventModal(${item.id})">
                <div class="event-date-box">
                    <span class="d-day">${day}</span>
                    <span class="d-month">${month}</span>
                </div>
                <div class="event-details">
                    <span class="e-time"><i class="far fa-clock"></i> ${time}</span>
                    <strong class="e-title">${item.title}</strong>
                </div>
                <div class="event-priority ${item.priority || 'medium'}"></div>
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <div class="glass-panel mini-schedule-v19 slide-in" style="animation-delay: 0.3s;">
             <div class="achievements-header-v18">
                <h4 class="panel-title neon-text"><i class="fas fa-calendar-alt"></i> Agenda</h4>
                <button class="btn-neon btn-link" onclick="navigateToTab('schedule')">
                    <i class="fas fa-arrow-right"></i>
                </button>
            </div>
            <div class="mini-schedule-list">
                ${eventsHTML}
            </div>
        </div>
    `;
}

function renderAchievementsWidget() {
  const container = document.getElementById("achievementsWidget");
  if (!container) return;
  
  try {
    const achievements = appData.achievements || [];
    const unlockedAchievements = achievements.filter(a => a && a.unlocked);
    const recentAchievements = unlockedAchievements.slice(-8);
    
    const getBadgeIcon = (achievement) => {
      if (!achievement || !achievement.id || typeof achievement.id !== 'string') {
        return '🏆';
      }
      
      const id = achievement.id.toLowerCase();
      if (id.includes('level')) return '⭐';
      if (id.includes('streak') || id.includes('fire')) return '🔥';
      if (id.includes('lab')) return '🔬';
      if (id.includes('hours') || id.includes('time')) return '⏰';
      if (id.includes('card')) return '🧠';
      if (id.includes('project')) return '💻';
      if (id.includes('goal')) return '🎯';
      if (id.includes('owl')) return '🦉';
      return '🏆';
    };
    
    const badgesHTML = recentAchievements.map((achievement, index) => {
      if (!achievement) return '';
      
      const icon = getBadgeIcon(achievement);
      const xp = achievement.xp || 0;
      const isGold = xp >= 200;
      const isSilver = xp >= 50 && xp < 200;
      const badgeClass = isGold ? 'badge-gold' : isSilver ? 'badge-silver' : 'badge-bronze';
      const name = achievement.name || 'Conquista';
      const desc = achievement.desc || '';
      
      return `
        <div class="badge-item-v18 ${badgeClass} glow-on-hover" 
             title="${name}&#10;${desc}&#10;+${xp} XP"
             style="animation-delay: ${index * 0.05}s;"
             onclick="navigateToTab('achievements')">
          ${icon}
        </div>
      `;
    }).join('');
    
    const lockedCount = Math.max(0, 8 - recentAchievements.length);
    const lockedBadges = Array(lockedCount).fill(0).map((_, i) => 
      `<div class="badge-item-v18 badge-locked" style="animation-delay: ${(recentAchievements.length + i) * 0.05}s;"><i class="fas fa-lock"></i></div>`
    ).join('');
    
    const totalAchievements = 59;
    
    container.innerHTML = `
      <div class="glass-panel achievements-widget-v18 slide-in">
        <div class="achievements-header-v18">
          <h4 class="panel-title neon-text"><i class="fas fa-trophy"></i> Conquistas</h4>
          <button class="btn-neon btn-link" onclick="navigateToTab('achievements')">
            <span>Ver Todas</span>
          </button>
        </div>
        <div class="badges-grid-v18">
          ${badgesHTML}
          ${lockedBadges}
        </div>
        <div class="achievements-stats-v18">
          <span>${unlockedAchievements.length} desbloqueadas</span>
          <span>•</span>
          <span>${totalAchievements - unlockedAchievements.length} restantes</span>
        </div>
      </div>
    `;
    
  } catch (error) {
    console.error("Erro achievements:", error);
    container.innerHTML = `
      <div class="glass-panel achievements-widget-v18">
        <h4 class="panel-title"><i class="fas fa-trophy"></i> Conquistas</h4>
        <p style="text-align: center; color: var(--text-muted); padding: 2rem;">Erro ao carregar</p>
      </div>
    `;
  }
}

function renderRiasInteractiveWidget() {
  const container = document.getElementById("riasInteractiveWidget");
  if (!container) return;
  
  container.innerHTML = `
    <div class="glass-panel rias-interactive-v18 slide-in" style="animation-delay: 0.1s;">
      <div class="rias-header-v18">
        <div class="rias-status-v18">
          <div class="rias-status-dot pulse-animation"></div>
          <span>RIAS AI ONLINE</span>
        </div>
      </div>
      
      <div class="ai-chat-bubble-v18">
        <div class="ai-chat-header neon-text">
          <i class="fas fa-robot"></i>
          <span>RIAS INSIGHT</span>
        </div>
        <div class="ai-chat-text user-select-text" id="riasInsightText">
          Analisando...
        </div>
        <div class="ai-chat-actions">
          <button class="btn-neon btn-small" onclick="riasAnalyzeProgress()">
            <i class="fas fa-chart-line"></i>
            <span>Análise</span>
          </button>
          <button class="btn-neon btn-small" onclick="riasGetTip()">
            <i class="fas fa-lightbulb"></i>
            <span>Dica</span>
          </button>
        </div>
      </div>
      
      <div class="rias-avatar-container-v18 glow-on-hover" onclick="if(window.toggleAIChat) toggleAIChat()">
        <img src="Imagens/Rias.jpg" class="rias-avatar-img-v18" alt="Rias Gremory">
        <div class="rias-pulse-ring"></div>
      </div>
    </div>
  `;
  
  updateRiasInsight();
}

function renderRiasMonitoringWidget() {
  const container = document.getElementById("riasMonitoringWidget");
  if (!container) return;
  
  try {
    const monitoring = analyzeUserBehavior();
    
    container.innerHTML = `
      <div class="glass-panel rias-monitoring-v18 slide-in" style="animation-delay: 0.2s;">
        <h4 class="panel-title neon-text"><i class="fas fa-chart-pie"></i> Monitoramento Rias</h4>
        
        <div class="monitoring-item-v18 hover-lift">
          <div class="monitoring-icon-v18" style="color: #10b981;">
            <i class="fas fa-chart-line"></i>
          </div>
          <div class="monitoring-info-v18">
            <span class="monitoring-label">Produtividade</span>
            <strong class="monitoring-value glow-text">${monitoring.productivity}%</strong>
          </div>
        </div>
        
        <div class="monitoring-item-v18 hover-lift">
          <div class="monitoring-icon-v18" style="color: #3b82f6;">
            <i class="fas fa-bullseye"></i>
          </div>
          <div class="monitoring-info-v18">
            <span class="monitoring-label">Foco</span>
            <strong class="monitoring-value glow-text">${monitoring.goalFocus}%</strong>
          </div>
        </div>
        
        <div class="monitoring-item-v18 hover-lift">
          <div class="monitoring-icon-v18" style="color: #8b5cf6;">
            <i class="fas fa-brain"></i>
          </div>
          <div class="monitoring-info-v18">
            <span class="monitoring-label">Retenção</span>
            <strong class="monitoring-value glow-text">${monitoring.retention}%</strong>
          </div>
        </div>
        
        <div class="monitoring-item-v18 hover-lift">
          <div class="monitoring-icon-v18" style="color: #f59e0b;">
            <i class="fas fa-fire"></i>
          </div>
          <div class="monitoring-info-v18">
            <span class="monitoring-label">Consistência</span>
            <strong class="monitoring-value glow-text">${monitoring.consistency}%</strong>
          </div>
        </div>
      </div>
    `;
  } catch (error) {
    console.error("Erro monitoring:", error);
    container.innerHTML = `
      <div class="glass-panel rias-monitoring-v18">
        <h4 class="panel-title"><i class="fas fa-chart-pie"></i> Monitoramento Rias</h4>
        <p style="color: var(--text-muted); padding: 1rem;">Erro</p>
      </div>
    `;
  }
}

function analyzeUserBehavior() {
  const weekHours = parseFloat(calculateWeekHours());
  const targetHours = 20;
  const productivity = Math.min(100, Math.round((weekHours / targetHours) * 100));
  
  const goals = appData.progress?.goals?.shortTerm || [];
  const completedGoals = goals.filter(g => g.completed).length;
  const goalFocus = goals.length > 0 ? Math.round((completedGoals / goals.length) * 100) : 0;
  
  const totalCards = (appData.flashcards || []).length;
  const today = new Date().toISOString().split('T')[0];
  const reviewedCards = (appData.flashcards || []).filter(card => {
    if (!card.lastReview) return false;
    return card.lastReview.startsWith(today);
  }).length;
  const retention = totalCards > 0 ? Math.round((reviewedCards / totalCards) * 100) : 0;
  
  const user = appData.user || {};
  const consistency = user.maxStreak > 0 
    ? Math.round((user.streak / user.maxStreak) * 100) 
    : 50;
  
  return { productivity, goalFocus, retention, consistency };
}

function initRiasMonitoring() {
  riasMonitoringActive = true;
  updateRiasInsight();
  setInterval(updateRiasInsight, 5 * 60 * 1000);
}

async function updateRiasInsight() {
  const textEl = document.getElementById("riasInsightText");
  if (!textEl) return;
  
  if (window.RiasAPI && typeof window.RiasAPI.analyzeProgress === 'function') {
    const analysis = window.RiasAPI.analyzeProgress();
    
    if (analysis.insights && analysis.insights.length > 0) {
      const randomInsight = analysis.insights[Math.floor(Math.random() * analysis.insights.length)];
      textEl.textContent = randomInsight.message;
    } else {
      textEl.textContent = analysis.recommendation || "Você está indo bem!";
    }
  } else {
    const user = appData.user || {};
    const streak = user.streak || 0;
    const labs = appData.progress?.totalLabs || 0;
    
    const insights = [
      `Streak de ${streak} dias! Continue assim! 🔥`,
      `${labs} labs completados! Parabéns! 🔬`,
      `Falta ${(user.xpToNext || 100) - (user.totalXP || 0)} XP para o próximo nível!`
    ];
    
    textEl.textContent = insights[Math.floor(Math.random() * insights.length)];
  }
}

async function riasAnalyzeProgress() {
  if (window.RiasAPI && typeof window.RiasAPI.analyzeProgress === 'function') {
    const analysis = window.RiasAPI.analyzeProgress();
    
    let message = `📊 Score: ${analysis.overall}/100\n\n`;
    
    if (analysis.insights && analysis.insights.length > 0) {
      message += "Insights:\n";
      analysis.insights.forEach(insight => {
        message += `• ${insight.message}\n`;
      });
    }
    
    message += `\n${analysis.recommendation}`;
    
    showToast(message, 'info');
  } else {
    showToast("🤖 Use o chat para análise completa!", 'success');
  }
}

async function riasGetTip() {
  if (window.RiasAPI && typeof window.RiasAPI.giveCyberNewsTip === 'function') {
    const result = await window.RiasAPI.giveCyberNewsTip();
    
    if (result.success) {
      const textEl = document.getElementById("riasInsightText");
      if (textEl) textEl.textContent = result.tip;
      showToast(`💡 ${result.tip}`, 'info');
    }
  } else {
    showToast("💡 Use Pomodoro para melhor foco!", 'info');
  }
}

// ========================================
// ANIMAÇÕES E HELPERS
// ========================================

function animateValue(element, start, end, duration) {
  if (!element) return;
  const range = end - start;
  const increment = range / (duration / 16);
  let current = start;
  const timer = setInterval(() => {
    current += increment;
    if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
      current = end;
      clearInterval(timer);
    }
    element.textContent = Math.round(current);
  }, 16);
}

// ========================================
// MODAL DE EVENTO V9.0
// ========================================

let eventModalOpen = null;

function expandEventModal(eventId) {
  // console.log('📅 Expandindo evento:', eventId);
  
  const event = (appData.schedule || []).find(e => e.id == eventId);
  if (!event) {
    showToast('Evento não encontrado', 'error');
    return;
  }
  
  if (eventModalOpen) {
    eventModalOpen.remove();
  }
  
  const eventDate = new Date(event.date + 'T' + (event.time || '00:00'));
  const dateStr = eventDate.toLocaleDateString('pt-BR', { 
    day: '2-digit', 
    month: 'long', 
    year: 'numeric' 
  });
  const timeStr = event.time || '00:00';
  
  const priorityConfig = {
    low: { icon: 'fas fa-circle', color: '#00ff00', label: 'Baixa' },
    medium: { icon: 'fas fa-circle', color: '#ffaa00', label: 'Média' },
    high: { icon: 'fas fa-circle', color: '#ff0000', label: 'Alta' }
  };
  
  const priority = priorityConfig[event.priority || 'medium'];
  
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.style.cssText = `
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    background: rgba(0, 0, 0, 0.85) !important;
    z-index: 10000 !important;
  `;
  modal.innerHTML = `
    <div class="modal-content event-modal-v20" style="max-width: 600px;">
      <div class="modal-header" style="background: linear-gradient(135deg, var(--primary-gradient)); border-bottom: 2px solid var(--primary);">
        <h3><i class="fas fa-calendar-check"></i> Detalhes do Evento</h3>
        <button class="modal-close" onclick="closeEventModal()">
          <i class="fas fa-times"></i>
        </button>
      </div>
      
      <div class="modal-body" style="padding: 25px;">
        <div class="event-detail-section">
          <h4 class="event-modal-title">${event.title}</h4>
        </div>
        
        <div class="event-detail-row">
          <div class="event-detail-item">
            <i class="fas fa-calendar"></i>
            <div>
              <span class="detail-label">Data</span>
              <span class="detail-value">${dateStr}</span>
            </div>
          </div>
          <div class="event-detail-item">
            <i class="fas fa-clock"></i>
            <div>
              <span class="detail-label">Horário</span>
              <span class="detail-value">${timeStr}</span>
            </div>
          </div>
        </div>
        
        <div class="event-detail-row">
          <div class="event-detail-item">
            <i class="${priority.icon}" style="color: ${priority.color};"></i>
            <div>
              <span class="detail-label">Prioridade</span>
              <span class="detail-value">${priority.label}</span>
            </div>
          </div>
          <div class="event-detail-item">
            <i class="fas fa-hourglass-half"></i>
            <div>
              <span class="detail-label">Duração</span>
              <span class="detail-value">${event.duration || 1}h</span>
            </div>
          </div>
        </div>
        
        ${event.description ? `
          <div class="event-detail-section">
            <span class="detail-label"><i class="fas fa-align-left"></i> Descrição</span>
            <p class="detail-description">${event.description}</p>
          </div>
        ` : ''}
        
        <div class="event-modal-actions">
          <button class="btn-neon btn-primary" onclick="editEventFromModal(${event.id})">
            <i class="fas fa-edit"></i> Editar
          </button>
          <button class="btn-neon btn-secondary" onclick="navigateToTab('schedule')">
            <i class="fas fa-calendar-alt"></i> Ver Cronograma
          </button>
          <button class="btn-neon btn-danger" onclick="deleteEventFromModal(${event.id})">
            <i class="fas fa-trash"></i> Excluir
          </button>
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  eventModalOpen = modal;
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeEventModal();
  });
}

function closeEventModal() {
  if (eventModalOpen) {
    eventModalOpen.remove();
    eventModalOpen = null;
  }
}

function editEventFromModal(eventId) {
  closeEventModal();
  navigateToTab('schedule');
  setTimeout(() => {
    if (typeof window.editScheduleItem === 'function') {
      window.editScheduleItem(eventId);
    }
  }, 300);
}

function deleteEventFromModal(eventId) {
  if (!confirm('Tem certeza que deseja excluir este evento?')) return;
  
  const index = appData.schedule.findIndex(e => e.id == eventId);
  if (index !== -1) {
    appData.schedule.splice(index, 1);
    saveDataToStorage();
    showToast('🗑️ Evento excluído', 'success');
    closeEventModal();
    
    if (typeof window.renderMiniScheduleWidget === 'function') {
      window.renderMiniScheduleWidget();
    }
  }
}

function animateDashboardCards() {
  const cards = document.querySelectorAll('.glass-panel');
  cards.forEach((card, index) => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(30px)';
    setTimeout(() => {
      card.style.transition = 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)';
      card.style.opacity = '1';
      card.style.transform = 'translateY(0)';
    }, index * 80);
  });
}

function showDashboardLoading() {
  const dashboard = document.getElementById("dashboard");
  if (!dashboard) return;
  const loader = document.createElement('div');
  loader.id = 'dashLoading';
  loader.className = 'dashboard-loader-v18';
  loader.innerHTML = `
    <div class="loader-spinner-v18">
      <div class="spinner-ring-v18"></div>
      <i class="fas fa-rocket fa-2x" style="color: #DC143C;"></i>
      <p class="neon-text" style="margin-top: 1rem;">Carregando...</p>
    </div>
  `;
  dashboard.prepend(loader);
}

function hideDashboardLoading() {
  const loader = document.getElementById('dashLoading');
  if (loader) {
    loader.style.opacity = '0';
    setTimeout(() => loader.remove(), 300);
  }
}

function startLiveDataUpdates() {
  if (liveDataInterval) clearInterval(liveDataInterval);
  liveDataInterval = setInterval(() => {
    updateHeaderStats();
    checkMissionProgress();
    renderHeroMission(); // Re-renderiza para atualizar status
    renderActiveMissions();
    renderMiniScheduleWidget(); // Atualiza cronograma
  }, 60000); // 1 min
}

async function loadDashboardWidgets() {
    // Carrega dados base
    dashboardWidgets = {
        productivity: analyzeUserBehavior(),
    };
}

function destroyDashboard() {
  if (liveDataInterval) clearInterval(liveDataInterval);
  if (cyberIntelInterval) clearInterval(cyberIntelInterval);
  closeNewsModal();
  closeMissionModal();
  closeAllMissionsModal();
  console.log("🧹 Dashboard limpo.");
}

// CSS do Modal (adicionado automaticamente)
(function() {
  if (document.getElementById('event-modal-styles')) return;
  
  const styles = document.createElement('style');
  styles.id = 'event-modal-styles';
  styles.textContent = `
    .event-modal-v20 .event-modal-title {
      font-size: 1.5rem;
      color: var(--primary);
      margin-bottom: 20px;
      text-align: center;
    }
    
    .event-detail-section {
      margin-bottom: 20px;
    }
    
    .event-detail-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
      margin-bottom: 20px;
    }
    
    .event-detail-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px;
      background: rgba(255, 255, 255, 0.03);
      border-radius: 8px;
      border-left: 3px solid var(--primary);
    }
    
    .event-detail-item i {
      font-size: 1.2rem;
      color: var(--primary);
    }
    
    .event-detail-item > div {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    
    .detail-label {
      font-size: 0.75rem;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .detail-value {
      font-size: 1rem;
      font-weight: 600;
      color: var(--text-primary);
    }
    
    .detail-description {
      margin-top: 8px;
      padding: 12px;
      background: rgba(255, 255, 255, 0.03);
      border-radius: 8px;
      line-height: 1.6;
      color: var(--text-secondary);
    }
    
    .event-modal-actions {
      display: flex;
      gap: 10px;
      margin-top: 25px;
      flex-wrap: wrap;
    }
    
    .event-modal-actions button {
      flex: 1;
      min-width: 120px;
    }
    
    .mini-event-item {
      cursor: pointer;
      transition: all 0.3s ease;
    }
    
    .mini-event-item:hover {
      transform: translateX(5px);
      background: rgba(var(--primary-rgb), 0.1);
    }
    
    @media (max-width: 768px) {
      .event-detail-row {
        grid-template-columns: 1fr;
      }
      
      .event-modal-actions {
        flex-direction: column;
      }
      
      .event-modal-actions button {
        width: 100%;
      }
    }
  `;
  document.head.appendChild(styles);
})();

// ========================================
// EXPORTS
// ========================================

window.updateDashboard = updateDashboard;
window.destroyDashboard = destroyDashboard;
window.openMissionModal = openMissionModal;
window.openAllMissionsModal = openAllMissionsModal;
window.closeAllMissionsModal = closeAllMissionsModal;
window.requestMissionFromRias = requestMissionFromRias;
window.riasAnalyzeProgress = riasAnalyzeProgress;
window.riasGetTip = riasGetTip;
window.refreshCyberIntel = refreshCyberIntel;
window.expandNewsModal = expandNewsModal;
window.closeNewsModal = closeNewsModal;
window.riasExplainNews = riasExplainNews;
window.riasTeachNews = riasTeachNews;
window.saveNewsToLibrary = saveNewsToLibrary;
window.removeSavedNews = removeSavedNews;
window.toggleSavedNews = toggleSavedNews;
window.navigateToTab = navigateToTab;
window.switchIntelTab = switchIntelTab;

// ====================================
// MODAL DE TODAS AS MISSÕES
// ====================================

function openAllMissionsModal() {
  if (window.allMissionsModalOpen) {
    window.allMissionsModalOpen.remove();
  }
  
  const activeMissions = (appData.customMissions || []).filter(m => !m.is_completed);
  const completedMissions = (appData.customMissions || []).filter(m => m.is_completed)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  
  const modal = document.createElement('div');
  modal.className = 'mission-modal-overlay';
  modal.innerHTML = `
    <div class="mission-modal-content glass-panel">
      <div class="mission-modal-header">
        <div class="mission-modal-icon">
          <i class="fas fa-list-check"></i>
        </div>
        <div class="mission-modal-title-area">
          <h2>Todas as Missões</h2>
          <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
            <button class="mission-tab-btn active" onclick="switchAllMissionsTab('active', this)">
              Ativas (${activeMissions.length})
            </button>
            <button class="mission-tab-btn" onclick="switchAllMissionsTab('completed', this)">
              Completas (${completedMissions.length})
            </button>
          </div>
        </div>
        <button class="mission-modal-close btn-icon" onclick="closeAllMissionsModal()">
          <i class="fas fa-times"></i>
        </button>
      </div>
      
      <div class="mission-modal-body">
        <div id="activeMissionsTab" class="missions-tab-content active">
          ${renderMissionsList(activeMissions, false)}
        </div>
        <div id="completedMissionsTab" class="missions-tab-content" style="display: none;">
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

function switchAllMissionsTab(tab, button) {
  document.querySelectorAll('.mission-tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  button.classList.add('active');
  
  document.getElementById('activeMissionsTab').style.display = tab === 'active' ? 'block' : 'none';
  document.getElementById('completedMissionsTab').style.display = tab === 'completed' ? 'block' : 'none';
}

function renderMissionsList(missions, isCompleted) {
  if (missions.length === 0) {
    return `
      <div style="text-align: center; padding: 3rem; color: var(--text-muted);">
        <i class="fas fa-inbox" style="font-size: 3rem; opacity: 0.3; margin-bottom: 1rem; display: block;"></i>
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
    
    const typeNames = {
      'lab_completion': 'Labs',
      'study_hours': 'Horas de Estudo',
      'flashcard_review': 'Flashcards',
      'goal_completion': 'Metas',
      'project_creation': 'Projetos',
      'note_taking': 'Notas',
      'error_tracking': 'Erros',
      'language_practice': 'Idiomas'
    };
    
    return `
      <div class="mission-list-item ${isCompleted ? 'completed' : ''}" 
           onclick="openMissionModal('${mission.id}')" 
           style="animation-delay: ${index * 0.05}s;">
        <div class="mission-list-icon" style="background: ${isCompleted ? 'rgba(16, 185, 129, 0.2)' : 'rgba(220, 20, 60, 0.2)'}; border-color: ${isCompleted ? '#10b981' : 'var(--primary)'};">
          <i class="fas ${typeIcons[mission.type] || 'fa-star'}"></i>
        </div>
        <div class="mission-list-info">
          <h4>${mission.title}</h4>
          <p>${mission.description || 'Sem descrição'}</p>
          <div class="mission-list-meta">
            <span><i class="fas fa-chart-line"></i> ${mission.current_progress}/${mission.goal_value}</span>
            <span><i class="fas fa-star"></i> ${mission.xp} XP</span>
            <span class="mission-list-type">${typeNames[mission.type] || mission.type}</span>
          </div>
          ${!isCompleted ? `
            <div class="mission-list-progress">
              <div class="progress-bar-mini">
                <div class="progress-fill-mini" style="width: ${progress}%"></div>
              </div>
              <span>${progress}%</span>
            </div>
          ` : `
            <div class="mission-list-completed-badge">
              <i class="fas fa-check-circle"></i>
              <span>COMPLETA</span>
            </div>
          `}
        </div>
      </div>
    `;
  }).join('');
}

window.openAllMissionsModal = openAllMissionsModal;
window.closeAllMissionsModal = closeAllMissionsModal;
window.switchAllMissionsTab = switchAllMissionsTab;

console.log("✅ Funções de modal de missões adicionadas!");

// ========================================
// FUNÇÃO GLOBAL - Chamada pela Rias
// ========================================

window.renderRiasMissions = function() {
  console.log("🔄 Atualizando missões no dashboard...");
  
  if (typeof renderHeroMission === 'function') {
    renderHeroMission();
  }
  
  if (typeof renderActiveMissions === 'function') {
    renderActiveMissions();
  }
  
  checkMissionProgress();
  showToast("✅ Nova missão adicionada!", 'success');
};

function expandAllMissions() {
  const total = (appData.customMissions || []).length;
  const completed = (appData.customMissions || []).filter(m => m.is_completed).length;
  const active = total - completed;
  
  showToast(`📋 Total: ${total} missões\n✅ Completas: ${completed}\n⏳ Ativas: ${active}`, 'info');
  
  // TODO: Criar modal com TODAS as missões listadas
}

// ========================================
// FUNÇÃO GLOBAL PARA LABS.JS
// ========================================
window.renderDailyMissions = function() {
  console.log('🎯 Labs atualizou! Verificando missões...');
  if (typeof checkMissionProgress === 'function') {
    checkMissionProgress();
  }
};

console.log("✅ Dashboard V18.2 FINAL - Modal de Missão + RiasAPI Integrado!");

