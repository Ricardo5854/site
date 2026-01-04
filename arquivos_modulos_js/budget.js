// ================================
// CENTRO FINANCEIRO REVOLUCIONADO V5.1 💰
// VERSÃO BLINDADA - GARANTIA TOTAL
// ================================

// Garante estrutura global IMEDIATAMENTE
(function() {
  if (typeof window.appData === 'undefined') {
    window.appData = {};
  }
  
  if (!window.appData.budget) {
    console.log("🛡️ Budget: Criando estrutura inicial...");
    window.appData.budget = {
      balance: 0,
      income: 0,
      expense: 0,
      transactions: [],
      accounts: [
        { id: 1, name: "Banco Principal", type: "bank", balance: 0, icon: "fa-university" },
        { id: 2, name: "Carteira", type: "cash", balance: 0, icon: "fa-wallet" },
        { id: 3, name: "Investimentos", type: "investment", balance: 0, icon: "fa-chart-line" },
        { id: 4, name: "Poupança", type: "savings", balance: 0, icon: "fa-piggy-bank" }
      ],
      categories: {
        expense: ["Moradia", "Alimentação", "Transporte", "Saúde", "Educação", "Faculdade", "Cursos Online", "Livros e Materiais", "Lazer", "Assinaturas", "Tecnologia", "Vestuário", "Contas", "Outros"],
        income: ["Salário", "Freelance", "Investimentos", "Bolsa", "Ajuda Familiar", "Prêmios", "Vendas", "Outros"]
      },
      investments: [],
      financialGoals: [],
      budgets: {},
      monthlyGoal: 0,
      education: { tuition: [], courses: [], books: [], totalSpent: 0 },
      recurringExpenses: [],
      recurringIncomes: []
    };
  }
})();

function initBudgetData() {
  console.log("🛡️ initBudgetData chamado");
  
  if (!window.appData) window.appData = {};
  
  if (!window.appData.budget || typeof window.appData.budget !== 'object') {
    console.log("⚠️ Recriando Budget...");
    window.appData.budget = {
      balance: 0,
      income: 0,
      expense: 0,
      transactions: [],
      accounts: [
        { id: 1, name: "Banco Principal", type: "bank", balance: 0, icon: "fa-university" },
        { id: 2, name: "Carteira", type: "cash", balance: 0, icon: "fa-wallet" },
        { id: 3, name: "Investimentos", type: "investment", balance: 0, icon: "fa-chart-line" },
        { id: 4, name: "Poupança", type: "savings", balance: 0, icon: "fa-piggy-bank" }
      ],
      categories: {
        expense: ["Moradia", "Alimentação", "Transporte", "Saúde", "Educação", "Faculdade", "Cursos Online", "Livros e Materiais", "Lazer", "Assinaturas", "Tecnologia", "Vestuário", "Contas", "Outros"],
        income: ["Salário", "Freelance", "Investimentos", "Bolsa", "Ajuda Familiar", "Prêmios", "Vendas", "Outros"]
      },
      investments: [],
      financialGoals: [],
      budgets: {},
      monthlyGoal: 0,
      education: { tuition: [], courses: [], books: [], totalSpent: 0 },
      recurringExpenses: [],
      recurringIncomes: []
    };
  }
  
  // VERIFICAÇÕES DEFENSIVAS
  if (!Array.isArray(window.appData.budget.transactions)) window.appData.budget.transactions = [];
  if (!Array.isArray(window.appData.budget.accounts)) {
    window.appData.budget.accounts = [
      { id: 1, name: "Banco Principal", type: "bank", balance: 0, icon: "fa-university" },
      { id: 2, name: "Carteira", type: "cash", balance: 0, icon: "fa-wallet" }
    ];
  }
  if (!Array.isArray(window.appData.budget.investments)) window.appData.budget.investments = [];
  if (!Array.isArray(window.appData.budget.financialGoals)) window.appData.budget.financialGoals = [];
  if (!window.appData.budget.education) window.appData.budget.education = { tuition: [], courses: [], books: [], totalSpent: 0 };
  if (!Array.isArray(window.appData.budget.recurringExpenses)) window.appData.budget.recurringExpenses = [];
  if (!Array.isArray(window.appData.budget.recurringIncomes)) window.appData.budget.recurringIncomes = [];
  if (!window.appData.budget.categories) {
    window.appData.budget.categories = {
      expense: ["Moradia", "Alimentação", "Transporte", "Saúde", "Educação", "Outros"],
      income: ["Salário", "Freelance", "Outros"]
    };
  }
  
  console.log("✅ Budget estrutura garantida:", window.appData.budget);
}

