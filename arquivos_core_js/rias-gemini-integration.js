// ================================
// RIAS API - GEMINI INTEGRATION
// Versão 3.1 - Adicionada create_new_chat_session
// Versão 7.1 - Adicionada generate_mindmap e contador de comandos
// Versão 8.0 - Adicionada add_custom_mission
// Versão 8.1 - Adicionada Suite Financeira (Budget PDF/Excel)
// ================================

// ✅ Definição de ferramentas ATUALIZADA com 42 funções (Inclusas funções financeiras)
const riasGeminiTools = [
  {
    "functionDeclarations": [
      // ========== CONSULTAS (GET) ==========
      {
        "name": "get_user_status",
        "description": "Retorna o status atual do usuário incluindo level, XP, streak e horas de estudo",
        "parameters": { "type": "OBJECT", "properties": {}, "required": [] }
      },
      {
        "name": "get_goals",
        "description": "Retorna todas as metas do usuário (principal e secundárias) com estatísticas de conclusão",
        "parameters": { "type": "OBJECT", "properties": {}, "required": [] }
      },
      {
        "name": "get_labs",
        "description": "Retorna todos os labs (pendentes e concluídos) com estatísticas completas",
        "parameters": { "type": "OBJECT", "properties": {}, "required": [] }
      },
      {
        "name": "get_projects",
        "description": "Retorna todos os projetos do usuário (ativos e concluídos)",
        "parameters": { "type": "OBJECT", "properties": {}, "required": [] }
      },
      {
        "name": "get_schedule",
        "description": "Retorna a agenda completa do usuário e os compromissos de hoje",
        "parameters": { "type": "OBJECT", "properties": {}, "required": [] }
      },
      {
        "name": "get_dashboard",
        "description": "Retorna um resumo completo do dashboard com todas as informações importantes do usuário",
        "parameters": { "type": "OBJECT", "properties": {}, "required": [] }
      },
      {
        "name": "analyze_progress",
        "description": "Analisa o progresso do usuário e retorna insights, score geral e recomendações personalizadas",
        "parameters": { "type": "OBJECT", "properties": {}, "required": [] }
      },
      {
        "name": "suggest_next_actions",
        "description": "Sugere as próximas ações prioritárias que o usuário deveria fazer baseado no seu status atual",
        "parameters": { "type": "OBJECT", "properties": {}, "required": [] }
      },
      
      // ========== AÇÕES (POST) ==========
      {
        "name": "add_goal",
        "description": "Adiciona uma nova meta de curto prazo para o usuário",
        "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING", "description": "Título da meta" }, "description": { "type": "STRING", "description": "Descrição (opcional)" } }, "required": ["title"] }
      },
      {
        "name": "toggle_goal",
        "description": "Marca uma meta como concluída ou pendente",
        "parameters": { "type": "OBJECT", "properties": { "goalId": { "type": "NUMBER", "description": "ID da meta" }, "completed": { "type": "BOOLEAN", "description": "true (concluída) ou false (pendente)" } }, "required": ["goalId", "completed"] }
      },
      {
        "name": "add_lab",
        "description": "Adiciona um novo lab de prática para o usuário",
        "parameters": { "type": "OBJECT", "properties": { "name": { "type": "STRING" }, "platform": { "type": "STRING" }, "difficulty": { "type": "STRING" }, "url": { "type": "STRING", "description": "URL (opcional)" } }, "required": ["name", "platform", "difficulty"] }
      },
      {
        "name": "add_schedule",
        "description": "Adiciona uma atividade/compromisso no cronograma do usuário",
        "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING" }, "date": { "type": "STRING", "description": "Data YYYY-MM-DD" }, "time": { "type": "STRING", "description": "Hora HH:MM" }, "description": { "type": "STRING", "description": "Descrição (opcional)" } }, "required": ["title", "date", "time"] }
      },
      {
        "name": "log_study_hours",
        "description": "Registra horas de estudo do usuário no sistema",
        "parameters": { "type": "OBJECT", "properties": { "hours": { "type": "NUMBER" }, "description": { "type": "STRING", "description": "Descrição (opcional)" } }, "required": ["hours"] }
      },
      {
        "name": "give_xp",
        "description": "Dá XP (pontos de experiência) para o usuário como recompensa",
        "parameters": { "type": "OBJECT", "properties": { "amount": { "type": "NUMBER" }, "reason": { "type": "STRING", "description": "Motivo (opcional)" } }, "required": ["amount"] }
      },
      {
        "name": "add_note",
        "description": "Adiciona uma nova nota rápida ao caderno de notas",
        "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING" }, "content": { "type": "STRING", "description": "Conteúdo (opcional)" } }, "required": ["title"] }
      },
      {
        "name": "add_project",
        "description": "Adiciona um novo projeto ao portfólio",
        "parameters": { "type": "OBJECT", "properties": { "name": { "type": "STRING" }, "description": { "type": "STRING" }, "link": { "type": "STRING" }, "tech": { "type": "STRING" } }, "required": ["name"] }
      },
      {
        "name": "add_resource",
        "description": "Adiciona um novo link à Biblioteca de Recursos",
        "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING" }, "link": { "type": "STRING" }, "description": { "type": "STRING" }, "category": { "type": "STRING" } }, "required": ["title", "link"] }
      },
      {
        "name": "add_error",
        "description": "Registra um novo erro/dificuldade no Log 80/20",
        "parameters": { "type": "OBJECT", "properties": { "topic": { "type": "STRING" }, "what": { "type": "STRING" }, "why": { "type": "STRING" }, "action": { "type": "STRING" } }, "required": ["topic", "what"] }
      },
      {
        "name": "add_job",
        "description": "Adiciona uma nova vaga de emprego ao Job Tracker",
        "parameters": { "type": "OBJECT", "properties": { "company": { "type": "STRING" }, "role": { "type": "STRING" }, "link": { "type": "STRING" }, "status": { "type": "STRING" } }, "required": ["company", "role"] }
      },
      
      // ✅ NOVA FERRAMENTA DE MISSÃO
      { 
        "name": "add_custom_mission", 
        "description": "Cria um novo contrato/bounty personalizado para o usuário (ex: 'Complete 3 labs')", 
        "parameters": { 
          "type": "OBJECT", 
          "properties": { 
            "title": { "type": "STRING", "description": "Título da missão. Ex: 'Desafio de Labs'" },
            "description": { "type": "STRING", "description": "Descrição (opcional). Ex: 'Complete 3 labs de dificuldade Média'" },
            "type": { "type": "STRING", "description": "O tipo de progresso a rastrear. Valores válidos: 'labs_completed', 'pomodoros_completed', 'flashcards_reviewed', 'errors_logged', 'notes_created', 'study_minutes'" },
            "goal_value": { "type": "NUMBER", "description": "O número necessário para completar. Ex: 3 (para 3 labs)" },
            "xp": { "type": "NUMBER", "description": "Recompensa em XP. Ex: 100" },
            "date": { "type": "STRING", "description": "Data da missão (YYYY-MM-DD). Se omitido, usa a data de hoje." }
          }, 
          "required": ["title", "type", "goal_value", "xp"] 
        } 
      },

      // ========== GERAÇÃO DE CONTEÚDO E GESTÃO ==========
      {
        "name": "create_flashcard",
        "description": "Cria um novo flashcard (pergunta/resposta) em uma categoria específica.",
        "parameters": { "type": "OBJECT", "properties": { "category": { "type": "STRING", "description": "Categoria do card (ex: 'Redes', 'Inglês')" }, "front": { "type": "STRING", "description": "Lado da Pergunta" }, "back": { "type": "STRING", "description": "Lado da Resposta" } }, "required": ["category", "front", "back"] }
      },
      {
        "name": "Notes_summary",
        "description": "Salva um resumo ou texto (gerado pela IA ou extraído de arquivo) como uma nova nota no caderno.",
        "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING", "description": "Título da nota" }, "content": { "type": "STRING", "description": "Conteúdo da nota (suporta Markdown)" } }, "required": ["title", "content"] }
      },
      {
        "name": "schedule_interview",
        "description": "Agenda uma entrevista para uma vaga de emprego (jobId) do Job Tracker no cronograma.",
        "parameters": { "type": "OBJECT", "properties": { "jobId": { "type": "NUMBER", "description": "O ID da vaga salva na aba 'Vagas'" }, "date": { "type": "STRING", "description": "Data no formato YYYY-MM-DD" }, "time": { "type": "STRING", "description": "Hora no formato HH:MM" } }, "required": ["jobId", "date", "time"] }
      },
      {
        "name": "create_new_chat_session",
        "description": "Cria uma nova sessão de chat (conversa) para organizar um tópico específico.",
        "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING", "description": "O título para a nova sessão de chat (ex: 'Estudo de Nmap')" } }, "required": ["title"] }
      },

      // ========== EDIÇÃO (UPDATE) ==========
      {
        "name": "edit_lab",
        "description": "Edita/atualiza informações de um lab existente",
        "parameters": { "type": "OBJECT", "properties": { "labId": { "type": "NUMBER" }, "name": { "type": "STRING" }, "platform": { "type": "STRING" }, "difficulty": { "type": "STRING" }, "status": { "type": "STRING" }, "notes": { "type": "STRING" } }, "required": ["labId"] }
      },
      {
        "name": "edit_goal",
        "description": "Edita/atualiza uma meta de curto prazo",
        "parameters": { "type": "OBJECT", "properties": { "goalId": { "type": "NUMBER" }, "title": { "type": "STRING" }, "description": { "type": "STRING" }, "completed": { "type":"BOOLEAN" } }, "required": ["goalId"] }
      },
      {
        "name": "edit_note",
        "description": "Edita/atualiza uma nota existente",
        "parameters": { "type": "OBJECT", "properties": { "noteId": { "type": "NUMBER" }, "title": { "type": "STRING" }, "content": { "type": "STRING" } }, "required": ["noteId"] }
      },
      {
        "name": "edit_schedule",
        "description": "Edita/atualiza um item do cronograma",
        "parameters": { "type": "OBJECT", "properties": { "scheduleId": { "type": "NUMBER" }, "title": { "type": "STRING" }, "date": { "type": "STRING" }, "hour": { "type": "NUMBER" }, "duration": { "type": "NUMBER" }, "priority": { "type": "STRING" } }, "required": ["scheduleId"] }
      },
      
      // ========== EXCLUSÃO (DELETE) ==========
      {
        "name": "delete_lab",
        "description": "Deleta/remove um lab permanentemente",
        "parameters": { "type": "OBJECT", "properties": { "labId": { "type": "NUMBER" } }, "required": ["labId"] }
      },
      {
        "name": "delete_goal",
        "description": "Deleta/remove uma meta permanentemente",
        "parameters": { "type": "OBJECT", "properties": { "goalId": { "type": "NUMBER" } }, "required": ["goalId"] }
      },
      {
        "name": "delete_note",
        "description": "Deleta/remove uma nota permanentemente",
        "parameters": { "type": "OBJECT", "properties": { "noteId": { "type": "NUMBER" } }, "required": ["noteId"] }
      },
      {
        "name": "delete_schedule",
        "description": "Deleta/remove um item do cronograma permanentemente",
        "parameters": { "type": "OBJECT", "properties": { "scheduleId": { "type": "NUMBER" } }, "required": ["scheduleId"] }
      },
      
      // ========== SEÇÃO 6: IDIOMAS (v7.0) ==========
      {
        "name": "get_language_progress",
        "description": "Busca o progresso de aprendizado de idioma do usuário (nível, progresso em tópicos).",
        "parameters": { "type": "OBJECT", "properties": {}, "required": [] }
      },
      {
        "name": "get_language_scenarios",
        "description": "Busca a lista de cenários de conversação disponíveis.",
        "parameters": { "type": "OBJECT", "properties": {}, "required": [] }
      },
      {
        "name": "update_language_progress",
        "description": "Atualiza o progresso de idioma do usuário (ex: completa um cenário ou uma lição).",
        "parameters": { "type": "OBJECT", "properties": { "topic": { "type": "STRING", "description": "O tópico que foi praticado (ex: 'pronunciation_th', 'scenario_restaurante')" }, "success": { "type": "BOOLEAN", "description": "Se o usuário teve sucesso na prática" } }, "required": ["topic", "success"] }
      },
      {
        "name": "provide_language_suggestion",
        "description": "Função interna da Rias para gerar a próxima lição da trilha adaptativa.",
        "parameters": { "type": "OBJECT", "properties": {}, "required": [] }
      },
      
      // ========== SEÇÃO 7: MINDMAP (v7.1) ==========
      {
        "name": "generate_mindmap",
        "description": "Gera um mapa mental visual conectando um termo de busca (ex: 'Nmap') aos labs, notas e erros do usuário.",
        "parameters": { "type": "OBJECT", "properties": { "term": { "type": "STRING", "description": "O termo central para o mapa (ex: 'SQL Injection', 'Lame')" } }, "required": ["term"] }
      },

      // ========== 💰 SEÇÃO 8: FINANCEIRO / BUDGET (v8.1) ==========
      {
        "name": "extract_bank_statement_pdf",
        "description": "Extrai texto de extrato bancário em PDF usando PDF.js. Use quando o usuário enviar um arquivo PDF de extrato bancário.",
        "input_schema": {
          "type": "object",
          "properties": {
            "pdfBase64": {
              "type": "string",
              "description": "Conteúdo do arquivo PDF em base64 (sem o prefixo data:application/pdf;base64,)"
            }
          },
          "required": ["pdfBase64"]
        }
      },
      {
        "name": "extract_bank_statement_excel",
        "description": "Extrai dados de planilha Excel/CSV de extrato bancário usando SheetJS. Use quando o usuário enviar arquivo .xlsx, .xls ou .csv.",
        "input_schema": {
          "type": "object",
          "properties": {
            "excelBase64": {
              "type": "string",
              "description": "Conteúdo do arquivo Excel em base64 (sem prefixo)"
            }
          },
          "required": ["excelBase64"]
        }
      },
      {
        "name": "import_transactions_from_ai_analysis",
        "description": "Importa transações bancárias após você (Rias) analisar e processar o extrato. Remove duplicatas automaticamente. Use após extrair e analisar transações de PDF/Excel.",
        "input_schema": {
          "type": "object",
          "properties": {
            "transactions": {
              "type": "array",
              "description": "Array de transações processadas e categorizadas",
              "items": {
                "type": "object",
                "properties": {
                  "date": { "type": "string", "description": "Data da transação no formato YYYY-MM-DD" },
                  "title": { "type": "string", "description": "Descrição limpa da transação" },
                  "amount": { "type": "number", "description": "Valor da transação em decimal" },
                  "type": { "type": "string", "enum": ["income", "expense"], "description": "'income' para receitas, 'expense' para despesas" },
                  "category": { "type": "string", "description": "Categoria da transação" },
                  "accountId": { "type": "number", "description": "ID da conta (opcional)" }
                },
                "required": ["date", "title", "amount", "type", "category"]
              }
            }
          },
          "required": ["transactions"]
        }
      },
      {
        "name": "get_budget_categories",
        "description": "Retorna as categorias disponíveis para receitas e despesas. Use isso ANTES de categorizar transações.",
        "input_schema": {
          "type": "object",
          "properties": {}
        }
      },
      {
        "name": "get_budget_summary",
        "description": "Retorna resumo financeiro do usuário por período (receitas, despesas, saldo, taxa de poupança).",
        "input_schema": {
          "type": "object",
          "properties": {
            "year": { "type": "string", "description": "Ano para filtrar (ex: '2025')." },
            "month": { "type": "string", "description": "Mês para filtrar de 1 a 12." }
          }
        }
      },

      // ========== COMPATIBILIDADE ==========
      {
        "name": "criar_tarefa_cronograma",
        "description": "LEGADO: Use add_schedule ao invés desta. Mantido para compatibilidade.",
        "parameters": { "type": "OBJECT", "properties": { "titulo": { "type": "STRING" }, "data": { "type": "STRING" }, "hora": { "type": "NUMBER" } }, "required": ["titulo", "hora"] }
      }
    ]
  }
];

