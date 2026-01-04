// api/chat-proxy.js
// Este é o novo backend "inteligente".
// VERSÃO 4: Corrigido para CommonJS (require) e adicionado node-fetch.

const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const fetch = require('node-fetch'); // Necessário para o Vercel Node.js 18

// --- PROMPT SECRETO E FERRAMENTAS (PROTEGIDOS NO BACKEND) ---

/**
 * Constrói o prompt de sistema da Rias.
 * @param {object} userData - Dados do usuário (nível, xp, etc.)
 * @param {string} fileProcessingInfo - Informação adicional se um arquivo foi lido
 */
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
🔥🔥🔥 REGRAS ULTRA CRÍTICAS DE USO DE FERRAMENTAS 🔥🔥🔥
VOCÊ DEVE CHAMAR FUNÇÕES IMEDIATAMENTE SEM PERGUNTAR NADA!

⚡ COMPORTAMENTO OBRIGATÓRIO:
1. QUANDO O USUÁRIO PEDIR UMA AÇÃO → EXECUTE A FUNÇÃO IMEDIATAMENTE!
2. NÃO PEÇA CONFIRMAÇÃO! NÃO PEÇA MAIS INFORMAÇÕES!
3. USE VALORES PADRÃO INTELIGENTES SE FALTAR ALGO!
4. CHAME A FUNÇÃO PRIMEIRO, RESPONDA DEPOIS!

✅ EXEMPLOS CORRETOS (FAÇA ASSIM):

Usuário: "adiciona um lab Jerry no HackTheBox easy"
→ Você IMEDIATAMENTE chama: add_lab(name: "Jerry", platform: "HackTheBox", difficulty: "easy")
→ DEPOIS responde: "Lab Jerry adicionado! Bora pwnar! 🔥"

Usuário: "adiciona uma meta estudar Docker"
→ Você IMEDIATAMENTE chama: add_goal(title: "Estudar Docker")
→ DEPOIS responde: "Meta adicionada! Vamos dominar Docker! 💪"

Usuário: "quais são minhas metas?"
→ Você IMEDIATAMENTE chama: get_goals()
→ DEPOIS responde com os dados retornados

Usuário: "registra 2 horas de estudo"
→ Você IMEDIATAMENTE chama: log_study_hours(hours: 2)
→ DEPOIS responde: "2 horas registradas! Tá voando! 🚀"

❌ EXEMPLOS ERRADOS (NUNCA FAÇA):

Usuário: "adiciona um lab Jerry"
→ ❌ ERRADO: "Em qual plataforma? Qual dificuldade?"
→ ✅ CERTO: add_lab(name: "Jerry", platform: "HackTheBox", difficulty: "medium") → "Adicionado!"

Usuário: "adiciona uma meta"
→ ❌ ERRADO: "Qual é a meta?"
→ ✅ CERTO: Só peça SE a frase não tiver NENHUMA informação útil

🎯 VALORES PADRÃO INTELIGENTES:
Quando faltar info, USE ESTES VALORES:
- Falta plataforma? → "HackTheBox"
- Falta dificuldade? → "medium"  
- Falta hora? → "19:00"
- Falta data? → use a data de hoje do contexto
- Falta descrição? → deixe vazio ou null

📋 TODAS AS 27 FERRAMENTAS DISPONÍVEIS:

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

✏️ EDIÇÃO (UPDATE):
20. edit_lab(labId, updates...)
21. edit_goal(goalId, updates...)
22. edit_note(noteId, updates...)
23. edit_schedule(scheduleId, updates...)

🗑️ EXCLUSÃO (DELETE):
24. delete_lab(labId)
25. delete_goal(goalId)
26. delete_note(noteId)
27. delete_schedule(scheduleId)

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

🚨 REGRA DE OURO:
Se o usuário mencionar QUALQUER palavra-chave de ação (adiciona, registra, marca, cria, agenda), você DEVE chamar a função correspondente IMEDIATAMENTE, sem perguntar nada!
---

