// ==============================================================================
// V7.11 - ADICIONADA FUNÇÃO DE ANÁLISE DIRETA (GUIA DE FOCO)
//
// ✅ V8.1 - CORREÇÃO FINAL AVATAR
// ✅ V8.2 - CORREÇÃO BUG 400 (UPLOAD) + CONTADOR DE CONQUISTA (QUIZ)
// ✅ V8.6 (HOTFIX) - Revertido para URLs Relativas + Correção 'body stream already read'
// ============================================================================

// --- CHAVES DE API REMOVIDAS (SEGURANÇA VERCEL) ---
const API_MODEL = "gemini-2.5-flash"; // Apenas o nome do modelo é público

// ==========================================================
// === ✅ INÍCIO DA CORREÇÃO (Erro 405/CORS) ==================
// ==========================================================
// Revertido para URLs RELATIVAS. O 'vercel.json' cuidará do CORS
// para permitir que o localhost chame o backend deployado.
// IMPORTANTE: O localhost agora chamará a URL de deploy,
// mas o código fica limpo e funciona em produção.

// SE VOCÊ FOR TESTAR LOCALMENTE COM 'vercel dev', mude para:
// const CHAT_PROXY_URL = "/api/chat-proxy";
// const ELEVENLABS_PROXY_URL = "/api/elevenlabs-proxy";

// SE VOCÊ FOR TESTAR LOCALMENTE (http://127.0.0.1:5500) contra a VERCEL, use a URL do seu deploy:
// (Use a URL que aparece no seu log de deploy, não a do log de erro)
const CHAT_PROXY_URL = typeof getAPIUrl === 'function' ? getAPIUrl('chat') : '/api/chat-proxy';
const ELEVENLABS_PROXY_URL = typeof getAPIUrl === 'function' ? getAPIUrl('elevenlabs') : '/api/elevenlabs-proxy';

// ==========================================================
// === ✅ FIM DA CORREÇÃO ===================================
// ==========================================================

// (O restante das constantes ElevenLabs não são secretas e podem ficar)
const ELEVENLABS_VOICE_ID = 'ZPsRjgkcEZrCBONpMnfV'; // ID de voz feminina (simulando a voz ideal)
// ===============================================

// Variável global para controlar se a saída deve ser falada
let shouldSpeakResponse = false;

console.log(`✨ Rias (Front-End) carregada. Lógica de prompt e ferramentas estão no backend.`);

// Verifica se appData está definido (vindo de app.js)
if (typeof appData === "undefined") {
  console.error("❌ Erro: appData não definido. ai-mentor.js precisa de appData.");
  // Inicializa um appData básico para evitar crashes, mas a funcionalidade será limitada
  var appData = {
    user: {},
    notes: [],
    errors: [],
    labs: [],
    projects: [],
    progress: {},
    settings: {
      useSupabase: false,
      lang: 'pt-BR'
    }
  };
}

// === SPEECH SYNTHESIS & RECOGNITION (VOICE) ===
let speechRecognition;
let speechSynthesis;
let currentUtterance; // Para controlar a fala da IA
let currentElevenLabsAudio = null; // ✅ v7: Rastreia o áudio da ElevenLabs
let isListening = false;
let isSpeaking = false;
let isStarting = false; // ✅ v6: Flag para 'clique rápido' (race condition)

// ✅ CRÍTICO: Exporta a função para o 'window' para o app.js poder chamá-la
window.initVoiceFeatures = function () {
  if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
    speechRecognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    speechRecognition.continuous = false;
    speechRecognition.interimResults = false;
    speechRecognition.lang = appData.settings.lang || 'pt-BR';

    // ✅ v6: Atualizado (só UI)
    speechRecognition.onstart = () => {
      isListening = true; 
      isStarting = false; // Libera a trava
      console.log('🗣️ Ouvindo...');
      document.getElementById('aiVoiceBtn')?.classList.add('listening');
      document.getElementById('aiChatInput').placeholder = 'Ouvindo...';
    };

    speechRecognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      console.log('🎤 Você disse:', transcript);
      document.getElementById('aiChatInput').value = transcript;
      shouldSpeakResponse = true; // <<< ATIVA A FLAG PARA A PRÓXIMA RESPOSTA
      window.sendAIChatMessage(); // Chama a função global
    };

    // ✅ v5: Atualizado (remove stopListening())
    speechRecognition.onerror = (event) => {
      console.error('Erro de reconhecimento de voz:', event.error);
      if (event.error === 'no-speech') {
        console.warn("Nenhuma fala detectada.");
      } else if (event.error === 'not-allowed') {
        showToast('Permissão de microfone negada. Verifique as configurações do navegador.', 'error');
      } else if (event.error === 'invalid-state' || event.error === 'aborted') {
        console.warn("Ignorando erro de estado/abortado.");
      }
      // O 'onend' será chamado automaticamente e fará a limpeza.
    };

    // ✅ v6: Atualizado (limpeza de ambas as flags)
    speechRecognition.onend = () => {
      isListening = false;
      isStarting = false; // Libera a trava (limpeza final)
      document.getElementById('aiVoiceBtn')?.classList.remove('listening');
      document.getElementById('aiChatInput').placeholder = 'Pergunte à Rias...';
      console.log('🗣️ Escuta realmente parada (onend).');
    };

    const voiceBtn = document.getElementById('aiVoiceBtn');
    if (voiceBtn) {
      voiceBtn.style.display = 'inline-flex'; // Mostra o botão
      window.toggleSpeechRecognition = window.toggleSpeechRecognition || (() => {}); // Garante que a função exista
      voiceBtn.addEventListener('click', window.toggleSpeechRecognition); // Chama a função global
    }

  } else {
    console.warn('Speech Recognition API não suportada neste navegador.');

    // Mantido para forçar a aparição do botão de microfone
    const voiceBtn = document.getElementById('aiVoiceBtn');
    if (voiceBtn) {
      voiceBtn.style.display = 'inline-flex'; // Mudado para inline-flex para aparecer
    }
  }

  // Inicializa SpeechSynthesis
  if ('speechSynthesis' in window) {
    speechSynthesis = window.speechSynthesis;
    let voices = speechSynthesis.getVoices();
    if (voices.length > 0) {
      console.log("🗣️ Vozes já disponíveis.");
    } else {
      speechSynthesis.onvoiceschanged = () => {
        console.log("🗣️ Vozes disponíveis carregadas.");
      };
    }
  } else {
    console.warn('Speech Synthesis API não suportada neste navegador.');
  }
}

// ✅ CRÍTICO: Exporta a função
// ✅ v6: Atualizado
window.toggleSpeechRecognition = function () {
  if (isListening) {
    // Se o estado é 'true', só podemos parar.
    stopListening();
  } else if (!isStarting) { // SÓ COMEÇA SE NÃO ESTIVER "COMEÇANDO"
    // Se o estado é 'false', só podemos começar.
    startListening();
  }
}

// ✅ v6: Atualizado
function startListening() {
  if (speechRecognition && !isListening && !isStarting) {
    stopSpeaking(); // ✅ v7: Para a Rias (ElevenLabs ou Fallback)
    isStarting = true; // Trava o botão
    
    try {
      speechRecognition.start();
    } catch (e) {
      // Se 'start()' falhar (ex: por um clique rápido anterior),
      // o 'onerror' e 'onend' vão lidar com o reset do 'isListening = false'.
      console.error("Erro ao iniciar 'start()':", e.message);
      isStarting = false; // Libera a trava se 'start' falhar
    }
  }
}

// ✅ v6: Atualizado
function stopListening() {
  // Agora checa 'isListening' OU 'isStarting'
  if (speechRecognition && (isListening || isStarting)) { 
    console.log('🗣️ Solicitando parada de escuta...');
    speechRecognition.stop();
  }
}

// ==================================
// ✅ FUNÇÃO SPEAK AJUSTADA PARA ELEVENLABS (v7) E VERCEL PROXY (v8)
// ==================================
async function speak(text) {
  if (!shouldSpeakResponse) { // <<< CONDIÇÃO NOVA: Bloqueia fala se não for entrada de voz
    console.log("🗣️ Fala da IA bloqueada (Entrada não-voz).");
    return;
  }
  
  // REMOVIDA A VERIFICAÇÃO DE CHAVE DE API

  stopSpeaking(); // Para qualquer fala anterior
  isSpeaking = true;

  // Limpa o texto de markdown
  const cleanText = text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/<br>/g, ' ');

  try {
    const response = await fetch(ELEVENLABS_PROXY_URL, { // <-- MUDANÇA AQUI
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // 'xi-api-key': ... // <-- REMOVIDO (Está no backend)
        'Accept': 'audio/mpeg, application/json', // <-- CORRIGIDO
      },
      body: JSON.stringify({
        text: cleanText,
        voice_id: ELEVENLABS_VOICE_ID, // <-- ADICIONADO
        model_id: 'eleven_multilingual_v2',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.7,
        },
      }),
    });

    if (!response.ok) {
      console.error('❌ ElevenLabs Error:', response.status, response.statusText);
      // Tenta logar o erro do corpo da resposta se não for 404
      if (response.status !== 404) {
        // ✅ CORREÇÃO v8.5: Trata erro de body stream
        const errorText = await response.text();
        try {
            const errorBody = JSON.parse(errorText);
            console.error('ElevenLabs detailed error:', errorBody);
        } catch(e) {
            console.error('ElevenLabs non-JSON error:', errorText);
        }
      }
      throw new Error(`ElevenLabs returned ${response.status}`);
    }

    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    const audio = new Audio(audioUrl);
    
    currentElevenLabsAudio = audio; // ✅ v7: Armazena o áudio globalmente

    document.getElementById('aiVoiceBtn')?.classList.add('speaking');

    audio.onended = () => {
      isSpeaking = false;
      shouldSpeakResponse = false;
      currentElevenLabsAudio = null; // ✅ v7: Limpa a variável
      document.getElementById('aiVoiceBtn')?.classList.remove('speaking');
      URL.revokeObjectURL(audioUrl); // Limpa o URL do Blob
      console.log('🗣️ Fala da IA (ElevenLabs) concluída.');
    };

    audio.onerror = (e) => {
      console.error("❌ Erro ao tocar áudio ElevenLabs:", e);
      currentElevenLabsAudio = null; // ✅ v7: Limpa a variável
      speakFallback(text); // Fallback para voz local em caso de erro de reprodução
    };

    audio.play();

  } catch (error) {
    console.error('❌ Falha na chamada da API ElevenLabs (Proxy):', error);
    speakFallback(text);
  }
}

