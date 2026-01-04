// ================================
// SCHEDULE.JS - Cronograma Visual (v6.0 - CALENDÁRIO MENSAL)
// Implementada visualização mensal, navegação de mês/ano e
// renderização dinâmica do navegador (semana vs. mês).
// ================================

let currentWeekOffset = 0; // 0 para semana atual, -1 para anterior, 1 para próxima
let currentMonthOffset = 0; // 0 para mês atual, -1 para anterior, 1 para próximo
let currentScheduleView = "week"; // 'week' ou 'month'

// === RENDERING ===

/**
 * Função principal que decide qual visualização renderizar.
 */
function renderSchedule() {
  if (currentScheduleView === 'week') {
    renderWeeklySchedule();
  } else if (currentScheduleView === 'month') {
    renderMonthlySchedule();
  }
}

/**
 * Renderiza o calendário mensal completo.
 */
function renderMonthlySchedule() {
  const container = document.getElementById("weeklySchedule");
  const navigator = document.querySelector(".week-navigator"); // Seleciona o container do navegador
  if (!container || !navigator) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Calcula o mês atual com base no offset
  const currentDate = new Date();
  currentDate.setDate(1); // Garante que estamos no dia 1 para evitar saltos de mês
  currentDate.setMonth(currentDate.getMonth() + currentMonthOffset);
  const month = currentDate.getMonth(); // 0-11
  const year = currentDate.getFullYear();

  // Atualiza o navegador
  navigator.innerHTML = `
    <button class"btn-icon" onclick="changeMonth(-1)" title="Mês Anterior">
      <i class="fas fa-chevron-left"></i>
    </button>
    <h3 id="currentMonthDisplay">${currentDate.toLocaleDateString("pt-BR", {
      month: "long",
      year: "numeric",
    })}</h3>
    <button class"btn-icon" onclick="changeMonth(1)" title="Próximo Mês">
      <i class="fas fa-chevron-right"></i>
    </button>
  `;

  // Cálculos do calendário
  const firstDayOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate(); // Dias no mês atual
  const daysInPrevMonth = new Date(year, month, 0).getDate(); // Dias no mês anterior

  // Ajusta o dia da semana (Seg=0, Dom=6)
  let startDayOfWeek = firstDayOfMonth.getDay(); // (Dom=0, Seg=1, ...)
  startDayOfWeek = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1; // (Seg=0, Dom=6)

  // Filtra todas as tarefas do mês visível
  const monthTasks = (appData.schedule || []).filter((task) => {
    const taskDate = new Date(task.date + "T00:00:00"); // Assegura fuso horário local
    return (
      taskDate.getFullYear() === year && taskDate.getMonth() === month
    );
  });

  let html = '<div class="monthly-calendar-grid">';

  // Cabeçalho (Seg, Ter...)
  const dayNames = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
  dayNames.forEach((day) => {
    html += `<div class"month-day-header">${day}</div>`;
  });

  // Células de preenchimento (mês anterior)
  for (let i = 0; i < startDayOfWeek; i++) {
    const prevMonthDay = daysInPrevMonth - startDayOfWeek + 1 + i;
    html += `<div class="month-day-cell padding">
               <span class="month-day-number">${prevMonthDay}</span>
             </div>`;
  }

  // Células do mês atual
  for (let day = 1; day <= daysInMonth; day++) {
    const currentDayDate = new Date(year, month, day);
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(
      day
    ).padStart(2, "0")}`;
    const isToday = isSameDay(currentDayDate, today);

    // Filtra tarefas para este dia específico
    const tasksInCell = monthTasks
      .filter((task) => task.date === dateStr)
      .sort((a, b) => (a.hour * 60 + (a.minute || 0)) - (b.hour * 60 + (b.minute || 0)));

    html += `<div class="month-day-cell ${isToday ? "today" : ""}" 
                 onclick="showScheduleTaskForm(null, '${dateStr}', 10)">
               <span class="month-day-number">${day}</span>
               <ul class="month-task-list">`;

    tasksInCell.forEach((task) => {
      const priorityClass = `priority-${task.priority || "medium"}`;
      const timeStr = `${String(task.hour).padStart(2, '0')}:${String(task.minute || 0).padStart(2, '0')}`;
      html += `<li class="month-task-item ${priorityClass}" 
                     onclick="event.stopPropagation(); editScheduleTask(${task.id})"
                     title="${timeStr} - ${task.title}">
                   ${task.title}
                 </li>`;
    });

    html += `</ul>
             </div>`;
  }

  // Células de preenchimento (próximo mês)
  const totalCells = startDayOfWeek + daysInMonth;
  const remainingCells = 7 - (totalCells % 7);
  if (remainingCells < 7) {
    for (let i = 1; i <= remainingCells; i++) {
      html += `<div class="month-day-cell padding">
                 <span class"month-day-number">${i}</span>
               </div>`;
    }
  }

  html += "</div>"; // Fim .monthly-calendar-grid
  container.innerHTML = html;
}

/**
 * Renderiza o cronograma semanal (visualização antiga).
 */
function renderWeeklySchedule() {
  const container = document.getElementById("weeklySchedule");
  const navigator = document.querySelector(".week-navigator");
  if (!container || !navigator) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0); // Zera hora para comparações

  // Calcula início da semana (Segunda-feira)
  const weekStart = new Date();
  const dayOfWeek = weekStart.getDay();
  const diff = weekStart.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Ajusta para Segunda
  weekStart.setDate(diff + currentWeekOffset * 7);
  weekStart.setHours(0, 0, 0, 0);

  // Calcula fim da semana (Domingo)
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  // Atualiza display do navegador da semana
  navigator.innerHTML = `
    <button class="btn-icon" onclick="changeWeek(-1)" title="Semana Anterior">
      <i class="fas fa-chevron-left"></i>
    </button>
    <h3 id="currentWeek">${formatDateShort(weekStart)} - ${formatDateShort(
    weekEnd
  )}</h3>
    <button class="btn-icon" onclick="changeWeek(1)" title="Próxima Semana">
      <i class="fas fa-chevron-right"></i>
    </button>
  `;

  const days = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
  const hours = Array.from({ length: 24 }, (_, i) => i); // 0, 1, ..., 23

  let html = '<div class="schedule-grid"><div class="schedule-grid-content">'; // Container para grid
  // Cabeçalho de Horas e Dias
  html += '<div class="schedule-header">';
  html += '<div class="schedule-time-header">Hora</div>'; // Canto superior esquerdo
  days.forEach((day, i) => {
    const currentDate = new Date(weekStart);
    currentDate.setDate(weekStart.getDate() + i);
    const isToday = isSameDay(currentDate, today);
    html += `<div class="schedule-day-header ${isToday ? "today" : ""}">
                    <div class="day-name">${day}</div>
                    <div class="day-date">${currentDate.getDate()}</div>
                 </div>`;
  });
  html += "</div>"; // Fim schedule-header

  // Linhas de Horas e Células
  hours.forEach((hour) => {
    html += '<div class="schedule-row">'; // Inicia linha lógica
    html += `<div class="schedule-time">${formatHour(hour)}</div>`; // Coluna da hora

    days.forEach((_, dayIndex) => {
      const currentDate = new Date(weekStart);
      currentDate.setDate(weekStart.getDate() + dayIndex);
      const dateStr = currentDate.toISOString().split("T")[0]; // YYYY-MM-DD

      // Filtra tarefas para esta célula (data E hora)
      const tasksInCell = (appData.schedule || [])
        .filter((task) => task.date === dateStr && task.hour === hour)
        .sort((a, b) => (a.minute || 0) - (b.minute || 0)); // Ordena por minuto

      html += `<div class="schedule-cell" data-date="${dateStr}" data-hour="${hour}" onclick="showScheduleTaskForm(null, '${dateStr}', ${hour})">`;
      tasksInCell.forEach((task) => {
        const priorityClass = `priority-${task.priority || "medium"}`;
        const timeStr = `${String(task.hour).padStart(2, "0")}:${String(
          task.minute || 0
        ).padStart(2, "0")}`;

        html += `<div class="schedule-task ${priorityClass}" 
                              data-task-id="${task.id}" 
                              onclick="event.stopPropagation(); editScheduleTask(${
                                task.id
                              })" 
                              title="Clique para editar: ${task.title}">
                            <div class="task-title">${task.title}</div>
                            <div class="task-time">${timeStr} (${
          task.duration || 1
        }h)</div>
                         </div>`;
      });
      html += "</div>"; // Fim schedule-cell
    });
    html += "</div>"; // Fim schedule-row (lógico)
  });

  html += "</div></div>"; // Fim schedule-grid-content e schedule-grid
  container.innerHTML = html;
}

/**
 * Altera a semana (para visualização semanal).
 */
function changeWeek(offset) {
  currentWeekOffset += offset;
  renderWeeklySchedule();
}

/**
 * Altera o mês (para visualização mensal).
 */
function changeMonth(offset) {
  currentMonthOffset += offset;
  renderMonthlySchedule();
}

/**
 * Alterna entre as visualizações 'week' e 'month'.
 */
function scheduleViewMode(mode) {
  currentScheduleView = mode;

  // Reseta os offsets ao trocar de modo
  currentWeekOffset = 0;
  currentMonthOffset = 0;

  // Atualiza botões
  document.querySelectorAll('#schedule .page-actions .btn-secondary')?.forEach(btn => {
      btn.classList.remove('active');
  });
  const activeBtn = document.querySelector(`#schedule .page-actions .btn-secondary[onclick="scheduleViewMode('${mode}')"]`);
  if (activeBtn) activeBtn.classList.add('active');

  renderSchedule(); // Renderiza a visualização correta
}