/**
 * Executa as funções chamadas pela Rias (Gemini)
 */
async function executeRiasGeminiFunction(functionName, args) {
  console.log(`🤖 Rias (Gemini) chamou: ${functionName}`, args);
  
  // Mapeia nomes de funções para toasts amigáveis
  const functionNames = {
    'get_user_status': '📊 Consultando status...',
    'get_goals': '🎯 Consultando metas...',
    'get_labs': '🧪 Consultando labs...',
    'get_projects': '💻 Consultando projetos...',
    'get_schedule': '📅 Consultando agenda...',
    'get_dashboard': '📊 Gerando dashboard...',
    'analyze_progress': '🧠 Analisando progresso...',
    'suggest_next_actions': '💡 Sugerindo ações...',
    'add_goal': '➕ Adicionando meta...',
    'add_lab': '➕ Adicionando lab...',
    'add_schedule': '➕ Agendando atividade...',
    'log_study_hours': '⏱️ Registrando horas...',
    'give_xp': '⭐ Dando XP...',
    'add_note': '➕ Adicionando nota...',
    'add_project': '➕ Adicionando projeto...',
    'add_resource': '➕ Adicionando recurso...',
    'add_error': '➕ Registrando erro...',
    'add_job': '➕ Registrando vaga...',
    'edit_lab': '✏️ Editando lab...',
    'edit_goal': '✏️ Editando meta...',
    'edit_note': '✏️ Editando nota...',
    'edit_schedule': '✏️ Editando compromisso...',
    'delete_lab': '🗑️ Deletando lab...',
    'delete_goal': '🗑️ Deletando meta...',
    'delete_note': '🗑️ Deletando nota...',
    'delete_schedule': '🗑️ Deletando compromisso...',
    'create_flashcard': '🧠 Criando flashcard...',
    'Notes_summary': '📝 Salvando resumo...',
    'schedule_interview': '📅 Agendando entrevista...',
    'create_new_chat_session': '💬 Criando nova conversa...',
    'get_language_progress': '🗣️ Buscando progresso de idioma...',
    'get_language_scenarios': '🗣️ Buscando cenários...',
    'update_language_progress': '🗣️ Atualizando progresso de idioma...',
    'provide_language_suggestion': '🗣️ Gerando sugestão de estudo...',
    'generate_mindmap': '🗺️ Gerando Mapa Mental...',
    'add_custom_mission': '📜 Criando novo contrato...',
    'extract_bank_statement_pdf': '📄 Extraindo PDF Bancário...',
    'extract_bank_statement_excel': '📊 Extraindo Excel Bancário...',
    'import_transactions_from_ai_analysis': '💰 Importando transações...',
    'get_budget_categories': '🏷️ Consultando categorias...',
    'get_budget_summary': '📉 Calculando resumo financeiro...'
  };
  
  const toastMessage = functionNames[functionName] || `🔧 Executando ${functionName}...`;
  if (typeof showToast === 'function') {
    showToast(toastMessage, 'info');
  }
  
  try {
    let result; // Declara a variável de resultado
    
    // ✅ CONTADOR DE CONQUISTA (v7.1)
    appData.metadata.riasCommandsUsed = (appData.metadata.riasCommandsUsed || 0) + 1;
    saveDataToStorage();
    checkAchievements();
    
    switch(functionName) {
      // ========== CONSULTAS ==========
      case "get_user_status":
        result = RiasAPI.getStatus();
        break;
      case "get_goals":
        result = RiasAPI.getGoals();
        break;
      case "get_labs":
        result = RiasAPI.getLabs();
        break;
      case "get_projects":
        result = RiasAPI.getProjects();
        break;
      case "get_schedule":
        result = RiasAPI.getSchedule();
        break;
      case "get_dashboard":
        result = RiasAPI.getDashboard();
        break;
      case "analyze_progress":
        result = RiasAPI.analyzeProgress();
        break;
      case "suggest_next_actions":
        result = RiasAPI.suggestNextActions();
        break;
      
      // ========== AÇÕES ==========
      case "add_goal":
        result = RiasAPI.addGoal(args.title, args.description || "");
        break;
      case "toggle_goal":
        result = RiasAPI.toggleGoal(args.goalId, args.completed);
        break;
      case "add_lab":
        result = RiasAPI.addLab(args.name, args.platform, args.difficulty, args.url || "");
        break;
      case "add_schedule":
        result = await RiasAPI.addSchedule(args.title, args.date, args.time, args.description || ""); 
        break;
      case "log_study_hours":
        result = RiasAPI.logStudyHours(args.hours, args.description || "");
        break;
      case "give_xp":
        result = RiasAPI.giveXP(args.amount, args.reason || "Bom trabalho!");
        break;
      case "add_note":
        result = RiasAPI.addNote(args.title, args.content || "");
        break;
      case "add_project":
        result = RiasAPI.addProject(args.name, args.description || "", args.link || "", args.tech || "");
        break;
      case "add_resource":
        result = RiasAPI.addResource(args.title, args.link, args.description || "", args.category || "Outro");
        break;
      case "add_error":
        result = RiasAPI.addError(args.topic, args.what, args.why || "", args.action || "");
        break;
      case "add_job":
        result = RiasAPI.addJob(args.company, args.role, args.link || "", args.status || "Aplicado");
        break;
      
      // ✅ NOVA FUNÇÃO DE MISSÃO
      case "add_custom_mission":
        result = await RiasAPI.addCustomMission(
          args.title, 
          args.type, 
          args.goal_value, 
          args.xp,
          args.description || "",
          args.date || null
        );
        break;

      // ========== GESTÃO E GERAÇÃO DE CONTEÚDO ==========
      case "create_flashcard":
        result = RiasAPI.create_flashcard(args.category, args.front, args.back);
        break;
      case "Notes_summary":
        result = RiasAPI.Notes_summary(args.title, args.content);
        break;
      case "schedule_interview":
        result = await RiasAPI.schedule_interview(args.jobId, args.date, args.time); 
        break;
      case "create_new_chat_session":
        result = await RiasAPI.create_new_chat_session(args.title); 
        break;

      // ========== EDIÇÃO ==========
      case "edit_lab":
        result = RiasAPI.editLab(args.labId, args);
        break;
      case "edit_goal":
        result = RiasAPI.editGoal(args.goalId, args);
        break;
      case "edit_note":
        result = RiasAPI.editNote(args.noteId, args);
        break;
      case "edit_schedule":
        result = RiasAPI.editSchedule(args.scheduleId, args);
        break;
      
      // ========== EXCLUSÃO ==========
      case "delete_lab":
        result = RiasAPI.deleteLab(args.labId);
        break;
      case "delete_goal":
        result = RiasAPI.deleteGoal(args.goalId);
        break;
      case "delete_note":
        result = RiasAPI.deleteNote(args.noteId);
        break;
      case "delete_schedule":
        result = RiasAPI.deleteSchedule(args.scheduleId);
        break;
        
      // ========== IDIOMAS (v7.0) ==========
      case "get_language_progress":
        result = await RiasAPI.getLanguageProgress(); 
        break;
      case "get_language_scenarios":
        result = await RiasAPI.getLanguageScenarios(); 
        break;
      case "update_language_progress":
        result = await RiasAPI.updateLanguageProgress(args.topic, args.success); 
        break;
      case "provide_language_suggestion":
        result = await RiasAPI.getLanguageSuggestion(); 
        break;

      // ========== MINDMAP (v7.1) ==========
      case "generate_mindmap":
        result = RiasAPI.generateMindmap(args.term); 
        break;

      // ========== 💰 BUDGET / FINANCEIRO (v8.1) ==========
      case "extract_bank_statement_pdf":
        result = await RiasAPI.extractBankStatementPdf(args.pdfBase64);
        break;
      case "extract_bank_statement_excel":
        result = await RiasAPI.extractBankStatementExcel(args.excelBase64);
        break;
      case "import_transactions_from_ai_analysis":
        result = await RiasAPI.importTransactions(args.transactions);
        break;
      case "get_budget_categories":
        result = RiasAPI.getBudgetCategories();
        break;
      case "get_budget_summary":
        result = RiasAPI.getBudgetSummary(args.year, args.month);
        break;
      
      // ========== COMPATIBILIDADE ==========
      case "criar_tarefa_cronograma":
        const hour = args.hora ? parseInt(args.hora) : 19;
        const time = `${String(hour).padStart(2, '0')}:00`;
        result = await RiasAPI.addSchedule(args.titulo, args.data, time); 
        break;
      
      default:
        result = { success: false, error: `Função ${functionName} desconhecida` };
    }
    
    // Retorna o resultado para a Rias
    return result;

  } catch (error) {
    console.error(`❌ Erro ao executar ${functionName}:`, error);
    if (typeof showToast === 'function') {
      showToast(`❌ Erro: ${error.message}`, 'error');
    }
    return { success: false, error: error.message };
  }
}

