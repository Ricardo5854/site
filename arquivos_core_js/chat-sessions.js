// ================================
// CHAT SESSIONS MANAGER - Sistema de Múltiplos Chats com a Rias
// V7.10 - CORREÇÃO DE RENOMEAR INLINE (MATA O ALERT())
// ================================
//
// ✅ V7.10 - REQUISIÇÃO DO USUÁRIO:
//    - Substituído o 'prompt()' por um formulário inline.
//    - Adicionadas funções: startRenameSession, cancelRenameSession, submitRenameSession.
//    - 'renderChatSessions' agora inclui o HTML do formulário inline.
//
// ✅ V7.5 - REQUISIÇÃO DO USUÁRIO:
//    - Botão de busca funcional.
// ================================

let currentSessionId = null;
let chatSessions = []; // Apenas cache local. A fonte da verdade é o Supabase (se online)

/**
 * Inicializa o sistema de sessões de chat
 */
async function initChatSessions() {
  // GARANTE QUE window.chatHistory EXISTA ANTES DE TUDO
  if (typeof window.chatHistory === 'undefined') {
    window.chatHistory = [];
  }
  
  await loadSessionsFromStorage(); // Carrega do Supabase ou localStorage
  
  // Se não houver sessões (nem local, nem nuvem), cria a primeira
  if (chatSessions.length === 0) {
    await createNewChatSession('Chat Principal'); 
  }
  
  // Define a primeira sessão (ordenada) como ativa
  if (!currentSessionId && chatSessions.length > 0) {
    // Ordena por 'updatedAt' para pegar a mais recente
    const sortedSessions = [...chatSessions].sort((a, b) => new Date(b.updated_at || b.updatedAt) - new Date(a.updated_at || a.updatedAt));
    currentSessionId = sortedSessions[0].id;
  }
  
  renderChatSessions();
  
  // Carrega as mensagens da sessão ativa
  await loadSessionMessages(currentSessionId); 
}

/**
 * Cria uma nova sessão de chat (AGORA ASYNC E SALVA NO SUPABASE)
 */
async function createNewChatSession(title = null) {
  const sessionId = Date.now(); // Usa timestamp como ID (BIGINT)
  const sessionTitle = title || `Chat ${chatSessions.length + 1}`;
  
  const newSession = {
    id: sessionId,
    title: sessionTitle,
    created_at: new Date().toISOString(), // DB usa snake_case
    updated_at: new Date().toISOString(), // DB usa snake_case
    message_count: 0,
    user_id: '' // Será preenchido
  };
  
  let sessionDataForCache = newSession; // Por padrão, usa o objeto local

  // Salva no Supabase (MODO ONLINE)
  if (appData.settings.useSupabase && window.supabase) {
    try {
      const userId = sessionStorage.getItem('rias_user_id');
      if (!userId) throw new Error("Usuário não logado (UUID não encontrado)");
      
      newSession.user_id = userId;

      const { data, error } = await supabase
        .from('chat_sessions')
        .insert(newSession)
        .select()
        .single();
      
      if (error) throw error;
      
      console.log("☁️ Nova sessão salva no Supabase:", data.id);
      // Usa os dados retornados do DB (fonte da verdade)
      sessionDataForCache = {
          id: data.id,
          user_id: data.user_id,
          title: data.title,
          created_at: data.created_at,
          updated_at: data.updated_at,
          message_count: data.message_count
      };

    } catch (error) {
      console.error("❌ Falha ao salvar nova sessão no Supabase:", error);
      // Fallback: Salva localmente se a nuvem falhar
    }
  }
  
  // Adiciona ao array local (seja do DB ou o objeto fallback)
  chatSessions.push(sessionDataForCache);
  saveSessionsToStorage(); // Salva o array atualizado no localStorage
  renderChatSessions();
  
  // Muda para a nova sessão
  await switchChatSession(sessionId);
  
  if (typeof showToast === 'function') {
    showToast(`✨ Nova conversa "${sessionTitle}" criada!`, 'success');
  }
  
  return sessionId;
}