function renderBudgetTab() {
  console.log("💰 Renderizando Budget...");
  initBudgetData();
  
  const container = document.getElementById("budget");
  if (!container) {
    console.error("❌ Container 'budget' não encontrado!");
    return;
  }

  calculateBudgetTotals();
  const finance = window.appData.budget;
  
  // VERIFICAÇÃO CRÍTICA
  if (!finance) {
    console.error("❌ finance está undefined!");
    container.innerHTML = '<div class="error-state"><h2>Erro ao carregar finanças</h2><button onclick="location.reload()">Recarregar</button></div>';
    return;
  }
  
  if (!Array.isArray(finance.accounts)) {
    console.error("❌ finance.accounts não é array!", finance.accounts);
    finance.accounts = [
      { id: 1, name: "Banco Principal", type: "bank", balance: 0, icon: "fa-university" },
      { id: 2, name: "Carteira", type: "cash", balance: 0, icon: "fa-wallet" }
    ];
  }
  
  console.log("✅ finance.accounts OK:", finance.accounts.length, "contas");
  
  const currentMonth = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  container.innerHTML = `
    <div class="page-header">
      <h1><i class="fas fa-wallet"></i> Centro Financeiro <span class="version-badge">v5.1</span></h1>
      <div class="page-actions">
        <button class="btn btn-secondary" onclick="exportBudgetPDF()">
          <i class="fas fa-file-pdf"></i> Exportar PDF
        </button>
        <button class="btn btn-secondary" onclick="showRiasImportDialog()">
          <i class="fas fa-robot"></i> Importar com Rias
        </button>
        <button class="btn btn-primary" onclick="showTransactionForm()">
          <i class="fas fa-plus"></i> Nova Transação
        </button>
      </div>
    </div>

    <div class="budget-summary-grid">
      <div class="budget-card balance">
        <div class="b-icon"><i class="fas fa-landmark"></i></div>
        <div class="b-info">
          <span>Saldo Total</span>
          <h2 class="${finance.balance >= 0 ? 'text-success' : 'text-danger'}" id="totalBalance">R$ ${(finance.balance || 0).toFixed(2)}</h2>
        </div>
      </div>
      <div class="budget-card income">
        <div class="b-icon"><i class="fas fa-arrow-up"></i></div>
        <div class="b-info">
          <span>Receitas (${currentMonth})</span>
          <h2 class="text-success" id="monthIncome">R$ ${(finance.income || 0).toFixed(2)}</h2>
        </div>
      </div>
      <div class="budget-card expense">
        <div class="b-icon"><i class="fas fa-arrow-down"></i></div>
        <div class="b-info">
          <span>Despesas (${currentMonth})</span>
          <h2 class="text-danger" id="monthExpense">R$ ${(finance.expense || 0).toFixed(2)}</h2>
        </div>
      </div>
      <div class="budget-card savings">
        <div class="b-icon"><i class="fas fa-piggy-bank"></i></div>
        <div class="b-info">
          <span>Taxa de Poupança</span>
          <h2 class="${getSavingsRate() > 20 ? 'text-success' : 'text-warning'}">${getSavingsRate().toFixed(0)}%</h2>
        </div>
      </div>
      <div class="budget-card investment">
        <div class="b-icon"><i class="fas fa-chart-line"></i></div>
        <div class="b-info">
          <span>Total Investido</span>
          <h2 class="text-info" id="totalInvested">R$ ${(finance.investments || []).reduce((s, i) => s + parseFloat(i.amount || 0), 0).toFixed(2)}</h2>
        </div>
      </div>
      <div class="budget-card education">
        <div class="b-icon"><i class="fas fa-graduation-cap"></i></div>
        <div class="b-info">
          <span>Educação (Ano)</span>
          <h2 class="text-purple" id="totalEducation">R$ ${(finance.education?.totalSpent || 0).toFixed(2)}</h2>
        </div>
      </div>
    </div>

    <div class="budget-tabs">
      <button class="budget-tab-btn active" data-section="overview" onclick="switchBudgetSection('overview')">
        <i class="fas fa-tachometer-alt"></i> Visão Geral
      </button>
      <button class="budget-tab-btn" data-section="accounts" onclick="switchBudgetSection('accounts')">
        <i class="fas fa-university"></i> Contas
      </button>
      <button class="budget-tab-btn" data-section="investments" onclick="switchBudgetSection('investments')">
        <i class="fas fa-chart-line"></i> Investimentos
      </button>
      <button class="budget-tab-btn" data-section="education" onclick="switchBudgetSection('education')">
        <i class="fas fa-graduation-cap"></i> Educação
      </button>
      <button class="budget-tab-btn" data-section="goals" onclick="switchBudgetSection('goals')">
        <i class="fas fa-bullseye"></i> Metas
      </button>
      <button class="budget-tab-btn" data-section="recurring" onclick="switchBudgetSection('recurring')">
        <i class="fas fa-redo-alt"></i> Recorrentes
      </button>
      <button class="budget-tab-btn" data-section="analysis" onclick="switchBudgetSection('analysis')">
        <i class="fas fa-chart-pie"></i> Análises
      </button>
    </div>

    <div id="budgetSectionContent"></div>

    <div class="modal-overlay" id="transactionOverlay" onclick="hideTransactionForm()" style="display: none;"></div>
    <div class="card inline-form" id="transactionForm" style="display: none;">
      <div class="card-header">
        <h3><i class="fas fa-coins"></i> Registrar Transação</h3>
        <button class="btn-icon" onclick="hideTransactionForm()"><i class="fas fa-times"></i></button>
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>Tipo</label>
          <select id="transType" class="form-select" onchange="updateCategoryOptions()">
            <option value="expense">📉 Despesa</option>
            <option value="income">📈 Receita</option>
          </select>
        </div>
        <div class="form-group">
          <label>Conta</label>
          <select id="transAccount" class="form-select">
            ${(finance.accounts || []).map(acc => `<option value="${acc.id}">${acc.name}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>Valor (R$)</label>
          <input type="number" id="transAmount" class="form-input" step="0.01" placeholder="0.00">
        </div>
        <div class="form-group">
          <label>Categoria</label>
          <select id="transCategory" class="form-select">
            ${(finance.categories?.expense || []).map(c => `<option value="${c}">${c}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Descrição</label>
        <input type="text" id="transTitle" class="form-input" placeholder="Ex: Mensalidade Faculdade">
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>Data</label>
          <input type="date" id="transDate" class="form-input" value="${new Date().toISOString().split('T')[0]}">
        </div>
        <div class="form-group">
          <label>
            <input type="checkbox" id="transRecurring"> Recorrente
          </label>
        </div>
      </div>
      <button class="btn btn-primary" onclick="addTransaction()">
        <i class="fas fa-check"></i> Confirmar
      </button>
    </div>
  `;

  switchBudgetSection('overview');
}

function switchBudgetSection(section) {
  const buttons = document.querySelectorAll('.budget-tab-btn');
  buttons.forEach(btn => btn.classList.remove('active'));
  const activeBtn = document.querySelector(`[data-section="${section}"]`);
  if (activeBtn) activeBtn.classList.add('active');

  const content = document.getElementById('budgetSectionContent');
  if (!content) return;

  switch(section) {
    case 'overview':
      renderOverviewSection(content);
      break;
    case 'accounts':
      renderAccountsSection(content);
      break;
    case 'investments':
      renderInvestmentsSection(content);
      break;
    case 'education':
      renderEducationSection(content);
      break;
    case 'goals':
      renderGoalsSection(content);
      break;
    case 'recurring':
      renderRecurringSection(content);
      break;
    case 'analysis':
      renderAnalysisSection(content);
      break;
  }
}

function renderOverviewSection(container) {
  const finance = window.appData.budget;
  const recent = (finance.transactions || []).slice(-10).reverse();

  container.innerHTML = `
    <div class="budget-section-grid">
      <div class="budget-section-card">
        <h3><i class="fas fa-history"></i> Transações Recentes</h3>
        <div class="transactions-list">
          ${recent.length === 0 ? '<p class="empty-state">Nenhuma transação registrada. Clique em "Nova Transação" para começar.</p>' : 
            recent.map((t, idx) => `
              <div class="transaction-item ${t.type}">
                <div class="trans-icon">
                  <i class="fas ${t.type === 'income' ? 'fa-arrow-up' : 'fa-arrow-down'}"></i>
                </div>
                <div class="trans-info">
                  <div class="trans-title">${t.title}</div>
                  <div class="trans-meta">
                    <span>${new Date(t.date).toLocaleDateString('pt-BR')}</span>
                    <span>${t.category}</span>
                  </div>
                </div>
                <div class="trans-amount ${t.type}">
                  ${t.type === 'income' ? '+' : '-'} R$ ${parseFloat(t.amount).toFixed(2)}
                </div>
                <button class="btn-icon" onclick="deleteTransaction(${(finance.transactions || []).length - 10 + idx})">
                  <i class="fas fa-trash"></i>
                </button>
              </div>
            `).join('')
          }
        </div>
      </div>

      <div class="budget-section-card">
        <h3><i class="fas fa-chart-bar"></i> Distribuição de Despesas</h3>
        <canvas id="expenseCategoryChart" height="250"></canvas>
      </div>

      <div class="budget-section-card">
        <h3><i class="fas fa-money-bill-trend-up"></i> Fluxo de Caixa (6 meses)</h3>
        <canvas id="cashFlowChart" height="200"></canvas>
      </div>
    </div>
  `;

  setTimeout(() => {
    renderExpenseCategoryChart();
    renderCashFlowChart();
  }, 100);
}

function renderAccountsSection(container) {
  const accounts = window.appData.budget.accounts || [];

  container.innerHTML = `
    <div class="accounts-grid">
      ${accounts.map(acc => `
        <div class="account-card">
          <div class="account-header">
            <i class="fas ${acc.icon} fa-2x"></i>
            <h3>${acc.name}</h3>
          </div>
          <div class="account-balance">
            <span>Saldo</span>
            <h2 class="${(acc.balance || 0) >= 0 ? 'text-success' : 'text-danger'}">
              R$ ${(acc.balance || 0).toFixed(2)}
            </h2>
          </div>
          <div class="account-type">${getAccountTypeLabel(acc.type)}</div>
          <button class="btn btn-sm btn-secondary" onclick="editAccount(${acc.id})">
            <i class="fas fa-edit"></i> Editar
          </button>
        </div>
      `).join('')}
      <div class="account-card add-account" onclick="showAddAccountForm()">
        <i class="fas fa-plus fa-3x"></i>
        <p>Adicionar Conta</p>
      </div>
    </div>
  `;
}

function renderInvestmentsSection(container) {
  const investments = window.appData.budget.investments || [];
  const totalInvested = investments.reduce((sum, inv) => sum + parseFloat(inv.amount || 0), 0);
  const totalCurrent = investments.reduce((sum, inv) => sum + parseFloat(inv.currentValue || inv.amount || 0), 0);
  const returns = totalCurrent - totalInvested;
  const returnsPct = totalInvested > 0 ? ((returns / totalInvested) * 100) : 0;

  container.innerHTML = `
    <div class="investments-summary">
      <div class="inv-stat">
        <span>Total Investido</span>
        <h3 class="text-info">R$ ${totalInvested.toFixed(2)}</h3>
      </div>
      <div class="inv-stat">
        <span>Valor Atual</span>
        <h3 class="text-success">R$ ${totalCurrent.toFixed(2)}</h3>
      </div>
      <div class="inv-stat">
        <span>Rendimento</span>
        <h3 class="${returns >= 0 ? 'text-success' : 'text-danger'}">
          ${returns >= 0 ? '+' : ''} R$ ${returns.toFixed(2)} (${returnsPct.toFixed(1)}%)
        </h3>
      </div>
    </div>

    <button class="btn btn-primary mb-3" onclick="showInvestmentForm()">
      <i class="fas fa-plus"></i> Adicionar Investimento
    </button>

    <div class="investments-list">
      ${investments.length === 0 ? '<p class="empty-state">Nenhum investimento registrado</p>' :
        investments.map((inv, idx) => {
          const profit = parseFloat(inv.currentValue || inv.amount) - parseFloat(inv.amount);
          const profitPct = (profit / parseFloat(inv.amount)) * 100;
          return `
            <div class="investment-item">
              <div class="inv-icon">
                <i class="fas fa-chart-line"></i>
              </div>
              <div class="inv-info">
                <h4>${inv.name}</h4>
                <span class="inv-type">${inv.type}</span>
                <span class="inv-date">Desde ${new Date(inv.date).toLocaleDateString('pt-BR')}</span>
              </div>
              <div class="inv-values">
                <div>
                  <span>Investido</span>
                  <strong>R$ ${parseFloat(inv.amount).toFixed(2)}</strong>
                </div>
                <div>
                  <span>Atual</span>
                  <strong>R$ ${parseFloat(inv.currentValue || inv.amount).toFixed(2)}</strong>
                </div>
                <div>
                  <span>Rendimento</span>
                  <strong class="${profit >= 0 ? 'text-success' : 'text-danger'}">
                    ${profit >= 0 ? '+' : ''}${profitPct.toFixed(1)}%
                  </strong>
                </div>
              </div>
              <button class="btn-icon" onclick="updateInvestmentValue(${idx})">
                <i class="fas fa-sync"></i>
              </button>
              <button class="btn-icon" onclick="deleteInvestment(${idx})">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          `;
        }).join('')
      }
    </div>
  `;
}

function renderEducationSection(container) {
  const edu = window.appData.budget.education || { tuition: [], courses: [], books: [], totalSpent: 0 };
  const currentYear = new Date().getFullYear();
  
  const yearTotal = (window.appData.budget.transactions || [])
    .filter(t => t.type === 'expense' && 
      ['Educação', 'Faculdade', 'Cursos Online', 'Livros e Materiais'].includes(t.category) &&
      new Date(t.date).getFullYear() === currentYear)
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  container.innerHTML = `
    <div class="education-summary">
      <div class="edu-stat">
        <i class="fas fa-graduation-cap fa-2x"></i>
        <div>
          <span>Total Educação (${currentYear})</span>
          <h3>R$ ${yearTotal.toFixed(2)}</h3>
        </div>
      </div>
    </div>

    <div class="education-tabs">
      <button class="edu-tab-btn active" onclick="switchEducationTab('tuition')">
        <i class="fas fa-university"></i> Faculdade
      </button>
      <button class="edu-tab-btn" onclick="switchEducationTab('courses')">
        <i class="fas fa-video"></i> Cursos Online
      </button>
      <button class="edu-tab-btn" onclick="switchEducationTab('books')">
        <i class="fas fa-book"></i> Livros
      </button>
    </div>

    <div id="educationTabContent"></div>
  `;

  switchEducationTab('tuition');
}

function switchEducationTab(tab) {
  const buttons = document.querySelectorAll('.edu-tab-btn');
  buttons.forEach(btn => btn.classList.remove('active'));
  event.target.closest('.edu-tab-btn')?.classList.add('active');

  const content = document.getElementById('educationTabContent');
  if (!content) return;

  const transactions = (window.appData.budget.transactions || []).filter(t => {
    if (tab === 'tuition') return t.category === 'Faculdade';
    if (tab === 'courses') return t.category === 'Cursos Online';
    if (tab === 'books') return t.category === 'Livros e Materiais';
    return false;
  }).reverse();

  const total = transactions.reduce((sum, t) => sum + parseFloat(t.amount), 0);

  content.innerHTML = `
    <div class="edu-content">
      <div class="edu-header">
        <h3>Total: R$ ${total.toFixed(2)}</h3>
        <button class="btn btn-primary" onclick="addEducationExpense('${tab}')">
          <i class="fas fa-plus"></i> Adicionar
        </button>
      </div>
      <div class="education-list">
        ${transactions.length === 0 ? '<p class="empty-state">Nenhum registro</p>' :
          transactions.map(t => `
            <div class="education-item">
              <div class="edu-info">
                <h4>${t.title}</h4>
                <span>${new Date(t.date).toLocaleDateString('pt-BR')}</span>
              </div>
              <div class="edu-amount">R$ ${parseFloat(t.amount).toFixed(2)}</div>
            </div>
          `).join('')
        }
      </div>
    </div>
  `;
}

window.addEducationExpense = function(type) {
  let category = '';
  if (type === 'tuition') category = 'Faculdade';
  else if (type === 'courses') category = 'Cursos Online';
  else if (type === 'books') category = 'Livros e Materiais';

  document.getElementById('transType').value = 'expense';
  document.getElementById('transCategory').value = category;
  updateCategoryOptions();
  showTransactionForm();
};

function renderGoalsSection(container) {
  const goals = window.appData.budget.financialGoals || [];

  container.innerHTML = `
    <button class="btn btn-primary mb-3" onclick="showFinancialGoalForm()">
      <i class="fas fa-plus"></i> Nova Meta
    </button>

    <div class="financial-goals-list">
      ${goals.length === 0 ? '<p class="empty-state">Nenhuma meta financeira. Defina seus objetivos!</p>' :
        goals.map((goal, idx) => {
          const progress = (goal.currentAmount / goal.targetAmount) * 100;
          const daysLeft = Math.ceil((new Date(goal.deadline) - new Date()) / (1000 * 60 * 60 * 24));
          return `
            <div class="financial-goal-item">
              <div class="goal-header">
                <h4>${goal.name}</h4>
                <span class="goal-deadline">${daysLeft > 0 ? daysLeft + ' dias' : 'Vencida'}</span>
              </div>
              <div class="goal-progress-bar">
                <div class="goal-progress-fill" style="width: ${Math.min(progress, 100)}%"></div>
              </div>
              <div class="goal-stats">
                <span>R$ ${goal.currentAmount.toFixed(2)} / R$ ${goal.targetAmount.toFixed(2)}</span>
                <span>${progress.toFixed(0)}%</span>
              </div>
              <div class="goal-actions">
                <button class="btn btn-sm btn-secondary" onclick="addToGoal(${idx})">
                  <i class="fas fa-plus"></i> Adicionar
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteFinancialGoal(${idx})">
                  <i class="fas fa-trash"></i>
                </button>
              </div>
            </div>
          `;
        }).join('')
      }
    </div>
  `;
}

function renderRecurringSection(container) {
  const expenses = window.appData.budget.recurringExpenses || [];
  const incomes = window.appData.budget.recurringIncomes || [];

  container.innerHTML = `
    <div class="recurring-section">
      <div class="recurring-block">
        <h3><i class="fas fa-arrow-down text-danger"></i> Despesas Recorrentes</h3>
        <button class="btn btn-primary btn-sm mb-2" onclick="showRecurringForm('expense')">
          <i class="fas fa-plus"></i> Adicionar
        </button>
        <div class="recurring-list">
          ${expenses.length === 0 ? '<p class="empty-state">Nenhuma despesa recorrente</p>' :
            expenses.map((exp, idx) => `
              <div class="recurring-item">
                <div>
                  <strong>${exp.title}</strong>
                  <span>Dia ${exp.day} • ${exp.frequency}</span>
                </div>
                <div>
                  <span class="text-danger">- R$ ${exp.amount.toFixed(2)}</span>
                  <button class="btn-icon" onclick="deleteRecurring('expense', ${idx})">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
              </div>
            `).join('')
          }
        </div>
      </div>

      <div class="recurring-block">
        <h3><i class="fas fa-arrow-up text-success"></i> Receitas Recorrentes</h3>
        <button class="btn btn-primary btn-sm mb-2" onclick="showRecurringForm('income')">
          <i class="fas fa-plus"></i> Adicionar
        </button>
        <div class="recurring-list">
          ${incomes.length === 0 ? '<p class="empty-state">Nenhuma receita recorrente</p>' :
            incomes.map((inc, idx) => `
              <div class="recurring-item">
                <div>
                  <strong>${inc.title}</strong>
                  <span>Dia ${inc.day} • ${inc.frequency}</span>
                </div>
                <div>
                  <span class="text-success">+ R$ ${inc.amount.toFixed(2)}</span>
                  <button class="btn-icon" onclick="deleteRecurring('income', ${idx})">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
              </div>
            `).join('')
          }
        </div>
      </div>
    </div>
  `;
}

function renderAnalysisSection(container) {
  container.innerHTML = `
    <div class="analysis-grid">
      <div class="analysis-card">
        <h3><i class="fas fa-chart-pie"></i> Por Categoria</h3>
        <canvas id="monthCategoryChart" height="300"></canvas>
      </div>

      <div class="analysis-card">
        <h3><i class="fas fa-calendar-alt"></i> Evolução Mensal</h3>
        <canvas id="monthlyTrendChart" height="250"></canvas>
      </div>

      <div class="analysis-card">
        <h3><i class="fas fa-lightbulb"></i> Recomendações</h3>
        <div id="financialRecommendations"></div>
      </div>
    </div>
  `;

  setTimeout(() => {
    renderMonthCategoryChart();
    renderMonthlyTrendChart();
    generateFinancialRecommendations();
  }, 100);
}

function calculateBudgetTotals() {
  if (!window.appData || !window.appData.budget || !Array.isArray(window.appData.budget.transactions)) {
    initBudgetData();
    return;
  }

  let income = 0;
  let expense = 0;
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  window.appData.budget.transactions.forEach(t => {
    const tDate = new Date(t.date);
    const val = parseFloat(t.amount);

    if (tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear) {
      if (t.type === 'income') income += val;
      else expense += val;
    }
  });

  const totalIncome = window.appData.budget.transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + parseFloat(t.amount), 0);
  const totalExpense = window.appData.budget.transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + parseFloat(t.amount), 0);

  window.appData.budget.income = income;
  window.appData.budget.expense = expense;
  window.appData.budget.balance = totalIncome - totalExpense;

  updateAccountBalances();
  updateEducationTotal();
}