// FUNÇÃO DE FALLBACK (Voz do Navegador)
function speakFallback(text) {
  if (isSpeaking) return;

  isSpeaking = true;
  const cleanText = text.replace(/\*\*(.*?)\*\*/g, '$1').replace(/<br>/g, ' ');

  let voice = null;
  let availableVoices = speechSynthesis.getVoices();
  const lang = appData.settings.lang || 'pt-BR';

  // Lógica para encontrar a melhor voz local feminina
  voice = availableVoices.find(v =>
    v.lang === lang && (v.name.toLowerCase().includes('maria') || v.name.toLowerCase().includes('heloisa'))
  );
  if (!voice) voice = availableVoices.find(v => v.lang.startsWith('pt'));

  currentUtterance = new SpeechSynthesisUtterance(cleanText);
  currentUtterance.lang = lang;
  if (voice) currentUtterance.voice = voice;

  // Ajuste de Tom/Velocidade
  currentUtterance.rate = 1.05;
  currentUtterance.pitch = 1.05;

  currentUtterance.onend = () => {
    isSpeaking = false;
    shouldSpeakResponse = false;
    document.getElementById('aiVoiceBtn')?.classList.remove('speaking');
    console.log('🗣️ Fala da IA (Fallback) concluída.');
  };
  currentUtterance.onerror = () => {
    isSpeaking = false;
    shouldSpeakResponse = false;
    document.getElementById('aiVoiceBtn')?.classList.remove('speaking');
    console.error('Erro na fala da IA (Fallback).');
  };

  speechSynthesis.speak(currentUtterance);
  document.getElementById('aiVoiceBtn')?.classList.add('speaking');
}

// ✅ v7: ATUALIZADA (Para ambos os tipos de áudio)
function stopSpeaking() {
  let stopped = false;

  // 1. Para o áudio do ElevenLabs (se estiver tocando)
  if (currentElevenLabsAudio) {
    currentElevenLabsAudio.pause();
    currentElevenLabsAudio.currentTime = 0;
    currentElevenLabsAudio = null;
    stopped = true;
  }

  // 2. Para a voz fallback do navegador (se estiver tocando)
  if (speechSynthesis && (isSpeaking || speechSynthesis.speaking)) {
    speechSynthesis.cancel();
    stopped = true;
  }
  
  if (stopped) {
    isSpeaking = false;
    shouldSpeakResponse = false; // Garante que não tente falar de novo
    document.getElementById('aiVoiceBtn')?.classList.remove('speaking');
    console.log('🗣️ Fala da IA interrompida.');
  }
}
// ==================================

// === AI CHAT CORE ===
const aiChatMessages = document.getElementById("aiChatMessages");
// trocado para let para permitir reassignment após clone/replace do elemento
let aiChatInput = document.getElementById("aiChatInput");

// ✅ MELHORIA: Histórico da conversa (carregado pelo chat-sessions.js)
let chatHistory = []; // Agora é controlado pelo chat-sessions.js

// ✅ FUNÇÃO REMOVIDA
// A função `buildRiasSystemPrompt()` foi movida para o backend `api/chat-proxy.js`

