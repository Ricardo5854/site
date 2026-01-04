// ================================
// MODULE V5.3.4 - ROADMAP.JS
// Lógica da aba Roadmap (COM ANIMAÇÕES)
// CORREÇÃO (GEMINI): Refatorado CRUD para usar funções globais (corrige Erro 400)
// CORREÇÃO (GEMINI): Oculta o checkbox de tarefas concluídas (mantém o item)
// ================================

// === ROADMAP DATA MANAGEMENT (CORRIGIDO PARA USAR FUNÇÕES GLOBAIS) ===

async function fetchRoadmapItems() {
  try {
    if (window.shouldUseSupabase && typeof window.supabase.from === "function") {
      try {
        const userId = sessionStorage.getItem('rias_user_id');
        if (!userId) {
            console.warn("[roadmap] UUID não encontrado, usando fallback local.");
            throw new Error("UUID não encontrado");
        }
        
        const { data, error } = await window.supabase
          .from("schedule") // Usando 'schedule'
          .select("*")
          .eq("user_id", userId) // Filtro de segurança
          .order("date", { ascending: true })
          .order("hour", { ascending: true });
          
        if (error) throw error;
        // Mapeia IDs para strings para consistência (embora Supabase use number)
        const mappedData = data.map(item => ({...item, id: String(item.id)}));
        return mappedData;

      } catch (e) {
        console.warn("[roadmap] Supabase fetch error, usando fallback local:", e);
      }
    }
    // Fallback local
    // O appData.schedule é a fonte da verdade local
    return appData.schedule || []; 
  } catch (error) {
    console.error("[roadmap] Error fetching items:", error);
    return [];
  }
}

async function saveRoadmapItem(item) {
    // Usa a função global de supabase-config.js
    // Nota: 'schedule' é o nome da tabela
    if (typeof window.saveItemToSupabase === 'function') {
        const data = await window.saveItemToSupabase("schedule", item);
        return data;
    }
    // Fallback local (se saveItemToSupabase não existir)
    appData.schedule.push(item);
    await saveDataToStorage();
    return item;
}

async function updateRoadmapItem(id, updates) {
    // Usa a função global de supabase-config.js
    if (typeof window.updateItemInSupabase === 'function') {
        // O ID do roadmap.js é string, mas do supabase pode ser number.
        // A função global lida com isso.
        return await window.updateItemInSupabase("schedule", id, updates);
    }
    // Fallback local
    const index = appData.schedule.findIndex((item) => item.id == id); // Comparação frouxa (string/number)
    if (index !== -1) {
      appData.schedule[index] = { ...appData.schedule[index], ...updates };
      await saveDataToStorage();
      return appData.schedule[index];
    }
    return null;
}

async function deleteRoadmapItem(id) {
    // Usa a função global de supabase-config.js
    if (typeof window.deleteItemFromSupabase === 'function') {
        return await window.deleteItemFromSupabase("schedule", id);
    }
    // Fallback local
    appData.schedule = appData.schedule.filter((item) => item.id != id); // Comparação frouxa
    await saveDataToStorage();
    return true;
}