function updateAccountBalances() {
  if (!window.appData.budget.accounts) return;

  window.appData.budget.accounts.forEach(acc => {
    const accTransactions = (window.appData.budget.transactions || []).filter(t => t.accountId === acc.id);
    const income = accTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + parseFloat(t.amount), 0);
    const expense = accTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + parseFloat(t.amount), 0);
    acc.balance = income - expense;
  });
}

function updateEducationTotal() {
  const currentYear = new Date().getFullYear();
  const total = (window.appData.budget.transactions || [])
    .filter(t => t.type === 'expense' &&
      ['Educação', 'Faculdade', 'Cursos Online', 'Livros e Materiais'].includes(t.category) &&
      new Date(t.date).getFullYear() === currentYear)
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  if (!window.appData.budget.education) window.appData.budget.education = {};
  window.appData.budget.education.totalSpent = total;
}

function getSavingsRate() {
  const { income, expense } = window.appData.budget;
  return (income || 0) > 0 ? (((income || 0) - (expense || 0)) / (income || 0) * 100) : 0;
}

function showTransactionForm() {
  document.getElementById('transactionForm').style.display = 'block';
  document.getElementById('transactionOverlay').style.display = 'block';
}

function hideTransactionForm() {
  document.getElementById('transactionForm').style.display = 'none';
  document.getElementById('transactionOverlay').style.display = 'none';
}