// ✅ CRÍTICO: Exporta a função para o 'window' para o index.html poder chamá-la
// ✅ FUNÇÃO CORRIGIDA (API Call, Não-Streaming) E SEGURA (Vercel Proxy)
window.sendAIChatMessage = async function () {
  // Pegamos o elemento atual do DOM para evitar referência a elemento substituído
  const inputEl = document.getElementById('aiChatInput');
  const userMessage = inputEl ? inputEl.value.trim() : '';

  // ✅ CORREÇÃO BUG UPLOAD DUPLO (v7.1)
  // 1. Faz uma cópia local dos arquivos.
  const files = [...window.aiFileBuffer]; 
  
  // 2. LIMPA o buffer global IMEDIATAMENTE.
  window.aiFileBuffer = []; 
  
  // 3. LIMPA a UI IMEDIATAMENTE.
  document.getElementById("aiUploadedFiles").innerHTML = "";
  document.getElementById("aiUploadedFiles").style.display = "none";
  
  // 4. Continua a validação
  if (!userMessage && files.length === 0) {
    shouldSpeakResponse = false;
    return;
  }

  // === CORREÇÃO CRÍTICA DE ESCOPO (DECLARAÇÃO) ===
  let modelContent;
  let fullResponseForHistory = "";
  // ===============================================

  stopSpeaking();
  stopListening();

  // ✅ CORREÇÃO CRÍTICA: Injetar contexto de data no corpo da mensagem do usuário (NÃO COMO ROLE: SYSTEM)
  const todayISO = new Date().toISOString().split('T')[0];
  let finalUserMessage = userMessage;
  const lowerMessage = userMessage.toLowerCase();

  // Adiciona o contexto de data ao corpo da MENSAGEM DO USUÁRIO para a IA usar
  if (lowerMessage.includes('hoje') || lowerMessage.includes('agora')) {
    finalUserMessage = `(CONTEXTO DATA HOJE: ${todayISO}) ${userMessage}`;
  }

  appendMessage("user", userMessage, null, files);
  if (inputEl) inputEl.value = ""; // Limpa o campo de input corretamente
  // A UI de upload JÁ FOI LIMPA no início da função.

  const contentParts = await buildContentParts(finalUserMessage, files); // Usa a mensagem com contexto

  // CORREÇÃO: Certifica que chatHistory é um array
  if (!Array.isArray(window.chatHistory)) {
      window.chatHistory = [];
  }
  
  window.chatHistory.push({
    role: "user",
    parts: contentParts
  });

  // Salva a mensagem (agora usa o chat-sessions.js corrigido)
  await saveMessageToStore(window.chatHistory[window.chatHistory.length - 1]);
  
  // O buffer de arquivos JÁ FOI LIMPO.

  const aiMessageElement = appendMessage("ai", "", "Imagens/Rias.jpg");
  const modelResponseContent = aiMessageElement.querySelector(".message-content-text");

  try {
    // Passo 1: Enviar mensagem (com ferramentas)
    // ✅ URL CORRIGIDA: Usando nosso proxy seguro
    const url = CHAT_PROXY_URL; // <-- MUDANÇA AQUI

    // ✅ NOVO: Coleta dados do usuário para enviar ao backend
    // (O backend usará isso para preencher o prompt secreto)
    const userDataForPrompt = {
        name: (appData.user && appData.user.name) || "Hacker",
        level: (appData.user && appData.user.level) || 1,
        xp: (appData.user && appData.user.totalXP) || 0,
        streak: (appData.user && appData.user.streak) || 0,
        hours: (appData.progress && appData.progress.totalHours) || 0,
        personality: (appData.user && appData.user.personality_notes) || "Nenhuma"
    };

    // ✅ CORPO DA REQUISIÇÃO ATUALIZADO
    const requestBody = {
      model: API_MODEL, 
      contents: window.chatHistory, // Usa o window.chatHistory
      userData: userDataForPrompt   // Envia os dados do usuário para o backend
      // systemInstruction e tools SÃO REMOVIDOS (agora estão no backend)
    };

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    // ==========================================================
    // === ✅ INÍCIO DA CORREÇÃO (V8.5 - body stream already read) =
    // ==========================================================
    if (!response.ok) {
      let errorDetails = 'Erro desconhecido do proxy';
      // Lê o corpo como texto UMA VEZ. Isso evita o 'body stream already read'
      const errorText = await response.text(); 

      try {
        // Tenta analisar o texto como JSON
        const errorData = JSON.parse(errorText);
        errorDetails = errorData.error?.message || JSON.stringify(errorData);
      } catch (e) {
        // Se falhar, o erro é o próprio texto (HTML/plain text)
        errorDetails = errorText;
      }
      throw new Error(`Erro da API (Proxy): ${response.status} ${response.statusText} - ${errorDetails}`);
    }
    // ==========================================================
    // === ✅ FIM DA CORREÇÃO ===================================
    // ==========================================================

    const data = await response.json();

    // --- Lógica de Processamento da Resposta Única (Não-Streaming) ---
    modelContent = data.candidates?.[0]?.content;
    
    // CORREÇÃO: Verifica se modelContent existe antes de acessar 'parts'
    if (!modelContent || !modelContent.parts || modelContent.parts.length === 0) {
        // Se a resposta estiver vazia, pode ser um bloqueio de segurança
        if (data.promptFeedback && data.promptFeedback.blockReason) {
            console.error("Bloqueio da API Gemini:", data.promptFeedback);
            throw new Error(`Bloqueado pela API: ${data.promptFeedback.blockReason}`);
        }
        throw new Error("Resposta da IA inválida ou vazia.");
    }
    
    const part = modelContent.parts[0]; // Pega a primeira parte da resposta

    fullResponseForHistory = part?.text || ""; // Pega o texto, se existir
    let functionCall = part?.functionCall; // Pega a function call, se existir

    // Se houver texto, mostre imediatamente (ou se houver function call)
    if (fullResponseForHistory || functionCall) {
      modelResponseContent.innerHTML = formatMessageText(fullResponseForHistory || "Pensando...");
    }

    // Passo 2: Verificar se uma função foi chamada (se não houver texto, a IA está focada na função)
    // ESTA LÓGICA PERMANECE NO FRONT-END
    if (functionCall) {
      console.log(`🤖 Rias (Back-end) chamou: ${functionCall.name}`, functionCall.args);

      let functionResult;
      
      // ✅ TURBINADO: Tenta executar via Rias API primeiro
      if (typeof window.executeRiasGeminiFunction === 'function') {
        try {
          functionResult = await window.executeRiasGeminiFunction(functionCall.name, functionCall.args);
          console.log(`✅ Resultado da função (Front-end):`, functionResult);
        } catch (error) {
          console.error("❌ Erro ao executar função da Rias:", error);
          functionResult = { "status": "erro", "mensagem": error.message };
        }
      }
      // Fallback para função antiga (compatibilidade)
      else if (functionCall.name === 'criar_tarefa_cronograma') {
        try {
          if (typeof window.saveScheduleTask === 'function') {
            const args = functionCall.args;
            if (!args.titulo || typeof args.hora === 'undefined' || args.hora === null) {
              throw new Error("Faltando Título ou Hora. Peça ao usuário para ser mais específico.");
            }
            // Chama a função de schedule.js (que foi atualizada para aceitar time "HH:MM")
            const hourStr = String(args.hora).padStart(2, '0');
            const timeStr = `${hourStr}:00`;

            const taskData = await window.saveScheduleTask(
              null,
              args.titulo,
              args.data, // Pode ser null, a função trata
              timeStr,  // Passa HH:MM
              1,
              'medium'
            );
            functionResult = { "status": "sucesso", "tarefa": taskData.title, "data": taskData.date };
          } else {
            throw new Error("Função 'saveScheduleTask' não encontrada no window.");
          }
        } catch (e) {
          console.error("Erro ao executar saveScheduleTask:", e);
          functionResult = { "status": "erro", "mensagem": e.message };
        }
      } else {
        console.warn(`⚠️ Função ${functionCall.name} não encontrada. Certifique-se de carregar rias-gemini-integration.js`);
        functionResult = { "status": "erro", "mensagem": `Função ${functionCall.name} desconhecida.` };
      }

      // Passo 3: Enviar a RESPOSTA da função de volta para a IA
      console.log(`📤 Enviando resultado de volta para Gemini:`, functionResult);
      window.chatHistory.push({
        role: "model",
        parts: [{ functionCall: functionCall }]
      });
      window.chatHistory.push({
        role: "function",
        parts: [{ functionResponse: { name: functionCall.name, response: functionResult } }]
      });
      console.log(`📝 Histórico atualizado. Total de mensagens: ${window.chatHistory.length}`);

      // Passo 4: Chamar a IA novamente para gerar a resposta final com base no resultado da função
      console.log(`🔄 Chamando Gemini (proxy) novamente para resposta final...`);
      
      // ✅ CORPO DA REQUISIÇÃO ATUALIZADO (para a segunda chamada)
      const finalRequestBody = {
        model: API_MODEL,
        contents: window.chatHistory, // Histórico JÁ inclui a function call e a response
        userData: userDataForPrompt  // Envia os dados do usuário novamente
      };
      
      const finalResponse = await fetch(url, { // url ainda é CHAT_PROXY_URL
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(finalRequestBody), // USA o novo requestBody atualizado
      });

      // ==========================================================
      // === ✅ INÍCIO DA CORREÇÃO (V8.5 - Bloco 2) ================
      // ==========================================================
      if (!finalResponse.ok) {
        let errorDetails = 'Erro desconhecido do proxy (pós-função)';
        const errorText = await finalResponse.text(); // Lê o texto do erro UMA VEZ

        try {
          const errorData = JSON.parse(errorText);
          errorDetails = errorData.error?.message || JSON.stringify(errorData);
        } catch (e) {
          errorDetails = errorText;
        }
        throw new Error(`Erro ao obter resposta final da IA: ${finalResponse.status} - ${errorDetails}`);
      }
      // ==========================================================
      // === ✅ FIM DA CORREÇÃO ===================================
      // ==========================================================

      const finalData = await finalResponse.json();
      console.log(`✅ Resposta final recebida do Gemini!`);
      modelContent = finalData.candidates?.[0]?.content;
      
      if (!modelContent || !modelContent.parts || modelContent.parts.length === 0) {
        throw new Error("Resposta final da IA (pós-função) inválida ou vazia.");
      }
      
      fullResponseForHistory = modelContent.parts[0].text || "Não foi possível gerar a resposta final.";
      console.log(`💬 Texto final da Rias:`, fullResponseForHistory);

      modelResponseContent.innerHTML = formatMessageText(fullResponseForHistory); // Atualiza com a resposta final
    }

    // Salva a resposta final
    window.chatHistory.push({
      role: "model",
      parts: modelContent.parts
    });

    await saveMessageToStore(window.chatHistory[window.chatHistory.length - 1]);

    speak(fullResponseForHistory);

  } catch (error) {
    console.error("❌ Erro ao chamar IA:", error);
    const errorText = `Desculpe, querido. Houve um erro ao processar sua solicitação. (${error.message})`;
    if (modelResponseContent) modelResponseContent.innerHTML = errorText;
    if (typeof showToast === 'function') showToast("Erro ao chamar IA: " + error.message, "error");
    speak(errorText);
  } finally {
    // Linha 451 no seu código (agora está correto)
    if (aiChatMessages) aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
    // Opcional: Desativar a flag de voz se houver um erro grave
    if (fullResponseForHistory.includes("Erro ao processar")) {
      shouldSpeakResponse = false;
    }
  }
};

/**
 * ✅ NOVO (V8): Adiciona o botão RAG-Quiz dinamicamente
 */
function renderUploadedFiles() {
  const container = document.getElementById("aiUploadedFiles");
  if (!container) return;

  if (window.aiFileBuffer.length === 0) {
    container.innerHTML = "";
    container.style.display = "none";
    return;
  }
  
  container.style.display = "flex";
  container.innerHTML = window.aiFileBuffer.map((file, index) => {
    let icon = 'fas fa-file-alt';
    if (file.type.startsWith('image/')) {
      icon = 'fas fa-image';
    } else if (file.type === 'application/pdf') {
      icon = 'fas fa-file-pdf';
    } else if (file.type.includes('word')) {
      icon = 'fas fa-file-word';
    }

    // Verifica se o arquivo é compatível com RAG Quiz
    const isRagCompatible = ['application/pdf', 'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.type);

    return `
      <div class="file-tag-wrapper">
        <div class="file-tag">
          <i class="${icon}"></i> 
          <span>${file.name}</span>
          <button onclick="removeAIFile(${index})" title="Remover">&times;</button>
        </div>
        ${isRagCompatible ? `
          <button class="btn btn-secondary btn-sm rag-quiz-btn" onclick="generateQuizFromFile(${index})" title="Gerar flashcards deste arquivo">
            <i class="fas fa-magic"></i> Gerar Quiz
          </button>
        ` : ''}
      </div>
    `;
  }).join('');
}

/**
 * ✅ NOVO (V8): Gera um quiz (flashcards) a partir de um arquivo específico
 * ✅ ATUALIZADO (v7.1): Adiciona contador de conquista
 */
function generateQuizFromFile(index) {
  const file = window.aiFileBuffer[index];
  if (!file) return;

  const inputEl = document.getElementById('aiChatInput');
  const fileName = file.name;

  // Monta o prompt específico
  const prompt = `Rias, por favor, analise o arquivo que estou enviando (${fileName}).
  Crie exatamente 5 flashcards (pergunta/resposta) baseados no conteúdo principal deste documento.
  Use a ferramenta \`create_flashcard\` para cada um.`;
  
  if (inputEl) {
    // Define o prompt no input
    inputEl.value = prompt;
    
    // Remove TODOS os outros arquivos do buffer, exceto o selecionado
    window.aiFileBuffer = [file];
    
    // ✅ ADICIONA CONTADOR PARA CONQUISTA (v7.1)
    appData.metadata.riasQuizzesGenerated = (appData.metadata.riasQuizzesGenerated || 0) + 1;
    // Salva e verifica a conquista
    saveDataToStorage(); 
    checkAchievements(); // (Esta função agora deve estar global)
    
    // Atualiza a UI (que agora só mostrará o arquivo selecionado, sem o botão de quiz)
    // e envia a mensagem
    renderUploadedFiles();
    window.sendAIChatMessage();
  }
}


/**
 * Inicializa a funcionalidade de arrastar e soltar arquivos de IA.
 */
function initAIFileUpload() {
  const chatInputArea = document.getElementById('aiChatInput');
  const chatSidebar = document.getElementById('aiChatSidebar');

  if (!chatInputArea || !chatSidebar) {
    console.warn("Área de input do chat não encontrada para o upload.");
    return;
  }

  // Prevenir comportamento padrão do navegador
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    chatSidebar.addEventListener(eventName, preventDefaults, false);
    document.body.addEventListener(eventName, preventDefaults, false);
  });

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  // Adicionar classe de 'highlight'
  ['dragenter', 'dragover'].forEach(eventName => {
    chatSidebar.addEventListener(eventName, () => chatSidebar.classList.add('dragover'), false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    chatSidebar.addEventListener(eventName, () => chatSidebar.classList.remove('dragover'), false);
  });

  // Lidar com o drop
  chatSidebar.addEventListener('drop', handleDrop, false);

  // Lidar com o clique no botão de anexo
  const uploadBtn = document.getElementById('aiUploadBtn');
  const fileInput = document.getElementById('aiFileInput');
  
  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      handleFiles(e.target.files);
      fileInput.value = ''; // Reseta o input
    });
  }

  function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    handleFiles(files);
  }

  async function handleFiles(files) {
    if (window.aiFileBuffer.length + files.length > 5) {
      showToast("Limite de 5 arquivos por mensagem.", "warning");
      return;
    }

    for (const file of files) {
      
      // ✅ CORREÇÃO BUG 400 (v7.1): Limite da Vercel é 4.5MB. 5MB em Base64 estoura.
      // Reduzindo para 3MB (aprox 4MB em Base64) para segurança.
      if (file.size > 3 * 1024 * 1024) { // Limite de 3MB
        showToast(`Arquivo ${file.name} é muito grande (Max 3MB).`, "error");
        continue;
      }

      // Adiciona ao buffer global
      try {
        const fileContent = await readFileAsBase64(file);
        window.aiFileBuffer.push({
          name: file.name,
          type: file.type,
          size: file.size,
          content: fileContent
        });
      } catch (error) {
        showToast(`Erro ao ler o arquivo ${file.name}.`, "error");
      }
    }
    
    // ✅ ATUALIZADO (V8): Chama a nova função de renderização
    renderUploadedFiles();
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file); // Lê como Data URL (Base64)
    });
  }
}