/**
 * Muda para uma sessão de chat específica (AGORA ASYNC)
 */
async function switchChatSession(sessionId) {
  // 1. Salva o histórico da sessão ATUAL (window.chatHistory) ANTES de mudar
  if (currentSessionId && typeof window.chatHistory !== 'undefined') {
    await saveSessionMessages(currentSessionId, window.chatHistory);
  }
  
  // 2. Define o novo ID
  currentSessionId = sessionId;
  
  // 3. Atualiza o visual dos botões
  document.querySelectorAll('.chat-session-btn').forEach(btn => {
    btn.classList.remove('active');
    // Compara como números ou strings, pois ID pode ser bigint
    if (btn.dataset.sessionId == sessionId) {
      btn.classList.add('active');
    }
  });
  
  // 4. Carrega as mensagens da NOVA sessão (isto atualiza window.chatHistory)
  await loadSessionMessages(sessionId);
  
  // 5. Fecha o painel de sessões
  toggleSessionsSidebar(false);
}

// ==========================================================
// === ✅ INÍCIO: NOVAS FUNÇÕES DE RENOMEAR INLINE (v7.10) ===
// ==========================================================

/**
 * Ativa o modo de renomeação para um chat específico.
 */
function startRenameSession(sessionId) {
  // Primeiro, cancela qualquer outra renomeação ativa
  cancelRenameSession(); 
  
  const sessionBtn = document.querySelector(`.chat-session-btn[data-session-id="${sessionId}"]`);
  if (!sessionBtn) return;
  
  sessionBtn.classList.add('renaming');
  
  const input = sessionBtn.querySelector(`#rename-input-${sessionId}`);
  if (input) {
    input.focus();
    input.select();
  }
}

/**
 * Cancela o modo de renomeação de todos os chats.
 */
function cancelRenameSession() {
  document.querySelectorAll('.chat-session-btn.renaming').forEach(btn => {
    btn.classList.remove('renaming');
  });
}

/**
 * Salva o novo nome da sessão a partir do formulário inline.
 */
async function submitRenameSession(sessionId) {
  const session = chatSessions.find(s => s.id == sessionId);
  const input = document.getElementById(`rename-input-${sessionId}`);
  if (!session || !input) return;

  const newTitle = input.value.trim();
  
  if (newTitle && newTitle !== session.title) {
    session.title = newTitle;
    session.updated_at = new Date().toISOString();
    
    // Salva no Supabase (MODO ONLINE)
    if (appData.settings.useSupabase && window.supabase) {
      try {
        const { error } = await supabase
          .from('chat_sessions')
          .update({ title: session.title, updated_at: session.updated_at })
          .eq('id', sessionId);
          
        if (error) throw error;
        console.log(`☁️ Sessão ${sessionId} renomeada no Supabase.`);
        
      } catch (error) {
        console.error("❌ Falha ao renomear sessão no Supabase:", error);
      }
    }
    
    saveSessionsToStorage(); // Salva cache local
  }

  // Remove a classe .renaming e renderiza novamente (para atualizar)
  cancelRenameSession();
  renderChatSessions();
}
// ==========================================================
// === ✅ FIM: NOVAS FUNÇÕES DE RENOMEAR INLINE ===
// ==========================================================


/**
 * Deleta uma sessão de chat (AGORA ASYNC E SALVA NO SUPABASE)
 */
