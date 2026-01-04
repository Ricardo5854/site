// ================================
// MÓDULO DE AUTENTICAÇÃO (auth.js) - v20.1
// Usa a função initSupabase() do supabase-config.js
// Correção: Usa supabaseClient em vez de supabase
// ================================

console.log("auth.js (v20.1) carregado.");

/**
 * Função principal: Lida com o envio do formulário de login.
 */
async function handleLogin(event) {
  event.preventDefault();

  // Checa a NOVA instância do cliente
  if (!window.supabaseClient) { 
    console.error("Instância SupabaseClient é nula no handleLogin.");
    // Tenta reinicializar se falhar
    if (typeof initSupabase === 'function') await initSupabase();
    
    if (!window.supabaseClient) {
        alert("Erro: Sistema de banco de dados não inicializado. Recarregue a página.");
        return;
    }
  }

  const emailInput = document.getElementById("loginEmail");
  const passwordInput = document.getElementById("loginPassword");
  const errorDiv = document.getElementById("errorMessage");
  const loginButton = document.getElementById("loginButton");

  loginButton.disabled = true;
  loginButton.textContent = "Entrando...";
  errorDiv.style.display = 'none';

  const email = emailInput.value;
  const password = passwordInput.value;

  try {
    // Usa a NOVA instância do cliente
    const { data, error } = await window.supabaseClient.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (error) throw error;

    console.log("Login bem-sucedido!", data.session);
    
    // Salva sessão localmente se necessário
    sessionStorage.setItem('rias_user_id', data.session.user.id);
    sessionStorage.setItem('rias_user_email', data.session.user.email);
    
    window.location.href = "index.html";

  } catch (error) {
    console.error("Erro no login:", error.message);
    
    errorDiv.style.display = 'block'; 
    errorDiv.textContent = `Falha no login: ${error.message}`;

    loginButton.disabled = false;
    loginButton.textContent = "Entrar";
  }
}

/**
 * Função de Verificação: Checa se o usuário JÁ está logado.
 */
async function checkActiveSession() {
  // Checa a NOVA instância do cliente
  if (!window.supabaseClient) {
    console.error("Instância SupabaseClient é nula no checkActiveSession.");
    document.body.style.opacity = 1; 
    return;
  }
  
  try {
    // Usa a NOVA instância do cliente
    const { data: { session } } = await window.supabaseClient.auth.getSession();

    if (session) {
      console.log("Sessão ativa encontrada. Redirecionando para index.html...");
      sessionStorage.setItem('rias_user_id', session.user.id); // Garante ID
      window.location.href = "index.html";
    } else {
      console.log("Nenhuma sessão ativa. Exibindo página de login.");
      document.body.style.opacity = 1; 
    }
  } catch (error) {
     console.error("Erro ao checar sessão:", error.message);
     document.body.style.opacity = 1; 
  }
}

// --- PONTO DE ENTRADA ---
window.onload = async function() {
  console.log("auth.js (v20.1): window.onload disparado.");
  
  document.body.style.opacity = 0; // Esconde para evitar piscar
  
  if (typeof initSupabase === 'function') {
      // Espera a função do v6 carregar o CDN e criar o cliente
      await initSupabase(); 
      
      // Agora 'supabaseClient' (global) deve existir
      checkActiveSession(); 
    } else {
      console.error("initSupabase não encontrada! (supabase-config.js não carregou?)");
      document.body.style.opacity = 1;
      alert("Erro crítico: Função initSupabase() não encontrada.");
    }
};