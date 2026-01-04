// ================================
// SUPABASE CONFIGURATION (v9.0 - CORREÇÃO COMPATIBILIDADE GLOBAL)
// Backend Integration Ready!
// Fix: Sobrescreve window.supabase para manter compatibilidade com stats.js e rias-api.js
// ================================

// === CONFIGURATION ===
const SUPABASE_URL = "https://sacqbmcksztnewwuvibc.supabase.co"; // ✅ SEU URL
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNhY3FibWNrc3p0bmV3d3V2aWJjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE3NjAwNjAsImV4cCI6MjA3NzMzNjA2MH0.-YGL4K83Ead8F0VmqPhYoMm0FYQUKSXnvkw3RlKcpgY"; // ✅ SUA CHAVE ANON

// === SUPABASE CLIENT ===
// REMOVIDO 'let supabase' para evitar o erro "Identifier already declared"
let supabaseClient = null;
let isSupabaseInitialized = false; 

/**
 * Carrega a biblioteca Supabase dinamicamente do CDN.
 */
function loadSupabaseLibrary() {
  return new Promise((resolve, reject) => {
    // Verifica se já temos a FÁBRICA (createClient) ou se já sobrescrevemos com o CLIENTE
    if (typeof window.supabase === "object") {
        if (typeof window.supabase.createClient === "function") {
            console.log("Biblioteca Supabase (Fábrica) já carregada.");
            return resolve();
        } else if (window.supabase.auth) {
             console.log("Supabase (Cliente) já inicializado anteriormente.");
             return resolve();
        }
    }
    
    const existingScript = document.getElementById("supabase-js-lib");
    if (existingScript) existingScript.remove();
    
    const script = document.createElement("script");
    script.id = "supabase-js-lib";
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    script.async = true;
    
    script.onload = () => {
      // 3. Verifica após o evento 'onload'
      if (typeof window.supabase === "object" && typeof window.supabase.createClient === "function") {
          console.log("✅ Biblioteca Supabase carregada do CDN e verificada.");
          resolve();
      } else {
          // 4. Fallback com pequeno delay
          console.warn("⚠️ Script Supabase carregou, mas objeto global não está presente. Tentando novamente em 100ms...");
          
          setTimeout(() => {
             if (typeof window.supabase === "object") {
                console.log("✅ Verificação Supabase OK após delay.");
                resolve();
             } else {
                reject(new Error("Supabase JS Library falhou na verificação final de carregamento."));
             }
          }, 100); 
      }
    };
    
    script.onerror = (e) => {
      console.error("❌ Erro ao carregar biblioteca Supabase do CDN:", e);
      reject(new Error("Falha ao carregar Supabase JS Library"));
    };
    
    document.head.appendChild(script);
  });
}

/**
 * Inicializa o cliente Supabase.
 */
async function initSupabase() {
  if (isSupabaseInitialized) {
    console.log("Supabase já inicializado.");
    return;
  }

  console.log("⏳ Inicializando Supabase...");
  try {
    await loadSupabaseLibrary();
    
    // Se window.supabase já for o cliente (tem .auth), não recriamos
    if (window.supabase && window.supabase.auth && typeof window.supabase.createClient === 'undefined') {
        supabaseClient = window.supabase;
        isSupabaseInitialized = true;
        window.supabaseClient = supabaseClient; // Garante referência dupla
        console.log("♻️ Cliente Supabase reutilizado.");
        return;
    }

    // Pega a função createClient da biblioteca original
    const { createClient } = window.supabase; 
    
    // Cria o cliente na nova variável
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    isSupabaseInitialized = true;
    
    // === O TRUQUE DE COMPATIBILIDADE ===
    // 1. Expõe como supabaseClient (para os arquivos novos/corrigidos como auth.js)
    window.supabaseClient = supabaseClient; 
    
    // 2. E TAMBÉM sobrescreve o window.supabase global 
    // Isso faz com que stats.js, rias-api.js e outros arquivos antigos voltem a funcionar!
    window.supabase = supabaseClient; 

    console.log("🚀 Supabase CLIENT inicializado e mapeado globalmente (Compatibilidade OK)!");

  } catch (error) {
    console.error(
      "❌ Erro CRÍTICO ao inicializar Supabase:",
      error.message
    );
    isSupabaseInitialized = false; 
    window.supabaseClient = null; 
    
    if(window.showToast) {
        showToast("Falha ao conectar ao Supabase. Usando armazenamento local.", "error");
    }
  }
}