// === TASK FORM MANAGEMENT ===
function showScheduleTaskForm(
  id = null,
  defaultDate = null,
  defaultHour = null // defaultHour é um NÚMERO (0-23)
) {
  const form = document.getElementById("scheduleTaskForm");
  if (form) form.classList.add("open");

  const taskIdInput = document.getElementById("scheduleTaskId");
  const titleInput = document.getElementById("scheduleTaskTitle");
  const dateInput = document.getElementById("scheduleTaskDate");
  const timeInput = document.getElementById("scheduleTaskTime"); // type="time"
  const durationInput = document.getElementById("scheduleTaskDuration");
  const prioritySelect = document.getElementById("scheduleTaskPriority");
  const deleteTaskButton = document.getElementById("deleteScheduleTaskBtn");

  if (
    !form || !taskIdInput || !titleInput || !dateInput || !timeInput ||
    !durationInput || !prioritySelect || !deleteTaskButton
  ) {
    console.error("Elementos do formulário do cronograma não encontrados.");
    return;
  }
    
  if (id) {
    // Editando tarefa existente
    const task = appData.schedule.find((t) => t.id === id);
    if (!task) return;
    taskIdInput.value = task.id;
    titleInput.value = task.title;
    dateInput.value = task.date; // Formato YYYY-MM-DD
    timeInput.value = `${String(task.hour).padStart(2, '0')}:${String(task.minute || 0).padStart(2, '0')}`;
    durationInput.value = task.duration;
    prioritySelect.value = task.priority;
    deleteTaskButton.style.display = "inline-flex";
    deleteTaskButton.onclick = () => deleteScheduleTask(id);
  } else {
    // Criando nova tarefa
    taskIdInput.value = "";
    titleInput.value = "";
    dateInput.value = defaultDate || new Date().toISOString().split("T")[0]; // Data clicada ou hoje
    const hourStr = String(defaultHour !== null ? defaultHour : 19).padStart(2, '0');
    timeInput.value = `${hourStr}:00`;
    durationInput.value = "1"; // 1 hora por padrão
    prioritySelect.value = "medium";
    deleteTaskButton.style.display = "none";
    deleteTaskButton.onclick = null;
  }
}

