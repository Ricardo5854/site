// ================================
// MODULE V5.3.2 - PROJECTS.JS
// Lógica da aba Projetos (COM ANIMAÇÕES 'PREMIUM')
// ================================

// === CRUD (extraído de charts.js) ===

function renderProjectsTab() {
  const grid = document.getElementById("projectsGrid");
  if (!grid) return;

  // 1. Mostrar o "Skeleton Loading"
  showLoadingSkeleton("projectsGrid", 2); // Mostrar 2 skeletons

  // 2. Atrasar a renderização real
  setTimeout(() => {
    const projects = appData.projects || [];

    if (projects.length === 0) {
      grid.innerHTML =
        '<p class="text-muted text-center" style="grid-column: 1 / -1;">Nenhum projeto registrado ainda.</p>';
      return;
    }

    grid.innerHTML = projects
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .map(
        (proj) => `
          <div class="project-item fade-in-item">
              <div class="project-header">
                   <div class="project-header-main">
                      <h4>${proj.name}</h4>
                      <div class="project-links">
                          ${
                            proj.link
                              ? `<a href="${proj.link}" target="_blank" title="Ver no GitHub" onclick="event.stopPropagation()"><i class="fab fa-github"></i></a>`
                              : ""
                          }
                      </div>
                   </div>
                  <div class="actions">
                      <button class="btn-icon" onclick="event.stopPropagation(); editProject(${
                        proj.id
                      })" title="Editar"><i class="fas fa-edit"></i></button>
                      <button class="btn-icon" onclick="event.stopPropagation(); deleteProject(${
                        proj.id
                      })" title="Excluir"><i class="fas fa-trash-alt"></i></button>
                  </div>
              </div>
              <div class="project-body" id="projectBody-${proj.id}">
                   <div class="project-section">
                      <h5>Descrição</h5>
                      <p>${
                        proj.description
                          ? proj.description.replace(/\n/g, "<br>")
                          : "Sem descrição."
                      }</p>
                   </div>
                   <div class="project-section">
                      <h5>Tecnologias</h5>
                      <div class="project-tech">
                          ${(proj.tech || "")
                            .split(",")
                            .map((t) => t.trim())
                            .filter((t) => t)
                            .map((tag) => `<span class="tech-tag">${tag}</span>`)
                            .join("")}
                      </div>
                  </div>
              </div>
          </div>
      `
      )
      .join("");

    // 3. Aplicar a animação de fade-in em cascata (Stagger)
    applyStaggeredFadeIn("projectsGrid", ".project-item");
  }, 250); // 250ms de delay
}

function showProjectForm(id = null) {
  const form = document.getElementById("projectForm");
  if (form) form.classList.add("open"); // Usa a classe 'open' para animar

  const title = document.getElementById("projectFormTitle");
  const projectIdInput = document.getElementById("projectId");
  const nameInput = document.getElementById("projectName");
  const linkInput = document.getElementById("projectLink");
  const descTextarea = document.getElementById("projectDesc");
  const techInput = document.getElementById("projectTech");

  if (
    !form ||
    !title ||
    !projectIdInput ||
    !nameInput ||
    !linkInput ||
    !descTextarea ||
    !techInput
  )
    return;

  if (id) {
    const project = appData.projects.find((p) => p.id === id);
    if (!project) return;
    title.innerHTML = '<i class="fas fa-edit"></i> Editar Projeto';
    projectIdInput.value = project.id;
    nameInput.value = project.name;
    linkInput.value = project.link;
    descTextarea.value = project.description;
    techInput.value = project.tech;
  } else {
    title.innerHTML = '<i class="fas fa-plus"></i> Adicionar Novo Projeto';
    projectIdInput.value = "";
    nameInput.value = "";
    linkInput.value = "";
    descTextarea.value = "";
    techInput.value = "";
  }
}

function hideProjectForm() {
  const form = document.getElementById("projectForm");
  if (form) form.classList.remove("open"); // Usa a classe 'open' para animar
}