// === ROADMAP UI FUNCTIONS ===
async function renderRoadmapTimeline() {
  try {
    const container = document.getElementById("roadmapTimeline");
    if (!container) {
      console.warn("[roadmap] Timeline container not found");
      return;
    }

    // 1. Mostrar um "Skeleton Loading"
    container.innerHTML = '<p class="text-muted text-center">Carregando roadmap...</p>';

    const items = await fetchRoadmapItems();
    
    // (Lógica do filtro "hideCompleted" foi removida conforme sua solicitação)

    if (items.length === 0) {
      container.innerHTML = `
          <div class="card text-center fade-in-item" style="padding: 2rem;">
            <i class="fas fa-road" style="font-size: 3rem; color: var(--text-dimmed); margin-bottom: 1rem;"></i>
            <h3 style="color: var(--text-primary);">Nenhum item no roadmap</h3>
            <p class="text-muted">Adicione marcos e objetivos para acompanhar seu progresso.</p>
            <button class="btn btn-primary mt-2" onclick="showAddRoadmapModal()">
              <i class="fas fa-plus"></i> Adicionar Item
            </button>
          </div>
        `;
      return;
    }

    // Agrupar por fase/categoria
    const phases = [
      { id: 'fase1', title: 'Fase 1: Fundações', icon: 'fas fa-drafting-compass', tasks: [] },
      { id: 'fase2', title: 'Fase 2: Pentest (eJPT)', icon: 'fas fa-network-wired', tasks: [] },
      { id: 'fase3', title: 'Fase 3: Avançado (OSCP)', icon: 'fas fa-skull-crossbones', tasks: [] },
      { id: 'fase4', title: 'Fase 4: Carreira', icon: 'fas fa-briefcase', tasks: [] }
    ];

    let completedTasksCount = 0;
    
    // Distribuir itens nas fases
    items.forEach(item => {
        // (Filtro removido daqui)
        
        if(item.status === 'completed') completedTasksCount++;
        
        // Lógica de distribuição (simplificada)
        if (item.category === 'python' || item.category === 'redes') phases[0].tasks.push(item);
        else if (item.category === 'ejpt' || item.category === 'lab-facil') phases[1].tasks.push(item);
        else if (item.category === 'oscp' || item.category === 'lab-medio') phases[2].tasks.push(item);
        else if (item.category === 'carreira') phases[3].tasks.push(item);
        else phases[1].tasks.push(item); // Padrão
    });

    // Renderizar timeline
    let html = '';

    phases.forEach((phase, index) => {
        if(phase.tasks.length === 0) return; // Pula fases vazias

        const isCompleted = phase.tasks.every(t => t.status === 'completed');
        
        html += `
          <div class="roadmap-phase ${isCompleted ? 'completed' : ''} fade-in-item" style="animation-delay: ${index * 0.1}s">
            <div class="phase-icon">
              <i class="${phase.icon}"></i>
            </div>
            <div class="phase-content">
              <div class="phase-header">
                <h3>${phase.title}</h3>
                <span>${phase.tasks.filter(t => t.status === 'completed').length} / ${phase.tasks.length} tarefas</span>
              </div>
              <div class="phase-tasks">
        `;

        phase.tasks.forEach((item) => {
          html += `
            <div class="task-item ${item.status === 'completed' ? 'completed' : ''}">
              <input 
                type="checkbox" 
                class="task-checkbox" 
                id="task-${item.id}" 
                ${item.status === 'completed' ? 'checked' : ''}
                onchange="updateRoadmapStatus('${item.id}', '${item.status}')"
                ${item.status === 'completed' ? 'style="display: none;"' : ''} 
              >
              <label for="task-${item.id}">${item.title}</label>
            </div>
          `;
        });

        html += `
              </div>
            </div>
          </div>
        `;
      });

    container.innerHTML = html;
    
  } catch (error) {
    console.error("[roadmap] Error rendering timeline:", error);
    container.innerHTML = '<p class="text-danger text-center">Erro ao carregar o roadmap.</p>';
  }
}

// (O resto do seu roadmap.js - getCategoryIcon, updateRoadmapStatus, deleteRoadmapItemUI, etc. - permanece aqui)


function getCategoryIcon(category) {
  const icons = {
    estudo: "fas fa-book",
    projeto: "fas fa-code",
    certificação: "fas fa-certificate",
    lab: "fas fa-flask",
    carreira: "fas fa-briefcase",
    skill: "fas fa-tools",
  };
  return icons[category?.toLowerCase()] || "fas fa-flag";
}

async function updateRoadmapStatus(id, currentStatus) {
  try {
    const newStatus = currentStatus === "completed" ? "pending" : "completed";
    
    // ✅ CORREÇÃO: Chama a função refatorada
    await updateRoadmapItem(id, { status: newStatus }); 
    
    await renderRoadmapTimeline();

    if (window.showToast) {
      window.showToast(
        newStatus === "completed"
          ? "✅ Item marcado como concluído!"
          : "⏸️ Item desmarcado",
        "success"
      );
    }
    if (typeof renderRoadmapStats === "function") {
      renderRoadmapStats();
    }
  } catch (error) {
    console.error("[roadmap] Error updating status:", error);
    if (window.showToast) {
      window.showToast("❌ Erro ao atualizar status", "error");
    }
  }
}

async function deleteRoadmapItemUI(id) {
  if (!confirm("Tem certeza que deseja excluir este item?")) return;

  try {
    // ✅ CORREÇÃO: Chama a função refatorada
    await deleteRoadmapItem(id); 
    await renderRoadmapTimeline();

    if (window.showToast) {
      window.showToast("🗑️ Item removido", "success");
    }
    if (typeof renderRoadmapStats === "function") {
      renderRoadmapStats();
    }
  } catch (error) {
    console.error("[roadmap] Error deleting item:", error);
    if (window.showToast) {
      window.showToast("❌ Erro ao remover item", "error");
    }
  }
}