/**
 * Verifica se o Supabase deve ser usado para operações de DADOS.
 */
function shouldUseSupabase() {
  if (typeof appData !== 'undefined') {
    return appData.settings.useSupabase && isSupabaseInitialized && supabaseClient;
  }
  return isSupabaseInitialized && supabaseClient;
}


// ===================================
// CRUD GENÉRICO (CREATE/UPDATE/DELETE)
// ===================================

function getSupabaseUserId() {
    return sessionStorage.getItem('rias_user_id');
}

/**
 * Salva um item em uma tabela específica (para CREATE e UPDATE).
 */
async function saveItemToSupabase(tableName, item) {
    if (!shouldUseSupabase()) {
        console.warn(`[Supabase] Tabela '${tableName}': Supabase desativado. Operação local.`);
        return item; 
    }
    
    const userId = getSupabaseUserId();
    if (!userId) {
        console.error(`❌ [Supabase] Tabela '${tableName}': UUID do usuário não encontrado no sessionStorage. Falha ao salvar.`);
        throw new Error("Usuário não logado (UUID não encontrado)");
    }

    try {
        let itemToSave = JSON.parse(JSON.stringify(item)); 
        const dataForSupabase = {};
        
        dataForSupabase.user_id = userId;

        for (const key in itemToSave) {
            if (itemToSave.hasOwnProperty(key)) {
                if (key === 'id' && (tableName === 'custom_missions')) {
                   continue;
                }
              
                const snakeCaseKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
                
                if ((key.includes('Date') || key.includes('Review') || key.includes('At')) && typeof itemToSave[key] === 'number') {
                   dataForSupabase[snakeCaseKey] = new Date(itemToSave[key]).toISOString();
                } else {
                   dataForSupabase[snakeCaseKey] = itemToSave[key];
                }
            }
        }

        if (!dataForSupabase.created_at) dataForSupabase.created_at = new Date().toISOString();
        dataForSupabase.updated_at = new Date().toISOString();
        
        const isUpdate = item.id && (appData[tableName] || []).some(dbItem => dbItem.id === item.id);
        
        if (!isUpdate && (tableName === 'custom_missions')) {
            delete dataForSupabase.id; 
        }

        // ALTERADO: usa a variável interna supabaseClient
        const { data, error } = await supabaseClient
            .from(tableName)
            .upsert(dataForSupabase)
            .select()
            .single();
            
        if (error) throw error;

        if (!isUpdate && data && data.id) {
            item.id = data.id; 
            console.log(`[Supabase] Tabela '${tableName}': Item NOVO salvo. ID do DB: ${data.id}.`);
        } else if (isUpdate) {
            console.log(`[Supabase] Tabela '${tableName}': Item ${item.id} ATUALIZADO.`);
        }

        return data;
        
    } catch (error) {
        console.error(`❌ [Supabase] Erro ao salvar item na tabela '${tableName}':`, error);
        if(window.showToast) {
            showToast(`Erro Supabase [${tableName}]: ${error.message}`, "error");
        }
        throw error; 
    }
}


/**
 * Deleta um item de uma tabela específica.
 */
async function deleteItemFromSupabase(tableName, id) {
    if (!shouldUseSupabase() || !id) {
        console.warn(`[Supabase] Tabela '${tableName}': Supabase desativado ou ID inválido. Operação local.`);
        return;
    }
    
    const userId = getSupabaseUserId();
    if (!userId) {
        console.error(`❌ [Supabase] Tabela '${tableName}': UUID do usuário não encontrado. Falha ao deletar.`);
        return;
    }

    try {
        // ALTERADO: usa a variável interna supabaseClient
        const { error } = await supabaseClient
            .from(tableName)
            .delete()
            .eq('id', id)
            .eq('user_id', userId); 

        if (error) throw error;
        console.log(`[Supabase] Tabela '${tableName}': Item ${id} deletado com sucesso.`);
    } catch (error) {
        console.error(`❌ [Supabase] Erro ao deletar item ${id} na tabela '${tableName}':`, error);
        if(window.showToast) {
            showToast(`Erro Supabase [${tableName}]: Falha ao deletar ${id}.`, "error");
        }
    }
}