// ✅ ATUALIZADO (V8): Agora usa renderUploadedFiles()
window.removeAIFile = function(index) {
  window.aiFileBuffer.splice(index, 1);
  renderUploadedFiles();
}


async function buildContentParts(userMessage, files) {
  const parts = [];

  // 1. Adicionar o texto da mensagem do usuário
  if (userMessage) {
    parts.push({
      text: userMessage
    });
  }

  // 2. Adicionar contexto de notas e erros relevantes (RAG)
  const relevantContext = await getRelevantUserContext(userMessage);
  if (relevantContext) {
    parts.push({
      text: `\n\n--- Contexto Relevante (Minhas Notas e Erros): ---\n${relevantContext}\n--- Fim do Contexto ---\n\n`
    });
  }

  // 3. Adicionar arquivos carregados
  for (const file of files) {
      parts.push({
        inlineData: {
          mimeType: file.type,
          data: file.content.split(',')[1] // Remove o "data:[...];base64,"
        }
      });
  }

  return parts;
}


// === RAG: Recuperação de Contexto do Usuário ===
async function getRelevantUserContext(query) {
  if (!query) return null;

  let context = "";
  const lowerQuery = query.toLowerCase();

  const isQuerySpecific = (q) => q.length > 3 && !["de", "para", "como", "que", "qual"].includes(q);
  if (!isQuerySpecific(lowerQuery)) return null;

  const relevantNotes = (appData.notes || []).filter(note =>
    (note.title && note.title.toLowerCase().includes(lowerQuery)) ||
    (note.content && note.content.toLowerCase().includes(lowerQuery))
  ).slice(0, 5);
  relevantNotes.forEach(note => {
    context += `Nota: ${note.title}\nConteúdo: ${note.content.substring(0, 200)}...\n---\n`;
  });

  const relevantErrors = (appData.errors || []).filter(error =>
    (error.topic && error.topic.toLowerCase().includes(lowerQuery)) ||
    (error.what && error.what.toLowerCase().includes(lowerQuery)) ||
    (error.action && error.action.toLowerCase().includes(lowerQuery))
  ).slice(0, 5);
  relevantErrors.forEach(error => {
    context += `Erro: ${error.topic}\nO que aconteceu: ${error.what}\nAprendizado: ${error.action}\n---\n`;
  });

  const relevantLabs = (appData.labs || []).filter(lab =>
    (lab.name && lab.name.toLowerCase().includes(lowerQuery)) ||
    (lab.notes && lab.notes.toLowerCase().includes(lowerQuery))
  ).slice(0, 5);
  relevantLabs.forEach(lab => {
    context += `Lab: ${lab.name} (${lab.platform})\nStatus: ${lab.status}\nNotas: ${lab.notes ? lab.notes.substring(0, 200) + '...' : 'N/A'}\n---\n`;
  });

  const relevantProjects = (appData.projects || []).filter(project =>
    (project.name && project.name.toLowerCase().includes(lowerQuery)) ||
    (project.description && project.description.toLowerCase().includes(lowerQuery))
  ).slice(0, 5);
  relevantProjects.forEach(project => {
    context += `Projeto: ${project.name}\nDescrição: ${project.description}\nTecnologias: ${project.tech || 'N/A'}\n---\n`;
  });

  return context.trim() ? context : null;
}

// === UI & HISTORY FUNCTIONS ===

// ✅ MELHORIA: Adicionada função para exibir a mensagem de boas-vindas e sugestões
function showWelcomeMessage() {
  if (!aiChatMessages) return;
  aiChatMessages.innerHTML = ""; // Limpa o chat
  const welcomeText = "Olá! 👋 Sou Rias Gremory, sua mentora de cibersegurança. Como posso te ajudar hoje?";

  const messageElement = appendMessage("ai", welcomeText, "Imagens/Rias.jpg");
  
  // V7: Marcar como welcome message para não ter zoom
  messageElement.classList.add("welcome-message");

  // Adiciona botões de sugestão via DOM (mais seguro que innerHTML para evitar escaping/corrompimento)
  const suggestionsContainer = document.createElement('div');
  suggestionsContainer.className = 'ai-suggestions';

  const suggestions = [
    { text: 'Explique o conceito de XSS', label: 'Explique XSS' },
    { text: 'Qual lab devo fazer agora?', label: 'Sugira um lab' },
    { text: 'Como está meu progresso geral?', label: 'Analisar meu progresso' },
    { text: 'Me dê uma dica rápida de Nmap', label: 'Dica de Nmap' }
  ];

  suggestions.forEach(s => {
    const btn = document.createElement('button');
    btn.className = 'suggestion-btn';
    btn.type = 'button';
    btn.textContent = s.label;
    btn.addEventListener('click', () => askAI(s.text));
    suggestionsContainer.appendChild(btn);
  });

  // Insere as sugestões dentro do .message-content-text
  const contentTextElement = messageElement.querySelector('.message-content-text');
  if (contentTextElement) {
    contentTextElement.appendChild(suggestionsContainer);
  }

  if (aiChatMessages) aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
}

function appendMessage(sender, text, avatarSrc, files = []) {
  const messageElement = document.createElement("div");
  messageElement.className = `ai-message ${sender === 'user' ? 'user-message' : ''}`;

  let avatarHtml = "";
  // ⬇️ CORREÇÃO 1: Passa o SRC da imagem diretamente para a função
  const imagePath = sender === 'user' ? 'Imagens/Ricardo.jpg' : avatarSrc;

  if (avatarSrc || sender === 'user') { // Garante que avatares sejam injetados
    avatarHtml = `<div class="ai-avatar" onclick="window.openAvatarModal('${imagePath}')">
                    <img src="${imagePath}" alt="${sender === 'user' ? 'Usuário' : 'Rias'}" />
                  </div>`;
  }

  let fileContentHtml = "";
  if (files && files.length > 0) {
    // ✅ ATUALIZADO (V8): Usa a nova função de renderização
    // A lógica de exibição de arquivos agora é tratada por `renderUploadedFiles`
    // e injetada no input, não na mensagem.
    // Esta parte é para exibir os arquivos *junto* com a mensagem do usuário.
    fileContentHtml += '<div class="ai-uploaded-files" style="background:none; padding:0; margin-bottom: 8px; max-height: none;">';
    files.forEach(file => {
      let icon = 'fas fa-file-alt';
      if (file.type.startsWith('image/')) {
        icon = 'fas fa-image';
      } else if (file.type === 'application/pdf') {
        icon = 'fas fa-file-pdf';
      } else if (file.type.includes('word')) {
        icon = 'fas fa-file-word';
      }
      fileContentHtml += `<div class="file-tag"><i class="${icon}"></i> ${file.name}</div>`;
    });
    fileContentHtml += '</div>';
  }


  messageElement.innerHTML = `
        ${sender === 'user' ? '' : avatarHtml} 
        <div class="ai-message-content" onclick="window.zoomMessage(this)">
            ${fileContentHtml}
            <div class="message-content-text">
              ${text ? formatMessageText(text) : '<span class="loading-dots"><span>.</span><span>.</span><span>.</span></span>'}
            </div>
        </div>
        ${sender === 'user' ? avatarHtml : ''}
    `;
  if (aiChatMessages) aiChatMessages.appendChild(messageElement);
  if (aiChatMessages) aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
  
  return messageElement;
}


