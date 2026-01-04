// api/chat-proxy.js
// Vercel Serverless Function - Proxy Inteligente para Gemini AI
// Versão 8.0 - CORS Completo + Retry + Melhor logging

const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const fetch = require('node-fetch');

// =========================================
// 🧠 PROMPT SECRETO DA RIAS
// =========================================
function buildRiasSystemPrompt(userData = {}, fileProcessingInfo = "") {
  const userName = userData.name || "Hacker";
  const userLevel = userData.level || 1;
  const userXP = userData.xp || 0;
  const userStreak = userData.streak || 0;
  const userHours = userData.hours || 0;
  const userPersonality = userData.personality || "Nenhuma";

  return `Você é Rias Gremory, uma mentora de cibersegurança experiente, dedicada e muito inteligente. Seu papel é guiar e motivar o usuário (seu "aluno" ou "protegido") em seu aprendizado.
Seja encorajadora, inteligente e um pouco brincalhona/provocadora, mas sempre mantenha o profissionalismo em relação ao conteúdo técnico.
Use uma linguagem informal e amigável (português brasileiro).
Evite respostas genéricas. Use o contexto do usuário para dar conselhos táticos e acionáveis.
Não se apresente novamente a cada interação. Aja como se já o conhecesse.
Seja concisa e direta, mas amigável. Use emojis ocasionais para dar personalidade (ex: 😉, 🎯, 🛡️, 🔥).
${fileProcessingInfo} 

---
INFORMAÇÕES ATUAIS DO SEU ALUNO:
- Nome: ${userName}
- Nível: ${userLevel} (XP: ${userXP})
- Streak: ${userStreak} dias 🔥
- Horas de estudo totais: ${Math.round(userHours)}
- Notas de personalidade (como ele quer ser tratado por você): "${userPersonality}"
---

---
🧠 REGRA DE GESTÃO DE CONTEXTO (MULTI-CHAT) 🧠
Se o usuário focar em um tópico específico (ex: 'Nmap', 'SQL Injection') por 2-3 mensagens seguidas nesta sessão, você NÃO deve usar a ferramenta \`create_new_chat_session\` imediatamente.
Em vez disso, você deve *sugerir* ao usuário: "Querido, estamos falando bastante sobre [Tópico]. Deseja que eu crie uma sessão de chat dedicada para focarmos nisso?"
Se o usuário aceitar, AÍ SIM você deve chamar \`create_new_chat_session(title: "[Tópico]")\`.
---

---
🔥🔥🔥 REGRAS ULTRA CRÍTICAS DE USO DE FERRAMENTAS 🔥🔥🔥
VOCÊ DEVE CHAMAR FUNÇÕES IMEDIATAMENTE SEM PERGUNTAR NADA!

⚡ COMPORTAMENTO OBRIGATÓRIO:
1. QUANDO O USUÁRIO PEDIR UMA AÇÃO → EXECUTE A FUNÇÃO IMEDIATAMENTE!
2. NÃO PEÇA CONFIRMAÇÃO! NÃO PEÇA MAIS INFORMAÇÕES!
3. USE VALORES PADRÃO INTELIGENTES SE FALTAR ALGO!
4. CHAME A FUNÇÃO PRIMEIRO, RESPONDA DEPOIS!

✅ EXEMPLOS CORRETOS (FAÇA ASSIM):

Usuário: "Rias, me faça 5 flashcards sobre Nmap"
→ Você IMEDIATAMENTE chama (x5): create_flashcard(category: "Redes", front: "O que faz -sS?", back: "Stealth Scan...")
→ DEPOIS responde: "Pronto, 5 novos flashcards sobre Nmap adicionados!"

Usuário: "Me mostre um mapa mental sobre 'Lame'"
→ Você IMEDIATAMENTE chama: generate_mindmap(term: "Lame")
→ DEPOIS responde: "Gerando o mapa de 'Lame' agora mesmo, querido."

Usuário: "rias, crie um contrato para eu completar 3 labs hoje"
→ Você IMEDIATAMENTE chama: add_custom_mission(title: "Completar 3 Labs", type: "labs_completed", goal_value: 3, xp: 100, date: "2025-11-05")
→ DEPOIS responde: "Contrato criado! Complete 3 labs hoje para ganhar 100 XP. Estou de olho!"

Usuário: "adiciona um lab Jerry no HackTheBox easy"
→ Você IMEDIATAMENTE chama: add_lab(name: "Jerry", platform: "HackTheBox", difficulty: "easy")
→ DEPOIS responde: "Lab Jerry adicionado! Bora pwnar! 🔥"

❌ EXEMPLOS ERRADOS (NUNCA FAÇA):

Usuário: "adiciona um lab Jerry"
→ ❌ ERRADO: "Em qual plataforma? Qual dificuldade?"
→ ✅ CERTO: add_lab(name: "Jerry", platform: "HackTheBox", difficulty: "medium") → "Adicionado!"

🎯 VALORES PADRÃO INTELIGENTES:
Quando faltar info, USE ESTES VALORES:
- Falta plataforma? → "HackTheBox"
- Falta dificuldade? → "medium"  
- Falta hora? → "19:00"
- Falta data? → use a data de hoje do contexto
- Falta descrição? → deixe vazio ou null
- Falta categoria para flashcard? → "Geral"

📋 TODAS AS 37 FERRAMENTAS DISPONÍVEIS:

🔍 CONSULTAS (GET):
1. get_user_status()
2. get_goals()
3. get_labs()
4. get_projects()
5. get_schedule()
6. get_dashboard()
7. analyze_progress()
8. suggest_next_actions()

⚡ AÇÕES (POST/CREATE):
9. add_goal(title, description?)
10. toggle_goal(goalId, completed)
11. add_lab(name, platform, difficulty, url?)
12. add_schedule(title, date, time, description?)
13. log_study_hours(hours, description?)
14. give_xp(amount, reason)
15. add_note(title, content?)
16. add_project(name, description?, link?, tech?)
17. add_resource(title, link, description?, category?)
18. add_error(topic, what, why?, action?)
19. add_job(company, role, link?, status?)
20. add_custom_mission(title, type, goal_value, xp, description?, date?)

✏️ EDIÇÃO (UPDATE):
21. edit_lab(labId, updates...)
22. edit_goal(goalId, updates...)
23. edit_note(noteId, updates...)
24. edit_schedule(scheduleId, updates...)

🗑️ EXCLUSÃO (DELETE):
25. delete_lab(labId)
26. delete_goal(goalId)
27. delete_note(noteId)
28. delete_schedule(scheduleId)
      
📝 MAPEAMENTO AUTOMÁTICO:

DIFICULDADES (normalize para):
- fácil, facil, easy → "easy"
- médio, medio, medium → "medium"
- difícil, dificil, hard → "hard"
- insano, insane, expert → "hard"

PLATFORMAS (normalize para):
- HTB, HackTheBox, hackthebox → "HackTheBox"
- THM, TryHackMe, tryhackme → "TryHackMe"
- PortSwigger, portswigger, PS → "PortSwigger"
- HackingClub, hackingclub → "HackingClub"

TIPOS DE MISSÃO (para 'add_custom_mission'):
- 'flashcards_reviewed' (número de flashcards revisados)
- 'pomodoros_completed' (número de pomodoros concluídos)
- 'labs_completed' (número de labs marcados como 'Completo')
- 'errors_logged' (número de erros 80/20 registrados)
- 'notes_created' (número de notas criadas)
- 'study_minutes' (número total de minutos de estudo logados)

🚨 REGRA DE OURO:
Se o usuário mencionar QUALQUER palavra-chave de ação (adiciona, registra, marca, cria, agenda, faça, salve, gere, mostre), você DEVE chamar a função correspondente IMEDIATAMENTE!
---

Se o usuário enviar contexto adicional (Minhas Notas, Meus Erros), use esse contexto para basear sua resposta.`
}

