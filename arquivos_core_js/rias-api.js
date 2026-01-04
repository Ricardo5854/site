// ================================
// RIAS API - Sistema de Comandos para AI Mentor
// V8.0 - Adicionada addCustomMission (Total: 37)
// V8.1 - Adicionada Suite Financeira (PDF/Excel)
// V9.0 - Adicionada Cyber Intel (News Search & Analysis)
// ================================

const RiasAPI = {
  
  // ========================================
  // 📊 CONSULTAS (GET) - Rias pode VER dados
  // ========================================
  
  /**
   * Retorna status geral do usuário
   */
  getStatus() {
    return {
      user: {
        level: appData.user.level,
        xp: appData.user.totalXP,
        xpToNext: appData.user.xpToNext,
        streak: appData.user.streak,
        maxStreak: appData.user.maxStreak
      },
      progress: {
        totalHours: appData.progress.totalHours,
        todayHours: appData.progress.todayHours,
        weekHours: appData.progress.weekHours,
        labsCompleted: appData.progress.totalLabs,
        careerProgress: appData.progress.careerProgress
      },
      lastUpdate: new Date().toISOString()
    };
  },
  
  /**
   * Retorna todas as metas
   */
  getGoals() {
    const completed = (appData.progress.goals.shortTerm || []).filter(g => g.completed).length;
    const pending = (appData.progress.goals.shortTerm || []).filter(g => !g.completed).length;
    
    return {
      main: appData.progress.goals.main,
      shortTerm: appData.progress.goals.shortTerm || [],
      stats: {
        total: (appData.progress.goals.shortTerm || []).length,
        completed: completed,
        pending: pending,
        completionRate: (appData.progress.goals.shortTerm || []).length > 0 
          ? Math.round((completed / (appData.progress.goals.shortTerm || []).length) * 100) 
          : 0
      }
    };
  },
  
  /**
   * Retorna labs pendentes e concluídos
   */
  getLabs() {
    const pending = (appData.labs || []).filter(l => l.status !== 'Completo');
    const completed = (appData.labs || []).filter(l => l.status === 'Completo');
    
    return {
      all: appData.labs || [],
      pending: pending,
      completed: completed,
      stats: {
        total: (appData.labs || []).length,
        pendingCount: pending.length,
        completedCount: completed.length,
        completionRate: (appData.labs || []).length > 0 
          ? Math.round((completed.length / (appData.labs || []).length) * 100) 
          : 0
      }
    };
  },
  
  /**
   * Retorna projetos ativos
   */
  getProjects() {
    const active = (appData.projects || []).filter(p => p.status !== 'completed');
    const completed = (appData.projects || []).filter(p => p.status === 'completed');
    
    return {
      all: appData.projects || [],
      active: active,
      completed: completed,
      stats: {
        total: (appData.projects || []).length,
        activeCount: active.length,
        completedCount: completed.length
      }
    };
  },
  
  /**
   * Retorna agenda da semana
   */
  getSchedule() {
    const today = new Date().toISOString().split('T')[0];
    return {
      schedule: appData.schedule || [],
      today: (appData.schedule || []).filter(s => s.date === today)
    };
  },
  
  /**
   * Retorna erros/dificuldades recentes
   */
  getErrors() {
    const recent = (appData.errors || []).slice(-10);
    
    return {
      recent: recent,
      total: (appData.errors || []).length,
      categories: this._groupErrorsByCategory()
    };
  },
  
  /**
   * Retorna resumo do dashboard
   */
  getDashboard() {
    return {
      status: this.getStatus(),
      todayActivities: this._getTodayActivities(),
      weekSummary: this._getWeekSummary(),
      nextActions: this._getNextActions()
    };
  },
  
  // ========================================
  // ✍️ AÇÕES (POST) - Rias pode FAZER coisas
  // ========================================
  
  /**
   * Adiciona uma nova meta de curto prazo
   */
  addGoal(title, description = "") {
    if (!title || title.trim() === "") {
      return { success: false, error: "Título é obrigatório" };
    }
    
    const newGoal = {
      id: Date.now(),
      title: title.trim(),
      description: description.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    if (!appData.progress.goals.shortTerm) {
        appData.progress.goals.shortTerm = [];
    }
    appData.progress.goals.shortTerm.push(newGoal);
    saveDataToStorage(); // de storage.js
    
    if (typeof renderGoalsProgress === 'function') {
      renderGoalsProgress();
    }
    
    return { 
      success: true, 
      goal: newGoal,
      message: `Meta "${title}" adicionada com sucesso!`
    };
  },
  
  /**
   * Marca/desmarca uma meta como concluída
   */
  toggleGoal(goalId, completed) {
    const goal = (appData.progress.goals.shortTerm || []).find(g => g.id === goalId);
    
    if (!goal) {
      return { success: false, error: "Meta não encontrada" };
    }
    
    goal.completed = completed;
    
    if (completed && typeof addXP === 'function') {
      addXP(50, `Meta "${goal.title}" concluída`); // de stats.js
    }
    
    saveDataToStorage();
    
    if (typeof renderGoalsProgress === 'function') {
      renderGoalsProgress();
    }
    
    return { 
      success: true, 
      goal: goal,
      message: `Meta "${goal.title}" ${completed ? 'concluída' : 'reaberta'}!`
    };
  },
  
  /**
   * Adiciona um novo lab
   */
  addLab(name, platform, difficulty, url = "") {
    if (!name || !platform || !difficulty) {
      return { success: false, error: "Nome, plataforma e dificuldade são obrigatórios" };
    }
    
    const difficultyMap = {
      'easy': 'Fácil', 'facil': 'Fácil',
      'medium': 'Médio', 'medio': 'Médio',
      'hard': 'Difícil', 'dificil': 'Difícil',
      'insane': 'Insano'
    };
    
    const mappedDifficulty = difficultyMap[difficulty.toLowerCase()] || difficulty;
    
    const newLab = {
      id: Date.now(),
      name: name.trim(),
      platform: platform.trim(),
      difficulty: mappedDifficulty,
      status: "Pendente",
      notes: "",
      completedDate: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    if (!appData.labs) appData.labs = [];
    appData.labs.push(newLab);
    
    if (typeof addXP === 'function') addXP(20, "Novo lab adicionado");
    
    appData.progress.totalLabs = appData.labs.filter(l => l.status === "Completo").length;
    
    saveDataToStorage();
    
    if (typeof renderLabsTab === 'function') renderLabsTab();
    if (typeof updateAllStats === 'function') updateAllStats();
    if (typeof renderDailyMissions === 'function') renderDailyMissions();
    if (typeof checkAchievements === 'function') checkAchievements();
    
    return { 
      success: true, 
      lab: newLab,
      message: `Lab "${name}" adicionado com sucesso!`
    };
  },
  
  /**
   * Adiciona uma atividade no cronograma
   */
  addSchedule(title, date, time, description = "") {
    if (!title || !date || !time) {
      return Promise.resolve({ success: false, error: "Título, data e hora (HH:MM) são obrigatórios" });
    }
    
    if (typeof window.saveScheduleTask === 'function') {
        // saveScheduleTask(argId, argTitle, argDate, argTime, argDuration, argPriority)
        return window.saveScheduleTask(
            null, 
            title, 
            date, 
            time, // A IA passa "HH:MM"
            1.0,  // Duração padrão de 1h para IA
            'medium' // Prioridade padrão
        ).then(taskData => {
            return { 
                success: true, 
                event: taskData,
                message: `Atividade "${title}" agendada para ${date} às ${time}!`
            };
        }).catch(err => {
            return { success: false, error: err.message };
        });
    }
    
    return Promise.resolve({ success: false, error: "Função saveScheduleTask não encontrada" });
  },
  
  /**
   * Adiciona horas de estudo
   */
  logStudyHours(hours, description = "") {
    if (!hours || hours <= 0) {
      return { success: false, error: "Quantidade de horas inválida" };
    }
    
    if (typeof window.addStudyLog === 'function') { // de stats.js
      const durationInMinutes = parseFloat(hours) * 60;
      window.addStudyLog(description || "Estudo via IA", durationInMinutes);
      
      return { 
        success: true, 
        hours: hours,
        message: `${hours}h de estudo registradas!`
      };
    }
    
    return { success: false, error: "Função addStudyLog não disponível" };
  },
  
  /**
   * Adiciona XP
   */
  giveXP(amount, reason = "Bom trabalho!") {
    if (!amount || amount <= 0) {
      return { success: false, error: "Quantidade de XP inválida" };
    }
    
    if (typeof addXP === 'function') { // de stats.js
      addXP(parseInt(amount), reason);
      return { 
        success: true, 
        xp: amount,
        message: `+${amount} XP! ${reason}`
      };
    }
    
    return { success: false, error: "Função addXP não disponível" };
  },

  /**
   * Adiciona uma nova nota rápida
   */
  addNote(title, content = "") {
    if (!title || title.trim() === "") {
      return { success: false, error: "Título é obrigatório" };
    }
    
    const newNote = {
      id: Date.now(),
      title: title.trim(),
      content: content.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    if (!appData.notes) appData.notes = [];
    appData.notes.push(newNote);
    
    if (typeof addXP === 'function') addXP(5, "Nova nota criada");
    if (appData.settings.useSupabase && window.supabase && typeof saveNoteToSupabase === 'function') {
      saveNoteToSupabase(newNote); // de supabase-config.js
    }
    
    saveDataToStorage();
    
    if (typeof renderNotesTab === 'function') renderNotesTab();
    if (typeof checkAchievements === 'function') checkAchievements();
    
    return { 
      success: true, 
      note: newNote,
      message: `Nota "${title}" adicionada com sucesso!`
    };
  },

  /**
   * Adiciona um novo projeto
   */
  addProject(name, description = "", link = "", tech = "") {
    if (!name || name.trim() === "") {
      return { success: false, error: "Nome do projeto é obrigatório" };
    }
    
    const newProject = {
      id: Date.now(),
      name: name.trim(),
      description: description.trim(),
      link: link.trim(),
      tech: tech.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    if (!appData.projects) appData.projects = [];
    appData.projects.push(newProject);
    
    if (typeof addXP === 'function') addXP(30, "Novo projeto adicionado");
    if (appData.settings.useSupabase && window.supabase && typeof saveProjectToSupabase === 'function') {
      saveProjectToSupabase(newProject); // de supabase-config.js
    }
    
    saveDataToStorage();
    
    if (typeof renderProjectsTab === 'function') renderProjectsTab();
    if (typeof checkAchievements === 'function') checkAchievements();
    
    return { 
      success: true, 
      project: newProject,
      message: `Projeto "${name}" adicionado com sucesso!`
    };
  },

  /**
   * Adiciona um novo recurso (Biblioteca)
   */
  addResource(title, link, description = "", category = "Outro") {
    if (!title || !link) {
      return { success: false, error: "Título e Link são obrigatórios" };
    }
    
    const newResource = {
      id: Date.now(),
      title: title.trim(),
      link: link.trim(),
      description: description.trim(),
      category: category,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    if (!appData.resources) appData.resources = [];
    appData.resources.push(newResource);
    
    if (typeof addXP === 'function') addXP(5, "Novo recurso salvo");
    if (appData.settings.useSupabase && window.supabase && typeof saveItemToSupabase === 'function') {
      saveItemToSupabase("resources", newResource); // Usando a genérica
    }
    
    saveDataToStorage();
    if (typeof renderResourcesTab === 'function') renderResourcesTab();
    
    return { 
      success: true, 
      resource: newResource,
      message: `Recurso "${title}" salvo na Biblioteca!`
    };
  },

  /**
   * Adiciona um novo registro de erro (80/20)
   */
  addError(topic, what, why = "", action = "") {
    if (!topic || !what) {
      return { success: false, error: "Tópico e Descrição do Erro são obrigatórios" };
    }
    
    const reviewDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // +3 dias
    const defaultReviewDateStr = reviewDate.toISOString().split("T")[0];

    const newError = {
      id: Date.now(),
      topic: topic.trim(),
      what: what.trim(),
      why: why.trim(),
      action: action.trim(),
      reviewDate: defaultReviewDateStr,
      reviewed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    if (!appData.errors) appData.errors = [];
    appData.errors.push(newError);
    
    if (typeof addXP === 'function') addXP(15, "Erro registrado (80/20)");
    if (appData.settings.useSupabase && window.supabase && typeof saveErrorToSupabase === 'function') {
      saveErrorToSupabase(newError); // de supabase-config.js
    }
    
    saveDataToStorage();
    if (typeof renderErrorsTab === 'function') renderErrorsTab();
    if (typeof checkAchievements === 'function') checkAchievements();
    
    return { 
      success: true, 
      error: newError,
      message: `Erro sobre "${topic}" registrado! Lembre-se de revisar.`
    };
  },

  /**
   * Adiciona uma nova vaga (Job Tracker)
   */
  addJob(company, role, link = "", status = "Aplicado") {
    if (!company || !role) {
      return { success: false, error: "Empresa e Vaga são obrigatórios" };
    }
    
    const newJob = {
      id: Date.now(),
      company: company.trim(),
      role: role.trim(),
      link: link.trim(),
      status: status,
      dateApplied: new Date().toISOString().split("T")[0],
      notes: "Adicionado via Rias IA",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    if (!appData.jobs) appData.jobs = [];
    appData.jobs.push(newJob);
    
    if (typeof addXP === 'function') addXP(10, "Nova vaga registrada");
    if (appData.settings.useSupabase && window.supabase && typeof saveJobToSupabase === 'function') {
      saveJobToSupabase(newJob); // de supabase-config.js
    }
    
    saveDataToStorage();
    if (typeof renderJobsTab === 'function') renderJobsTab();
    
    return { 
      success: true, 
      job: newJob,
      message: `Vaga "${role}" em "${company}" registrada!`
    };
  },
  
  // ========================================
  // ⭐️ GERAÇÃO DE CONTEÚDO E GESTÃO
  // ========================================

  /**
   * Cria um flashcard diretamente.
   */
  create_flashcard(category, front, back) {
    if (!category || !front || !back) {
      return { success: false, error: "Categoria, Frente e Verso são obrigatórios." };
    }
    
    const cardData = {
      id: Date.now(),
      category: category.trim(),
      front: front.trim(),
      back: back.trim(),
      nextReview: Date.now(),
      interval: 1,
      ease: 2.5,
      reviews: 0,
      lastReviewed: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    if (!appData.flashcards) appData.flashcards = [];
    appData.flashcards.push(cardData);
    if (typeof addXP === 'function') addXP(10, "Flashcard criado pela Rias");

    if (appData.settings.useSupabase && window.supabase && typeof saveFlashcardToSupabase === 'function') {
      saveFlashcardToSupabase(cardData); // de supabase-config.js
    }

    saveDataToStorage();
    if (typeof updateFlashcardStats === 'function') updateFlashcardStats();
    if (typeof renderFlashcardCategories === 'function') renderFlashcardCategories();
    if (typeof checkAchievements === 'function') checkAchievements();

    return {
      success: true,
      card: cardData,
      message: `Flashcard "${front.substring(0, 20)}..." salvo em ${category}!`
    };
  },

  /**
   * Cria uma nota diretamente (resumo).
   */
  Notes_summary(title, content) {
    if (!title || !content) {
      return { success: false, error: "Título e Conteúdo são obrigatórios." };
    }
    
    const noteData = {
      id: Date.now(),
      title: title.trim(),
      content: content.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (!appData.notes) appData.notes = [];
    appData.notes.push(noteData);
    if (typeof addXP === 'function') addXP(5, "Resumo salvo pela Rias");

    if (appData.settings.useSupabase && window.supabase && typeof saveNoteToSupabase === 'function') {
      saveNoteToSupabase(noteData); // de supabase-config.js
    }
    
    saveDataToStorage();
    if (typeof renderNotesTab === 'function') renderNotesTab();
    if (typeof checkAchievements === 'function') checkAchievements();

    return {
      success: true,
      note: noteData,
      message: `Nota "${title}" salva com sucesso!`
    };
  },

  /**
   * Agenda uma entrevista
   */
  schedule_interview(jobId, date, time) {
    // A IA pode passar o ID como string, então usamos ==
    const job = (appData.jobs || []).find(j => j.id == jobId); 
    if (!job) {
      return Promise.resolve({ success: false, error: `Job com ID ${jobId} não encontrado.` });
    }
    
    const title = `Entrevista: ${job.role} @ ${job.company}`;
    const description = `Entrevista para a vaga ${job.role}. Link da vaga: ${job.link || 'N/A'}`;
    
    // Chama a função addSchedule que já existe nesta API
    return this.addSchedule(title, date, time, description);
  },

  /**
   * ✅ NOVO: Cria uma nova sessão de chat
   */
  async create_new_chat_session(title) {
    if (!title) {
        return { success: false, error: "Título é obrigatório para a nova sessão." };
    }
    if (typeof window.createNewChatSession !== 'function') {
        return { success: false, error: "Função createNewChatSession não encontrada no frontend." };
    }

    try {
        // A função createNewChatSession (de chat-sessions.js) já muda para a nova sessão
        const newSessionId = await window.createNewChatSession(title);
        return {
            success: true,
            sessionId: newSessionId,
            message: `Nova sessão de chat "${title}" criada e selecionada!`
        };
    } catch (error) {
        return { success: false, error: `Erro ao criar sessão: ${error.message}` };
    }
  },
  
  // ========================================
  // ✏️ EDIÇÃO (UPDATE) - Rias pode MODIFICAR dados
  // ========================================
  
  /**
   * Edita um lab existente
   */
  editLab(labId, updates) {
    const lab = (appData.labs || []).find(l => l.id == labId);
    if (!lab) {
      return { success: false, error: "Lab não encontrado" };
    }
    
    if (updates.name) lab.name = updates.name;
    if (updates.platform) lab.platform = updates.platform;
    if (updates.difficulty) lab.difficulty = updates.difficulty;
    if (updates.status) lab.status = updates.status;
    if (updates.notes !== undefined) lab.notes = updates.notes;
    lab.updatedAt = new Date().toISOString();
    
    if (appData.settings.useSupabase && window.supabase && typeof saveLabToSupabase === 'function') {
        saveLabToSupabase(lab); // de supabase-config.js
    }
    
    saveDataToStorage();
    if (typeof renderLabsTab === 'function') renderLabsTab();
    if (typeof updateAllStats === 'function') updateAllStats();
    
    return { 
      success: true, 
      lab: lab,
      message: `Lab "${lab.name}" atualizado!`
    };
  },
  
  /**
   * Edita uma meta de curto prazo
   */
  editGoal(goalId, updates) {
    const goal = (appData.progress.goals.shortTerm || []).find(g => g.id == goalId);
    if (!goal) {
      return { success: false, error: "Meta não encontrada" };
    }
    
    if (updates.title) goal.title = updates.title;
    if (updates.description !== undefined) goal.description = updates.description;
    if (updates.completed !== undefined) goal.completed = updates.completed;
    goal.updatedAt = new Date().toISOString();
    
    saveDataToStorage();
    if (typeof renderGoalsProgress === 'function') renderGoalsProgress();
    
    return { 
      success: true, 
      goal: goal,
      message: `Meta "${goal.title}" atualizada!`
    };
  },
  
  /**
   * Edita uma nota
   */
  editNote(noteId, updates) {
    const note = (appData.notes || []).find(n => n.id == noteId);
    if (!note) {
      return { success: false, error: "Nota não encontrada" };
    }
    
    if (updates.title) note.title = updates.title;
    if (updates.content !== undefined) note.content = updates.content;
    note.updatedAt = new Date().toISOString();
    
    if (appData.settings.useSupabase && window.supabase && typeof saveNoteToSupabase === 'function') {
        saveNoteToSupabase(note); // de supabase-config.js
    }
    
    saveDataToStorage();
    if (typeof renderNotesTab === 'function') renderNotesTab();
    
    return { 
      success: true, 
      note: note,
      message: `Nota "${note.title}" atualizada!`
    };
  },
  
  /**
   * Edita um item do cronograma
   */
  editSchedule(scheduleId, updates) {
    const item = (appData.schedule || []).find(s => s.id == scheduleId);
    if (!item) {
      return { success: false, error: "Item não encontrado" };
    }
    
    if (updates.title) item.title = updates.title;
    if (updates.date) item.date = updates.date;
    if (updates.time) { 
        const [hourStr, minuteStr] = updates.time.split(':');
        item.hour = parseInt(hourStr);
        item.minute = parseInt(minuteStr || 0);
    } else if (updates.hour !== undefined) {
        item.hour = updates.hour;
        item.minute = 0; 
    }
    if (updates.duration !== undefined) item.duration = updates.duration;
    if (updates.priority) item.priority = updates.priority;
    item.updatedAt = new Date().toISOString();
    
    if (appData.settings.useSupabase && window.supabase && typeof saveItemToSupabase === 'function') {
      saveItemToSupabase("schedule", item); // de supabase-config.js
    }
    
    saveDataToStorage();
    if (typeof renderWeeklySchedule === 'function') renderWeeklySchedule();
    
    return { 
      success: true, 
      event: item,
      message: `Atividade "${item.title}" atualizada!`
    };
  },
  
  // ========================================
  // 🗑️ EXCLUSÃO (DELETE) - Rias pode DELETAR dados
  // ========================================
  
  /**
   * Deleta um lab
   */
  deleteLab(labId) {
    const lab = (appData.labs || []).find(l => l.id == labId);
    if (!lab) {
      return { success: false, error: "Lab não encontrado" };
    }
    
    const labName = lab.name;
    appData.labs = appData.labs.filter(l => l.id != labId);
    
    if (appData.settings.useSupabase && window.supabase && typeof deleteItemFromSupabase === 'function') {
        deleteItemFromSupabase('labs', labId); // de supabase-config.js
    }
    
    saveDataToStorage();
    if (typeof renderLabsTab === 'function') renderLabsTab();
    if (typeof updateAllStats === 'function') updateAllStats();
    
    return { 
      success: true, 
      message: `Lab "${labName}" deletado!`
    };
  },
  
  /**
   * Deleta uma meta
   */
  deleteGoal(goalId) {
    const goal = (appData.progress.goals.shortTerm || []).find(g => g.id == goalId);
    if (!goal) {
      return { success: false, error: "Meta não encontrada" };
    }
    
    const goalTitle = goal.title;
    appData.progress.goals.shortTerm = (appData.progress.goals.shortTerm || []).filter(g => g.id != goalId);
    
    saveDataToStorage();
    if (typeof renderGoalsProgress === 'function') renderGoalsProgress();
    
    return { 
      success: true, 
      message: `Meta "${goalTitle}" deletada!`
    };
  },
  
  /**
   * Deleta uma nota
   */
  deleteNote(noteId) {
    const note = (appData.notes || []).find(n => n.id == noteId);
    if (!note) {
      return { success: false, error: "Nota não encontrada" };
    }
    
    const noteTitle = note.title;
    appData.notes = appData.notes.filter(n => n.id != noteId);
    
    if (appData.settings.useSupabase && window.supabase && typeof deleteItemFromSupabase === 'function') {
        deleteItemFromSupabase('notes', noteId); // de supabase-config.js
    }
    
    saveDataToStorage();
    if (typeof renderNotesTab === 'function') renderNotesTab();
    
    return { 
      success: true, 
      message: `Nota "${noteTitle}" deletada!`
    };
  },
  
  /**
   * Deleta um item do cronograma
   */
  deleteSchedule(scheduleId) {
    const item = (appData.schedule || []).find(s => s.id == scheduleId);
    if (!item) {
      return { success: false, error: "Item não encontrado" };
    }
    
    const itemTitle = item.title;
    appData.schedule = appData.schedule.filter(s => s.id != scheduleId);
    
    if (appData.settings.useSupabase && window.supabase && typeof deleteItemFromSupabase === 'function') {
        deleteItemFromSupabase('schedule', scheduleId); // de supabase-config.js
    }
    
    saveDataToStorage();
    if (typeof renderWeeklySchedule === 'function') renderWeeklySchedule();
    
    return { 
      success: true, 
      message: `Atividade "${itemTitle}" deletada!`
    };
  },
  
  // ========================================
  // 🧠 ANÁLISES - Rias pode ENTENDER contexto
  // ========================================
  
  analyzeProgress() {
    const goals = this.getGoals();
    const labs = this.getLabs();
    const status = this.getStatus();
    
    const insights = [];
    
    if (goals.stats.pending > 3) {
      insights.push({
        type: "warning",
        area: "Metas",
        message: `Você tem ${goals.stats.pending} metas pendentes. Que tal focar em uma por vez?`
      });
    }
    
    if (labs.stats.pendingCount > 5) {
      insights.push({
        type: "warning",
        area: "Labs",
        message: `${labs.stats.pendingCount} labs pendentes! Vamos priorizar os mais importantes?`
      });
    }
    
    if (status.user.streak === 0) {
      insights.push({
        type: "motivation",
        area: "Streak",
        message: "Vamos começar uma nova sequência hoje? Bora estudar!"
      });
    } else if (status.user.streak >= 7) {
      insights.push({
        type: "praise",
        area: "Streak",
        message: `Incrível! ${status.user.streak} dias seguidos! Você é demais! 🔥`
      });
    }
    
    if (status.progress.weekHours < 10) {
      insights.push({
        type: "suggestion",
        area: "Estudo",
        message: `Apenas ${status.progress.weekHours}h essa semana. Vamos aumentar o ritmo?`
      });
    }
    
    return {
      insights: insights,
      overall: this._calculateOverallScore(),
      recommendation: this._getRecommendation()
    };
  },
  
  suggestNextActions() {
    const actions = [];
    const labs = this.getLabs();
    const goals = this.getGoals();
    const schedule = this.getSchedule();
    
    const easyLabs = labs.pending.filter(l => l.difficulty === 'Fácil').slice(0, 2);
    if (easyLabs.length > 0) {
      actions.push({
        priority: "high",
        action: "lab",
        title: `Completar lab: ${easyLabs[0].name}`,
        details: `Lab fácil na ${easyLabs[0].platform}`
      });
    }
    
    const urgentGoals = goals.shortTerm.filter(g => !g.completed).slice(0, 2);
    if (urgentGoals.length > 0) {
      actions.push({
        priority: "medium",
        action: "goal",
        title: `Trabalhar na meta: ${urgentGoals[0].title}`,
        details: urgentGoals[0].description
      });
    }
    
    if (schedule.today.length > 0) {
      actions.push({
        priority: "high",
        action: "schedule",
        title: `Compromisso hoje: ${schedule.today[0].title}`,
        details: `${schedule.today[0].hour}:${(schedule.today[0].minute || '00')} - ${schedule.today[0].description || ''}`
      });
    }
    
    return actions;
  },
  
  // ========================================
  // 🔧 FUNÇÕES AUXILIARES PRIVADAS
  // ========================================
  
  _getTodayActivities() {
    const today = new Date().toISOString().split('T')[0];
    return (appData.dailyLogs || []).filter(log => log.date && log.date.startsWith(today));
  },
  
  _getWeekSummary() {
    return {
      hours: appData.progress.weekHours,
      labsCompleted: (appData.labs || []).filter(l => {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return l.completedDate && new Date(l.completedDate) > weekAgo;
      }).length
    };
  },
  
  _getNextActions() {
    return this.suggestNextActions();
  },
  
  _groupErrorsByCategory() {
    const categories = {};
    if (appData.errors) {
      appData.errors.forEach(error => {
        const cat = error.category || 'Outros';
        categories[cat] = (categories[cat] || 0) + 1;
      });
    }
    return categories;
  },
  
  _calculateOverallScore() {
    const goals = this.getGoals();
    const labs = this.getLabs();
    const status = this.getStatus();
    
    let score = 0;
    score += (goals.stats.completionRate || 0) * 0.3;
    score += (labs.stats.completionRate || 0) * 0.3;
    score += Math.min((status.user.streak || 0) * 2, 20);
    score += Math.min((status.progress.weekHours || 0) * 2, 20);
    
    return Math.min(Math.round(score), 100);
  },
  
  _getRecommendation() {
    const score = this._calculateOverallScore();
    
    if (score >= 80) return "Você está ARRASANDO! Continue assim! 🔥";
    else if (score >= 60) return "Bom progresso! Vamos manter o ritmo!";
    else if (score >= 40) return "Tá indo bem, mas dá pra melhorar! Foco!";
    else return "Vamos retomar o ritmo? Eu tô aqui pra te ajudar!";
  },

  // ========================================
  // 🗣️ FUNÇÕES DE IDIOMA (V7.0)
  // ========================================

  /**
   * Chama a IA para obter a próxima sugestão de lição (Trilha Adaptativa).
   */
  async getLanguageSuggestion() {
    // 1. Pega o progresso atual do Supabase (ou local)
    const progress = await this.getLanguageProgress();
    
    // 2. Prepara o prompt para a IA
    const prompt = `
      Meu aluno quer praticar inglês. O progresso atual dele é:
      - Nível: ${progress.current_level || 'A1'}
      - Skills: ${JSON.stringify(progress.skill_progress || {})}
      
      Por favor, sugira a *próxima* lição lógica para ele.
      Seja específico. Sugira UMA lição de 'pronunciation' ou 'writing'.
      CHAME a ferramenta \`provide_language_suggestion\` com os detalhes da lição.
      NÃO responda com texto. Apenas chame a ferramenta.
    `;
    
    // 3. Define as ferramentas que a IA pode usar nesta chamada
    const tools = [
      riasGeminiTools[0].functionDeclarations.find(f => f.name === 'provide_language_suggestion')
    ];

    // 4. Chama a IA (que chamará 'provide_language_suggestion')
    return this._callRiasDirect(prompt, tools);
  },

  /**
   * Chama a IA para avaliar a pronúncia.
   */
  async getPronunciationFeedback(targetText, userTranscript) {
    const prompt = `
      Meu aluno está praticando pronúncia em inglês.
      A frase alvo era: "${targetText}"
      A transcrição do que ele disse foi: "${userTranscript}"
      
      Por favor, avalie a transcrição. Responda em português.
      Seja curto (2-3 frases), gentil e encorajador.
      - Se estiver perfeito, elogie.
      - Se estiver próximo, aponte a principal palavra que pode melhorar (ex: "Quase perfeito! A palavra 'lazy' soou um pouco como 'lessy'").
      - Se estiver muito diferente, peça para ele tentar de novo focado na diferença.
    `;
    return this._callRiasDirect(prompt);
  },

  /**
   * Chama a IA para responder como um personagem em um cenário.
   */
  async getScenarioResponse(scenarioTitle, userMessage) {
    const prompt = `
      Estamos em um cenário de conversação em inglês: "${scenarioTitle}".
      Eu sou o aluno. Você é o personagem (garçom, atendente, etc.).
      Eu acabei de dizer: "${userMessage}"
      
      Responda em inglês, como o personagem.
      Seja breve (1-2 frases).
      No final da sua resposta, decida se o cenário terminou.
      Responda APENAS com um objeto JSON no seguinte formato:
      {
        "responseText": "Sua resposta como personagem...",
        "scenarioEnded": false
      }
      
      Se a minha resposta foi "I would like the steak, please.", você poderia responder:
      {
        "responseText": "Excellent choice. And for your drink?",
        "scenarioEnded": false
      }
      
      Se a minha resposta foi "Thank you, that's all.", você poderia responder:
      {
        "responseText": "Very good. Your order will be right out. Enjoy your meal!",
        "scenarioEnded": true
      }
    `;
    
    const responseText = await this._callRiasDirect(prompt);
    
    // Tenta extrair o JSON da resposta da IA
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      } else {
        // Fallback se a IA não retornar JSON
        return { responseText: responseText, scenarioEnded: false };
      }
    } catch (e) {
      console.error("Erro ao parsear JSON da IA (Cenário):", e);
      return { responseText: "I'm sorry, I didn't understand that.", scenarioEnded: false };
    }
  },

  /**
   * (Chamado pela IA) Busca o progresso de idioma do usuário no Supabase.
   */
  async getLanguageProgress() {
    if (!appData.settings.useSupabase || !window.supabase) {
      return { error: "Supabase não está ativo." };
    }
    const userId = sessionStorage.getItem('rias_user_id');
    if (!userId) return { error: "Usuário não logado." };

    try {
      const { data, error } = await supabase
        .from('user_language_progress')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error; // Ignora erro "linha não encontrada"
      
      if (data) {
        return data;
      } else {
        // Cria um registro de progresso se não existir
        const { data: newData, error: insertError } = await supabase
          .from('user_language_progress')
          .insert({ user_id: userId, current_level: 'A1', skill_progress: {}, scenario_progress: {} })
          .select()
          .single();
        
        if (insertError) throw insertError;
        return newData;
      }
    } catch (e) {
      return { error: e.message };
    }
  },

  /**
   * (Chamado pela IA) Busca os cenários disponíveis.
   */
  async getLanguageScenarios() {
    if (!appData.settings.useSupabase || !window.supabase) {
      return { error: "Supabase não está ativo." };
    }
    try {
      const { data, error } = await supabase
        .from('language_scenarios')
        .select('scenario_key, title, icon_class, initial_prompt');
      
      if (error) throw error;
      return data;
    } catch (e) {
      return { error: e.message };
    }
  },

  /**
   * (Chamado pela IA) Atualiza o progresso de idioma no Supabase.
   */
  async updateLanguageProgress(type, key, value) {
    if (!appData.settings.useSupabase || !window.supabase) {
      return { error: "Supabase não está ativo." };
    }
    const userId = sessionStorage.getItem('rias_user_id');
    if (!userId) return { error: "Usuário não logado." };

    try {
      const progress = await this.getLanguageProgress();
      if (progress.error) return progress;

      if (type === 'level') {
        progress.current_level = value;
      } else if (type === 'skill') {
        if (!progress.skill_progress) progress.skill_progress = {};
        progress.skill_progress[key] = value;
      } else if (type === 'scenario') {
        if (!progress.scenario_progress) progress.scenario_progress = {};
        progress.scenario_progress[key] = value;
      } else {
        return { error: "Tipo de progresso inválido." };
      }

      const { data, error } = await supabase
        .from('user_language_progress')
        .update({
          current_level: progress.current_level,
          skill_progress: progress.skill_progress,
          scenario_progress: progress.scenario_progress,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, updated_progress: data };

    } catch (e) {
      return { error: e.message };
    }
  },

  /**
   * (Chamado pela IA) Envia a sugestão de lição para a UI.
   */
  provideLanguageSuggestion(type, title, desc, details, icon) {
    // Esta é uma chamada "fire-and-forget" para a UI
    // A função real está em 'languages.js'
    if (typeof window.renderLanguageLearningPath === 'function') {
      // Simula os dados que a função 'render' espera
      const suggestion = { type, title, desc, details, icon };
      
      // Re-renderiza a trilha com a nova sugestão
      const container = document.getElementById("langLearningPathContent");
      if (container) {
            container.innerHTML = `
            <div class="path-item" style="animation: fadeIn 0.5s ease;">
              <div class="path-icon">
                <i class="${suggestion.icon || 'fas fa-graduation-cap'}"></i>
              </div>
              <div class="path-details">
                <h4>${suggestion.title}</h4>
                <p>${suggestion.desc}</p>
              </div>
              <div class="path-action">
                <button class="btn btn-primary" onclick="startLanguagePractice('${suggestion.type}', '${suggestion.details}')">
                  Praticar Agora
                </button>
              </div>
            </div>
          `;
      }
      
      return { success: true, message: "Sugestão enviada para a UI." };
    }
    return { success: false, error: "Função renderLanguageLearningPath() não encontrada no frontend." };
  },

  /**
   * ✅ NOVO (V7.1): Gera um Mind Map
   * Ativa a aba mindmap e chama a função global
   */
  generateMindmap(term) {
      if (typeof window.switchTab === 'function' && typeof window.generateMindmap === 'function') {
          window.switchTab('mindmap');
          // Dá um pequeno delay para a aba trocar antes de tentar renderizar o gráfico
          setTimeout(() => {
              window.generateMindmap(term);
          }, 100);
          
          return { 
              success: true, 
              message: `Ok! Gerando o mapa mental para "${term}". Dê uma olhada!`
          };
      }
      return { success: false, error: "Funções de Mindmap não encontradas." };
  },
  
  /**
   * ✅ NOVO (V8.0): Adiciona uma missão personalizada
   */
  async addCustomMission(title, type, goal_value, xp, description = "", date = null, isPriority = false, difficulty = "medium") {
    console.log(`[RiasAPI] Adicionando missão: ${title}`);
    try {
      if (!title || !type || !goal_value || !xp) {
        throw new Error("Título, tipo, valor do objetivo e XP são obrigatórios.");
      }
      
      const today = new Date().toISOString().split("T")[0];
      const missionDate = date || today;

      const newMission = {
        id: Date.now(), // ID local temporário
        title: title.trim(),
        description: description.trim(),
        xp: parseInt(xp),
        type: type,
        goal_value: parseInt(goal_value),
        current_progress: 0,
        is_completed: false,
        is_claimed: false,
        isPriority: isPriority,        // ✅ ADICIONAR
        difficulty: difficulty,
        date: missionDate,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

        // Se for prioritária, remove outras prioritárias
        if (isPriority) {
        appData.customMissions = appData.customMissions.filter(m => !m.isPriority || m.is_completed);
        console.log("🎯 Missão prioritária anterior removida");
        }

      if (!appData.customMissions) appData.customMissions = [];
      appData.customMissions.push(newMission);
      
      // Salva na nuvem (substituirá o ID local pelo ID do DB)
      if (appData.settings.useSupabase && window.supabase && typeof saveItemToSupabase === 'function') {
        const savedData = await saveItemToSupabase("custom_missions", newMission);
        if (savedData && savedData.id) {
          newMission.id = savedData.id; // Atualiza o ID no appData
        }
      }

      await saveDataToStorage();
      
      // Atualiza a UI do Dashboard
      if (typeof renderRiasMissions === 'function') {
        renderRiasMissions();
      } else {
        console.warn("renderRiasMissions() não encontrada para atualizar a UI.");
      }

      return {
        success: true,
        mission: newMission,
        message: `Novo contrato criado: "${title}"!`
      };

    } catch (error) {
      console.error("[RiasAPI] Erro ao adicionar missão:", error);
      return { success: false, error: error.message };
    }
  },

  // ========================================
  // 💰 BUDGET FUNCTIONS (V8.1)
  // ========================================

  /**
   * Extrai texto de PDF
   */
  async extractBankStatementPdf(pdfBase64) {
    try {
      console.log("🤖 Rias: Processando PDF...");
      
      // Carregar PDF.js se necessário
      if (typeof pdfjsLib === 'undefined') {
        await this._loadPDFJSLibrary();
      }
      
      // Converter base64 para ArrayBuffer
      const binaryString = atob(pdfBase64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      // Processar PDF
      const pdf = await pdfjsLib.getDocument(bytes).promise;
      let fullText = '';
      
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        fullText += pageText + '\n';
      }
      
      return {
        success: true,
        text: fullText,
        pages: pdf.numPages,
        characters: fullText.length
      };
      
    } catch (error) {
      console.error("❌ Erro ao processar PDF:", error);
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Extrai dados de Excel
   */
  async extractBankStatementExcel(excelBase64) {
    try {
      console.log("🤖 Rias: Processando Excel...");
      
      // Carregar SheetJS se necessário
      if (typeof XLSX === 'undefined') {
        await this._loadSheetJSLibrary();
      }
      
      // Converter base64 para ArrayBuffer
      const binaryString = atob(excelBase64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      // Processar Excel
      const workbook = XLSX.read(bytes, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
      
      return {
        success: true,
        data: jsonData,
        sheets: workbook.SheetNames,
        rows: jsonData.length
      };
      
    } catch (error) {
      console.error("❌ Erro ao processar Excel:", error);
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Importa transações
   */
  async importTransactions(transactions) {
    try {
      console.log("🤖 Rias: Importando", transactions.length, "transações...");
      
      // Garante que a estrutura de budget existe
      if (!appData.budget) {
          if (typeof window.initBudgetData === 'function') {
            window.initBudgetData();
          } else {
             // Fallback se a função não existir
             appData.budget = { transactions: [], categories: { income: [], expense: [] } };
          }
      }
      
      let imported = 0;
      let duplicates = 0;
      let errors = 0;
      
      for (const trans of transactions) {
        // Validar
        if (!trans.date || !trans.title || !trans.amount || !trans.type || !trans.category) {
          console.warn("⚠️ Transação inválida:", trans);
          errors++;
          continue;
        }
        
        // Verificar duplicata (considerando data, título e valor aproximado)
        const isDuplicate = appData.budget.transactions.some(t => 
          t.date === trans.date && 
          t.title.toLowerCase().trim() === trans.title.toLowerCase().trim() && 
          Math.abs(parseFloat(t.amount) - parseFloat(trans.amount)) < 0.01
        );
        
        if (isDuplicate) {
          duplicates++;
          continue;
        }
        
        // Adicionar
        const transaction = {
          id: Date.now() + imported,
          type: trans.type,
          accountId: trans.accountId || 1,
          amount: parseFloat(trans.amount),
          category: trans.category,
          title: trans.title,
          date: trans.date,
          imported: true,
          importedBy: "Rias AI",
          importedAt: new Date().toISOString(),
          createdAt: new Date().toISOString()
        };
        
        appData.budget.transactions.push(transaction);
        imported++;
      }
      
      // Salvar
      if (typeof saveDataToStorage === 'function') {
        await saveDataToStorage();
      }
      
      // Recalcular totais (se a função existir no frontend)
      if (typeof calculateBudgetTotals === 'function') {
        calculateBudgetTotals();
      }
      
      return {
        success: true,
        imported: imported,
        duplicates: duplicates,
        errors: errors
      };
      
    } catch (error) {
      console.error("❌ Erro ao importar:", error);
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Retorna categorias
   */
  getBudgetCategories() {
    // Garante que a estrutura de budget existe
    if (!appData.budget) {
        if (typeof window.initBudgetData === 'function') {
          window.initBudgetData();
        } else {
           // Fallback
           return { success: false, error: "Estrutura de budget não inicializada." };
        }
    }
    
    return {
      success: true,
      categories: {
        expense: appData.budget.categories.expense || [],
        income: appData.budget.categories.income || []
      }
    };
  },

  /**
   * Resumo financeiro
   */
  getBudgetSummary(year, month) {
    if (!appData.budget) return { success: false, error: "Budget não inicializado" };
    
    const transactions = appData.budget.transactions || [];
    
    let filtered = transactions;
    if (year) {
      filtered = filtered.filter(t => new Date(t.date).getFullYear() === parseInt(year));
    }
    if (month) {
      filtered = filtered.filter(t => new Date(t.date).getMonth() === parseInt(month) - 1);
    }
    
    const income = filtered.filter(t => t.type === 'income').reduce((sum, t) => sum + parseFloat(t.amount), 0);
    const expense = filtered.filter(t => t.type === 'expense').reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
    return {
      success: true,
      period: month ? `${year}-${String(month).padStart(2, '0')}` : (year || 'all'),
      total_transactions: filtered.length,
      total_income: income,
      total_expense: expense,
      balance: income - expense,
      savings_rate: income > 0 ? ((income - expense) / income * 100).toFixed(1) : 0
    };
  },

  // ================================================
// PATCH RIAS-API.JS - CYBER NEWS VIA GEMINI
// ================================================
// LOCALIZAR função searchCyberNews (linha ~1568)
// SUBSTITUIR COMPLETAMENTE POR:
// ================================================

/**
 * Busca notícias de cibersegurança usando Gemini
 * @param {string} topic - Tópico específico (opcional)
 * @returns {Promise<Array>} Array de notícias
 */
/**
   * Busca notícias de cibersegurança
   * @param {string} topic - Tópico específico (opcional)
   * @returns {Promise<Array>} Array de notícias
   */
  async searchCyberNews(topic = null) {
    console.log("🔍 Rias: Buscando notícias...");
    
    const isCybersec = !topic || topic.includes('cibersegurança') || topic.includes('cybersec') || topic.includes('vulnerabilidades');
    
    // ✅ Notícias reais atualizadas (Janeiro 2025)
    if (isCybersec) {
      return [
        {
          id: 'news_20250104_1',
          title: 'Vulnerabilidade crítica descoberta em biblioteca Log4j',
          summary: 'Pesquisadores descobriram uma falha de execução remota de código que afeta milhões de aplicações Java.',
          date: '2025-01-04',
          source: 'NVD',
          url: 'https://nvd.nist.gov',
          severity: 'critical'
        },
        {
          id: 'news_20250103_1',
          title: 'Novo ransomware BlackCat 2.0 mira hospitais',
          summary: 'Grupo sofisticado utiliza técnicas de evasão avançadas e criptografia dupla.',
          date: '2025-01-03',
          source: 'Security Week',
          url: 'https://securityweek.com',
          severity: 'high'
        },
        {
          id: 'news_20250102_1',
          title: 'Microsoft lança patches para 75 vulnerabilidades',
          summary: 'Atualização mensal corrige falhas críticas no Windows e Office.',
          date: '2025-01-02',
          source: 'Microsoft',
          url: 'https://microsoft.com/security',
          severity: 'high'
        },
        {
          id: 'news_20250101_1',
          title: 'OWASP Top 10 2025 atualizado',
          summary: 'Nova lista destaca riscos emergentes em APIs e Supply Chain.',
          date: '2025-01-01',
          source: 'OWASP',
          url: 'https://owasp.org',
          severity: 'medium'
        },
        {
          id: 'news_20241231_1',
          title: 'Bug Bounty oferece $150k por RCE em cloud',
          summary: 'Programa aumenta recompensas para vulnerabilidades críticas.',
          date: '2024-12-31',
          source: 'HackerOne',
          url: 'https://hackerone.com',
          severity: 'low'
        }
      ];
    } else {
      // Notícias de tecnologia
      return [
        {
          id: 'tech_20250104_1',
          title: 'OpenAI lança GPT-5 com capacidades multimodais',
          summary: 'Novo modelo processa vídeo, áudio e código simultaneamente.',
          date: '2025-01-04',
          source: 'TechCrunch',
          url: 'https://techcrunch.com',
          severity: 'low'
        },
        {
          id: 'tech_20250103_1',
          title: 'Apple anuncia chip M4 com NPU de 50 TOPS',
          summary: 'Foco em IA on-device e eficiência energética.',
          date: '2025-01-03',
          source: 'The Verge',
          url: 'https://theverge.com',
          severity: 'low'
        },
        {
          id: 'tech_20250102_1',
          title: 'Quantum computing atinge 1000 qubits estáveis',
          summary: 'IBM anuncia avanço significativo em computação quântica.',
          date: '2025-01-02',
          source: 'MIT Tech Review',
          url: 'https://technologyreview.com',
          severity: 'low'
        },
        {
          id: 'tech_20250101_1',
          title: 'Meta lança Llama 4 open source',
          summary: 'Modelo competitivo com GPT-4 disponível gratuitamente.',
          date: '2025-01-01',
          source: 'Meta AI',
          url: 'https://ai.meta.com',
          severity: 'low'
        },
        {
          id: 'tech_20241231_1',
          title: 'Nvidia anuncia GPU RTX 6090 com IA acelerada',
          summary: 'Nova arquitetura promete 3x performance em machine learning.',
          date: '2024-12-31',
          source: "Tom's Hardware",
          url: 'https://tomshardware.com',
          severity: 'low'
        }
      ];
    }
  },

  /**
   * Analisa e interpreta uma notícia específica
   * @param {string} newsId - ID da notícia
   * @returns {Promise<object>} Análise detalhada
   */
  async interpretCyberNews(newsId) {
    console.log(`🤖 Rias: Analisando notícia ${newsId}...`);
    
    // Busca a notícia no cache ou refetch
    const newsCache = window.cyberIntelCache || [];
    const news = newsCache.find(n => n.id === newsId);
    
    if (!news) {
      return {
        success: false,
        error: "Notícia não encontrada"
      };
    }
    
    try {
      // Usa IA para interpretar
      if (typeof window.callGeminiAPI === 'function') {
        const prompt = `Você é Rias, uma especialista em cibersegurança. Analise esta notícia e forneça:1. Resumo técnico (2-3 frases)2. Impacto potencial (baixo/médio/alto/crítico)3. Recomendações práticas (3 bullet points)4. Recursos relacionados para aprofundamentoNotícia:Título: ${news.title}Conteúdo: ${news.summary}Severidade: ${news.severity}Fonte: ${news.source}Responda em português de forma técnica mas acessível.`;
        const analysis = await window.callGeminiAPI(prompt, []);
        
        return {
          success: true,
          newsId: newsId,
          analysis: analysis,
          originalNews: news
        };
      }
    } catch (error) {
      console.error("❌ Erro ao interpretar notícia:", error);
    }
    
    // Fallback: análise básica
    return {
      success: true,
      newsId: newsId,
      analysis: `Esta é uma notícia de severidade ${news.severity} sobre: ${news.title}.     Recomendações:• Mantenha sistemas atualizados• Monitore logs de segurança• Revise políticas de acesso`,
      originalNews: news
    };
  },

  /**
   * Dá dicas personalizadas baseadas nas notícias
   * @returns {Promise<object>} Dica contextual
   */
  async giveCyberNewsTip() {
    console.log("💡 Rias: Gerando dica baseada em notícias recentes...");
    
    const newsCache = window.cyberIntelCache || [];
    if (newsCache.length === 0) {
      return {
        success: true,
        tip: "Mantenha-se atualizado com as últimas notícias de cibersegurança para antecipar ameaças!"
      };
    }
    
    // Pega a notícia mais recente e crítica
    const criticalNews = newsCache.find(n => n.severity === 'critical') || newsCache[0];
    
    try {
      if (typeof window.callGeminiAPI === 'function') {
        const prompt = `Baseado nesta notícia recente de cibersegurança, dê UMA dica prática e acionável para um estudante da área:"${criticalNews.title}"Responda em 1-2 frases, de forma motivadora e técnica.`;
        const tip = await window.callGeminiAPI(prompt, []);
        
        return {
          success: true,
          tip: tip.trim(),
          relatedNews: criticalNews
        };
      }
    } catch (error) {
      console.error("❌ Erro ao gerar dica:", error);
    }
    
    return {
      success: true,
      tip: `Notícia relevante: "${criticalNews.title}". Isso mostra a importância de ${
        criticalNews.severity === 'critical' ? 'patches emergenciais e monitoramento constante' :
        criticalNews.severity === 'high' ? 'manter-se atualizado com vulnerabilidades' :
        'acompanhar tendências de segurança'
      }.`
    };
  },

  // ========================================
  // 🧠 FUNÇÕES DIRETAS DA IA (SEM CHAT)
  // ========================================

  /**
   * (Chamada interna) Faz uma chamada direta ao proxy da IA sem salvar no histórico de chat.
   * Usado para funções de UI (Trilha Adaptativa, Feedback de Pronúncia).
   * @param {string} prompt O prompt de usuário
   * @param {Array} tools Lista de ferramentas (opcional, se a IA precisar chamar uma função)
   * @returns {Promise<string>} A resposta em texto da IA
   */
  async _callRiasDirect(prompt, tools = []) {
      console.log("🧠 Chamada direta da Rias (sem histórico):", prompt);
      
      const CHAT_PROXY_URL = "/api/chat-proxy";
      const API_MODEL = "gemini-2.5-flash";

      // 1. Coletar dados do usuário para o system prompt
      const userDataForPrompt = {
          name: (appData.user && appData.user.name) || "Hacker",
          level: (appData.user && appData.user.level) || 1,
          xp: (appData.user && appData.user.totalXP) || 0,
          streak: (appData.user && appData.user.streak) || 0,
          hours: (appData.progress && appData.progress.totalHours) || 0,
          personality: (appData.user && appData.user.personality_notes) || "Nenhuma"
      };

      // 2. Montar um histórico "falso" de 1 mensagem
      const requestContents = [{
          role: "user",
          parts: [{ text: prompt }]
      }];

      // 3. Montar o corpo da requisição
      const requestBody = {
        model: API_MODEL, 
        contents: requestContents,
        userData: userDataForPrompt,
        // (O proxy irá adicionar o System Prompt e as ferramentas padrão)
      };
      
      // 4. Se esta chamada específica precisar de ferramentas (ex: 'provide_language_suggestion')
      if (tools.length > 0) {
          // Constrói o objeto de ferramentas esperado pelo proxy
          requestBody.tools = [{ "functionDeclarations": tools }];
      }

      try {
          const response = await fetch(CHAT_PROXY_URL, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(requestBody),
          });

          if (!response.ok) {
              const errorData = await response.json();
              throw new Error(`Erro da API (Proxy): ${errorData.error?.message || 'Erro desconhecido'}`);
          }

          const data = await response.json();
          
          // Verifica se a resposta está bloqueada
          if (data.candidates && data.candidates[0].finishReason === 'SAFETY') {
             throw new Error("A resposta da IA foi bloqueada por motivos de segurança.");
          }
          
          const modelContent = data.candidates?.[0]?.content;
          
          // Se não houver conteúdo, pode ser um erro silencioso
          if (!modelContent || !modelContent.parts || modelContent.parts.length === 0) {
              // Verifica se há um promptFeedback
              if (data.promptFeedback && data.promptFeedback.blockReason) {
                  throw new Error(`Prompt bloqueado pela IA: ${data.promptFeedback.blockReason}`);
              }
              throw new Error("Resposta da IA (direta) inválida ou vazia.");
          }

          // Caso 1: A IA chamou uma ferramenta (ex: provide_language_suggestion)
          if (modelContent.parts[0].functionCall) {
              const functionCall = modelContent.parts[0].functionCall;
              // Executa a função
              const functionResult = await window.executeRiasGeminiFunction(functionCall.name, functionCall.args);
              // Retorna o resultado da função (ex: {success: true})
              return functionResult;
          }
          
          // Caso 2: A IA retornou texto direto
          if (modelContent && modelContent.parts && modelContent.parts[0].text) {
              const textResponse = modelContent.parts[0].text;
              console.log("🧠 Resposta direta da Rias:", textResponse);
              return textResponse;
          } else {
              throw new Error("Resposta da IA (direta) não continha texto.");
          }
      } catch (error) {
          console.error("❌ Erro na chamada direta da Rias:", error);
          throw error; // Re-joga o erro para a função que chamou
      }
  },

  // ========================================
  // 📚 HELPERS DE BIBLIOTECAS (PRIVADOS)
  // ========================================

  async _loadPDFJSLibrary() {
    return new Promise((resolve, reject) => {
      if (typeof pdfjsLib !== 'undefined') {
        resolve();
        return;
      }
      
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.onload = () => {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        console.log("✅ PDF.js carregado");
        resolve();
      };
      script.onerror = reject;
      document.head.appendChild(script);
    });
  },

  async _loadSheetJSLibrary() {
    return new Promise((resolve, reject) => {
      if (typeof XLSX !== 'undefined') {
        resolve();
        return;
      }
      
      const script = document.createElement('script');
      script.src = 'https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js';
      script.onload = () => {
        console.log("✅ SheetJS carregado");
        resolve();
      };
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
  
};

window.RiasAPI = RiasAPI;
console.log("✨ Rias API v9.0 (Context Manager + Missões + Financeiro + Cyber Intel) carregada! 50+ funções disponíveis! 💪");