/**
 * Atualiza campos específicos de um item (para UPDATE parcial).
 */
async function updateItemInSupabase(tableName, id, fieldsToUpdate) {
    if (!shouldUseSupabase() || !id) {
        console.warn(`[Supabase] Tabela '${tableName}': Supabase desativado ou ID inválido. Operação local.`);
        return;
    }
    
    const userId = getSupabaseUserId();
    if (!userId) {
        console.error(`❌ [Supabase] Tabela '${tableName}': UUID do usuário não encontrado. Falha ao atualizar.`);
        return;
    }

    try {
        const dataToUpdate = { ...fieldsToUpdate, updated_at: new Date().toISOString() };
        
        // ALTERADO: usa a variável interna supabaseClient
        const { data, error } = await supabaseClient
            .from(tableName)
            .update(dataToUpdate)
            .eq('id', id)
            .eq('user_id', userId) 
            .select();

        if (error) throw error;
        console.log(`[Supabase] Tabela '${tableName}': Item ${id} atualizado com sucesso.`, fieldsToUpdate);
        return data;
    } catch (error) {
        console.error(`❌ [Supabase] Erro ao atualizar item ${id} na tabela '${tableName}':`, error);
        if(window.showToast) {
            showToast(`Erro Supabase [${tableName}]: Falha ao atualizar ${id}.`, "error");
        }
    }
}

/**
 * Atualiza o registro único de estatísticas do usuário.
 */
async function updateUserStatsInSupabase(userData, progressData) {
    if (!shouldUseSupabase()) return null;
    
    const userId = getSupabaseUserId();
    if (!userId) {
        console.error("❌ Erro ao atualizar stats: UUID do usuário não encontrado.");
        return null;
    }
    
    try {
        const statsUpdate = {
            id: userId, 
            email: sessionStorage.getItem('rias_user_email') || userData.email, 
            streak: userData.streak || 0,
            total_labs: progressData.totalLabs || 0,
            total_hours: progressData.totalHours || 0,
            week_hours: progressData.weekHours || 0,
            python_progress: progressData.pythonProgress || 0,
            career_progress: progressData.careerProgress || 0,
            ejpt_progress: progressData.ejptProgress || 0,
            oscp_progress: progressData.oscpProgress || 0,
            personality_notes: userData.personality_notes || "", 
            updated_at: new Date().toISOString(),
        };
        
        if (userData.totalXP) {
            statsUpdate.total_xp = userData.totalXP;
        }

        // ALTERADO: usa a variável interna supabaseClient
        const { data, error } = await supabaseClient
            .from("user_stats")
            .upsert(statsUpdate, { onConflict: "id" }) 
            .select("id")
            .single();
        if (error) throw error;
        return data;
    } catch (error) {
        console.error("❌ Erro ao atualizar stats do usuário no Supabase:", error.message);
        return null;
    }
}

// ===================================
// WRAPPERS SIMPLES
// ===================================

const SUPABASE_TABLES = {
    labs: 'labs',
    flashcards: 'flashcards',
    projects: 'projects',
    notes: 'notes',
    errors: 'errors',
    jobs: 'jobs',
    daily_logs: 'daily_logs',
    schedule: 'schedule', 
    resources: 'resources',
    goals: 'goals',
    streak_dates: 'streak_dates',
    pomodoros: 'pomodoros',
    custom_missions: 'custom_missions', 
};