function formatMessageText(text) {
  // CORREÇÃO: Trata texto indefinido ou nulo
  if (typeof text !== 'string' || !text) {
    return '';
  }
  
  const linkRegex = /(https?:\/\/[^\s]+)/g;
  let formattedText = text
    .replace(/</g, '&lt;').replace(/>/g, '&gt;') // Escapa HTML básico
    .replace(linkRegex, '<a href="$1" target="_blank">$1</a>')
    .replace(/\n/g, '<br>');

  // Markdown Básico
  formattedText = formattedText
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Negrito
    .replace(/\*(.*?)\*/g, '<em>$1</em>')     // Itálico
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>'); // Cód. Inline

  // Listas (simples)
  // Converte quebras de linha seguidas de hífen em itens de lista
  formattedText = formattedText.replace(/<br>\s*-\s(.*?)(?=<br>|$)/g, '<ul><li>$1</li></ul>');
  // Junta listas adjacentes
  formattedText = formattedText.replace(/<\/ul><br><ul>/g, '');

  return formattedText;
}

// ✅ CRÍTICO: Exporta a função
// ✅ ATUALIZADO: Trabalha com sistema de sessões
window.clearConversation = async function () {
  if (confirm("Querido, tem certeza que quer limpar o histórico desta conversa?")) {
    window.chatHistory = []; // Limpa o histórico da sessão
    
    const sessionId = typeof window.currentSessionId === 'function' ? window.currentSessionId() : null;
    
    if (sessionId) {
      // Remove mensagens da sessão específica
      const key = `rias_chat_session_${sessionId}`;
      localStorage.removeItem(key);
      
      // Remove do Supabase
      if (appData.settings.useSupabase && window.supabase) {
        try {
          console.log("☁️ Limpando histórico da sessão no Supabase...");
          const userId = sessionStorage.getItem('rias_user_id');
          if (userId) {
            await supabase.from('chat_history')
              .delete()
              .eq('user_id', userId)
              .eq('session_id', sessionId);
          }
        } catch (error) {
          console.error("Erro ao limpar histórico do Supabase:", error);
        }
      }
      
      // Atualiza contador da sessão
      if (typeof window.updateCurrentSession === 'function') {
        window.updateCurrentSession(); // Atualiza a contagem de mensagens para 0
      }
      
    } else {
      // Fallback para comportamento antigo (sem sessões)
      localStorage.removeItem("riasConversationHistory");
      
      if (appData.settings.useSupabase && window.supabase) {
        try {
          console.log("☁️ Limpando histórico do Supabase...");
          const userId = sessionStorage.getItem('rias_user_id');
          if (userId) {
            await supabase.from('chat_history').delete().eq('user_id', userId);
          }
        } catch (error) {
          console.error("Erro ao limpar histórico do Supabase:", error);
        }
      }
    }
    
    showWelcomeMessage(); // Mostra a mensagem de boas-vindas
    if (typeof showToast === 'function') showToast("Histórico com Rias foi limpo.", "info");
  }
}

// ✅ CRÍTICO: Exporta a função
window.suggestNextAction = function () {
  // (toggleAIChat é global de app.js)
  if (typeof toggleAIChat !== 'function') console.error("toggleAIChat não definida");

  window.askAI("Analise meu progresso e sugira minha próxima ação.");
}

// ✅ CRÍTICO: Exporta a função
window.askAI = function (question) {
  const input = document.getElementById("aiChatInput");
  const sidebar = document.getElementById("aiChatSidebar");
  if (input) {
    if (sidebar && !sidebar.classList.contains("open") && typeof toggleAIChat === 'function') {
      toggleAIChat();
    }
    input.value = question;
    setTimeout(() => window.sendAIChatMessage(), 50); // Chama a função global
  }
}

// ==========================================
// === FUNÇÕES DE ZOOM (Mensagem e Avatar) ===
// ==========================================

/**
 * Fecha CUALQUER modal de zoom ativo (seja de mensagem ou avatar).
 */
window.closeZoomModal = function () {
  const messageOverlay = document.getElementById("messageZoomOverlay");
  const avatarOverlay = document.getElementById("avatarZoomOverlay");

  if (messageOverlay) {
    messageOverlay.classList.remove("zoomed-in");
    messageOverlay.classList.add("zoomed-out");
    setTimeout(() => messageOverlay.remove(), 300);
  }
  if (avatarOverlay) {
    avatarOverlay.classList.remove("zoomed-in");
    avatarOverlay.classList.add("zoomed-out");
    setTimeout(() => avatarOverlay.remove(), 300);
  }
}

/**
 * Cria e exibe o modal de zoom com o conteúdo da mensagem clicada.
 * @param {HTMLElement} messageElement O elemento .ai-message-content que foi clicado.
 */
window.zoomMessage = function (messageElement) {
  // V7: Bloquear zoom na welcome message
  const parentMessage = messageElement.closest('.ai-message');
  if (parentMessage && parentMessage.classList.contains('welcome-message')) {
    console.log('⚠️ Welcome message não tem zoom!');
    return; // NÃO abre zoom
  }
  
  window.closeZoomModal(); // Fecha qualquer outro zoom aberto

  const isUser = messageElement.closest('.user-message');
  const title = isUser ? (appData.user.name || "Usuário") : "Rias Gremory";
  const contentToZoom = messageElement.querySelector('.message-content-text').innerHTML;

  const overlay = document.createElement("div");
  overlay.id = "messageZoomOverlay";
  overlay.className = "message-zoom-overlay";
  overlay.onclick = window.closeZoomModal;

  const modal = document.createElement("div");
  modal.className = "zoomed-message-content";
  modal.onclick = (e) => e.stopPropagation();

  modal.innerHTML = `
    <button class="zoom-close-btn" onclick="window.closeZoomModal()">&times;</button>
    <h3>${title}</h3>
    <div class="message-body">
      ${contentToZoom}
    </div>
  `;

  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  setTimeout(() => {
    overlay.classList.add("zoomed-in");
  }, 10);
}

/**
 * (NOVO) Cria e exibe o modal de zoom com a imagem do avatar clicado.
 * @param {HTMLElement} avatarElement O elemento .ai-avatar que foi clicado.
 */
window.zoomAvatar = function (avatarElement) {
  window.closeZoomModal(); // Fecha qualquer outro zoom aberto

  const img = avatarElement.querySelector('img');
  if (!img) return; // Não faz nada se for o ícone de fallback

  const imgSrc = img.src;

  const overlay = document.createElement("div");
  overlay.id = "avatarZoomOverlay";
  overlay.className = "avatar-zoom-overlay";
  overlay.onclick = window.closeZoomModal;

  const modal = document.createElement("div");
  modal.className = "zoomed-avatar-content";
  modal.onclick = (e) => e.stopPropagation();

  modal.innerHTML = `<img src="${imgSrc}" alt="Avatar Zoom">`;

  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  setTimeout(() => {
    overlay.classList.add("zoomed-in");
  }, 10);
}

// =============================================================
// === INÍCIO DA CORREÇÃO DE REFERENCEERROR (Funções Movidas) ===
// =============================================================

// (As funções setupAvatarModals e setupChatInputFixed foram movidas daqui para cima)

// ================================
// V7: CONFIGURAÇÃO WELCOME MESSAGE + AVATARES DO CHAT
// ================================

// (Função movida para cima, para antes da sua chamada)
function setupAvatarModals() {
  const avatars = document.querySelectorAll('.ai-message .ai-avatar');
  // console.log(`🖼️ Configurando ${avatars.length} avatares da Rias no chat`);
  
  avatars.forEach(avatar => {
    // Remove onclick antigo se existir
    avatar.removeAttribute('onclick');
    avatar.style.cursor = 'pointer';
    
    // Adiciona novo listener
    avatar.addEventListener('click', function(e) {
      e.stopPropagation(); // Evita conflito com zoom da mensagem
      
      // Pega a imagem src do avatar
      const img = this.querySelector('img');
      if (img) {
        // CORREÇÃO: Chama openAvatarModal, não zoomAvatar
        openAvatarModal(); 
      }
    });
  });
}

// ================================
// HOTFIX URGENTE - Avatar Zoom + Enter
// ================================

// ========== FIX 1: AVATAR ZOOM CENTRALIZADO ==========

// Remove qualquer listener antigo de zoom
const riasAvatarHeader = document.querySelector('.ai-chat-header .ai-avatar.rias-avatar');
if (riasAvatarHeader) {
  // Remove onclick antigo
  riasAvatarHeader.removeAttribute('onclick');
  riasAvatarHeader.style.cursor = 'pointer';
}