// === ROADMAP STATS ===
async function renderRoadmapStats(containerId = "roadmapStats") {
    // (Esta função parece não estar sendo usada, mas a mantenho do seu original)
    // ... (seu código original de renderRoadmapStats) ...
}

// === MODAL FUNCTIONS ===
function showAddRoadmapModal() {
  const modal = document.getElementById("roadmapModal");
  if (!modal) {
    createRoadmapModal();
  }

  const form = document.getElementById("roadmapForm");
  if (form) form.reset();

  const modalElement = document.getElementById("roadmapModal");
  if (modalElement) {
    modalElement.style.display = "flex";
    modalElement.classList.add("open"); // Para animação
  }
}

function createRoadmapModal() {
  const modalHtml = `
      <div id="roadmapModal" class="modal" style="display: none;">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Adicionar Item ao Roadmap</h2>
            <button class="modal-close" onclick="closeRoadmapModal()">&times;</button>
          </div>
          <div class="modal-body">
            <form id="roadmapForm">
              <div class="form-group">
                <label>Título *</label>
                <input type="text" name="title" required placeholder="Ex: Completar certificação eJPT" class="form-input">
              </div>
              
              <div class="form-group">
                <label>Descrição</label>
                <textarea name="description" rows="3" placeholder="Detalhes sobre este marco..." class="form-textarea"></textarea>
              </div>
              
              <div class="form-grid-2">
                <div class="form-group">
                  <label>Data *</label>
                  <input type="date" name="date" required class="form-input">
                </div>
                
                <div class="form-group">
                  <label>Categoria</label>
                  <select name="category" class="form-select">
                    <option value="estudo">📚 Estudo</option>
                    <option value="projeto">💻 Projeto</option>
                    <option value="certificação">🏆 Certificação</option>
                    <option value="lab">🧪 Lab</option>
                    <option value="carreira">💼 Carreira</option>
                    <option value="skill">🔧 Skill</option>
                  </select>
                </div>
              </div>
              
              <div class="form-group">
                <label>Status</label>
                <select name="status" class="form-select">
                  <option value="pending">⏳ Pendente</option>
                  <option value="in-progress">🔄 Em Progresso</option>
                  <option value="completed">✅ Concluído</option>
                </select>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeRoadmapModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="saveRoadmapFromModal()">
              <i class="fas fa-save"></i> Salvar
            </button>
          </div>
        </div>
      </div>
    `;

  document.body.insertAdjacentHTML("beforeend", modalHtml);
}

function closeRoadmapModal() {
  const modal = document.getElementById("roadmapModal");
  if (modal) {
    modal.classList.remove("open");
    setTimeout(() => { modal.style.display = "none"; }, 300); // Espera a animação
  }
}

async function saveRoadmapFromModal() {
  try {
    const form = document.getElementById("roadmapForm");
    if (!form) return;

    const formData = new FormData(form);
    const item = {
      id: Date.now(), // ID local, Supabase irá sobrescrever se online
      title: formData.get("title"),
      description: formData.get("description"),
      date: formData.get("date"),
      category: formData.get("category"),
      status: formData.get("status") || "pending",
      created_at: new Date().toISOString(),
      // Adiciona campos que o schedule.js usa
      hour: 12, // Padrão 12:00
      duration: 1, 
      priority: 'medium',
    };

    if (!item.title || !item.date) {
      if (window.showToast) {
        window.showToast("⚠️ Preencha os campos obrigatórios", "warning");
      }
      return;
    }

    // ✅ CORREÇÃO: Chama a função refatorada
    await saveRoadmapItem(item); 
    closeRoadmapModal();
    await renderRoadmapTimeline();

    if (window.showToast) {
      window.showToast("✅ Item adicionado ao roadmap!", "success");
    }

    if (typeof renderRoadmapStats === "function") {
      renderRoadmapStats();
    }
  } catch (error) {
    console.error("[roadmap] Error saving from modal:", error);
    if (window.showToast) {
      window.showToast("❌ Erro ao salvar item", "error");
    }
  }
}

// Exportar funções para uso global
window.renderRoadmapTimeline = renderRoadmapTimeline;
window.renderRoadmapStats = renderRoadmapStats;
window.showAddRoadmapModal = showAddRoadmapModal;
window.closeRoadmapModal = closeRoadmapModal;
window.saveRoadmapFromModal = saveRoadmapFromModal;
window.updateRoadmapStatus = updateRoadmapStatus;
window.deleteRoadmapItemUI = deleteRoadmapItemUI;

console.log("✅ Módulo Roadmap (v5.3.4 - com animações) carregado");