function saveProject() {
  const id = document.getElementById("projectId").value;
  const name = document.getElementById("projectName").value.trim();
  const link = document.getElementById("projectLink").value.trim();
  const description = document.getElementById("projectDesc").value.trim();
  const tech = document.getElementById("projectTech").value.trim();

  if (!name) {
    showToast("O nome do projeto é obrigatório.", "error");
    return;
  }

  const projectData = {
    id: id ? parseInt(id) : Date.now(),
    name,
    link,
    description,
    tech,
    createdAt: id
      ? appData.projects.find((p) => p.id === parseInt(id)).createdAt
      : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (id) {
    const index = appData.projects.findIndex((p) => p.id === projectData.id);
    if (index > -1) {
      appData.projects[index] = projectData;
    }
  } else {
    if (!appData.projects) appData.projects = [];
    appData.projects.push(projectData);
    addXP(30, "Novo projeto adicionado");
  }

  if (appData.settings.useSupabase && window.supabase) {
    saveProjectToSupabase(projectData);
  }

  saveDataToStorage();
  renderProjectsTab();
  hideProjectForm();
  checkAchievements(); // <-- VERIFICA CONQUISTAS DE PROJETO
  showToast(`Projeto "${name}" ${id ? "atualizado" : "salvo"}!`, "success");
}

function editProject(id) {
  showProjectForm(id);
}

function deleteProject(id) {
  const project = appData.projects.find((p) => p.id === id);
  if (!project) return;

  if (confirm(`Tem certeza que deseja excluir o projeto "${project.name}"?`)) {
    appData.projects = appData.projects.filter((p) => p.id !== id);

    if (appData.settings.useSupabase && window.supabase) {
      deleteItemFromSupabase("projects", id);
    }

    saveDataToStorage();
    renderProjectsTab();
    showToast(`Projeto "${project.name}" excluído.`, "success");
  }
}

// === GERADOR DE PORTFÓLIO (extraído de portfolio.js) ===

/**
 * Gera e baixa um arquivo HTML de portfólio com base nos dados do app.
 */
function generatePortfolio() {
  try {
    // Garante que appData exista e tenha os dados necessários
    if (typeof appData === "undefined" || !appData.user) {
      showToast("Erro: Dados do aplicativo não encontrados.", "error");
      return;
    }

    const labs = appData.labs || [];
    const projects = appData.projects || [];
    const completedLabs = labs.filter((l) => l.status === "Completo");

    // Estilo CSS para o HTML exportado (cyberpunk/dark)
    const styles = `
  <style>
    body { 
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      max-width: 900px; 
      margin: 40px auto; 
      background: #0a0a0f; 
      color: #e0e0e0; 
      padding: 2rem;
      line-height: 1.6;
    }
    h1, h2 { 
      color: #00ff88; 
      border-bottom: 2px solid rgba(0, 255, 136, 0.3);
      padding-bottom: 10px;
      margin-bottom: 1rem;
    }
    h1 { font-size: 2.5rem; }
    h2 { font-size: 1.8rem; margin-top: 2.5rem; }
    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1.5rem;
      margin-bottom: 2rem;
    }
    .stat-card { 
      background: #1a1b23; 
      padding: 20px; 
      margin: 0; 
      border-radius: 12px; 
      border: 1px solid rgba(161, 161, 170, 0.1);
      text-align: center;
    }
    .stat-card .value {
      font-size: 2.5rem;
      font-weight: 700;
      color: #00ff88;
    }
    .stat-card .label {
      font-size: 0.9rem;
      color: #a1a1aa;
      text-transform: uppercase;
    }
    .item-card {
      background: #1a1b23;
      padding: 20px;
      margin-bottom: 1.5rem;
      border-radius: 12px;
      border: 1px solid rgba(161, 161, 170, 0.1);
      transition: all 0.3s ease;
    }
    .item-card:hover {
      border-color: #00ff88;
      transform: translateY(-5px);
    }
    .item-card h3 {
      color: #e4e4e7;
      font-size: 1.25rem;
      margin-bottom: 0.5rem;
    }
    .item-card p {
      color: #a1a1aa;
      font-size: 0.95rem;
      margin-bottom: 1rem;
    }
    .tag {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      border-radius: 12px;
      font-size: 0.75rem;
      font-weight: 700;
      background: #a855f7;
      color: white;
      margin-right: 5px;
    }
    .lab-info {
      font-size: 0.85rem;
      color: #71717a;
      text-transform: uppercase;
    }
    a {
      color: #3b82f6;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
    }
  </style>
      `;

    // Conteúdo HTML do portfólio
    const html = `<!DOCTYPE html>
  <html lang="pt-BR">
  <head>
    <meta charset="UTF-8">
    <title>Portfólio de Cybersecurity - ${appData.user.name}</title>
    ${styles}
  </head>
  <body>
    <h1>🛡️ Portfólio de Cybersecurity</h1>
    <h2>${appData.user.name}</h2>
    
    <h2>📊 Estatísticas Atuais</h2>
    <div class="card-grid">
      <div class="stat-card">
        <div class="value">${completedLabs.length}</div>
        <div class="label">Labs Completos</div>
      </div>
      <div class="stat-card">
        <div class="value">${projects.length}</div>
        <div class="label">Projetos</div>
      </div>
      <div class="stat-card">
        <div class="value">${(appData.progress.totalHours || 0).toFixed(
          1
        )}h</div>
        <div class="label">Horas de Estudo</div>
      </div>
      <div class="stat-card">
        <div class="value">${appData.user.level}</div>
        <div class="label">Level</div>
      </div>
    </div>
  
    <h2>💻 Projetos</h2>
    ${
      projects.length > 0
        ? projects
            .map(
              (p) => `
      <div class="item-card">
        <h3>${p.name} ${
                p.link
                  ? `<a href="${p.link}" target="_blank" title="Ver no GitHub">🔗</a>`
                  : ""
              }</h3>
        <p>${p.description || "Sem descrição."}</p>
        <div>
          ${(p.tech || "")
            .split(",")
            .map((t) => t.trim())
            .filter((t) => t)
            .map((tag) => `<span class="tag">${tag}</span>`)
            .join("")}
        </div>
      </div>
    `
            )
            .join("")
        : "<p>Nenhum projeto registrado.</p>"
    }
    
    <h2>🎯 Labs Concluídos (${completedLabs.length})</h2>
    ${
      completedLabs.length > 0
        ? completedLabs
            .map(
              (l) => `
      <div class="item-card">
        <h3>${l.name}</h3>
        <p class="lab-info">${l.platform} - ${l.difficulty}</p>
        ${
          l.notes
            ? `<p><strong>Notas:</strong> ${l.notes.substring(0, 100)}...</p>`
            : ""
        }
      </div>
    `
            )
            .join("")
        : "<p>Nenhum lab concluído registrado.</p>"
    }
    
    <p style="margin-top: 3rem; text-align: center; color: #71717a; font-size: 0.8rem;">
      Gerado por Security Roadmap Pro v5.3
    </p>
  </body>
  </html>`;

    // Lógica de Download
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Portfolio_Cybersec_${appData.user.name}_${
      new Date().toISOString().split("T")[0]
    }.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast("📁 Portfólio gerado com sucesso!", "success");
  } catch (error) {
    console.error("Erro ao gerar portfólio:", error);
    showToast("❌ Erro ao gerar portfólio", "error");
  }
}

// === EXPORTS ===
window.renderProjectsTab = renderProjectsTab;
window.showProjectForm = showProjectForm;
window.hideProjectForm = hideProjectForm;
window.saveProject = saveProject;
window.editProject = editProject;
window.deleteProject = deleteProject;
window.generatePortfolio = generatePortfolio; // Função de portfolio.js

console.log("✅ Módulo Projetos & Portfólio (v5.3.2 - com animações) carregado");