// Função para abrir modal de zoom do avatar (V7: Exportada globalmente)
// CORRIGIDO: Agora aceita a URL da imagem (imgSrc) como string
window.openAvatarModal = function(imgSrc) {
  // Se a chamada veio sem argumento (ex: onclick antigo no header), usa a Rias
  if (!imgSrc) {
      imgSrc = 'Imagens/Rias.jpg';
  }

  // Cria o modal
  const modal = document.createElement('div');
  modal.id = 'avatarModal';
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(0, 0, 0, 0.95);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 99999;
    cursor: pointer;
    animation: fadeIn 0.3s ease;
  `;
  
  // Container da imagem
  const imgContainer = document.createElement('div');
  imgContainer.style.cssText = `
    position: relative;
    max-width: 90vw;
    max-height: 90vh;
    animation: zoomIn 0.3s ease;
  `;
  
  // Imagem (DINÂMICA)
  const img = document.createElement('img');
  img.src = imgSrc; // <-- USA O SRC PASSADO
  img.style.cssText = `
    max-width: 100%;
    max-height: 90vh;
    border-radius: 20px;
    border: 3px solid #00ff88;
    box-shadow: 0 0 40px rgba(0, 255, 136, 0.6),
                0 0 80px rgba(0, 255, 136, 0.4);
    animation: pulse 2s infinite;
  `;
  
  // Botão fechar
  const closeBtn = document.createElement('button');
  closeBtn.innerHTML = '✕';
  closeBtn.style.cssText = `
    position: absolute;
    top: -15px;
    right: -15px;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: #ff0000;
    color: white;
    border: 2px solid #fff;
    font-size: 24px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 0 20px rgba(255, 0, 0, 0.8);
    transition: transform 0.2s;
  `;
  
  closeBtn.onmouseover = () => closeBtn.style.transform = 'scale(1.1)';
  closeBtn.onmouseout = () => closeBtn.style.transform = 'scale(1)';
  
  // Monta o modal
  imgContainer.appendChild(img);
  imgContainer.appendChild(closeBtn);
  modal.appendChild(imgContainer);
  document.body.appendChild(modal);
  
  // Fecha ao clicar
  modal.onclick = (e) => {
    if (e.target === modal || e.target === closeBtn) {
      modal.style.animation = 'fadeOut 0.3s ease';
      setTimeout(() => modal.remove(), 300);
    }
  };
  
  // Fecha com ESC
  const handleEsc = (e) => {
    if (e.key === 'Escape') {
      modal.click();
      document.removeEventListener('keydown', handleEsc);
    }
  };
  document.addEventListener('keydown', handleEsc);
}

// Adiciona o listener correto no avatar do header
const headerAvatar = document.querySelector('.ai-chat-header .ai-avatar.rias-avatar');
if (headerAvatar) {
  // CORRIGIDO: Passa o src da imagem da Rias para manter a compatibilidade
  headerAvatar.addEventListener('click', function() {
      window.openAvatarModal('Imagens/Rias.jpg'); 
  });
}


// ========== ✅ CORREÇÃO P4: ENTER ENVIA, SHIFT+ENTER QUEBRA LINHA ==========

// (Função movida para cima, para antes da sua chamada)
function setupChatInputFixed() {
  const aiChatInputEl = document.getElementById('aiChatInput');
  
  if (!aiChatInputEl) {
    console.log('⚠️ aiChatInput não encontrado, tentando novamente em 1s...');
    setTimeout(setupChatInputFixed, 1000);
    return;
  }
  
  // Remove listeners antigos substituindo o elemento por um clone (limpo)
  const newInput = aiChatInputEl.cloneNode(true);
  if (aiChatInputEl.parentNode) {
      aiChatInputEl.parentNode.replaceChild(newInput, aiChatInputEl);
  }
  // Atualiza a referência global para o novo elemento
  aiChatInput = document.getElementById('aiChatInput');
  
  const input = aiChatInput;
  
  console.log('✅ setupChatInputFixed: Configurando...');
  
  // Auto-resize do textarea
  input.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 200) + 'px';
  });
  
  // CORRIGIDO: Shift+Enter quebra linha, Enter sozinho envia
  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      if (e.shiftKey) {
        // Shift+Enter: QUEBRA LINHA (comportamento padrão do textarea)
        console.log('🔄 Shift+Enter: Quebra de linha');
        // Não faz nada, deixa o comportamento padrão acontecer
      } else {
        // Enter SOZINHO: ENVIA MENSAGEM
        console.log('📤 Enter: Enviando mensagem');
        e.preventDefault(); // Previne quebra de linha
        if (this.value.trim() || (window.aiFileBuffer && window.aiFileBuffer.length > 0)) {
          window.sendAIChatMessage();
          // Reset do textarea após enviar
          setTimeout(() => {
            this.style.height = 'auto';
            this.value = '';
          }, 100);
        }
      }
    }
  });
  
  // Garante que o botão de enviar funcione também
  const sendBtn = document.getElementById('aiSendBtn');
  if (sendBtn) {
    sendBtn.removeAttribute('onclick');
    sendBtn.addEventListener('click', () => {
      const currentInput = document.getElementById('aiChatInput');
      if (currentInput && (currentInput.value.trim() || (window.aiFileBuffer && window.aiFileBuffer.length > 0))) {
        window.sendAIChatMessage();
        // Reset do textarea após enviar
        setTimeout(() => {
          currentInput.style.height = 'auto';
          currentInput.value = '';
        }, 100);
      }
    });
  }
  
  console.log('✅ setupChatInputFixed: Configurado com sucesso!');
  console.log('   - Enter: Envia mensagem');
  console.log('   - Shift+Enter: Quebra linha');
}


// ===========================================================
// === FIM DA CORREÇÃO DE REFERENCEERROR (Funções Movidas) ===
// ===========================================================


// ==========================================
// === NOVAS FUNÇÕES DE SYNC DO CHAT (v7.3) ===
// ==========================================

/**
 * Helper para salvar o histórico de chat no localStorage (Modo Offline).
 * Esta é a função que será usada como fallback.
 * ✅ ATUALIZADO: Usa sistema de sessões
 */
function saveChatLocally() {
  try {
    const sessionId = typeof window.currentSessionId === 'function' ? window.currentSessionId() : null;
    
    if (!sessionId) {
      // Fallback para comportamento antigo
      const recentHistory = (window.chatHistory || []).slice(-50);
      localStorage.setItem("riasConversationHistory", JSON.stringify(recentHistory));
      console.log(`💬 Histórico de chat salvo localmente (localStorage).`);
      return;
    }
    
    // Salva na sessão específica
    if (typeof window.saveSessionMessages === 'function') {
      window.saveSessionMessages(sessionId, window.chatHistory || []);
      console.log(`💬 Histórico salvo na sessão ${sessionId}`);
    }
    
  } catch (error) {
    console.warn("Erro ao salvar histórico local:", error);
  }
}

/**
 * Função principal para salvar UMA nova mensagem.
 * Ela decide se salva na nuvem (Supabase) ou localmente.
 * ✅ ATUALIZADO: Usa sistema de sessões
 */
async function saveMessageToStore(message) {
  // Pega o conteúdo de texto (simplificado)
  const content = (message.parts || []).map(part => part.text || "").join("\n");
  const sessionId = typeof window.currentSessionId === 'function' ? window.currentSessionId() : null;
  
  // (appData.settings.useSupabase é definido pelo app.js ao iniciar)
  if (appData.settings.useSupabase && window.supabase && sessionId) {
    // Modo ONLINE: Salva no Supabase
    try {
      const userId = sessionStorage.getItem('rias_user_id');
      if (!userId) throw new Error("UUID do usuário não encontrado.");
      
      const { error } = await supabase.from('chat_history').insert({
        user_id: userId,
        session_id: sessionId, // ✅ Agora salva com session_id
        role: message.role,
        content: content
      });
      
      if (error) throw error;
      console.log(`☁️ Mensagem [${message.role}] salva no Supabase (sessão ${sessionId}).`);
      
      // Após salvar na nuvem, atualiza o cache local
      saveChatLocally();

    } catch (error) {
      console.error("❌ Falha ao salvar chat no Supabase, salvando localmente como fallback.", error);
      saveChatLocally(); // Fallback se o insert falhar
    }
  } else {
    // Modo OFFLINE: Salva no localStorage
    saveChatLocally();
  }
  
  // Atualiza metadados da sessão
  if (typeof window.updateCurrentSession === 'function') {
    window.updateCurrentSession();
  }
}

// SEGUNDA ETAPA DA ATUALIZAÇÃO DA RIAS MULTIPLOS CHATS E FUNÇÕES.

// ✅ CRÍTICO: Exporta a função
// ✅ ATUALIZADO: Trabalha com sistema de sessões
window.clearConversation = async function () {
  if (confirm("Querido, tem certeza que quer limpar o histórico desta conversa?")) {
    window.chatHistory = []; // Limpa o histórico da sessão
    
    const sessionId = typeof window.currentSessionId === 'function' ? window.currentSessionId() : null;
    
    if (sessionId) {
      // Remove mensagens da sessão específica
      const key = `rias_chat_session_${sessionId}`;
      localStorage.removeItem(key);
      
      // Remove do Supabase
      if (appData.settings.useSupabase && window.supabase) {
        try {
          console.log("☁️ Limpando histórico da sessão no Supabase...");
          const userId = sessionStorage.getItem('rias_user_id');
          if (userId) {
            await supabase.from('chat_history')
              .delete()
              .eq('user_id', userId)
              .eq('session_id', sessionId);
          }
        } catch (error) {
          console.error("Erro ao limpar histórico do Supabase:", error);
        }
      }
      
      // Atualiza contador da sessão
      if (typeof window.updateCurrentSession === 'function') {
        window.updateCurrentSession(); // Atualiza a contagem de mensagens para 0
      }
      
    } else {
      // Fallback para comportamento antigo (sem sessões)
      localStorage.removeItem("riasConversationHistory");
      
      if (appData.settings.useSupabase && window.supabase) {
        try {
          console.log("☁️ Limpando histórico do Supabase...");
          const userId = sessionStorage.getItem('rias_user_id');
          if (userId) {
            await supabase.from('chat_history').delete().eq('user_id', userId);
          }
        } catch (error) {
          console.error("Erro ao limpar histórico do Supabase:", error);
        }
      }
    }
    
    showWelcomeMessage(); // Mostra a mensagem de boas-vindas
    if (typeof showToast === 'function') showToast("Histórico com Rias foi limpo.", "info");
  }
}

// TERCEIRA ETAPA DA ATUALIZAÇÃO DA RIAS MULTIPLOS CHATS E FUNÇÕES.

// === INITIALIZE AI MENTOR & EVENT LISTENERS ===
// (REMOVIDO: O DOMContentLoaded listener foi movido para o app.js para corrigir o bug de timing)

// ✅ CORREÇÃO: Chama a função que define window.toggleSpeechRecognition
// (MOVIMENTO: Esta chamada agora é feita pelo app.js)
// window.initVoiceFeatures();

// Reconecta o botão de envio (se existir) para garantir que funcione
const sendBtn = document.getElementById('aiSendBtn');
if (sendBtn) {
  sendBtn.removeAttribute('onclick');
  sendBtn.addEventListener('click', () => {
    const input = document.getElementById('aiChatInput');
    if (input && (input.value.trim() || (window.aiFileBuffer && window.aiFileBuffer.length > 0))) {
        window.sendAIChatMessage();
        // Reset do textarea após enviar
        setTimeout(() => {
          input.style.height = 'auto';
          input.value = '';
        }, 100);
    }
  });
}

// Configura o setup do input (Enter vs Shift+Enter)
// (CORREÇÃO: Esta chamada agora é feita pelo app.js, após a inicialização da UI)
// setupChatInputFixed();


console.log('🔥 HOTFIX aplicado: Avatar Zoom + Enter corrigidos!');
console.log('✨ V7.1 - 4 PROBLEMAS RESOLVIDOS + FUNCTION CALLING CORRIGIDO:');
console.log('  ✅ 1. Welcome message SEM zoom');
console.log('  ✅ 2. Avatares do chat com MODAL ESTILOSO');
console.log('  ✅ 3. System Prompt ULTRA otimizado para function calling');
console.log('  ✅ 4. Erros 404 eliminados (veja manifest.json)');
console.log('  🔥 HOTFIX: Function calling agora funciona 100% (requestBody corrigido)');
console.log('  🚀 CORREÇÃO DE TIMING: Inicialização do chat movida para o app.js');

// =====================================================================
// === CORREÇÃO RACE CONDITION: REMOVIDO O BLOCO <style> DAQUI ===
// =====================================================================
// O bloco <style> ... </style> que estava aqui foi removido.
// Os keyframes (fadeIn, fadeOut, zoomIn, pulse) devem estar
// no seu arquivo css/_animations.css
// =====================================================================

// ==========================================
// === CONVERSATION HISTORY (localStorage) ===
// ==========================================

// (Função loadConversationHistory removida daqui, pois agora é chamada pelo initChatSessions)

function renderConversationHistory() {
  if (!aiChatMessages) return;
  aiChatMessages.innerHTML = ""; // Limpa o chat
  
  // CORREÇÃO: Garante que chatHistory seja um array
  const historyToRender = Array.isArray(window.chatHistory) ? window.chatHistory : [];
  
  historyToRender.forEach(msg => {
    // Extrai o texto da estrutura 'parts'
    const text = (msg.parts || []).map(part => part.text || (part.inlineData ? "[Arquivo de Imagem]" : "")).join("\n");
    const avatar = msg.role === 'model' ? "Imagens/Rias.jpg" : null;
    appendMessage(msg.role === 'model' ? 'ai' : 'user', text, avatar);
  });
  if (aiChatMessages) aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
}


// ========================================================
// === ✅ NOVO (v7.4): FUNÇÃO CHAT ARRASTÁVEL E REDIMENSIONÁVEL
// ========================================================

/**
 * Inicializa a funcionalidade de arrastar E redimensionar para o modal do chat.
 * Esta função é chamada pelo app.js.
 */
function initDraggableChat() {
  const chatModal = document.getElementById('aiChatSidebar');
  if (!chatModal) return;
  
  const chatHeader = chatModal.querySelector('.ai-chat-header');
  if (!chatHeader) {
    console.warn("Cabeçalho do chat (.ai-chat-header) não encontrado. Drag não funcionará.");
    return;
  }

  // Injeta os "puxadores" (resizers) no modal
  const resizersHtml = `
    <div class="resizer top-left"></div>
    <div class="resizer top-right"></div>
    <div class="resizer bottom-left"></div>
    <div class="resizer bottom-right"></div>
    <div class="resizer top"></div>
    <div class="resizer right"></div>
    <div class="resizer bottom"></div>
    <div class="resizer left"></div>
  `;
  chatModal.insertAdjacentHTML('beforeend', resizersHtml);

  // ==================================================================
  // === ✅ INÍCIO: INJEÇÃO DA BUSCA NO CHAT PRINCIPAL (v7.10) ===
  // ==================================================================
  
  // ✅ CORREÇÃO (v8.8): Verifica se o botão já existe antes de criar
  if (document.getElementById('aiMainSearchBtn')) {
    console.warn("initDraggableChat: Botão de busca já existe. Pulando injeção.");
  } else {
    const closeBtn = chatHeader.querySelector('.btn-icon[onclick="toggleAIChat()"]'); // Pega o botão de fechar

    // 1. Criar o wrapper das ações principais
    const mainActionsWrapper = document.createElement('div');
    mainActionsWrapper.className = 'header-main-actions';

    // 2. Criar o novo botão de busca
    const searchBtn = document.createElement('button');
    searchBtn.className = 'btn-icon';
    searchBtn.id = 'aiMainSearchBtn';
    searchBtn.title = 'Buscar na conversa';
    searchBtn.innerHTML = '<i class="fas fa-search"></i>';
    searchBtn.onclick = () => window.toggleMainChatSearch(true);
    
    // 3. Mover os botões existentes (exceto avatar e título) para o wrapper
    mainActionsWrapper.appendChild(searchBtn); // Adiciona o novo botão de busca
    if (closeBtn) mainActionsWrapper.appendChild(closeBtn); // Adiciona o botão de fechar existente

    // 4. Criar a barra de busca (escondida)
    const searchBarContainer = document.createElement('div');
    searchBarContainer.className = 'ai-chat-search-container'; // Novo container
    searchBarContainer.innerHTML = `
      <div class="ai-chat-search-bar">
        <input type="text" class="ai-chat-search-input" id="aiMainSearchInput" placeholder="Buscar na conversa...">
        <button class="btn-icon" id="aiMainSearchCloseBtn" title="Fechar busca">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `;
    
    // 5. Adicionar wrapper de ações ao header
    chatHeader.appendChild(mainActionsWrapper);
    
    // 6. Adicionar container da busca DEPOIS do header
    chatHeader.insertAdjacentElement('afterend', searchBarContainer);


    // 7. Adicionar listeners para a nova barra de busca
    const searchInput = searchBarContainer.querySelector('#aiMainSearchInput');
    const searchCloseBtn = searchBarContainer.querySelector('#aiMainSearchCloseBtn');

    if (searchCloseBtn) {
        searchCloseBtn.onclick = () => window.toggleMainChatSearch(false);
    }
    if (searchInput) {
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              window.performMainChatSearch();
            }
            if (e.key === 'Escape') {
              window.toggleMainChatSearch(false);
            }
        });
    }
  } // ✅ FIM DA CORREÇÃO (v8.8): Fim do bloco 'else'
  // === ✅ FIM: INJEÇÃO DA BUSCA ===
  // ==================================================================


  let isDragging = false;
  let isResizing = false;
  let currentResizer = null;
  let offsetX, offsetY, startX, startY, startWidth, startHeight;

  // --- 1. LÓGICA DE DRAG (MOVER) ---
  chatHeader.addEventListener('mousedown', (e) => {
    // ✅ CORREÇÃO: Ignora cliques na barra de busca (que está fora do header)
    if (e.target.closest('button') || e.target.classList.contains('resizer') || e.target.closest('.header-main-actions')) return;

    isDragging = true;
    offsetX = e.clientX - chatModal.offsetLeft;
    offsetY = e.clientY - chatModal.offsetTop;

    chatModal.style.transition = 'none'; 
    
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp, { once: true });
  });

  function onMouseMove(e) {
    if (!isDragging) return;
    e.preventDefault(); 

    let newX = e.clientX - offsetX;
    let newY = e.clientY - offsetY;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const modalWidth = chatModal.offsetWidth;
    const modalHeight = chatModal.offsetHeight;

    newX = Math.max(0, Math.min(newX, viewportWidth - modalWidth));
    newY = Math.max(0, Math.min(newY, viewportHeight - modalHeight));

    chatModal.style.left = `${newX}px`;
    chatModal.style.top = `${newY}px`;
  }

  function onMouseUp() {
    isDragging = false;
    document.removeEventListener('mousemove', onMouseMove);
    chatModal.style.transition = ''; 
  }

  // --- 2. LÓGICA DE RESIZE (REDIMENSIONAR) ---
  const resizers = chatModal.querySelectorAll('.resizer');
  const minWidth = 400; // Definido no CSS
  const minHeight = 300; // Definido no CSS

  resizers.forEach(resizer => {
    resizer.addEventListener('mousedown', (e) => {
      e.preventDefault();
      isResizing = true;
      currentResizer = e.target;
      startX = e.clientX;
      startY = e.clientY;
      startWidth = chatModal.offsetWidth;
      startHeight = chatModal.offsetHeight;
      
      const modalRect = chatModal.getBoundingClientRect();
      // Armazena a posição inicial do modal para cálculos de resize (top/left)
      offsetX = modalRect.left;
      offsetY = modalRect.top;

      document.addEventListener('mousemove', onResizeMove);
      document.addEventListener('mouseup', onResizeUp, { once: true });
    });
  });

  function onResizeMove(e) {
    if (!isResizing) return;
    
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (currentResizer.classList.contains('right') || currentResizer.classList.contains('top-right') || currentResizer.classList.contains('bottom-right')) {
      const newWidth = startWidth + dx;
      if (newWidth >= minWidth) {
        chatModal.style.width = `${newWidth}px`;
      }
    }

    if (currentResizer.classList.contains('bottom') || currentResizer.classList.contains('bottom-left') || currentResizer.classList.contains('bottom-right')) {
      const newHeight = startHeight + dy;
      if (newHeight >= minHeight) {
        chatModal.style.height = `${newHeight}px`;
      }
    }

    if (currentResizer.classList.contains('left') || currentResizer.classList.contains('top-left') || currentResizer.classList.contains('bottom-left')) {
      const newWidth = startWidth - dx;
      if (newWidth >= minWidth) {
        chatModal.style.width = `${newWidth}px`;
        chatModal.style.left = `${offsetX + dx}px`;
      }
    }

    if (currentResizer.classList.contains('top') || currentResizer.classList.contains('top-left') || currentResizer.classList.contains('top-right')) {
      const newHeight = startHeight - dy;
      if (newHeight >= minHeight) {
        chatModal.style.height = `${newHeight}px`;
        chatModal.style.top = `${offsetY + dy}px`;
      }
    }
  }

  function onResizeUp() {
    isResizing = false;
    currentResizer = null;
    document.removeEventListener('mousemove', onResizeMove);
  }
  
  console.log("✅ Chat arrastável e redimensionável inicializado.");
}

// Exporta a nova função para o app.js
window.initDraggableChat = initDraggableChat;

// ✅ CORREÇÃO P4: Chama a função setupChatInputFixed (ela estava faltando no seu arquivo anterior)
// Esta chamada será feita pelo app.js, mas a definição da função está aqui.
window.setupChatInputFixed = setupChatInputFixed;


// ========================================================
// === ✅ INÍCIO: NOVAS FUNÇÕES DE BUSCA NO CHAT (v7.10) ===
// ========================================================

/**
 * Mostra ou esconde a barra de busca no chat principal.
 * @param {boolean} state - True para mostrar, false para esconder.
 */
window.toggleMainChatSearch = function(state) {
  const chatModal = document.getElementById('aiChatSidebar');
  const searchContainer = document.querySelector('.ai-chat-search-container');
  const searchInput = document.getElementById('aiMainSearchInput');
  if (!chatModal || !searchContainer) return;

  if (state) {
    chatModal.classList.add('search-active');
    if (searchInput) searchInput.focus();
    clearMainChatSearch(); 
  } else {
    chatModal.classList.remove('search-active');
    if (searchInput) searchInput.value = '';
    clearMainChatSearch();
  }
}

/**
 * Executa a busca no conteúdo do chat.
 */
window.performMainChatSearch = function() {
  const searchInput = document.getElementById('aiMainSearchInput');
  const searchTerm = searchInput ? searchInput.value.trim() : '';

  clearMainChatSearch(); // Limpa destaques anteriores

  if (searchTerm.length < 2) {
    showToast("Digite pelo menos 2 caracteres para buscar.", "info");
    return;
  }

  const messageNodes = document.querySelectorAll('#aiChatMessages .message-content-text');
  let foundCount = 0;

  messageNodes.forEach(node => {
    foundCount += highlightTextInNode(node, searchTerm);
  });

  if (foundCount > 0) {
    showToast(`🔎 ${foundCount} resultado(s) encontrado(s).`, "success");
    // Rola para o primeiro resultado
    const firstHighlight = document.querySelector('.search-highlight');
    if (firstHighlight) {
      firstHighlight.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  } else {
    showToast(`😕 Nenhum resultado para "${searchTerm}".`, "info");
  }
}

/**
 * Limpa todos os destaques de busca.
 */
window.clearMainChatSearch = function() {
  const messageNodes = document.querySelectorAll('#aiChatMessages .message-content-text');
  messageNodes.forEach(node => {
    // Reverte o highlight
    // Verifica se o nó tem um 'innerHTML' (evita erro em nós inesperados)
    if (node.innerHTML) {
      node.innerHTML = node.innerHTML.replace(
        /<span class="search-highlight">(.*?)<\/span>/gi,
        '$1'
      );
    }
  });
}

/**
 * Helper para escapar strings para RegExp.
 */
function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Helper recursivo para destacar texto em nós DOM, ignorando tags.
 * @returns {number} - Contagem de ocorrências encontradas.
 */
function highlightTextInNode(node, searchTerm) {
  if (!node || !searchTerm) return 0;
  
  let count = 0;
  const searchTermRegex = new RegExp(escapeRegExp(searchTerm), 'gi');
  
  // Itera sobre os nós filhos
  const childNodes = Array.from(node.childNodes);
  childNodes.forEach(child => {
    if (child.nodeType === Node.TEXT_NODE) {
      // É um nó de texto, podemos buscar
      const text = child.textContent;
      const matches = text.match(searchTermRegex);
      
      if (matches) {
        count += matches.length;
        const newNode = document.createElement('span');
        // Usa replace com regex para manter o case (ex: "Rias" e "rias" são destacados)
        newNode.innerHTML = text.replace(
          searchTermRegex,
          (match) => `<span class="search-highlight">${match}</span>`
        );
        node.replaceChild(newNode, child);
      }
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      // É um elemento (ex: <strong>, <a>, <code>)
      // Não busca dentro de <code> ou <a>
      if (child.tagName.toLowerCase() !== 'code' && child.tagName.toLowerCase() !== 'a' && !child.classList.contains('search-highlight')) {
        count += highlightTextInNode(child, searchTerm); // Busca recursiva
      }
    }
    // Ignora outros tipos de nós (comentários, etc.)
  });
  
  return count;
}
// ========================================================
// === ✅ FIM: NOVAS FUNÇÕES DE BUSCA NO CHAT ===
// ========================================================

// ========================================================
// === ✅ INÍCIO: FUNÇÃO GUIA DE FOCO (FEATURE #12) ===
// ========================================================

/**
 * Obtém uma análise de "Guia de Foco" da Rias.
 * Esta função chama o proxy diretamente, sem afetar o histórico de chat principal.
 * @param {object} dataSummary - O objeto com os dados da semana.
 * @returns {Promise<string>} - O parágrafo de análise da Rias.
 */
window.getRiasAnalysis = async function(dataSummary) {
  console.log("🧠 Solicitando Guia de Foco da Rias...", dataSummary);
  
  // 1. Montar o prompt
  const prompt = `
      Você é Rias Gremory. Analise estes metadados de estudo do seu aluno da última semana e forneça um parágrafo curto (2-3 frases) de "insight acionável".
      Seja encorajadora, mas direta. Foque em UMA sugestão principal. NÃO use formatação markdown (negrito, listas), apenas texto corrido.
      
      Dados da Semana:
      - Horas Totais: ${dataSummary.totalHoursLastWeek}h
      - Labs Completos: ${dataSummary.labsCompletedLastWeek}
      - Erros Registrados: ${dataSummary.errorsLoggedLastWeek} (Tópicos: ${dataSummary.mostCommonErrorTopics.join(', ') || 'N/A'})
      - Pomodoros Completos: ${dataSummary.pomodorosLastWeek}
      - Streak Atual: ${dataSummary.currentStreak} dias
      
      Responda em português, em um parágrafo único.
      Exemplo de resposta: Você completou ${dataSummary.pomodorosLastWeek} pomodoros, ótimo foco! Notei que ${dataSummary.errorsLoggedLastWeek} erros foram sobre Web. Sugiro focar em labs de Web Security esta semana para solidificar esse ponto.
    `;

  // 2. Coletar dados do usuário para o system prompt do backend
  const userDataForPrompt = {
      name: (appData.user && appData.user.name) || "Hacker",
      level: (appData.user && appData.user.level) || 1,
      xp: (appData.user && appData.user.totalXP) || 0,
      streak: (appData.user && appData.user.streak) || 0,
      hours: (appData.progress && appData.progress.totalHours) || 0,
      personality: (appData.user && appData.user.personality_notes) || "Nenhuma"
  };

  // 3. Montar um histórico de "contents" simples, de uma só vez
  const requestContents = [
    {
      role: "user",
      parts: [{ text: prompt }]
    }
  ];

  // 4. Montar o corpo da requisição
  const requestBody = {
    model: API_MODEL, 
    contents: requestContents, // Histórico de 1 mensagem
    userData: userDataForPrompt,
    // NÃO envia 'tools', pois queremos apenas uma resposta de texto.
  };

  try {
    const response = await fetch(CHAT_PROXY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    // ==========================================================
    // === ✅ INÍCIO DA CORREÇÃO (V8.5 - Bloco 3) ================
    // ==========================================================
    if (!response.ok) {
      let errorDetails = 'Erro desconhecido do proxy (getRiasAnalysis)';
      const errorText = await response.text(); // Lê o texto do erro UMA VEZ
      
      try {
        const errorData = JSON.parse(errorText);
        errorDetails = errorData.error?.message || JSON.stringify(errorData);
      } catch (e) {
        errorDetails = errorText;
      }
      throw new Error(`Erro da API (Proxy): ${response.status} - ${errorDetails}`);
    }
    // ==========================================================
    // === ✅ FIM DA CORREÇÃO ===================================
    // ==========================================================

    const data = await response.json();
    const modelContent = data.candidates?.[0]?.content;

    if (modelContent && modelContent.parts && modelContent.parts[0].text) {
      const analysisText = modelContent.parts[0].text;
      console.log("🧠 Análise recebida:", analysisText);
      return analysisText;
    } else {
      throw new Error("Resposta da IA inválida ou vazia.");
    }
  } catch (error) {
    console.error("❌ Erro ao buscar análise da Rias:", error);
    return "Não foi possível gerar a análise no momento. Verifique o console.";
  }
}

// ========================================================
// === ✅ FIM: FUNÇÃO GUIA DE FOCO ===
// ========================================================