async function saveLabToSupabase(lab) { await saveItemToSupabase(SUPABASE_TABLES.labs, lab); }
async function saveFlashcardToSupabase(card) { await saveItemToSupabase(SUPABASE_TABLES.flashcards, card); }
async function saveProjectToSupabase(project) { await saveItemToSupabase(SUPABASE_TABLES.projects, project); }
async function saveNoteToSupabase(note) { await saveItemToSupabase(SUPABASE_TABLES.notes, note); }
async function saveErrorToSupabase(error) { await saveItemToSupabase(SUPABASE_TABLES.errors, error); }
async function saveJobToSupabase(job) { await saveItemToSupabase(SUPABASE_TABLES.jobs, job); }
async function saveDailyLogToSupabase(log) { await saveItemToSupabase(SUPABASE_TABLES.daily_logs, log); }
async function saveScheduleItemToSupabase(item) { await saveItemToSupabase(SUPABASE_TABLES.schedule, item); }
async function saveResourceToSupabase(resource) { await saveItemToSupabase(SUPABASE_TABLES.resources, resource); }


// ===================================
// SINCRONIZAÇÃO DE DADOS (READ)
// ===================================

async function loadAllDataFromSupabase() {
    if (!shouldUseSupabase()) {
        console.warn("Supabase desativado ou não inicializado. Não carregando dados da nuvem.");
        return;
    }
    
    const userId = getSupabaseUserId();
    if (!userId) {
        console.error("❌ Erro ao carregar dados: UUID do usuário não encontrado.");
        return;
    }
    
    const tables = [
        { name: 'labs', key: 'labs' },
        { name: 'flashcards', key: 'flashcards' },
        { name: 'projects', key: 'projects' },
        { name: 'notes', key: 'notes' },
        { name: 'errors', key: 'errors' },
        { name: 'jobs', key: 'jobs' },
        { name: 'daily_logs', key: 'dailyLogs' },
        { name: 'schedule', key: 'schedule' },
        { name: 'resources', key: 'resources' },
        { name: 'goals', key: 'goals' },
        { name: 'streak_dates', key: 'streakDates' },
        { name: 'pomodoros', key: 'pomodoros' },
        { name: 'custom_missions', key: 'customMissions' }, 
    ];

    if(window.showLoading) showLoading("Sincronizando dados da nuvem...");

    try {
        const loadPromises = tables.map(async ({ name, key }) => {
            // ALTERADO: usa a variável interna supabaseClient
            const { data, error } = await supabaseClient
                .from(name)
                .select('*')
                .eq('user_id', userId); 

            if (error) throw error;
            
            const mappedData = data.map(item => {
                const newItem = {};
                for (const k in item) {
                    const camelCaseKey = k.replace(/_([a-z])/g, (g) => g[1].toUpperCase());
                    
                    if (camelCaseKey === 'nextReview' && item[k]) {
                        newItem[camelCaseKey] = new Date(item[k]).getTime();
                    } else {
                        newItem[camelCaseKey] = item[k];
                    }
                }
                return newItem;
            });

            appData[key] = mappedData;
            console.log(`✅ Tabela '${name}' carregada (${mappedData.length} itens).`);
        });

        // ALTERADO: usa a variável interna supabaseClient
        const { data: userStatsData } = await supabaseClient
            .from('user_stats')
            .select('*')
            .eq('id', userId) 
            .single();
        
        if (userStatsData) {
            appData.user = { 
                ...appData.user, 
                streak: userStatsData.streak || 0,
                totalXP: userStatsData.total_xp || 0,
                personality_notes: userStatsData.personality_notes || appData.user.personality_notes || "",
            };
            if(typeof calculateUserLevel === 'function') calculateUserLevel();
            console.log("✅ Dados do Usuário (user_stats) carregados do Supabase.");
        } else {
             console.log("Nenhum 'user_stats' encontrado. A criar registo...");
            await updateUserStatsInSupabase(appData.user, appData.progress);
        }
        
        await Promise.all(loadPromises);
        
        if (appData.goals && Array.isArray(appData.goals)) {
            appData.progress.goals = appData.progress.goals || {};
            appData.progress.goals.shortTerm = appData.goals;
        }

        console.log("✅ Dados carregados/sincronizados do Supabase!");
        if(window.showToast) showToast("Dados sincronizados com a nuvem!", "success");

        if (typeof saveDataToStorage === 'function') await saveDataToStorage();
        
    } catch (error) {
        console.error("❌ Erro GERAL ao carregar dados do Supabase:", error);
        if(window.showToast) {
            showToast(`Erro geral ao sincronizar: ${error.message}. Carregando dados locais.`, "error");
        }
    } finally {
        if(window.hideLoading) hideLoading();
    }
}