function updateCategoryOptions() {
  const type = document.getElementById('transType').value;
  const categorySelect = document.getElementById('transCategory');
  const categories = type === 'income' ? 
    (window.appData.budget.categories?.income || ['Salário', 'Freelance', 'Outros']) : 
    (window.appData.budget.categories?.expense || ['Moradia', 'Alimentação', 'Outros']);
  categorySelect.innerHTML = categories.map(c => `<option value="${c}">${c}</option>`).join('');
}

async function addTransaction() {
  const type = document.getElementById('transType').value;
  const accountId = parseInt(document.getElementById('transAccount').value);
  const amount = parseFloat(document.getElementById('transAmount').value);
  const category = document.getElementById('transCategory').value;
  const title = document.getElementById('transTitle').value;
  const date = document.getElementById('transDate').value;
  const isRecurring = document.getElementById('transRecurring')?.checked || false;

  if (!title || !amount || !date) {
    if (window.showToast) showToast('❌ Preencha todos os campos!', 'error');
    return;
  }

  const transaction = {
    id: Date.now(),
    type,
    accountId,
    amount,
    category,
    title,
    date,
    createdAt: new Date().toISOString()
  };

  window.appData.budget.transactions.push(transaction);

  if (isRecurring) {
    const recurring = {
      title,
      amount,
      category,
      day: new Date(date).getDate(),
      frequency: 'mensal'
    };
    
    if (type === 'expense') {
      window.appData.budget.recurringExpenses.push(recurring);
    } else {
      window.appData.budget.recurringIncomes.push(recurring);
    }
  }

  if (typeof saveDataToStorage === 'function') await saveDataToStorage();

  hideTransactionForm();
  renderBudgetTab();

  if (window.showToast) showToast('✅ Transação adicionada!', 'success');
}

