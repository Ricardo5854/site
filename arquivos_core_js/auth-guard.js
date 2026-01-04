// ================================
// MÓDULO DE AUTENTICAÇÃO (auth-guard.js) - v20.1 (Compatível com v6)
// Usa a função initSupabase() do supabase-config.js
// CORREÇÃO (v8.8): Atualizado para usar window.supabaseClient (evita conflito de namespace)
// ================================

if (typeof initSupabase !== 'function') {
  alert("ERRO CRÍTICO: initSupabase() não foi encontrada. Verifique a ordem dos scripts no index.html.");
}

console.log("auth-guard.js (v20.1) carregado.");

// Guard para garantir que a lógica de auth rode apenas uma vez
let hasAuthCheckRun = false;

/**
 * Função helper para permitir o acesso
 */
function allowAccess(session) {
  // Guarda o ID do utilizador e o e-mail para o app.js usar
  sessionStorage.setItem('rias_user_id', session.user.id);
  sessionStorage.setItem('rias_user_email', session.user.email);

  // Mostra o wrapper do app, que estava escondido
  const appWrapper = document.getElementById('app-wrapper');
  if (appWrapper) {
    appWrapper.style.display = 'block';
  }

  // INICIA O APLICATIVO AQUI
  if (typeof initializeApp === 'function') {
    initializeApp(); 
  } else {
    console.error("Erro crítico: initializeApp() não foi definida. Verifique a ordem de scripts no index.html.");
    alert("Erro crítico: Falha ao carregar o aplicativo.");
  }
}

/**
 * Função de Verificação Atualizada
 */
function checkAuth() {
  // ALTERADO: Verifica window.supabaseClient em vez de supabase
  if (!window.supabaseClient) {
    console.error("Auth Guard: Cliente Supabase (supabaseClient) é nulo. A autenticação não pode continuar.");
    // Se o cliente é nulo, tenta reinicializar ou redireciona
    window.location.href = 'login.html';
    return;
  }

  // ALTERADO: Usa window.supabaseClient
  window.supabaseClient.auth.onAuthStateChange((event, session) => {
    console.log("Auth Guard: Estado mudou.", "Evento:", event, "Sessão:", !!session);

    if (hasAuthCheckRun && (event === 'INITIAL_SESSION' || event === 'SESSION_RESTORED')) {
        console.log("Auth Guard: Verificação de sessão já realizada, ignorando evento duplicado.");
        return;
    }

    if (event === 'INITIAL_SESSION' && session) {
      console.log("Auth Guard: Sessão inicial válida. Acesso permitido.");
      hasAuthCheckRun = true; 
      allowAccess(session);
    } 
    else if (event === 'SIGNED_IN') {
      console.log("Auth Guard: Login detetado (SIGNED_IN). Acesso permitido.");
      hasAuthCheckRun = true; 
      allowAccess(session);
    } 
    else if (event === 'SIGNED_OUT') {
      console.warn("Auth Guard: Logout detetado. Redirecionando para login.html");
      sessionStorage.clear();
      window.location.href = 'login.html';
    }
    else if (event === 'SESSION_RESTORED' && session) {
       console.log("Auth Guard: Sessão restaurada. Acesso permitido.");
       hasAuthCheckRun = true; 
       allowAccess(session);
    }
    else if (!session) {
      if (hasAuthCheckRun) {
        console.warn("Auth Guard: Sessão tornou-se nula após login. Redirecionando.");
        sessionStorage.clear();
        window.location.href = 'login.html';
        return;
      }
      
      console.warn("Auth Guard: Nenhuma sessão inicial. Tentando verificação final...");
      
      // Verificação dupla final
      setTimeout(() => {
          if (hasAuthCheckRun) return;

          // ALTERADO: Usa window.supabaseClient
          window.supabaseClient.auth.getSession().then(({ data: { session: finalSession } }) => {
              if (!finalSession) {
                  console.error("Auth Guard: Verificação final falhou. Acesso negado.");
                  sessionStorage.clear();
                  window.location.href = 'login.html';
              } else {
                  console.log("Auth Guard: Sessão encontrada na verificação final.");
                  hasAuthCheckRun = true; 
                  allowAccess(finalSession);
              }
          });
      }, 300); 
    }
  });
}

// --- PONTO DE ENTRADA ---
window.onload = async function() {
  console.log("auth-guard.js (v20.1): window.onload disparado.");
  
  if (typeof initSupabase === 'function') {
      // Mock do appData se necessário
      if (typeof appData === 'undefined') {
          window.appData = { 
              settings: { 
                  useSupabase: (localStorage.getItem("useSupabase") === "true") 
              } 
          };
      }
      
      await initSupabase(); 
      
      // Agora chamamos checkAuth que usa a variável correta
      checkAuth(); 
    } else {
      console.error("initSupabase não encontrada! (supabase-config.js falhou?)");
      alert("Erro crítico: Função initSupabase() não encontrada.");
    }
};