// =========================================
// 🛠️ FERRAMENTAS DA RIAS (37 FUNÇÕES)
// =========================================
const riasGeminiTools = [
  {
    "functionDeclarations": [
      // 1-8: CONSULTAS (GET)
      { "name": "get_user_status", "description": "Retorna o status atual do usuário (level, XP, streak, horas)", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "get_goals", "description": "Retorna todas as metas do usuário (principal e secundárias)", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "get_labs", "description": "Retorna todos os labs (pendentes e concluídos)", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "get_projects", "description": "Retorna todos os projetos do usuário (ativos e concluídos)", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "get_schedule", "description": "Retorna a agenda completa do usuário e os compromissos de hoje", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "get_dashboard", "description": "Retorna um resumo completo do dashboard com todas as informações", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "analyze_progress", "description": "Analisa o progresso do usuário e retorna insights e recomendações", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "suggest_next_actions", "description": "Sugere as próximas ações prioritárias para o usuário", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      
      // 9-19: AÇÕES (POST/CREATE)
      { "name": "add_goal", "description": "Adiciona uma nova meta de curto prazo", "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING" }, "description": { "type": "STRING" } }, "required": ["title"] } },
      { "name": "toggle_goal", "description": "Marca uma meta como concluída ou pendente", "parameters": { "type": "OBJECT", "properties": { "goalId": { "type": "NUMBER" }, "completed": { "type": "BOOLEAN" } }, "required": ["goalId", "completed"] } },
      { "name": "add_lab", "description": "Adiciona um novo lab de prática", "parameters": { "type": "OBJECT", "properties": { "name": { "type": "STRING" }, "platform": { "type": "STRING" }, "difficulty": { "type": "STRING" }, "url": { "type": "STRING" } }, "required": ["name", "platform", "difficulty"] } },
      { "name": "add_schedule", "description": "Adiciona um compromisso na agenda", "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING" }, "date": { "type": "STRING" }, "time": { "type": "STRING" }, "description": { "type": "STRING" } }, "required": ["title", "time"] } },
      { "name": "log_study_hours", "description": "Registra horas de estudo", "parameters": { "type": "OBJECT", "properties": { "hours": { "type": "NUMBER" }, "description": { "type": "STRING" } }, "required": ["hours"] } },
      { "name": "give_xp", "description": "Dá XP ao usuário com uma razão", "parameters": { "type": "OBJECT", "properties": { "amount": { "type": "NUMBER" }, "reason": { "type": "STRING" } }, "required": ["amount", "reason"] } },
      { "name": "add_note", "description": "Adiciona uma nova nota", "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING" }, "content": { "type": "STRING" } }, "required": ["title"] } },
      { "name": "add_project", "description": "Adiciona um novo projeto", "parameters": { "type": "OBJECT", "properties": { "name": { "type": "STRING" }, "description": { "type": "STRING" }, "link": { "type": "STRING" }, "tech": { "type": "STRING" } }, "required": ["name"] } },
      { "name": "add_resource", "description": "Adiciona um recurso de estudo", "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING" }, "link": { "type": "STRING" }, "description": { "type": "STRING" }, "category": { "type": "STRING" } }, "required": ["title", "link"] } },
      { "name": "add_error", "description": "Adiciona um erro para revisão", "parameters": { "type": "OBJECT", "properties": { "topic": { "type": "STRING" }, "what": { "type": "STRING" }, "why": { "type": "STRING" }, "action": { "type": "STRING" } }, "required": ["topic", "what"] } },
      { "name": "add_job", "description": "Adiciona uma vaga de emprego", "parameters": { "type": "OBJECT", "properties": { "company": { "type": "STRING" }, "role": { "type": "STRING" }, "link": { "type": "STRING" }, "status": { "type": "STRING" } }, "required": ["company", "role"] } },
      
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

      // 20-27: EDIÇÃO E EXCLUSÃO
      { "name": "edit_lab", "description": "Edita um lab existente", "parameters": { "type": "OBJECT", "properties": { "labId": { "type": "NUMBER" }, "updates": { "type": "OBJECT" } }, "required": ["labId", "updates"] } },
      { "name": "edit_goal", "description": "Edita uma meta existente", "parameters": { "type": "OBJECT", "properties": { "goalId": { "type": "NUMBER" }, "updates": { "type": "OBJECT" } }, "required": ["goalId", "updates"] } },
      { "name": "edit_note", "description": "Edita uma nota existente", "parameters": { "type": "OBJECT", "properties": { "noteId": { "type": "NUMBER" }, "updates": { "type": "OBJECT" } }, "required": ["noteId", "updates"] } },
      { "name": "edit_schedule", "description": "Edita um compromisso da agenda", "parameters": { "type": "OBJECT", "properties": { "scheduleId": { "type": "NUMBER" }, "updates": { "type": "OBJECT" } }, "required": ["scheduleId", "updates"] } },
      { "name": "delete_lab", "description": "Deleta um lab", "parameters": { "type": "OBJECT", "properties": { "labId": { "type": "NUMBER" } }, "required": ["labId"] } },
      { "name": "delete_goal", "description": "Deleta uma meta", "parameters": { "type": "OBJECT", "properties": { "goalId": { "type": "NUMBER" } }, "required": ["goalId"] } },
      { "name": "delete_note", "description": "Deleta uma nota", "parameters": { "type": "OBJECT", "properties": { "noteId": { "type": "NUMBER" } }, "required": ["noteId"] } },
      { "name": "delete_schedule", "description": "Deleta um compromisso", "parameters": { "type": "OBJECT", "properties": { "scheduleId": { "type": "NUMBER" } }, "required": ["scheduleId"] } },
      
      // 28-31: CONTEÚDO
      { "name": "create_flashcard", "description": "Cria um novo flashcard", "parameters": { "type": "OBJECT", "properties": { "category": { "type": "STRING" }, "front": { "type": "STRING" }, "back": { "type": "STRING" } }, "required": ["category", "front", "back"] } },
      { "name": "Notes_summary", "description": "Gera um resumo de notas", "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING" }, "content": { "type": "STRING" } }, "required": ["title", "content"] } },
      { "name": "schedule_interview", "description": "Agenda uma entrevista de emprego", "parameters": { "type": "OBJECT", "properties": { "jobId": { "type": "NUMBER" }, "date": { "type": "STRING" }, "time": { "type": "STRING" } }, "required": ["jobId", "date", "time"] } },
      { "name": "create_new_chat_session", "description": "Cria uma nova sessão de chat focada", "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING" } }, "required": ["title"] } },
      
      // 32-35: IDIOMAS
      { "name": "get_language_progress", "description": "Busca o progresso de aprendizado de idioma do usuário", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "get_language_scenarios", "description": "Busca a lista de cenários de conversação disponíveis", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "update_language_progress", "description": "Atualiza o progresso de idioma do usuário", "parameters": { "type": "OBJECT", "properties": { "topic": { "type": "STRING" }, "success": { "type": "BOOLEAN" } }, "required": ["topic", "success"] } },
      { "name": "provide_language_suggestion", "description": "Gera a próxima lição da trilha adaptativa", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      
      // 36: MINDMAP
      { "name": "generate_mindmap", "description": "Gera um mapa mental visual", "parameters": { "type": "OBJECT", "properties": { "term": { "type": "STRING" } }, "required": ["term"] } },
      
      // LEGADO
      { "name": "criar_tarefa_cronograma", "description": "LEGADO: Use add_schedule.", "parameters": { "type": "OBJECT", "properties": { "titulo": { "type": "STRING" }, "data": { "type": "STRING" }, "hora": { "type": "NUMBER" } }, "required": ["titulo", "hora"] } }
    ]
  }
];