async function deleteTransaction(index) {
  if (!confirm('Deseja excluir esta transação?')) return;
  window.appData.budget.transactions.splice(index, 1);
  if (typeof saveDataToStorage === 'function') await saveDataToStorage();
  renderBudgetTab();
  if (window.showToast) showToast('🗑️ Transação excluída!', 'success');
}

function showInvestmentForm() {
  const name = prompt('Nome do investimento:');
  if (!name) return;
  const type = prompt('Tipo (ex: Ações, FII, Tesouro):');
  const amount = parseFloat(prompt('Valor investido (R$):'));
  const date = prompt('Data (YYYY-MM-DD):', new Date().toISOString().split('T')[0]);

  if (!type || !amount || !date) return;

  const investment = {
    id: Date.now(),
    name,
    type,
    amount,
    currentValue: amount,
    date,
    createdAt: new Date().toISOString()
  };

  window.appData.budget.investments.push(investment);
  if (typeof saveDataToStorage === 'function') saveDataToStorage();
  renderBudgetTab();
  if (window.showToast) showToast('✅ Investimento adicionado!', 'success');
}

function updateInvestmentValue(index) {
  const inv = window.appData.budget.investments[index];
  const newValue = parseFloat(prompt(`Valor atual de "${inv.name}" (R$):`, inv.currentValue || inv.amount));

  if (!isNaN(newValue) && newValue > 0) {
    inv.currentValue = newValue;
    inv.updatedAt = new Date().toISOString();
    if (typeof saveDataToStorage === 'function') saveDataToStorage();
    renderBudgetTab();
    if (window.showToast) showToast('✅ Valor atualizado!', 'success');
  }
}