async function deleteChatSession(sessionId) {
  // Converte para número/string para garantir a comparação
  const sessionIdNum = parseInt(sessionId);
  const session = chatSessions.find(s => s.id == sessionIdNum);
  if (!session) return;
  
  // Não permite deletar se for a última sessão
  if (chatSessions.length === 1) {
    if (typeof showToast === 'function') {
      showToast('⚠️ Não é possível deletar a última conversa!', 'warning');
    }
    return;
  }
  
  if (confirm(`Tem certeza que deseja deletar "${session.title}"?\n\nEsta ação não pode ser desfeita.`)) {
    
    // Remove a sessão do array local
    chatSessions = chatSessions.filter(s => s.id != sessionIdNum);
    
    // Deleta as mensagens da sessão (localStorage e Supabase)
    await deleteSessionMessages(sessionIdNum);
    
    // Deleta a sessão mestre (MODO ONLINE)
    if (appData.settings.useSupabase && window.supabase) {
      try {
        const { error } = await supabase
          .from('chat_sessions')
          .delete()
          .eq('id', sessionIdNum); // Usa o ID armazenado
          
        if (error) throw error;
        console.log(`☁️ Sessão ${sessionIdNum} deletada do Supabase.`);
        
      } catch (error) {
        console.error("❌ Falha ao deletar sessão no Supabase:", error);
        // Se falhar, readiciona ao cache local para evitar dessincronia
        chatSessions.push(session); 
      }
    }
    
    // Se for a sessão atual, muda para outra
    if (sessionIdNum == currentSessionId) {
      // Ordena por 'updatedAt' para pegar a mais recente
      const sortedSessions = [...chatSessions].sort((a, b) => new Date(b.updated_at || b.updatedAt) - new Date(a.updated_at || a.updatedAt));
      // Se ainda houver sessões, muda para a mais recente
      if(sortedSessions.length > 0) {
        await switchChatSession(sortedSessions[0].id);
      } else {
        // Se não houver mais sessões (improvável), cria uma nova
        await createNewChatSession('Chat Principal');
      }
    }
    
    saveSessionsToStorage();
    renderChatSessions();
    
    if (typeof showToast === 'function') {
      showToast(`🗑️ Conversa "${session.title}" deletada!`, 'info');
    }
  }
}


/**
 * Renderiza a lista de sessões na sidebar
 * (MODIFICADO PARA UI DE PAINEL LATERAL + BUSCA + RENOMEAR INLINE)
 */
