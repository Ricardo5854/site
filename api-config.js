// ================================
// API CONFIGURATION - CENTRALIZED
// Versão 1.1 - CORRIGIDO
// ================================

/**
 * Configuração centralizada das URLs das APIs da Vercel
 * 
 * IMPORTANTE:
 * 1. Defina a variável API_BASE_URL com a URL do seu projeto Vercel
 * 2. Esta URL NÃO muda entre deploys (é a URL do projeto, não do deployment)
 * 3. Exemplo: https://seu-projeto.vercel.app
 * 4. Se estiver em desenvolvimento local, use: http://localhost:3000
 */

const API_CONFIG = {
  // ⚙️ CONFIGURAÇÃO PRINCIPAL - ALTERE AQUI
  baseURL: 'https://ciber-ebon.vercel.app/', // ✅ SEM BARRA NO FINAL
  
  // 🔧 Modo de desenvolvimento (detecta automaticamente se está local)
  isDevelopment: window.location.hostname === 'localhost' || 
                 window.location.hostname === '127.0.0.1',
  
  // 📍 Endpoints disponíveis
  endpoints: {
    chat: '/api/chat-proxy',
    elevenlabs: '/api/elevenlabs-proxy',
    // Adicione outros endpoints aqui conforme necessário
  },
  
  // ⏱️ Configurações de timeout e retry
  timeout: 30000, // 30 segundos
  retries: 3,
  retryDelay: 1000, // 1 segundo
};

/**
 * Retorna a URL completa de um endpoint
 * @param {string} endpoint - Nome do endpoint (ex: 'chat', 'elevenlabs')
 * @returns {string} URL completa
 */
function getAPIUrl(endpoint) {
  // Se estiver em desenvolvimento E tiver uma variável de ambiente local
  if (API_CONFIG.isDevelopment && localStorage.getItem('local_api_url')) {
    const localUrl = localStorage.getItem('local_api_url');
    // Remove trailing slash se existir
    const cleanLocalUrl = localUrl.endsWith('/') ? localUrl.slice(0, -1) : localUrl;
    return cleanLocalUrl + API_CONFIG.endpoints[endpoint];
  }
  
  // Se a baseURL ainda não foi configurada
  if (API_CONFIG.baseURL.includes('SEU-PROJETO')) {
    console.error('⚠️ ERRO: Configure a API_CONFIG.baseURL em api-config.js!');
    throw new Error('API não configurada. Configure a baseURL em api-config.js');
  }
  
  // ✅ CORREÇÃO: Remove trailing slash da baseURL se existir
  const cleanBaseURL = API_CONFIG.baseURL.endsWith('/') 
    ? API_CONFIG.baseURL.slice(0, -1) 
    : API_CONFIG.baseURL;
  
  return cleanBaseURL + API_CONFIG.endpoints[endpoint];
}

/**
 * Faz uma requisição com retry automático e tratamento de erros
 * @param {string} url - URL completa
 * @param {object} options - Opções do fetch
 * @returns {Promise<object>} Resposta JSON
 */
async function fetchWithRetry(url, options = {}) {
  const maxRetries = API_CONFIG.retries;
  let lastError;
  
  // Adiciona timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.timeout);
  
  options.signal = controller.signal;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      console.log(`🌐 Tentativa ${attempt + 1}/${maxRetries} para ${url}`);
      
      const response = await fetch(url, options);
      clearTimeout(timeoutId);
      
      // Se a resposta não for OK, lança erro com detalhes
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      // Tenta parsear como JSON
      try {
        return await response.json();
      } catch (parseError) {
        // Se não for JSON válido, retorna o texto
        const text = await response.text();
        console.warn('⚠️ Resposta não é JSON válido:', text);
        return { success: false, error: 'Resposta inválida', raw: text };
      }
      
    } catch (error) {
      lastError = error;
      console.error(`❌ Tentativa ${attempt + 1} falhou:`, error.message);
      
      // Se for o último retry ou erro de rede fatal, não tenta novamente
      if (attempt === maxRetries - 1 || error.name === 'AbortError') {
        break;
      }
      
      // Aguarda antes de tentar novamente (exponential backoff)
      await new Promise(resolve => 
        setTimeout(resolve, API_CONFIG.retryDelay * Math.pow(2, attempt))
      );
    }
  }
  
  clearTimeout(timeoutId);
  throw lastError || new Error('Todas as tentativas falharam');
}

/**
 * Helper para fazer POST requests com retry
 */
async function apiPost(endpoint, data) {
  const url = getAPIUrl(endpoint);
  
  return fetchWithRetry(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data)
  });
}

/**
 * Helper para fazer GET requests com retry
 */
async function apiGet(endpoint, params = {}) {
  const url = getAPIUrl(endpoint);
  const urlWithParams = new URL(url);
  
  Object.keys(params).forEach(key => 
    urlWithParams.searchParams.append(key, params[key])
  );
  
  return fetchWithRetry(urlWithParams.toString());
}

/**
 * Valida se a configuração da API está correta
 */
function validateAPIConfig() {
  const errors = [];
  
  if (!API_CONFIG.baseURL) {
    errors.push('baseURL não configurada');
  }
  
  if (API_CONFIG.baseURL.includes('SEU-PROJETO')) {
    errors.push('baseURL ainda usa valor padrão');
  }
  
  if (API_CONFIG.baseURL.endsWith('/')) {
    console.warn('⚠️ baseURL termina com /, será removida automaticamente');
  }
  
  if (errors.length > 0) {
    console.error('❌ Erros na configuração da API:', errors);
    return false;
  }
  
  console.log('✅ Configuração da API validada com sucesso!');
  console.log('📍 Base URL:', API_CONFIG.baseURL);
  return true;
}

// 🔧 Expor funções globalmente
window.API_CONFIG = API_CONFIG;
window.getAPIUrl = getAPIUrl;
window.fetchWithRetry = fetchWithRetry;
window.apiPost = apiPost;
window.apiGet = apiGet;
window.validateAPIConfig = validateAPIConfig;

// ✅ Validar configuração ao carregar
validateAPIConfig();

console.log("✅ API Config carregado.");