async function deleteInvestment(index) {
  if (!confirm('Deseja excluir este investimento?')) return;
  window.appData.budget.investments.splice(index, 1);
  if (typeof saveDataToStorage === 'function') await saveDataToStorage();
  renderBudgetTab();
  if (window.showToast) showToast('🗑️ Investimento excluído!', 'success');
}

function showFinancialGoalForm() {
  const name = prompt('Nome da meta:');
  if (!name) return;
  const target = parseFloat(prompt('Valor alvo (R$):'));
  const deadline = prompt('Data limite (YYYY-MM-DD):');

  if (!target || !deadline) return;

  const goal = {
    id: Date.now(),
    name,
    targetAmount: target,
    currentAmount: 0,
    deadline,
    createdAt: new Date().toISOString()
  };

  window.appData.budget.financialGoals.push(goal);
  if (typeof saveDataToStorage === 'function') saveDataToStorage();
  renderBudgetTab();
  if (window.showToast) showToast('✅ Meta criada!', 'success');
}

function addToGoal(index) {
  const goal = window.appData.budget.financialGoals[index];
  const amount = parseFloat(prompt(`Adicionar à meta "${goal.name}" (R$):`));

  if (!isNaN(amount) && amount > 0) {
    goal.currentAmount += amount;
    goal.updatedAt = new Date().toISOString();
    if (typeof saveDataToStorage === 'function') saveDataToStorage();
    renderBudgetTab();
    if (window.showToast) showToast(`✅ +R$ ${amount.toFixed(2)} adicionado!`, 'success');
  }
}

async function deleteFinancialGoal(index) {
  if (!confirm('Deseja excluir esta meta?')) return;
  window.appData.budget.financialGoals.splice(index, 1);
  if (typeof saveDataToStorage === 'function') await saveDataToStorage();
  renderBudgetTab();
}

function getAccountTypeLabel(type) {
  const types = {
    bank: 'Conta Bancária',
    cash: 'Dinheiro',
    investment: 'Investimentos',
    savings: 'Poupança',
    credit: 'Cartão de Crédito'
  };
  return types[type] || type;
}