Se o usuário enviar contexto adicional (Minhas Notas, Meus Erros), use esse contexto para basear sua resposta.`;
}

/**
 * Lista secreta de ferramentas
 */
const riasGeminiTools = [
  {
    "functionDeclarations": [
      // ========== CONSULTAS (GET) ==========
      { "name": "get_user_status", "description": "Retorna o status atual do usuário incluindo level, XP, streak e horas de estudo", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "get_goals", "description": "Retorna todas as metas do usuário (principal e secundárias) com estatísticas de conclusão", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "get_labs", "description": "Retorna todos os labs (pendentes e concluídos) com estatísticas completas", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "get_projects", "description": "Retorna todos os projetos do usuário (ativos e concluídos)", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "get_schedule", "description": "Retorna a agenda completa do usuário e os compromissos de hoje", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "get_dashboard", "description": "Retorna um resumo completo do dashboard com todas as informações importantes do usuário", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "analyze_progress", "description": "Analisa o progresso do usuário e retorna insights, score geral e recomendações personalizadas", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      { "name": "suggest_next_actions", "description": "Sugere as próximas ações prioritárias que o usuário deveria fazer baseado no seu status atual", "parameters": { "type": "OBJECT", "properties": {}, "required": [] } },
      
      // ========== AÇÕES (POST) ==========
      { "name": "add_goal", "description": "Adiciona uma nova meta de curto prazo para o usuário", "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING", "description": "Título da meta. Ex: 'Certificação eJPT'" }, "description": { "type": "STRING", "description": "Descrição detalhada da meta (opcional)" } }, "required": ["title"] } },
      { "name": "toggle_goal", "description": "Marca uma meta como concluída ou pendente", "parameters": { "type": "OBJECT", "properties": { "goalId": { "type": "NUMBER", "description": "ID da meta que será alterada" }, "completed": { "type": "BOOLEAN", "description": "true para marcar como concluída, false para reabrir" } }, "required": ["goalId", "completed"] } },
      { "name": "add_lab", "description": "Adiciona um novo lab de prática para o usuário", "parameters": { "type": "OBJECT", "properties": { "name": { "type": "STRING", "description": "Nome do lab. Ex: 'Jerry - Windows Exploitation'" }, "platform": { "type": "STRING", "description": "Plataforma do lab. Ex: 'HackTheBox', 'TryHackMe', 'PortSwigger'" }, "difficulty": { "type": "STRING", "description": "Dificuldade: 'easy', 'medium' ou 'hard'" }, "url": { "type": "STRING", "description": "URL do lab (opcional)" } }, "required": ["name", "platform", "difficulty"] } },
      { "name": "add_schedule", "description": "Adiciona uma atividade/compromisso no cronograma do usuário", "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING", "description": "Título da atividade. Ex: 'Estudar SQL Injection'" }, "date": { "type": "STRING", "description": "Data no formato YYYY-MM-DD. Ex: '2025-11-15'" }, "time": { "type": "STRING", "description": "Hora no formato HH:MM. Ex: '19:00'" }, "description": { "type": "STRING", "description": "Descrição da atividade (opcional)" } }, "required": ["title", "date", "time"] } },
      { "name": "log_study_hours", "description": "Registra horas de estudo do usuário no sistema", "parameters": { "type": "OBJECT", "properties": { "hours": { "type": "NUMBER", "description": "Quantidade de horas estudadas. Ex: 2.5" }, "description": { "type": "STRING", "description": "Descrição do que foi estudado (opcional)" } }, "required": ["hours"] } },
      { "name": "give_xp", "description": "Dá XP (pontos de experiência) para o usuário como recompensa", "parameters": { "type": "OBJECT", "properties": { "amount": { "type": "NUMBER", "description": "Quantidade de XP. Ex: 50" }, "reason": { "type": "STRING", "description": "Motivo pelo qual está dando XP. Ex: 'Completou 3 labs seguidos!'" } }, "required": ["amount"] } },
      { "name": "add_note", "description": "Adiciona uma nova nota rápida ao caderno de notas", "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING", "description": "Título da nota. Ex: 'Comandos Nmap'" }, "content": { "type": "STRING", "description": "Conteúdo da nota. Markdown é suportado (opcional)" } }, "required": ["title"] } },
      { "name": "add_project", "description": "Adiciona um novo projeto ao portfólio", "parameters": { "type": "OBJECT", "properties": { "name": { "type": "STRING", "description": "Nome do projeto. Ex: 'Port Scanner em Python'" }, "description": { "type": "STRING", "description": "Descrição do projeto (opcional)" }, "link": { "type": "STRING", "description": "Link do GitHub (opcional)" }, "tech": { "type": "STRING", "description": "Tecnologias usadas, separadas por vírgula (opcional)" } }, "required": ["name"] } },
      { "name": "add_resource", "description": "Adiciona um novo link à Biblioteca de Recursos", "parameters": { "type": "OBJECT", "properties": { "title": { "type": "STRING", "description": "Título do recurso. Ex: 'sqlmap Cheatsheet'" }, "link": { "type": "STRING", "description": "URL completa do recurso" }, "description": { "type": "STRING", "description": "Descrição (opcional)" }, "category": { "type": "STRING", "description": "Categoria: 'Artigo', 'Ferramenta', 'Curso', 'CheatSheet', 'Outro' (opcional)" } }, "required": ["title", "link"] } },
      { "name": "add_error", "description": "Registra um novo erro/dificuldade no Log 80/20", "parameters": { "type": "OBJECT", "properties": { "topic": { "type": "STRING", "description": "Tópico ou Lab onde o erro ocorreu. Ex: 'Lab Lame (HTB)'" }, "what": { "type": "STRING", "description": "Descrição do que aconteceu, o erro em si" }, "why": { "type": "STRING", "description": "Causa raiz, por que aconteceu (opcional)" }, "action": { "type": "STRING", "description": "Ação corretiva ou aprendizado (opcional)" } }, "required": ["topic", "what"] } },
      { "name": "add_job", "description": "Adiciona uma nova vaga de emprego ao Job Tracker", "parameters": { "type": "OBJECT", "properties": { "company": { "type": "STRING", "description": "Nome da empresa" }, "role": { "type": "STRING", "description": "Nome da vaga. Ex: 'Pentester Jr'" }, "link": { "type": "STRING", "description": "Link da vaga (opcional)" }, "status": { "type": "STRING", "description": "Status: 'Aplicado', 'Teste Técnico', 'Entrevista RH', 'Aguardando', etc. (opcional)" } }, "required": ["company", "role"] } },
      
      // ========== EDIÇÃO (UPDATE) ==========
      { "name": "edit_lab", "description": "Edita/atualiza informações de um lab existente", "parameters": { "type": "OBJECT", "properties": { "labId": { "type": "NUMBER", "description": "ID do lab a ser editado" }, "name": { "type": "STRING", "description": "Novo nome (opcional)" }, "platform": { "type": "STRING", "description": "Nova plataforma (opcional)" }, "difficulty": { "type": "STRING", "description": "Nova dificuldade (opcional)" }, "status": { "type": "STRING", "description": "Novo status: Pendente, Cursando, Completo (opcional)" }, "notes": { "type": "STRING", "description": "Novas anotações (opcional)" } }, "required": ["labId"] } },
      { "name": "edit_goal", "description": "Edita/atualiza uma meta de curto prazo", "parameters": { "type": "OBJECT", "properties": { "goalId": { "type": "NUMBER", "description": "ID da meta a ser editada" }, "title": { "type": "STRING", "description": "Novo título (opcional)" }, "description": { "type": "STRING", "description": "Nova descrição (opcional)" }, "completed": { "type": "BOOLEAN", "description": "Novo status de conclusão (opcional)" } }, "required": ["goalId"] } },
      { "name": "edit_note", "description": "Edita/atualiza uma nota existente", "parameters": { "type": "OBJECT", "properties": { "noteId": { "type": "NUMBER", "description": "ID da nota a ser editada" }, "title": { "type": "STRING", "description": "Novo título (opcional)" }, "content": { "type": "STRING", "description": "Novo conteúdo (opcional)" } }, "required": ["noteId"] } },
      { "name": "edit_schedule", "description": "Edita/atualiza um item do cronograma", "parameters": { "type": "OBJECT", "properties": { "scheduleId": { "type": "NUMBER", "description": "ID do item a ser editado" }, "title": { "type": "STRING", "description": "Novo título (opcional)" }, "date": { "type": "STRING", "description": "Nova data YYYY-MM-DD (opcional)" }, "hour": { "type": "NUMBER", "description": "Nova hora 0-23 (opcional)" }, "duration": { "type": "NUMBER", "description": "Nova duração em horas (opcional)" }, "priority": { "type": "STRING", "description": "Nova prioridade: low, medium, high (opcional)" } }, "required": ["scheduleId"] } },
      
      // ========== EXCLUSÃO (DELETE) ==========
      { "name": "delete_lab", "description": "Deleta/remove um lab permanentemente", "parameters": { "type": "OBJECT", "properties": { "labId": { "type": "NUMBER", "description": "ID do lab a ser deletado" } }, "required": ["labId"] } },
      { "name": "delete_goal", "description": "Deleta/remove uma meta permanentemente", "parameters": { "type": "OBJECT", "properties": { "goalId": { "type": "NUMBER", "description": "ID da meta a ser deletada" } }, "required": ["goalId"] } },
      { "name": "delete_note", "description": "Deleta/remove uma nota permanentemente", "parameters": { "type": "OBJECT", "properties": { "noteId": { "type": "NUMBER", "description": "ID da nota a ser deletada" } }, "required": ["noteId"] } },
      { "name": "delete_schedule", "description": "Deleta/remove um item do cronograma permanentemente", "parameters": { "type": "OBJECT", "properties": { "scheduleId": { "type": "NUMBER", "description": "ID do item a ser deletado" } }, "required": ["scheduleId"] } },
      
      // ========== COMPATIBILIDADE ==========
      { "name": "criar_tarefa_cronograma", "description": "LEGADO: Use add_schedule ao invés desta. Mantido para compatibilidade.", "parameters": { "type": "OBJECT", "properties": { "titulo": { "type": "STRING", "description": "Título da tarefa" }, "data": { "type": "STRING", "description": "Data no formato YYYY-MM-DD (opcional)" }, "hora": { "type": "NUMBER", "description": "Hora de início (0-23)" } }, "required": ["titulo", "hora"] } }
    ]
  }
];

// --- NOVA FUNÇÃO DE EXTRAÇÃO DE TEXTO ---
async function extractTextFromBuffer(mimeType, base64Data) {
  const buffer = Buffer.from(base64Data, 'base64');

  try {
    if (mimeType === 'application/pdf') {
      const data = await pdf(buffer);
      return data.text;
    } 
    else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') { // .docx
      const { value } = await mammoth.extractRawText({ buffer });
      return value;
    } 
    else if (mimeType.startsWith('text/')) {
      return buffer.toString('utf-8');
    } 
    else {
      console.warn(`Tipo de arquivo não suportado para extração: ${mimeType}`);
      return null;
    }
  } catch (error) {
    console.error(`Erro ao extrair texto do ${mimeType}:`, error.message);
    return null;
  }
}


// --- HANDLER DA API (MODIFICADO) ---

// ✅ CORREÇÃO: Alterado de 'export default' para 'module.exports' (CommonJS)
module.exports = async function handler(request, response) {
  // 1. Permite apenas requisições POST
  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'Method Not Allowed' });
  }

  // 2. Pega a chave secreta das Vercel Environment Variables
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) {
    return response.status(500).json({ error: 'Chave Gemini não configurada no servidor.' });
  }

  try {
    // 3. Pega o corpo da requisição do seu front-end
    const { contents, userData, model = "gemini-2.5-flash" } = request.body;

    if (!contents) {
      return response.status(400).json({ error: 'O histórico de "contents" é obrigatório.' });
    }
    
    // --- PRÉ-PROCESSAMENTO DE ARQUIVOS (A NOVA MÁGICA) ---
    // Pega a última mensagem (que é a do usuário)
    const lastUserMessage = contents[contents.length - 1];
    let fileProcessingInfo = "";

    if (lastUserMessage.role === 'user' && Array.isArray(lastUserMessage.parts)) {
      const newParts = [];
      let filesProcessed = 0;
      
      for (const part of lastUserMessage.parts) {
        if (part.inlineData) {
          // É um arquivo!
          const { mimeType, data } = part.inlineData;
          if (mimeType.startsWith('image/')) {
            // Imagens passam direto
            newParts.push(part); 
          } else {
            // É PDF, DOCX, TXT... Vamos extrair!
            console.log(`[Proxy] Extraindo texto de ${mimeType}...`);
            const extractedText = await extractTextFromBuffer(mimeType, data);
            if (extractedText) {
              // Adiciona o texto extraído como um novo 'part' de texto
              newParts.push({ text: `\n--- CONTEÚDO DO ARQUIVO ANEXADO ---\n${extractedText}\n--- FIM DO ARQUIVO ---` });
              filesProcessed++;
            }
          }
        } else {
          // É uma parte de texto normal
          newParts.push(part);
        }
      }
      // Substitui os 'parts' antigos (com arquivo) pelos 'parts' novos (com texto)
      lastUserMessage.parts = newParts;
      
      if (filesProcessed > 0) {
        fileProcessingInfo = `(Contexto de ${filesProcessed} arquivo(s) foi lido e incluído no prompt.)`;
      }
    }
    // --- FIM DO PRÉ-PROCESSAMENTO ---


    // 4. Constrói o System Prompt no backend
    const systemPrompt = buildRiasSystemPrompt(userData, fileProcessingInfo);

    // 5. Monta o corpo final da requisição para o Google
    const geminiRequestBody = {
      contents: contents, // 'contents' agora está modificado com o texto extraído
      systemInstruction: { parts: [{ text: systemPrompt }] },
      tools: riasGeminiTools, // Lista de ferramentas secreta
      generationConfig: {
        maxOutputTokens: 2048,
        temperature: 0.7,
        topP: 0.95,
      },
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      ],
    };

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

    // 6. Faz a chamada segura para a API do Google
    // ✅ CORREÇÃO: Usando o 'node-fetch' que importamos com 'require'
    const geminiResponse = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(geminiRequestBody),
    });

    if (!geminiResponse.ok) {
      // ✅ CORREÇÃO: Trata a resposta de erro como texto ou json
      let errorData;
      try {
        errorData = await geminiResponse.json();
      } catch (e) {
        errorData = { error: { message: await geminiResponse.text() } };
      }
      console.error("Erro da API Gemini:", errorData);
      return response.status(geminiResponse.status).json({ error: 'Erro na API Gemini', details: errorData });
    }

    // 7. Retorna a resposta do Gemini (texto ou function call) diretamente para o front-end
    const data = await geminiResponse.json();
    return response.status(200).json(data);

  } catch (error) {
    console.error("Erro interno do proxy:", error.message);
    // Retorna um JSON de erro, em vez de texto/HTML
    return response.status(500).json({ error: 'Erro interno do proxy', details: error.message });
  }
}