function hideScheduleTaskForm() {
  const form = document.getElementById("scheduleTaskForm");
  if (form) form.classList.remove("open");
}

/**
 * Salva uma tarefa no cronograma.
 */
async function saveScheduleTask(
  argId = null,
  argTitle = null,
  argDate = null,
  argTime = null, // Espera "HH:MM"
  argDuration = null,
  argPriority = null
) {
  const isFromAI = argTitle !== null;
  const todayISO = new Date().toISOString().split('T')[0];

  const id = argId !== null ? argId : document.getElementById("scheduleTaskId")?.value;
  const title = argTitle !== null ? argTitle : document.getElementById("scheduleTaskTitle")?.value.trim();
  const timeValue = argTime !== null ? argTime : document.getElementById("scheduleTaskTime")?.value;
  const duration = argDuration !== null ? argDuration : parseFloat(document.getElementById("scheduleTaskDuration")?.value);
  const priority = argPriority !== null ? argPriority : document.getElementById("scheduleTaskPriority")?.value;

  let finalDate = argDate !== null ? argDate : document.getElementById("scheduleTaskDate")?.value;
  if (isFromAI && !finalDate) {
      finalDate = todayISO; 
  }

  if (!title || !finalDate || !timeValue || isNaN(duration) || duration <= 0) {
    if (!isFromAI && typeof showToast === 'function') showToast("Preencha Título, Data, Hora e Duração (>0) da tarefa.", "error");
    throw new Error("Dados inválidos. Faltando título, data, hora (HH:MM) ou duração.");
  }
  
  const [hourStr, minuteStr] = timeValue.split(':');
  const hour = parseInt(hourStr);
  const minute = parseInt(minuteStr);

  if (isNaN(hour) || isNaN(minute)) {
      if (!isFromAI && typeof showToast === 'function') showToast("Formato de hora inválido. Use HH:MM", "error");
      throw new Error("Formato de hora inválido. Use HH:MM.");
  }

  const taskData = {
    id: id ? parseInt(id) : Date.now(),
    title,
    date: finalDate,
    hour: hour,
    minute: minute,
    duration,
    priority,
    status: id ? (appData.schedule.find(t => t.id === parseInt(id)).status || 'Pendente') : 'Pendente', // Preserva o status do roadmap
    createdAt: id
      ? appData.schedule.find((t) => t.id === parseInt(id)).createdAt
      : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  try {
    if (id) {
      const index = appData.schedule.findIndex((t) => t.id === taskData.id);
      if (index > -1) {
        appData.schedule[index] = taskData;
      }
    } else {
      if (!appData.schedule) appData.schedule = [];
      appData.schedule.push(taskData);
      if (!isFromAI && typeof addXP === 'function') addXP(5, "Tarefa adicionada ao cronograma");
    }

    if (appData.settings.useSupabase && window.supabase && typeof saveItemToSupabase === "function") {
      await saveItemToSupabase("schedule", taskData);
    }
    
    await saveDataToStorage(); // Salva localmente
    renderSchedule(); // Renderiza a visualização atual (seja semana ou mês)

    if (!isFromAI) {
      hideScheduleTaskForm();
      if (typeof showToast === 'function') showToast(`Tarefa "${title}" ${id ? "atualizada" : "salva"}!`, "success");
    }
    
    return taskData; // Retorna sucesso

  } catch (error) {
    console.error("Erro ao salvar tarefa (Supabase ou Local):", error);
    if (!isFromAI && typeof showToast === 'function') {
        showToast(`Erro ao salvar: ${error.message}`, "error");
    }
    throw error;
  }
}

function editScheduleTask(id) {
  showScheduleTaskForm(id);
}

async function deleteScheduleTask(id) {
  const task = appData.schedule.find((t) => t.id === id);
  if (!task) return;

  if (confirm(`Tem certeza que deseja excluir a tarefa "${task.title}"?`)) {
    appData.schedule = appData.schedule.filter((t) => t.id !== id);

    if (appData.settings.useSupabase && window.supabase && typeof deleteItemFromSupabase === "function") {
      await deleteItemFromSupabase("schedule", id);
    }

    await saveDataToStorage();
    renderSchedule();
    hideScheduleTaskForm();
    if (typeof showToast === 'function') showToast(`Tarefa "${task.title}" excluída.`, "success");
  }
}

// === TEMPLATES ===
async function applyTemplate(templateName) {
  let newSchedule = []; 

  const today = new Date();
  const weekStart = new Date(today);
  const dayOfWeek = weekStart.getDay();
  const diff = weekStart.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
  weekStart.setDate(diff + currentWeekOffset * 7);
  weekStart.setHours(0, 0, 0, 0);

  const currentWeekDates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    currentWeekDates.push(d.toISOString().split("T")[0]);
  }

  const otherWeekTasks = (appData.schedule || []).filter(
    (task) => !currentWeekDates.includes(task.date)
  );

  if (templateName === "custom") {
    if (!confirm("Isso removerá TODAS as tarefas da semana atual. Continuar?"))
      return;
    appData.schedule = otherWeekTasks;
  } else {
    if (
      !confirm(
        `Aplicar template "${templateName}" para a semana atual? Tarefas existentes nesta semana serão REMOVIDAS.`
      )
    )
      return;

    let baseId = Date.now();
    let taskIdCounter = 0;

    switch (templateName) {
      case "intensive": // ~20h+
        for (let day = 0; day <= 4; day++) { // Seg a Sex
          const dateStr = currentWeekDates[day];
          newSchedule.push({
            id: baseId + taskIdCounter++, title: "Revisão Anki + Matemática", date: dateStr, hour: 7, minute: 0,
            duration: 1, priority: "medium", status: 'Pendente', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
          });
          newSchedule.push({
            id: baseId + taskIdCounter++, title: "Estudo Focado (Teoria/Vídeo)", date: dateStr, hour: 19, minute: 0,
            duration: 1.5, priority: "high", status: 'Pendente', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
          });
          newSchedule.push({
            id: baseId + taskIdCounter++, title: "Prática (Labs/Projetos)", date: dateStr, hour: 21, minute: 0,
            duration: 1.5, priority: "high", status: 'Pendente', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
          });
        }
        const satDate = currentWeekDates[5];
        newSchedule.push({
          id: baseId + taskIdCounter++, title: "Revisão Semanal + CTF/Labs", date: satDate, hour: 9, minute: 0,
          duration: 4, priority: "medium", status: 'Pendente', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        });
        break;
      // ... (outros cases 'moderate' e 'light' aqui) ...
       case "moderate": // ~15h
        for (let day = 0; day <= 4; day++) { // Seg a Sex
          const dateStr = currentWeekDates[day];
          newSchedule.push({
            id: baseId + taskIdCounter++, title: "Revisão Anki", date: dateStr, hour: 7, minute: 0,
            duration: 0.5, priority: "medium", status: 'Pendente', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
          });
          newSchedule.push({
            id: baseId + taskIdCounter++, title: "Estudo Principal", date: dateStr, hour: 19, minute: 0,
            duration: 2, priority: "high", status: 'Pendente', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
          });
        }
        const satDateMod = currentWeekDates[5];
        newSchedule.push({
          id: baseId + taskIdCounter++, title: "Prática Livre", date: satDateMod, hour: 10, minute: 0,
          duration: 2.5, priority: "medium", status: 'Pendente', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        });
        break;

      case "light": // ~10h
        for (let day = 0; day <= 3; day++) { // Seg a Qui
          const dateStr = currentWeekDates[day];
          newSchedule.push({
            id: baseId + taskIdCounter++, title: "Estudo Leve", date: dateStr, hour: 20, minute: 0,
            duration: 1.5, priority: "low", status: 'Pendente', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
          });
        }
        const satDateLight = currentWeekDates[5];
        newSchedule.push({
          id: baseId + taskIdCounter++, title: "Revisão / Estudo Leve", date: satDateLight, hour: 10, minute: 0,
          duration: 2, priority: "low", status: 'Pendente', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        });
        break;
    }
    appData.schedule = [...otherWeekTasks, ...newSchedule];
  }

  // Sincroniza com Supabase
  if (
    appData.settings.useSupabase &&
    window.supabase &&
    typeof deleteItemFromSupabase === "function" &&
    typeof saveItemToSupabase === "function"
  ) {
    if (typeof showLoading === 'function') showLoading("Sincronizando cronograma...");
    try {
      const deletePromises = currentWeekDates.map((date) => {
        // Deleta apenas onde o user_id bate
        const userId = sessionStorage.getItem('rias_user_id');
        if (!userId) return Promise.resolve();
        return supabase.from("schedule").delete().eq("date", date).eq('user_id', userId);
      });
      await Promise.allSettled(deletePromises);

      if (newSchedule.length > 0) {
        const userId = sessionStorage.getItem('rias_user_id');
        if (userId) {
          const tasksToInsert = newSchedule.map(({ id, ...rest }) => ({
            ...rest,
            user_id: userId // Garante que o user_id está em todas as novas tarefas
          }));
          const { error: insertError } = await supabase
            .from("schedule")
            .insert(tasksToInsert);
          if (insertError) throw insertError;
        }
      }
      console.log("Cronograma da semana sincronizado com Supabase.");
    } catch (error) {
      console.error("Erro ao sincronizar template do cronograma:", error);
      if (typeof showToast === 'function') showToast(`Erro ao salvar template: ${error.message}`, "error");
    } finally {
      if (typeof hideLoading === 'function') hideLoading();
    }
  }

  await saveDataToStorage(); // Salva localmente
  renderSchedule();
  if (typeof showToast === 'function') showToast(`Template "${templateName}" aplicado!`, "success");
}

// === HELPERS ===
function formatDateShort(date) {
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function formatHour(hour) {
  return `${hour.toString().padStart(2, "0")}:00`;
}

function isSameDay(d1, d2) {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

// === EXPORTS ===
window.renderSchedule = renderSchedule; // Renderizador principal
window.renderWeeklySchedule = renderWeeklySchedule;
window.renderMonthlySchedule = renderMonthlySchedule; // NOVO
window.changeWeek = changeWeek;
window.changeMonth = changeMonth; // NOVO
window.scheduleViewMode = scheduleViewMode;
window.showScheduleTaskForm = showScheduleTaskForm;
window.hideScheduleTaskForm = hideScheduleTaskForm;
window.saveScheduleTask = saveScheduleTask;
window.editScheduleTask = editScheduleTask;
window.deleteScheduleTask = deleteScheduleTask;
window.applyTemplate = applyTemplate;

console.log("✅ Módulo Schedule (v6.0 - Calendário Mensal) carregado.");