function showAddAccountForm() {
  const name = prompt('Nome da conta:');
  if (!name) return;
  const type = prompt('Tipo (bank/cash/investment/savings):');
  const balance = parseFloat(prompt('Saldo inicial (R$):', '0'));

  if (!type) return;

  const icons = { bank: 'fa-university', cash: 'fa-wallet', investment: 'fa-chart-line', savings: 'fa-piggy-bank', credit: 'fa-credit-card' };

  const account = {
    id: Date.now(),
    name,
    type,
    balance: balance || 0,
    icon: icons[type] || 'fa-wallet',
    currency: 'BRL',
    createdAt: new Date().toISOString()
  };

  window.appData.budget.accounts.push(account);
  if (typeof saveDataToStorage === 'function') saveDataToStorage();
  renderBudgetTab();
  if (window.showToast) showToast('✅ Conta adicionada!', 'success');
}

function editAccount(id) {
  const account = window.appData.budget.accounts.find(a => a.id === id);
  if (!account) return;

  const newName = prompt('Nome da conta:', account.name);
  if (newName) account.name = newName;

  const newBalance = parseFloat(prompt('Saldo:', account.balance));
  if (!isNaN(newBalance)) account.balance = newBalance;

  if (typeof saveDataToStorage === 'function') saveDataToStorage();
  renderBudgetTab();
}

function showRecurringForm(type) {
  const title = prompt('Título:');
  if (!title) return;
  const amount = parseFloat(prompt('Valor (R$):'));
  const day = parseInt(prompt('Dia do mês (1-31):'));

  if (!amount || !day) return;

  const recurring = {
    title,
    amount,
    day,
    frequency: 'mensal',
    category: type === 'expense' ? 'Assinaturas' : 'Salário'
  };

  if (type === 'expense') {
    window.appData.budget.recurringExpenses.push(recurring);
  } else {
    window.appData.budget.recurringIncomes.push(recurring);
  }

  if (typeof saveDataToStorage === 'function') saveDataToStorage();
  renderBudgetTab();
  if (window.showToast) showToast('✅ Recorrente adicionado!', 'success');
}

function deleteRecurring(type, index) {
  if (!confirm('Deseja excluir?')) return;

  if (type === 'expense') {
    window.appData.budget.recurringExpenses.splice(index, 1);
  } else {
    window.appData.budget.recurringIncomes.splice(index, 1);
  }

  if (typeof saveDataToStorage === 'function') saveDataToStorage();
  renderBudgetTab();
}

