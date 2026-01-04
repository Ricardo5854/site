// ================================
// MODULE V6.1 - ANALYTICS.JS (GUIA DE FOCO ATIVADO)
// Lógica da aba Analytics (Gráficos, Heatmap, Rias Focus)
// ATUALIZADO: renderRiasAnalysis agora chama a IA.
// ================================

// Variáveis globais para os gráficos para evitar recriação
let hoursChartInstance = null;
let labsChartInstance = null;
let flashcardsChartInstance = null;
let heatmapInstance = null;

/**
 * Função principal chamada pelo ui.js ao abrir a aba Analytics.
 */
async function renderAnalyticsDashboard() {
  // Garante que os módulos necessários (Chart.js, Cal-Heatmap) estejam prontos
  if (typeof Chart === 'undefined' || typeof CalHeatmap === 'undefined') {
    showToast("Bibliotecas de gráfico (Chart.js, CalHeatmap) não carregaram.", "error");
    return;
  }

  // Renderiza todos os componentes da aba
  renderRiasAnalysis(); // ✅ AGORA É ASYNC
  renderProductivityHeatmap(); // ✅ Nomeado corretamente
  renderHoursChart();
  renderLabsChart();
  renderFlashcardsChart();
}

// ========================================
// ✅ Feature: Guia de Foco (Rias Analysis)
// ========================================
async function renderRiasAnalysis() {
  const container = document.getElementById("riasAnalyticsCard");
  if (!container) return;

  container.innerHTML = `<div class="card-header"><h3><i class="fas fa-brain"></i> Análise da Rias</h3></div><p class="text-muted text-center" style="padding: 1rem;">🧠 Rias está analisando seu progresso da última semana...</p>`;

  try {
    // 1. Coletar metadados da última semana
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const logsLastWeek = (appData.dailyLogs || []).filter(log => new Date(log.date) > oneWeekAgo);
    const errorsLastWeek = (appData.errors || []).filter(err => new Date(err.createdAt) > oneWeekAgo);
    
    const totalHours = logsLastWeek.reduce((sum, log) => sum + (log.duration || 0), 0) / 60;
    const labsCompleted = (appData.labs || []).filter(l => l.completedDate && new Date(l.completedDate) > oneWeekAgo).length;
    
    // 2. Montar o resumo para a IA
    const dataSummary = {
      totalHoursLastWeek: totalHours.toFixed(1),
      labsCompletedLastWeek: labsCompleted,
      errorsLoggedLastWeek: errorsLastWeek.length,
      mostCommonErrorTopics: [...new Set(errorsLastWeek.map(e => e.topic))].slice(0, 3), // Top 3 tópicos de erro
      pomodorosLastWeek: (appData.pomodoros || []).filter(p => p.date && new Date(p.date) > oneWeekAgo && p.completed).length,
      currentStreak: appData.user.streak
    };

    // 3. Chamar a IA (usando a função global de ai-mentor.js)
    if (typeof window.getRiasAnalysis !== 'function') {
      throw new Error("Função getRiasAnalysis não encontrada (ai-mentor.js).");
    }
    
    // ✅ CHAMADA REAL À IA
    const analysisText = await window.getRiasAnalysis(dataSummary);
    
    // 4. Exibir a análise da Rias
    container.innerHTML = `
        <div class="card-header"><h3><i class="fas fa-brain"></i> Análise da Rias</h3></div>
        <div class="rias-analysis-content" style="padding: 0 1.5rem 1.5rem;">
          <p class="text-primary" style="font-size: 1.1rem; line-height: 1.6; font-style: italic; border-left: 3px solid var(--accent-purple); padding-left: 1rem;">
            "${analysisText.replace(/\n/g, '<br>')}"
          </p>
          <p class="text-muted" style="font-size: 0.9rem; margin-top: 1rem;">
            Esta análise foi gerada pela IA com base nos seus dados da última semana.
          </p>
        </div>
    `;

  } catch (error) {
    console.error("Erro ao gerar análise da Rias:", error);
    container.innerHTML = `<div class="card-header"><h3><i class="fas fa-brain"></i> Análise da Rias</h3></div><p class="text-danger" style="padding: 1rem;">Erro ao carregar análise: ${error.message}</p>`;
  }
}