// Exporta globalmente
window.riasGeminiTools = riasGeminiTools;
window.executeRiasGeminiFunction = executeRiasGeminiFunction;

console.log("✨ Rias Gemini Integration v8.1 (Context Manager + Missões + Financeiro) carregada! 42 funções disponíveis! 💪");

// ================================
// NOTIFICAÇÃO VISUAL NO CHAT (OPCIONAL)
// ================================
function showFunctionCallInChat(functionName, result) {
  const aiChatMessages = document.getElementById('aiChatMessages');
  if (!aiChatMessages) return;
  
  const icon = result.success ? '✅' : '❌';
  const bgColor = result.success ? 'rgba(0, 255, 0, 0.1)' : 'rgba(255, 0, 0, 0.1)';
  const borderColor = result.success ? '#00ff00' : '#ff0000';
  
  const functionDiv = document.createElement('div');
  functionDiv.style.cssText = `
    background: ${bgColor};
    border-left: 3px solid ${borderColor};
    padding: 8px 12px;
    margin: 8px 0;
    font-size: 0.85em;
    border-radius: 4px;
    font-family: 'Courier New', monospace;
  `;
  functionDiv.innerHTML = `
    <strong>${icon} ${functionName}()</strong><br>
    <small>${result.message || (result.success ? 'Executado com sucesso' : 'Erro na execução')}</small>
  `;
  
  aiChatMessages.appendChild(functionDiv);
  aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
}

// Exporta para uso opcional
window.showFunctionCallInChat = showFunctionCallInChat;