function renderChatSessions() {
  let container = document.getElementById('chatSessionsContainer');
  
  // Se não existir o container principal, cria e injeta na sidebar
  if (!container) {
    const sidebar = document.getElementById('aiChatSidebar');
    if (!sidebar) {
        console.error("CRITICAL: aiChatSidebar not found.");
        return;
    }
    
    container = document.createElement('div');
    container.id = 'chatSessionsContainer';
    container.className = 'chat-sessions-container'; // O CSS vai torná-lo 'position: absolute'

    // Injeta como PRIMEIRO filho do sidebar
    sidebar.prepend(container);
  }

  const searchTerm = document.getElementById('chatSessionSearch')?.value.toLowerCase() || '';
  
  // ✅ ATUALIZADO (v7.10): Botão de busca chama 'toggleSessionSearch'
  const headerHtml = `
    <div class="chat-sessions-header">
      <h4><i class="fas fa-comments"></i> Conversas</h4>
      <div class="header-actions">
        <button class="btn-icon" onclick="window.toggleSessionSearch()" title="Buscar conversa">
            <i class="fas fa-search"></i>
        </button>
        <button class="btn-icon" onclick="createNewChatSession()" title="Nova conversa">
            <i class="fas fa-plus"></i>
        </button>
        <button class="btn-icon" onclick="window.toggleSessionsSidebar(false)" title="Fechar">
            <i class="fas fa-times"></i>
        </button>
      </div>

      <div class="chat-search-wrapper">
        <i class="fas fa-search"></i>
        <input
          type="search"
          class="chat-session-search"
          id="chatSessionSearch"
          placeholder="Buscar conversa..."
          oninput="renderChatSessions()"
          value="${searchTerm.replace(/"/g, '&quot;')}" 
        >
      </div>
    </div>
  `;

  if (chatSessions.length === 0) {
    container.innerHTML = headerHtml + '<p class="text-muted text-center" style="padding: 1rem;">Nenhuma conversa</p>';
    return;
  }
  
  // Ordena por última atualização (mais recente primeiro)
  const sortedSessions = [...chatSessions].sort((a, b) => 
    new Date(b.updated_at || b.updatedAt) - new Date(a.updated_at || a.updatedAt)
  );

  const filteredSessions = sortedSessions.filter(session => 
    session.title.toLowerCase().includes(searchTerm)
  );
  
  if (filteredSessions.length === 0 && searchTerm) {
      container.innerHTML = headerHtml + `<p class="text-muted text-center" style="padding: 1rem;">Nenhum resultado para "${searchTerm}"</p>`;
      return;
  }
  
  // ✅ ATUALIZADO (v7.10): Adiciona o HTML do formulário de renomear
  container.innerHTML = headerHtml + `
    <div class="chat-sessions-list">
      ${filteredSessions.map(session => `
        <div class="chat-session-btn ${session.id == currentSessionId ? 'active' : ''}" 
             data-session-id="${session.id}">
          
          <div class="session-info" onclick="switchChatSession(${session.id})">
            <div class="session-title">${session.title}</div>
            <div class="session-meta">${session.message_count || session.messageCount || 0} mensagens</div>
          </div>
          <div class="session-actions">
            <button class="btn-icon btn-sm" onclick="event.stopPropagation(); startRenameSession(${session.id})" title="Renomear">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn-icon" onclick="event.stopPropagation(); deleteChatSession(${session.id})" title="Deletar">
              <i class="fas fa-trash-alt"></i>
            </button>
          </div>

          <div class="session-rename-form">
            <input 
              class="session-rename-input" 
              id="rename-input-${session.id}" 
              type="text" 
              value="${session.title.replace(/"/g, '&quot;')}"
              onclick="event.stopPropagation()"
              onkeydown="if(event.key === 'Enter') submitRenameSession(${session.id}); if(event.key === 'Escape') cancelRenameSession();"
            >
            <div class="session-rename-actions">
              <button class="btn btn-secondary btn-sm" onclick="event.stopPropagation(); cancelRenameSession()">
                Cancelar
              </button>
              <button class="btn btn-primary btn-sm" onclick="event.stopPropagation(); submitRenameSession(${session.id})">
                Salvar
              </button>
            </div>
          </div>

        </div>
      `).join('')}
    </div>
  `;
}

/**
 * Salva as mensagens de uma sessão (AGORA ASYNC)
 */
async function saveSessionMessages(sessionId, messages) {
  // Se messages não for um array (ex: undefined), não faz nada.
  // CORREÇÃO: Trata o erro TypeError que você viu.
  if (!Array.isArray(messages)) {
      console.warn(`saveSessionMessages: Tentativa de salvar mensagens inválidas (não é um array) para a sessão ${sessionId}. Abortando.`);
      return;
  }

  const key = `rias_chat_session_${sessionId}`;
  
  try {
    // Modo Online: Salva no Supabase
    if (appData.settings.useSupabase && window.supabase) {
      const userId = sessionStorage.getItem('rias_user_id');
      if (userId) {
        
        // 1. Deleta mensagens antigas desta sessão
        const { error: deleteError } = await supabase.from('chat_history')
          .delete()
          .eq('user_id', userId)
          .eq('session_id', sessionId);
        
        if (deleteError) throw new Error(`Falha ao limpar sessão antiga: ${deleteError.message}`);

        // 2. Insere as novas mensagens (se houver)
        if (messages.length > 0) {
            const messagesToSave = messages.map(msg => ({
              user_id: userId,
              session_id: sessionId,
              role: msg.role,
              // CORREÇÃO: Garante que 'parts' exista antes de mapear
              content: (msg.parts || []).map(p => p.text || '').join('\n')
            }));
            
            const { error: insertError } = await supabase.from('chat_history').insert(messagesToSave);
            if (insertError) throw new Error(`Falha ao salvar novas mensagens: ${insertError.message}`);
        }
      }
    }
    
    // 3. Sempre salva localmente também (cache)
    localStorage.setItem(key, JSON.stringify(messages));
    
    // 4. Atualiza contador de mensagens
    const session = chatSessions.find(s => s.id == sessionId);
    if (session) {
      session.message_count = messages.length;
      session.updated_at = new Date().toISOString();
      await updateCurrentSession(); // Salva a atualização no Supabase/local
    }
    
  } catch (error) {
    console.error(`Erro ao salvar mensagens da sessão ${sessionId}:`, error);
  }
}