// ========================================
// ✅ Feature: Heatmap de Produtividade (7x24)
// ========================================
function renderProductivityHeatmap() {
  const container = document.getElementById("productivity-heatmap-container");
  if (!container) return;
  
  container.innerHTML = ""; // Limpa o container

  // 1. Criar a matriz 7x24 (Dias x Horas)
  // Matriz[dia_da_semana][hora] = total_minutos
  const heatmapMatrix = Array.from({ length: 7 }, () => Array(24).fill(0));
  let maxMinutes = 0; // Para normalizar a cor

  // 2. Processar dados do dailyLogs (últimos 7 dias)
  const today = new Date();
  const sevenDaysAgo = new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000); // 6 dias atrás + hoje = 7 dias
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const logsLastWeek = (appData.dailyLogs || []).filter(log => new Date(log.date) >= sevenDaysAgo);

  logsLastWeek.forEach(log => {
    const logDate = new Date(log.date);
    const dayOfWeek = logDate.getDay(); // Domingo = 0, Sábado = 6
    const hour = log.hour; // Hora (0-23)
    const duration = log.duration || 0;

    if (hour !== undefined && hour >= 0 && hour <= 23) {
      heatmapMatrix[dayOfWeek][hour] += duration;
      if (heatmapMatrix[dayOfWeek][hour] > maxMinutes) {
        maxMinutes = heatmapMatrix[dayOfWeek][hour];
      }
    }
  });

  // 3. Renderizar o HTML do Heatmap
  let html = '<div class="productivity-heatmap-wrapper">';
  
  // Cabeçalho (Horas)
  html += '<div class="heatmap-header-row">';
  html += '<div class="heatmap-corner"></div>'; // Canto
  for (let h = 0; h < 24; h += 2) { // Mostra horas pares
    html += `<div class="heatmap-hour-label" style="grid-column: span 2">${String(h).padStart(2, '0')}h</div>`;
  }
  html += '</div>';

  // Linhas (Dias)
  const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  for (let d = 0; d < 7; d++) {
    html += `<div class="heatmap-day-label">${days[d]}</div>`; // Label do Dia
    
    // Células de Hora
    for (let h = 0; h < 24; h++) {
      const minutes = heatmapMatrix[d][h];
      const intensity = maxMinutes > 0 ? (minutes / Math.max(maxMinutes, 60)) : 0; // Normaliza (pelo menos 1h de max)
      
      let colorClass = 'intensity-0';
      if (intensity > 0.8) colorClass = 'intensity-4';
      else if (intensity > 0.6) colorClass = 'intensity-3';
      else if (intensity > 0.3) colorClass = 'intensity-2';
      else if (intensity > 0) colorClass = 'intensity-1';
      
      html += `<div class="heatmap-cell ${colorClass}" title="${days[d]}, ${h}h: ${minutes} min"></div>`;
    }
  }
  
  html += '</div>'; // Fim do wrapper
  
  // Legenda
  html += `
    <div class="heatmap-legend">
      <span>Menos</span>
      <div class="heatmap-cell intensity-0"></div>
      <div class="heatmap-cell intensity-1"></div>
      <div class="heatmap-cell intensity-2"></div>
      <div class="heatmap-cell intensity-3"></div>
      <div class="heatmap-cell intensity-4"></div>
      <span>Mais</span>
    </div>
  `;
  
  container.innerHTML = html;
}


// ========================================
// Funções Antigas dos Gráficos (Chart.js)
// ========================================

function renderHoursChart() {
  const ctx = document.getElementById("hoursChart");
  if (!ctx) return;

  const logs = appData.dailyLogs || [];
  const hoursByActivity = logs.reduce((acc, log) => {
    const activity = log.activity || "Outro"; // Nome da atividade
    acc[activity] = (acc[activity] || 0) + (log.duration || 0) / 60;
    return acc;
  }, {});

  const labels = Object.keys(hoursByActivity);
  const data = Object.values(hoursByActivity);

  if (hoursChartInstance) hoursChartInstance.destroy();
  hoursChartInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Horas por Atividade",
          data: data,
          backgroundColor: [
            "var(--accent-cyber)",
            "var(--accent-purple)",
            "var(--accent-blue)",
            "var(--accent-pink)",
            "var(--accent-orange)",
          ],
          borderColor: "var(--bg-secondary)",
          borderWidth: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: "var(--text-secondary)" },
        },
      },
    },
  });
}

function renderLabsChart() {
  const ctx = document.getElementById("labsChart");
  if (!ctx) return;

  const labs = appData.labs || [];
  const stats = {
    Pendente: labs.filter((l) => l.status === "Pendente").length,
    Cursando: labs.filter((l) => l.status === "Cursando").length,
    Completo: labs.filter((l) => l.status === "Completo").length,
  };

  if (labsChartInstance) labsChartInstance.destroy();
  labsChartInstance = new Chart(ctx, {
    type: "pie",
    data: {
      labels: ["Pendente", "Cursando", "Completo"],
      datasets: [
        {
          label: "Status dos Labs",
          data: [stats.Pendente, stats.Cursando, stats.Completo],
          backgroundColor: [
            "var(--accent-orange)",
            "var(--accent-blue)",
            "var(--accent-cyber)",
          ],
          borderColor: "var(--bg-secondary)",
          borderWidth: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: "var(--text-secondary)" },
        },
      },
    },
  });
}

function renderFlashcardsChart() {
  const ctx = document.getElementById("flashcardsChart");
  if (!ctx) return;

  const cards = appData.flashcards || [];
  const now = Date.now();
  const stats = {
    Novos: cards.filter(c => (c.reviews || 0) === 0).length,
    Aprendendo: cards.filter(c => (c.reviews || 0) > 0 && (c.interval || 1) < 7).length,
    Dominados: cards.filter(c => (c.interval || 1) >= 7).length,
    ParaRevisar: cards.filter(c => (c.nextReview || 0) <= now).length,
  };

  if (flashcardsChartInstance) flashcardsChartInstance.destroy();
  flashcardsChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["Novos", "Aprendendo", "Dominados", "A Revisar (Hoje)"],
      datasets: [
        {
          label: "Status dos Flashcards",
          data: [stats.Novos, stats.Aprendendo, stats.Dominados, stats.ParaRevisar],
          backgroundColor: [
            "var(--accent-blue)",
            "var(--accent-orange)",
            "var(--accent-cyber)",
            "var(--accent-pink)",
          ],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        y: {
          ticks: { color: "var(--text-secondary)" },
          grid: { color: "var(--border-secondary)" },
        },
        x: {
          ticks: { color: "var(--text-secondary)" },
          grid: { display: false },
        },
      },
    },
  });
}

// Exporta a função principal que o ui.js chamará
window.renderAnalyticsDashboard = renderAnalyticsDashboard;
window.renderProductivityHeatmap = renderProductivityHeatmap; // Exporta para o stats.js