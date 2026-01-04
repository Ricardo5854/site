// ================================
// MODULE V5.3.4 - JOBS.JS (antigo jobtracker.js)
// Lógica da aba "Vagas" (CORREÇÃO FORMULÁRIO E ANIMAÇÕES)
// ================================

/**
 * Renderiza os cards de vagas (Job Applications).
 */
function renderJobsTab() {
  const container = document.getElementById("jobsGrid");
  if (!container) return;

  // 1. Mostrar o "Skeleton Loading"
  showLoadingSkeleton("jobsGrid", 3);

  // 2. Atrasar a renderização real
  setTimeout(() => {
    const searchInput = document.getElementById("jobsSearch");
    const filterStatus = document.getElementById("jobFilterStatus");
    
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : "";
    const statusFilter = filterStatus ? filterStatus.value : "";

    if (!appData.jobs) appData.jobs = [];

    const filteredJobs = appData.jobs
      .filter((job) => {
        const nameMatch =
          !searchTerm ||
          job.company.toLowerCase().includes(searchTerm) ||
          job.role.toLowerCase().includes(searchTerm);
        const statusMatch = !statusFilter || job.status === statusFilter;
        return nameMatch && statusMatch;
      })
      .sort((a, b) => new Date(b.dateApplied) - new Date(a.dateApplied)); // Ordena pela data de aplicação

    if (filteredJobs.length === 0) {
      container.innerHTML = `<p class="text-muted text-center" style="grid-column: 1 / -1;">Nenhuma vaga registrada ${
        searchTerm || statusFilter ? "com esse filtro" : "ainda"
      }.</p>`;
      return;
    }

    container.innerHTML = filteredJobs
      .map(
        (job) => `
          <div class="job-item fade-in-item">
              <div class="job-header">
                  <div class="job-header-main">
                      <h4>${job.company || "Sem Empresa"}</h4>
                      <span class="job-role">${job.role || "--"}</span>
                  </div>
                  <div class="actions">
                      <button class="btn-icon" onclick="event.stopPropagation(); editJob(${
                        job.id
                      })" title="Editar"><i class="fas fa-edit"></i></button>
                      <button class="btn-icon" onclick="event.stopPropagation(); deleteJob(${
                        job.id
                      })" title="Excluir"><i class="fas fa-trash-alt"></i></button>
                  </div>
              </div>
              <div class="job-body" id="jobBody-${job.id}">
                  <div class="job-section">
                      <h5>Link da Vaga</h5>
                      <p>${
                        job.link
                          ? `<a href="${job.link}" target="_blank">${job.link}</a>`
                          : "Nenhum link salvo."
                      }</p>
                  </div>
                  <div class="job-section">
                      <h5>Status</h5>
                      <p><span class="status-badge ${job.status
                        .toLowerCase()
                        .replace(/\s+/g, "-")}">${
        job.status || "N/A"
      }</span></p>
                  </div>
                  <div class="job-section">
                      <h5>Data da Aplicação</h5>
                      <p>${
                        job.dateApplied
                          ? new Date(job.dateApplied).toLocaleDateString(
                              "pt-BR"
                            )
                          : "--"
                      }</p>
                  </div>
                  <div class="job-section">
                      <h5>Anotações</h5>
                      <p>${
                        job.notes
                          ? job.notes.replace(/\n/g, "<br>")
                          : "Nenhuma anotação."
                      }</p>
                  </div>
              </div>
          </div>
      `
      )
      .join("");

      // 3. Aplicar a animação de fade-in em cascata (Stagger)
      applyStaggeredFadeIn("jobsGrid", ".job-item");
  }, 250); // 250ms de delay
}

/**
 * Mostra o formulário para adicionar ou editar uma vaga.
 */