/**
 * Carrega as mensagens de uma sessão (AGORA ASYNC)
 */
async function loadSessionMessages(sessionId) {
  // CORREÇÃO: Impede a execução se o ID for nulo
  if (sessionId === undefined || sessionId === null) {
      console.error("loadSessionMessages: sessionId é nulo. Não é possível carregar mensagens.");
      window.chatHistory = []; // Define como vazio para evitar erros
      if (typeof showWelcomeMessage === 'function') {
          showWelcomeMessage();
      }
      return; // Aborta a função
  }
    
  const key = `rias_chat_session_${sessionId}`;
  let messages = [];
  
  try {
    // Modo Online: Tenta carregar do Supabase
    if (appData.settings.useSupabase && window.supabase) {
      const userId = sessionStorage.getItem('rias_user_id');
      if (userId) {
        const { data, error } = await supabase
          .from('chat_history')
          .select('role, content')
          .eq('user_id', userId)
          .eq('session_id', sessionId)
          .order('created_at', { ascending: true });
        
        if (error) throw error;
        
        if (data && data.length > 0) {
          messages = data.map(msg => ({
            role: msg.role,
            parts: [{ text: msg.content }]
          }));
          // Salva no cache local o que veio da nuvem
          localStorage.setItem(key, JSON.stringify(messages));
        } else {
          // Se a nuvem estiver vazia, limpa o cache local também
          localStorage.removeItem(key);
          messages = [];
        }
      }
    }
    
    // ✅ CORREÇÃO CHAT MOBILE (Gemini):
    // Fallback: Carrega do localStorage (SE MODO OFFLINE OU SE A NUVEM ESTIVER VAZIA)
    if (messages.length === 0) {
      console.log(`Buscando sessão ${sessionId} no cache local...`);
      const saved = localStorage.getItem(key);
      if (saved) {
        messages = JSON.parse(saved);
      }
    }
    
  } catch (error) {
    console.error(`Erro ao carregar mensagens da sessão ${sessionId} (Supabase):`, error);
    // Tenta carregar local se a nuvem falhar
    const saved = localStorage.getItem(key);
    if (saved) {
      messages = JSON.parse(saved);
    }
  }
  
  // Atualiza o histórico global
  // CORREÇÃO: Garante que window.chatHistory seja definido
  window.chatHistory = messages || [];
  
  // Renderiza as mensagens
  if (typeof renderConversationHistory === 'function') {
    renderConversationHistory();
  }
  
  // Se, após tudo, o histórico estiver vazio, mostra o Welcome
  if (window.chatHistory.length === 0 && typeof showWelcomeMessage === 'function') { 
      showWelcomeMessage();
  }
  
  return messages;
}

/**
 * Deleta as mensagens de uma sessão (AGORA ASYNC)
 */
async function deleteSessionMessages(sessionId) {
  const key = `rias_chat_session_${sessionId}`;
  
  // Remove do localStorage
  localStorage.removeItem(key);
  
  // Remove do Supabase
  if (appData.settings.useSupabase && window.supabase) {
    try {
        const userId = sessionStorage.getItem('rias_user_id');
        if (userId) {
          await supabase.from('chat_history')
            .delete()
            .eq('user_id', userId)
            .eq('session_id', sessionId);
        }
    } catch(error) {
        console.error("Falha ao deletar mensagens da sessão do Supabase:", error);
    }
  }
}

/**
 * Salva a lista de sessões no localStorage (cache)
 */
function saveSessionsToStorage() {
  try {
    localStorage.setItem('rias_chat_sessions', JSON.stringify(chatSessions));
  } catch (error) {
    console.error('Erro ao salvar cache de sessões:', error);
  }
}