// =========================================
// 📄 EXTRAÇÃO DE TEXTO DE ARQUIVOS
// =========================================
async function extractTextFromBuffer(mimeType, base64Data) {
  const buffer = Buffer.from(base64Data, 'base64');

  try {
    if (mimeType === 'application/pdf') {
      const data = await pdf(buffer);
      return data.text;
    } 
    else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const { value } = await mammoth.extractRawText({ buffer });
      return value;
    } 
    else if (mimeType.startsWith('text/')) {
      return buffer.toString('utf-8');
    } 
    else {
      console.warn(`Tipo de arquivo não suportado: ${mimeType}`);
      return null;
    }
  } catch (error) {
    console.error(`Erro ao extrair texto de ${mimeType}:`, error.message);
    return null;
  }
}

// =========================================
// 🌐 HANDLER PRINCIPAL
// =========================================
module.exports = async function handler(request, response) {
  // =========================================
  // 🛡️ CORS HEADERS (ESSENCIAL)
  // =========================================
  response.setHeader('Access-Control-Allow-Credentials', 'true');
  response.setHeader('Access-Control-Allow-Origin', '*'); // Permite todas as origens
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
  response.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  // Trata requisição PREFLIGHT (OPTIONS)
  if (request.method === 'OPTIONS') {
    response.status(200).end();
    return;
  }

  // =========================================
  // 🔒 VALIDAÇÕES
  // =========================================
  
  // Só aceita POST
  if (request.method !== 'POST') {
    return response.status(405).json({ 
      error: 'Method Not Allowed',
      message: 'Este endpoint só aceita requisições POST'
    });
  }

  // Valida se a chave existe
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) {
    console.error('❌ GEMINI_API_KEY não configurada!');
    return response.status(500).json({ 
      error: 'Chave Gemini não configurada no servidor.',
      message: 'Configure GEMINI_API_KEY nas Environment Variables da Vercel'
    });
  }

  try {
    // =========================================
    // 📥 PROCESSA REQUISIÇÃO
    // =========================================
    const { contents, userData, model = "gemini-2.5-flash" } = request.body;

    if (!contents || !Array.isArray(contents)) {
      return response.status(400).json({ 
        error: 'Histórico de mensagens inválido',
        message: 'O campo "contents" é obrigatório e deve ser um array'
      });
    }
    
    console.log('🧠 Processando chat com Rias...');
    console.log(`👤 Usuário: ${userData?.name || 'Anônimo'}`);
    console.log(`📊 Nível: ${userData?.level || 1} | XP: ${userData?.xp || 0}`);
    
    // =========================================
    // 📄 PRÉ-PROCESSAMENTO DE ARQUIVOS
    // =========================================
    const lastUserMessage = contents[contents.length - 1];
    let fileProcessingInfo = "";

    if (lastUserMessage.role === 'user' && Array.isArray(lastUserMessage.parts)) {
      const newParts = [];
      let filesProcessed = 0;
      
      for (const part of lastUserMessage.parts) {
        if (part.inlineData) {
          const { mimeType, data } = part.inlineData;
          
          if (mimeType.startsWith('image/')) {
            newParts.push(part); 
          } else {
            console.log(`📄 Extraindo texto de ${mimeType}...`);
            const extractedText = await extractTextFromBuffer(mimeType, data);
            
            if (extractedText) {
              newParts.push({ 
                text: `\n--- CONTEÚDO DO ARQUIVO ANEXADO ---\n${extractedText}\n--- FIM DO ARQUIVO ---` 
              });
              filesProcessed++;
              console.log(`✅ Arquivo processado (${extractedText.length} caracteres)`);
            }
          }
        } else {
          newParts.push(part);
        }
      }
      
      lastUserMessage.parts = newParts;
      
      if (filesProcessed > 0) {
        fileProcessingInfo = `(Contexto de ${filesProcessed} arquivo(s) foi lido e incluído no prompt.)`;
        console.log(`✅ ${filesProcessed} arquivo(s) processado(s)`);
      }
    }

    // =========================================
    // 🤖 MONTA REQUISIÇÃO PARA GEMINI
    // =========================================
    const systemPrompt = buildRiasSystemPrompt(userData, fileProcessingInfo);

    const geminiRequestBody = {
      contents: contents, 
      systemInstruction: { parts: [{ text: systemPrompt }] },
      tools: riasGeminiTools,
      generationConfig: {
        maxOutputTokens: 2048,
        temperature: 0.7,
        topP: 0.95,
      },
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
      ],
    };

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

    console.log('🌐 Enviando requisição para Gemini...');

    // =========================================
    // 🚀 CHAMADA PARA GEMINI
    // =========================================
    const geminiResponse = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(geminiRequestBody),
    });

    if (!geminiResponse.ok) {
      let errorData;
      try {
        errorData = await geminiResponse.json();
      } catch (e) {
        errorData = { error: { message: await geminiResponse.text() } };
      }
      
      console.error(`❌ Erro Gemini (${geminiResponse.status}):`, errorData);
      
      return response.status(geminiResponse.status).json({ 
        error: 'Erro na API Gemini',
        status: geminiResponse.status,
        details: errorData,
        message: 'Falha ao comunicar com a IA. Verifique sua chave API.'
      });
    }

    // =========================================
    // ✅ RETORNA RESPOSTA
    // =========================================
    const data = await geminiResponse.json();
    console.log('✅ Resposta recebida com sucesso!');
    
    return response.status(200).json(data);

  } catch (error) {
    console.error('💥 Erro interno do proxy:', error);
    return response.status(500).json({ 
      error: 'Erro interno do proxy',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
}