function showJobForm(id = null) {
  const form = document.getElementById("jobForm");
  if (form) form.classList.add("open"); // ✅ CORREÇÃO v5.3.4

  const title = document.getElementById("jobFormTitle");
  const jobIdInput = document.getElementById("jobId");
  const companyInput = document.getElementById("jobCompany");
  const roleInput = document.getElementById("jobRole");
  const linkInput = document.getElementById("jobLink");
  const statusSelect = document.getElementById("jobStatus");
  const dateAppliedInput = document.getElementById("jobDateApplied");
  const notesTextarea = document.getElementById("jobNotes");

  if (
    !form ||
    !title ||
    !jobIdInput ||
    !companyInput ||
    !roleInput ||
    !linkInput ||
    !statusSelect ||
    !dateAppliedInput ||
    !notesTextarea
  ) {
    console.error("Erro: Elementos do formulário de Vagas não encontrados.");
    return;
  }

  if (id) {
    const job = appData.jobs.find((j) => j.id === id);
    if (!job) return;
    title.innerHTML = '<i class="fas fa-edit"></i> Editar Vaga';
    jobIdInput.value = job.id;
    companyInput.value = job.company;
    roleInput.value = job.role;
    linkInput.value = job.link;
    statusSelect.value = job.status;
    dateAppliedInput.value = job.dateApplied;
    notesTextarea.value = job.notes;
  } else {
    title.innerHTML = '<i class="fas fa-plus"></i> Registrar Nova Vaga';
    jobIdInput.value = "";
    companyInput.value = "";
    roleInput.value = "Pentester Jr";
    linkInput.value = "";
    statusSelect.value = "Aplicado";
    dateAppliedInput.value = new Date().toISOString().split("T")[0]; // Data de hoje
    notesTextarea.value = "";
  }
}

/**
 * Esconde o formulário de vaga.
 */
function hideJobForm() {
  const form = document.getElementById("jobForm");
  if (form) form.classList.remove("open"); // ✅ CORREÇÃO v5.3.4
}

/**
 * Salva uma nova vaga ou atualiza uma existente.
 */
async function saveJob() {
  const id = document.getElementById("jobId").value;
  const company = document.getElementById("jobCompany").value.trim();
  const role = document.getElementById("jobRole").value.trim();
  const link = document.getElementById("jobLink").value.trim();
  const status = document.getElementById("jobStatus").value;
  const dateApplied = document.getElementById("jobDateApplied").value;
  const notes = document.getElementById("jobNotes").value.trim();

  if (!company || !role) {
    showToast("Empresa e Vaga são obrigatórios.", "error");
    return;
  }

  const jobData = {
    id: id ? parseInt(id) : Date.now(),
    company,
    role,
    link,
    status,
    dateApplied: dateApplied || null, // Permite data nula
    notes,
    createdAt: id
      ? appData.jobs.find((j) => j.id === parseInt(id)).createdAt
      : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (id) {
    const index = appData.jobs.findIndex((j) => j.id === jobData.id);
    if (index > -1) {
      appData.jobs[index] = jobData;
    }
  } else {
    if (!appData.jobs) appData.jobs = [];
    appData.jobs.push(jobData);
    addXP(10, "Nova vaga registrada");
  }

  if (appData.settings.useSupabase && window.supabase) {
    saveJobToSupabase(jobData);
  }

  await saveDataToStorage();
  renderJobsTab();
  hideJobForm();
  showToast(
    `Vaga "${role}" em "${company}" ${id ? "atualizada" : "salva"}!`,
    "success"
  );
}

/**
 * Prepara o formulário para editar uma vaga.
 */
function editJob(id) {
  showJobForm(id);
}

/**
 * Deleta uma vaga registrada.
 */
async function deleteJob(id) {
  const job = appData.jobs.find((j) => j.id === id);
  if (!job) return;

  if (
    confirm(
      `Tem certeza que deseja excluir a vaga "${job.role}" na "${job.company}"?`
    )
  ) {
    appData.jobs = appData.jobs.filter((j) => j.id !== id);

    if (appData.settings.useSupabase && window.supabase) {
      deleteItemFromSupabase("jobs", id);
    }

    await saveDataToStorage();
    renderJobsTab();
    showToast(`Vaga excluída.`, "success");
  }
}

// Exporta as funções para o escopo global
window.renderJobsTable = renderJobsTab; // Mantém compatibilidade
window.renderJobsTab = renderJobsTab;
window.showJobForm = showJobForm;
window.hideJobForm = hideJobForm;
window.saveJob = saveJob;
window.editJob = editJob;
window.deleteJob = deleteJob;

console.log("✅ Módulo Jobs (v5.3.4 - Correção Forms) carregado.");