// ===================================
// MIGRAÇÃO LOCAL -> SUPABASE (SYNC UP)
// ===================================

async function migrateToSupabase() {
  if (!shouldUseSupabase()) {
    if(window.showToast) showToast("Supabase não ativado. Ative-o nas configurações.", "warning");
    return;
  }

  if (!confirm("Tem certeza que deseja migrar TODOS os dados locais para o Supabase? Estes dados serão associados à sua conta logada.")) {
    return;
  }

  if(window.showLoading) showLoading("Migrando dados locais para a nuvem. Aguarde...");

  const dataToMigrate = {
    labs: appData.labs || [],
    flashcards: appData.flashcards || [],
    projects: appData.projects || [],
    notes: appData.notes || [],
    errors: appData.errors || [],
    jobs: appData.jobs || [],
    dailyLogs: appData.dailyLogs || [],
    schedule: appData.schedule || [],
    resources: appData.resources || [],
    goals: appData.progress.goals.shortTerm || [],
    streakDates: appData.streakDates || [],
    pomodoros: appData.pomodoros || [],
    customMissions: appData.customMissions || [], 
  };

  let errorCount = 0;
  let successCount = 0;

  try {
    const migrationPromises = [];
    
    for (const key in dataToMigrate) {
        if (dataToMigrate[key].length > 0) {
            const tableName = SUPABASE_TABLES[key] || key;
            
            dataToMigrate[key].forEach(item => {
                migrationPromises.push(saveItemToSupabase(tableName, item));
            });
        }
    }
    
    migrationPromises.push(updateUserStatsInSupabase(appData.user, appData.progress));
    
    const results = await Promise.allSettled(migrationPromises);

    results.forEach(result => {
        if (result.status === 'fulfilled' && result.value) {
            successCount++;
        } else if (result.status === 'rejected') {
            errorCount++;
            console.error("Erro na migração de item:", result.reason);
        }
    });

    if(window.hideLoading) hideLoading();

    if (errorCount > 0) {
      if(window.showToast) showToast(
        `⚠️ Migração concluída com ${errorCount} falhas. ${successCount} itens OK. Verifique o console.`,
        "warning"
      );
    } else {
      if(window.showToast) showToast(
        `✅ Migração completa! ${successCount} operações bem-sucedidas no Supabase.`,
        "success"
      );
    }

    await loadAllDataFromSupabase(); 
  } catch (error) {
    console.error("❌ Erro GERAL na migração:", error);
    if(window.hideLoading) hideLoading();
    if(window.showToast) showToast(
      `Erro crítico na migração: ${error.message}. Verifique o console.`,
      "error"
    );
  }
}

// === EXPORTS ===
window.initSupabase = initSupabase;
window.shouldUseSupabase = shouldUseSupabase;
window.migrateToSupabase = migrateToSupabase;
window.saveItemToSupabase = saveItemToSupabase;
window.deleteItemFromSupabase = deleteItemFromSupabase;
window.updateItemInSupabase = updateItemInSupabase;

window.saveLabToSupabase = saveLabToSupabase;
window.saveFlashcardToSupabase = saveFlashcardToSupabase;
window.saveProjectToSupabase = saveProjectToSupabase;
window.saveNoteToSupabase = saveNoteToSupabase;
window.saveErrorToSupabase = saveErrorToSupabase;
window.saveJobToSupabase = saveJobToSupabase;
window.saveDailyLogToSupabase = saveDailyLogToSupabase;
window.saveScheduleItemToSupabase = saveScheduleItemToSupabase;
window.saveResourceToSupabase = saveResourceToSupabase;
window.loadAllDataFromSupabase = loadAllDataFromSupabase;
window.updateUserStatsInSupabase = updateUserStatsInSupabase;

console.log("✅ Módulo Supabase (v9.0 - Correção Global) carregado.");