function exportBudgetPDF() {
  const finance = window.appData.budget;
  const currentMonth = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  
  const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Relatório Financeiro - ${currentMonth}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 40px; background: #fff; color: #333; }
    .header { text-align: center; margin-bottom: 40px; border-bottom: 3px solid #10b981; padding-bottom: 20px; }
    .header h1 { color: #10b981; font-size: 32px; margin-bottom: 10px; }
    .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 40px; }
    .summary-card { background: #f9fafb; padding: 25px; border-radius: 12px; text-align: center; }
    .summary-card h3 { font-size: 14px; margin-bottom: 10px; }
    .summary-card .value { font-size: 28px; font-weight: bold; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; background: white; }
    th, td { padding: 15px; text-align: left; border-bottom: 1px solid #e5e7eb; }
    th { background: #10b981; color: white; font-weight: 600; }
    .income-text { color: #10b981; font-weight: 600; }
    .expense-text { color: #ef4444; font-weight: 600; }
  </style>
</head>
<body>
  <div class="header">
    <h1>💰 Relatório Financeiro</h1>
    <p>${currentMonth}</p>
  </div>
  <div class="summary">
    <div class="summary-card">
      <h3>Saldo Total</h3>
      <div class="value">R$ ${(finance.balance || 0).toFixed(2)}</div>
    </div>
    <div class="summary-card">
      <h3>Receitas</h3>
      <div class="value income-text">R$ ${(finance.income || 0).toFixed(2)}</div>
    </div>
    <div class="summary-card">
      <h3>Despesas</h3>
      <div class="value expense-text">R$ ${(finance.expense || 0).toFixed(2)}</div>
    </div>
  </div>
  <h2>Transações</h2>
  <table>
    <tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Valor</th></tr>
    ${(finance.transactions || []).slice(-30).reverse().map(t => `
      <tr>
        <td>${new Date(t.date).toLocaleDateString('pt-BR')}</td>
        <td>${t.title}</td>
        <td>${t.category}</td>
        <td class="${t.type === 'income' ? 'income-text' : 'expense-text'}">
          ${t.type === 'income' ? '+' : '-'} R$ ${parseFloat(t.amount).toFixed(2)}
        </td>
      </tr>
    `).join('')}
  </table>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `relatorio-financeiro-${new Date().getTime()}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  if (typeof showToast === 'function') showToast("✅ Relatório exportado! Abra e salve como PDF.", "success");
}

function importBudgetJSON() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = function(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const data = JSON.parse(e.target.result);
        
        if (!data.budget) {
          throw new Error("Arquivo inválido");
        }

        if (!confirm(`Importar dados? Isso irá SOBRESCREVER seus dados atuais!`)) {
          return;
        }

        window.appData.budget = data.budget;
        if (typeof saveDataToStorage === 'function') saveDataToStorage();
        
        renderBudgetTab();
        if (typeof showToast === 'function') showToast("✅ Dados importados!", "success");
      } catch (error) {
        console.error("Erro ao importar:", error);
        if (typeof showToast === 'function') showToast("❌ Arquivo inválido!", "error");
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

function renderExpenseCategoryChart() {
  const canvas = document.getElementById('expenseCategoryChart');
  if (!canvas || typeof Chart === 'undefined') {
    if (canvas) canvas.parentElement.innerHTML = '<p class="empty-state">Chart.js não carregado</p>';
    return;
  }

  const ctx = canvas.getContext('2d');
  const currentMonth = new Date().getMonth();
  
  const categoryData = {};
  (window.appData.budget.transactions || [])
    .filter(t => t.type === 'expense' && new Date(t.date).getMonth() === currentMonth)
    .forEach(t => {
      categoryData[t.category] = (categoryData[t.category] || 0) + parseFloat(t.amount);
    });

  const labels = Object.keys(categoryData);
  const data = Object.values(categoryData);

  if (labels.length === 0) {
    canvas.parentElement.innerHTML = '<p class="empty-state">Sem dados para exibir</p>';
    return;
  }

  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: [
          '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6',
          '#ec4899', '#14b8a6', '#f97316', '#06b6d4', '#6366f1'
        ]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: (context) => `${context.label}: R$ ${context.parsed.toFixed(2)}`
          }
        }
      }
    }
  });
}

function renderCashFlowChart() {
  const canvas = document.getElementById('cashFlowChart');
  if (!canvas || typeof Chart === 'undefined') {
    if (canvas) canvas.parentElement.innerHTML = '<p class="empty-state">Chart.js não carregado</p>';
    return;
  }

  const ctx = canvas.getContext('2d');
  const months = [];
  const incomeData = [];
  const expenseData = [];

  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    const month = date.getMonth();
    const year = date.getFullYear();
    
    months.push(date.toLocaleDateString('pt-BR', { month: 'short' }));

    const income = (window.appData.budget.transactions || [])
      .filter(t => t.type === 'income' && 
        new Date(t.date).getMonth() === month && 
        new Date(t.date).getFullYear() === year)
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    const expense = (window.appData.budget.transactions || [])
      .filter(t => t.type === 'expense' && 
        new Date(t.date).getMonth() === month && 
        new Date(t.date).getFullYear() === year)
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    incomeData.push(income);
    expenseData.push(expense);
  }

  new Chart(ctx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [
        {
          label: 'Receitas',
          data: incomeData,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4
        },
        {
          label: 'Despesas',
          data: expenseData,
          borderColor: '#ef4444',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top' }
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });
}

function renderMonthCategoryChart() {
  renderExpenseCategoryChart();
}

function renderMonthlyTrendChart() {
  renderCashFlowChart();
}

function generateFinancialRecommendations() {
  const container = document.getElementById('financialRecommendations');
  if (!container) return;

  const finance = window.appData.budget;
  const recommendations = [];

  const savingsRate = getSavingsRate();
  if (savingsRate < 10) {
    recommendations.push({
      icon: 'fa-exclamation-triangle',
      type: 'warning',
      text: `Sua taxa de poupança está em ${savingsRate.toFixed(0)}%. Meta recomendada: 20%+`
    });
  } else if (savingsRate > 30) {
    recommendations.push({
      icon: 'fa-thumbs-up',
      type: 'success',
      text: `Excelente! Você está poupando ${savingsRate.toFixed(0)}% da sua renda.`
    });
  }

  if ((finance.investments || []).length === 0) {
    recommendations.push({
      icon: 'fa-chart-line',
      type: 'info',
      text: 'Considere começar a investir para fazer seu dinheiro crescer.'
    });
  }

  const eduTotal = finance.education?.totalSpent || 0;
  if (eduTotal > 5000) {
    recommendations.push({
      icon: 'fa-graduation-cap',
      type: 'tip',
      text: `R$ ${eduTotal.toFixed(2)} investidos em educação este ano. Continue investindo em você!`
    });
  }

  if ((finance.financialGoals || []).length === 0) {
    recommendations.push({
      icon: 'fa-bullseye',
      type: 'tip',
      text: 'Defina metas financeiras para ter objetivos claros.'
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      icon: 'fa-check-circle',
      type: 'success',
      text: 'Suas finanças estão bem organizadas! Continue assim.'
    });
  }

  container.innerHTML = recommendations.map(rec => `
    <div class="recommendation-item ${rec.type}">
      <i class="fas ${rec.icon}"></i>
      <p>${rec.text}</p>
    </div>
  `).join('');
}

// EXPORTS GLOBAIS

/**
 * Abre chat da Rias para importação
 */
function showRiasImportDialog() {
  // Abrir chat da Rias
  if (typeof toggleAIChatVisibility === 'function') {
    toggleAIChatVisibility();
  }
  
  // Enviar mensagem automática
  setTimeout(() => {
    const chatInput = document.getElementById('aiChatInput');
    if (chatInput) {
      chatInput.value = "Oi Rias! Preciso importar um extrato bancário. Pode me ajudar?";
      chatInput.focus();
    }
  }, 500);
}

window.renderBudgetTab = renderBudgetTab;
window.initBudgetData = initBudgetData;
window.calculateBudgetTotals = calculateBudgetTotals;
window.exportBudgetPDF = exportBudgetPDF;
window.importBudgetJSON = importBudgetJSON;
window.switchBudgetSection = switchBudgetSection;
window.switchEducationTab = switchEducationTab;
window.showTransactionForm = showTransactionForm;
window.hideTransactionForm = hideTransactionForm;
window.addTransaction = addTransaction;
window.deleteTransaction = deleteTransaction;
window.updateCategoryOptions = updateCategoryOptions;
window.showInvestmentForm = showInvestmentForm;
window.updateInvestmentValue = updateInvestmentValue;
window.deleteInvestment = deleteInvestment;
window.showFinancialGoalForm = showFinancialGoalForm;
window.addToGoal = addToGoal;
window.deleteFinancialGoal = deleteFinancialGoal;
window.showAddAccountForm = showAddAccountForm;
window.editAccount = editAccount;
window.showRecurringForm = showRecurringForm;
window.deleteRecurring = deleteRecurring;

window.showRiasImportDialog = showRiasImportDialog;

console.log("✅ Budget v5.1 BLINDADO carregado! 🛡️");