/**
 * Carrega a lista de sessões (Supabase ou cache local) (AGORA ASYNC)
 */
async function loadSessionsFromStorage() {
  try {
    // Modo Online: Tenta carregar do Supabase
    if (appData.settings.useSupabase && window.supabase) {
        const userId = sessionStorage.getItem('rias_user_id');
        if (userId) {
            const { data, error } = await supabase
                .from('chat_sessions')
                .select('*')
                .eq('user_id', userId);
            
            if (error) throw error;
            
            if (data) {
                chatSessions = data;
                saveSessionsToStorage(); // Atualiza o cache local
                console.log(`☁️ ${data.length} sessões carregadas do Supabase.`);
                return;
            }
        }
    }

    // Modo Offline (ou falha no Supabase): Carrega do localStorage
    const saved = localStorage.getItem('rias_chat_sessions');
    if (saved) {
      chatSessions = JSON.parse(saved);
    }
  } catch (error) {
    console.error('Erro ao carregar sessões:', error);
    chatSessions = [];
  }
}


/**
 * Atualiza a sessão (local e nuvem) com contagem de mensagens e data
 */
async function updateCurrentSession() {
  const session = chatSessions.find(s => s.id == currentSessionId);
  if (session && typeof window.chatHistory !== 'undefined') {
    session.updated_at = new Date().toISOString();
    session.message_count = window.chatHistory.length; // CORREÇÃO: Usa .length
    
    // Salva no Supabase (MODO ONLINE)
    if (appData.settings.useSupabase && window.supabase) {
        try {
            const { error } = await supabase
                .from('chat_sessions')
                .update({ 
                    updated_at: session.updated_at, 
                    message_count: session.message_count 
                })
                .eq('id', session.id);
            if (error) throw error;
        } catch(error) {
            console.error("Falha ao atualizar metadados da sessão no Supabase:", error);
        }
    }
    
    // Salva o cache local
    saveSessionsToStorage();
  }
}

/**
 * ✅ NOVO (v7.5): Alterna a visibilidade do input de busca.
 */
window.toggleSessionSearch = function() {
  const container = document.getElementById('chatSessionsContainer');
  const searchInput = document.getElementById('chatSessionSearch');
  if (container) {
    container.classList.toggle('search-active');
    
    if (container.classList.contains('search-active') && searchInput) {
      searchInput.focus();
    }
  }
}

// NOVO: Função para alternar a visibilidade da barra lateral de sessões
window.toggleSessionsSidebar = function(forceState = null) {
    const container = document.getElementById('chatSessionsContainer');
    if (!container) return;

    if (forceState === true) {
        container.classList.add('open');
    } else if (forceState === false) {
        container.classList.remove('open');
        // ✅ CORREÇÃO: Garante que a busca feche ao fechar o painel
        container.classList.remove('search-active'); 
        cancelRenameSession(); // ✅ CORREÇÃO: Cancela renomeação ao fechar
    } else {
        container.classList.toggle('open');
        if (!container.classList.contains('open')) {
            container.classList.remove('search-active');
            cancelRenameSession(); // ✅ CORREÇÃO: Cancela renomeação ao fechar
        }
    }
}

// Exporta as funções globalmente
window.initChatSessions = initChatSessions;
window.createNewChatSession = createNewChatSession;
window.switchChatSession = switchChatSession;
window.deleteChatSession = deleteChatSession;
window.saveSessionMessages = saveSessionMessages;
window.updateCurrentSession = updateCurrentSession;
window.currentSessionId = () => currentSessionId;
window.toggleSessionsSidebar = toggleSessionsSidebar; 
window.toggleSessionSearch = toggleSessionSearch;

// ✅ Exporta as novas funções de renomear
window.startRenameSession = startRenameSession;
window.cancelRenameSession = cancelRenameSession;
window.submitRenameSession = submitRenameSession;


console.log('✅ Sistema de Múltiplos Chats (v7.10 - Renomear Inline) carregado!');