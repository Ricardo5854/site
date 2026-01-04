// ================================
// MODULE V5.3.4 - RESOURCES.JS
// Lógica da aba "Biblioteca" (CORREÇÃO FORMULÁRIO E ANIMAÇÕES)
// ================================

/**
 * Renderiza os cards de recursos.
 */
function renderResourcesTab() {
  const grid = document.getElementById("resourcesGrid");
  if (!grid) return;

  // 1. Mostrar o "Skeleton Loading"
  showLoadingSkeleton("resourcesGrid", 4);

  // 2. Atrasar a renderização real
  setTimeout(() => {
    const searchInput = document.getElementById("resourcesSearch");
    const filterCategory = document.getElementById("resourceFilterCategory");
    
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : "";
    const categoryFilter = filterCategory ? filterCategory.value : "";

    if (!appData.resources) appData.resources = [];

    const filteredResources = appData.resources
      .filter((res) => {
        const nameMatch =
          !searchTerm ||
          res.title.toLowerCase().includes(searchTerm) ||
          res.description.toLowerCase().includes(searchTerm);
        const categoryMatch = !categoryFilter || res.category === categoryFilter;
        return nameMatch && categoryMatch;
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    if (filteredResources.length === 0) {
      grid.innerHTML = `<p class="text-muted text-center" style="grid-column: 1 / -1;">Nenhum recurso encontrado ${
        searchTerm || categoryFilter ? "com esse filtro" : "ainda"
      }.</p>`;
      return;
    }

    grid.innerHTML = filteredResources
      .map(
        (res) => `
          <div class="resource-item fade-in-item">
              <div class="resource-header">
                  <div class="resource-header-main">
                    <h4>${res.title}</h4>
                  </div>
                  <div class="resource-header-tags">
                    <span class="category-tag ${res.category.toLowerCase()}">${
          res.category
        }</span>
                  </div>
                  <div class="actions">
                      <button class="btn-icon" onclick="event.stopPropagation(); editResource(${
                        res.id
                      })" title="Editar"><i class="fas fa-edit"></i></button>
                      <button class="btn-icon" onclick="event.stopPropagation(); deleteResource(${
                        res.id
                      })" title="Excluir"><i class="fas fa-trash-alt"></i></button>
                  </div>
              </div>
              <div class="resource-body" id="resourceBody-${res.id}">
                  <div class="resource-section">
                      <h5>Link</h5>
                      <p>${
                        res.link
                          ? `<a href="${res.link}" target="_blank">${res.link}</a>`
                          : "Nenhum link salvo."
                      }</p>
                  </div>
                  <div class="resource-section">
                      <h5>Descrição</h5>
                      <p>${
                        res.description
                          ? res.description.replace(/\n/g, "<br>")
                          : "Sem descrição."
                      }</p>
                  </div>
              </div>
          </div>
      `
      )
      .join("");

    // 3. Aplicar a animação de fade-in em cascata (Stagger)
    applyStaggeredFadeIn("resourcesGrid", ".resource-item");
  }, 250); // 250ms de delay
}


/**
 * Mostra o formulário para adicionar ou editar um recurso.
 */
function showResourceForm(id = null) {
  const form = document.getElementById("resourceForm");
  if (form) form.classList.add("open"); // ✅ CORREÇÃO v5.3.4
  
  const titleEl = document.getElementById("resourceFormTitle");
  const resIdInput = document.getElementById("resourceId");
  const titleInput = document.getElementById("resourceTitle");
  const linkInput = document.getElementById("resourceLink");
  const descTextarea = document.getElementById("resourceDesc");
  const categorySelect = document.getElementById("resourceCategory");

  if (
    !form ||
    !titleEl ||
    !resIdInput ||
    !titleInput ||
    !linkInput ||
    !descTextarea ||
    !categorySelect
  ) {
    console.error("Erro: Elementos do formulário de Recursos não encontrados.");
    return;
  }

  if (id) {
    const res = appData.resources.find((r) => r.id === id);
    if (!res) return;
    titleEl.innerHTML = '<i class="fas fa-edit"></i> Editar Recurso';
    resIdInput.value = res.id;
    titleInput.value = res.title;
    linkInput.value = res.link;
    descTextarea.value = res.description;
    categorySelect.value = res.category;
  } else {
    titleEl.innerHTML = '<i class="fas fa-plus"></i> Adicionar Novo Recurso';
    resIdInput.value = "";
    titleInput.value = "";
    linkInput.value = "";
    descTextarea.value = "";
    categorySelect.value = "Artigo"; // Padrão
  }
}

/**
 * Esconde o formulário de recurso.
 */
function hideResourceForm() {
  const form = document.getElementById("resourceForm");
  if (form) form.classList.remove("open"); // ✅ CORREÇÃO v5.3.4
}

/**
 * Salva um novo recurso ou atualiza um existente.
 */
async function saveResource() {
  const id = document.getElementById("resourceId").value;
  const title = document.getElementById("resourceTitle").value.trim();
  const link = document.getElementById("resourceLink").value.trim();
  const description = document.getElementById("resourceDesc").value.trim();
  const category = document.getElementById("resourceCategory").value;

  if (!title || !link) {
    showToast("Título e Link são obrigatórios.", "error");
    return;
  }

  try {
    // Valida se a URL é válida
    new URL(link);
  } catch (_) {
    showToast("Por favor, insira um Link (URL) válido.", "error");
    return;
  }

  const resourceData = {
    id: id ? parseInt(id) : Date.now(),
    title,
    link,
    description,
    category,
    createdAt: id
      ? appData.resources.find((r) => r.id === parseInt(id)).createdAt
      : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (id) {
    const index = appData.resources.findIndex((r) => r.id === resourceData.id);
    if (index > -1) {
      appData.resources[index] = resourceData;
    }
  } else {
    if (!appData.resources) appData.resources = [];
    appData.resources.push(resourceData);
    addXP(5, "Novo recurso salvo");
  }

  if (appData.settings.useSupabase && window.supabase) {
    await saveItemToSupabase("resources", resourceData);
  }

  await saveDataToStorage();
  renderResourcesTab();
  hideResourceForm();
  showToast(`Recurso "${title}" ${id ? "atualizado" : "salvo"}!`, "success");
}

/**
 * Prepara o formulário para editar um recurso.
 */
function editResource(id) {
  showResourceForm(id);
}

/**
 * Deleta um recurso.
 */
async function deleteResource(id) {
  const res = appData.resources.find((r) => r.id === id);
  if (!res) return;

  if (confirm(`Tem certeza que deseja excluir o recurso "${res.title}"?`)) {
    appData.resources = appData.resources.filter((r) => r.id !== id);

    if (appData.settings.useSupabase && window.supabase) {
      await deleteItemFromSupabase("resources", id);
    }

    await saveDataToStorage();
    renderResourcesTab();
    showToast(`Recurso excluído.`, "success");
  }
}

// Exporta as funções para o escopo global
window.renderResourcesTab = renderResourcesTab;
window.showResourceForm = showResourceForm;
window.hideResourceForm = hideResourceForm;
window.saveResource = saveResource;
window.editResource = editResource;
window.deleteResource = deleteResource;

console.log("✅ Módulo Biblioteca (v5.3.4 - Correção Forms) carregado.");