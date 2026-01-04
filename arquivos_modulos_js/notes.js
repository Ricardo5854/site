// ================================
// MODULE V5.3.12 - NOTES.JS (CORRIGIDO)
// Lógica da aba Notas (EasyMDE Otimizado)
// ================================

// Instância global para o editor de texto
let noteEditorInstance = null;

// === CRUD (extraído de charts.js) ===

function renderNotesTab() {
  const grid = document.getElementById("notesGrid");
  if (!grid) return;

  // 1. Mostrar o "Skeleton Loading" (layout de grid)
  showLoadingSkeleton("notesGrid", 6, true);

  // 2. Atrasar a renderização real
  setTimeout(() => {
    const searchInput = document.getElementById("notesSearch");
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : "";

    const filteredNotes = (appData.notes || [])
      .filter(
        (note) =>
          !searchTerm ||
          note.title.toLowerCase().includes(searchTerm) ||
          note.content.toLowerCase().includes(searchTerm)
      )
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    if (filteredNotes.length === 0) {
      grid.innerHTML = `<p class="text-muted text-center" style="grid-column: 1 / -1;">Nenhuma nota encontrada ${
        searchTerm ? "com esse termo" : "ainda"
      }.</p>`;
      return;
    }

    grid.innerHTML = filteredNotes
      .map(
        (note) => {
          // Cria um preview do conteúdo (remove markdown básico para preview)
          const previewText = note.content
            .replace(/#+\s/g, "") // Remove headers
            .replace(/[*_`]/g, "") // Remove bold/italic/code
            .substring(0, 150); // Limita a 150 caracteres

          return `
          <div class="note-card fade-in-item" onclick="showNoteView(${
            note.id
          })">
              <div class="note-header">
                  <h4>${note.title || "Sem Título"}</h4>
                  <div class="note-actions">
                      <button class="btn-icon" onclick="event.stopPropagation(); editNote(${
                        note.id
                      })" title="Editar"><i class="fas fa-edit"></i></button>
                      <button class="btn-icon" onclick="event.stopPropagation(); deleteNote(${
                        note.id
                      })" title="Excluir"><i class="fas fa-trash-alt"></i></button>
                  </div>
              </div>
              <div class="note-body" id="noteBody-${note.id}">
                  <p class="note-content-preview">${
                    previewText ? previewText + "..." : "Nota vazia."
                  }</p>
              </div>
          </div>
      `;
        }
      )
      .join("");

    // 3. Aplicar a animação de fade-in em cascata (Stagger)
    applyStaggeredFadeIn("notesGrid", ".note-card");
  }, 250);
}

/**
 * Inicializa/Destroi o editor EasyMDE e preenche o formulário.
 */
function showNoteForm(id = null) {
  const form = document.getElementById("noteForm");
  if (form) form.classList.add("open");

  const title = document.getElementById("noteFormTitle");
  const noteIdInput = document.getElementById("noteId");
  const titleInput = document.getElementById("noteTitle");
  const contentTextarea = document.getElementById("noteContent");

  if (!form || !title || !noteIdInput || !titleInput || !contentTextarea)
    return;

  // --- LÓGICA DO EDITOR (CORRIGIDA) ---
  // ✅ CORREÇÃO 1: Destrói qualquer instância antiga ANTES de criar uma nova.
  if (noteEditorInstance) {
    noteEditorInstance.toTextArea();
    noteEditorInstance = null;
  }

  // ✅ CORREÇÃO 1: SEMPRE cria uma nova instância ao abrir o formulário.
  noteEditorInstance = new EasyMDE({
    element: contentTextarea,
    spellChecker: false,
    maxHeight: "300px",
    minHeight: "150px",
    toolbar: [
      "bold", "italic", "heading", "|", 
      "quote", "unordered-list", "ordered-list", "|",
      "link", "table", "horizontal-rule", "|", 
      "preview", "side-by-side", "fullscreen", "|",
      "guide"
    ],
    status: ["lines", "words"],
  });
  // ---------------------------------------------

  if (id) {
    const note = appData.notes.find((n) => n.id === id);
    if (!note) return;
    title.innerHTML = '<i class="fas fa-edit"></i> Editar Nota';
    noteIdInput.value = note.id;
    titleInput.value = note.title; 
    noteEditorInstance.value(note.content);
  } else {
    title.innerHTML = '<i class="fas fa-plus"></i> Adicionar Nova Nota';
    noteIdInput.value = "";
    titleInput.value = "";
    noteEditorInstance.value("");
  }

  if(id) {
    noteEditorInstance.codemirror.focus();
  } else {
    titleInput.focus();
  }
}

/**
 * Destrói o editor ao fechar.
 */
function hideNoteForm() {
  const form = document.getElementById("noteForm");
  if (form) form.classList.remove("open");

  // --- Lógica do Editor: Destrói AQUI ---
  // ✅ CORREÇÃO 1: Esta lógica agora é segura, pois showNoteForm SEMPRE recria.
  if (noteEditorInstance) {
      noteEditorInstance.toTextArea(); // Move o conteúdo de volta para o textarea
      noteEditorInstance = null; // Limpa a instância
  }
  // ---------------------------------------------
}

/**
 * Salva a nota lendo o valor do editor EasyMDE.
 */
function saveNote() {
  const id = document.getElementById("noteId").value;
  const title = document.getElementById("noteTitle").value.trim();
  
  if (!noteEditorInstance) {
     showToast("Erro: O editor de notas não foi inicializado.", "error");
     return;
  }
  
  const content = noteEditorInstance.value();

  if (!title && !content) {
    showToast("A nota precisa ter um título ou conteúdo.", "error");
    return;
  }

  const noteData = {
    id: id ? parseInt(id) : Date.now(),
    title: title || `Nota ${new Date(Date.now()).toLocaleDateString("pt-BR")}`,
    content,
    createdAt: id
      ? appData.notes.find((n) => n.id === parseInt(id)).createdAt
      : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (id) {
    const index = appData.notes.findIndex((n) => n.id === noteData.id);
    if (index > -1) {
      appData.notes[index] = noteData;
    }
  } else {
    if (!appData.notes) appData.notes = [];
    appData.notes.push(noteData);
    addXP(5, "Nova nota criada");
  }

  if (appData.settings.useSupabase && window.supabase) {
    saveNoteToSupabase(noteData);
  }

  const searchInput = document.getElementById("notesSearch");
  if (searchInput) searchInput.value = "";

  saveDataToStorage();
  renderNotesTab();
  
  // Chama hideNoteForm DEPOIS de salvar (ele destruirá a instância)
  hideNoteForm();
  
  checkAchievements();
  showToast(
    `Nota "${noteData.title}" ${id ? "atualizada" : "salva"}!`,
    "success"
  );
}

function editNote(id) {
  showNoteForm(id);
}

function deleteNote(id) {
  const note = appData.notes.find((n) => n.id === id);
  if (!note) return;

  if (confirm(`Tem certeza que deseja excluir a nota "${note.title}"?`)) {
    appData.notes = appData.notes.filter((n) => n.id !== id);

    if (appData.settings.useSupabase && window.supabase) {
      deleteItemFromSupabase("notes", id);
    }

    saveDataToStorage();
    renderNotesTab();
    showToast(`Nota "${note.title}" excluída.`, "success");
  }
}

// ==================================================================
// ✅ MODAL DE VISUALIZAÇÃO (v5.3.12 - TÍTULO COM MARKDOWN)
// ==================================================================

/**
 * Mostra o modal de visualização de nota.
 * @param {number} noteId O ID da nota a ser exibida.
 */
function showNoteView(noteId) {
  // 1. Limpeza forçada
  const existingOverlay = document.getElementById("noteViewOverlay");
  if (existingOverlay) {
    existingOverlay.remove();
    document.removeEventListener("keydown", handleNoteViewEsc);
  }
  
  // 2. Bloqueio de Conflito: Garante que o editor EasyMDE esteja INATIVO
  if (document.getElementById("noteForm")?.classList.contains('open')) {
      showToast("Feche o formulário de edição para ver outras notas.", "warning");
      return;
  }
  
  const note = appData.notes.find((n) => n.id === noteId);
  if (!note) return;
  
  let contentHtml = simpleMarkdownToHtml(note.content || "");
  let titleHtml = simpleMarkdownToInlineHtml(note.title || "Nota");

  const modalHtml = `
    <div class="note-view-overlay" id="noteViewOverlay" onclick="closeNoteView()">
      <div class="note-view-modal" id="noteViewModalContent" onclick="event.stopPropagation()">
        
        <div class="note-view-header">
          <h2>${titleHtml}</h2>
          <div class="note-view-actions">
            <button class="btn-icon" id="noteViewEditBtn" title="Editar Nota">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn-icon" id="noteViewCloseBtn" title="Fechar (Esc)">
              <i class="fas fa-times"></i>
            </button>
          </div>
        </div>

        <div class="note-view-body">
          ${contentHtml || "<p><em>Nota vazia...</em></p>"}
        </div>

      </div>
    </div>
  `;

  document.body.insertAdjacentHTML("beforeend", modalHtml);

  // 3. Aplica CLASSE de VISIBILIDADE (Entrada)
  setTimeout(() => {
    document.getElementById("noteViewOverlay")?.classList.add('is-visible');
  }, 10);

  // 4. Adiciona listeners
  document
    .getElementById("noteViewCloseBtn")
    .addEventListener("click", closeNoteView);

  document
    .getElementById("noteViewEditBtn")
    .addEventListener("click", () => {
      closeNoteView();
      editNote(noteId);
      document.getElementById("noteForm")?.scrollIntoView({ behavior: "smooth" });
    });

  document.addEventListener("keydown", handleNoteViewEsc);
}

/**
 * Fecha o modal de visualização (CORRIGIDO)
 */
function closeNoteView() {
  const overlay = document.getElementById("noteViewOverlay");
  if (!overlay) return;

  document.removeEventListener("keydown", handleNoteViewEsc);

  // ✅ CORREÇÃO 3: Remove a classe 'is-visible' para iniciar a transição CSS.
  overlay.classList.remove('is-visible');
  
  // ✅ CORREÇÃO 3: Ouve o fim da transição (fade-out) ANTES de remover o elemento.
  overlay.addEventListener('transitionend', () => {
    overlay.remove();
  }, { once: true }); // {once: true} remove o listener automaticamente
}

/**
 * Handler para fechar o modal com a tecla 'Esc'.
 * @param {KeyboardEvent} event
 */
function handleNoteViewEsc(event) {
  if (event.key === "Escape") {
    closeNoteView();
  }
}

// ==================================================================
// ✅ NOVAS FUNÇÕES DE PARSE (v5.3.12)
// ==================================================================

/**
 * Fallback: Converte Markdown simples (texto) em HTML para exibição (Block level).
 */
function simpleMarkdownToHtml(text) {
  if (!text) return "";
  
  return text
    .replace(/</g, '&lt;').replace(/>/g, '&gt;') // 1. Escapa HTML
    .replace(/==(.*?)==/g, '<mark>$1</mark>') // ==Highlight==
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // **Bold**
    .replace(/\*(.*?)\*/g, '<em>$1</em>') // *Italic*
    .replace(/```([\s\S]*?)```/g, (match, code) => { // ```Code Block```
      const escapedCode = code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return `<pre><code>${escapedCode.trim()}</code></pre>`;
    })
    .replace(/`(.*?)`/g, '<code>$1</code>') // `Inline Code`
    .replace(/^# (.*$)/gm, '<h1>$1</h1>') // # H1
    .replace(/^## (.*$)/gm, '<h2>$1</h2>') // # H2
    .replace(/^### (.*$)/gm, '<h3>$1</h3>') // # H3
    .replace(/^> (.*$)/gm, '<blockquote>$1</blockquote>') // > Blockquote
    .replace(/^\* (.*$)/gm, '<ul><li>$1</li></ul>') // * List Item
    .replace(/^1\. (.*$)/gm, '<ol><li>$1</li></ol>') // 1. List Item
    .replace(/(\r\n|\r|\n){2,}/g, '</p><p>') // Parágrafos
    .replace(/(\r\n|\r|\n)/g, '<br>') // Quebra de linha
    .replace(/<\/ul><br><ul>/g, '') // Corrige listas UL
    .replace(/<\/ol><br><ol>/g, '') // Corrige listas OL
    .replace(/<\/blockquote><br><blockquote>/g, '</blockquote><blockquote>') // Corrige blockquotes
    .replace(/<br>$/, '') // Remove <br> no final
    .trim();
}

/**
 * Converte Markdown simples (texto) em HTML para exibição (Inline level).
 * Usado para Títulos, para não quebrar o H2.
 */
function simpleMarkdownToInlineHtml(text) {
  if (!text) return "";
  
  return text
    .replace(/</g, '&lt;').replace(/>/g, '&gt;') // 1. Escapa HTML
    .replace(/==(.*?)==/g, '<mark>$1</mark>') // ==Highlight==
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // **Bold**
    .replace(/\*(.*?)\*/g, '<em>$1</em>') // *Italic*
    .replace(/`(.*?)`/g, '<code>$1</code>') // `Inline Code`
    .trim();
}


// === LÓGICA DE TEMPLATES ===

/**
 * Insere o template na instância do EasyMDE.
 */
function insertWriteupTemplate() {
  if (!noteEditorInstance) {
    showToast("Abra o formulário de nota primeiro.", "warning");
    return;
  }
  
  const template = `# Write-up: [Nome do Lab/Máquina]
  
## 🔍 1. RECONHECIMENTO (Recon)
- **IP/Host:** - **Sistema Operacional:** - **Portas Abertas:** - (Porta) - (Serviço) - (Versão)

## 📊 2. ENUMERAÇÃO
- **[Serviço 1 - Ex: HTTP]:** - Diretórios encontrados:
  - Tecnologias:
  - Vulnerabilidades óbvias:
- **[Serviço 2 - Ex: SMB]:**
  - Compartilhamentos:
  - Usuários:

## ⚔️ 3. EXPLORAÇÃO (Gaining Access)
- **Vetor de Ataque:** (Qual foi a falha explorada?)
- **Exploit Usado:** (Link do exploit, ferramenta, ou manual)
- **Comandos:**
\`\`\`bash
# Comando para obter o shell
\`\`\`
- **Usuário Obtido:** (Ex: www-data, user)

## 🔓 4. PÓS-EXPLORAÇÃO (Privilege Escalation)
- **Vetor de Escalação:** (Ex: SUID, kernel exploit, sudo -l)
- **Comandos:**
\`\`\`bash
# Comando para escalar privilégios
\`\`\`
- **Usuário Obtido:** (Ex: root, nt authority\\system)
- **Flags:**
  - user.txt: 
  - root.txt: 

## 🎯 5. LIÇÕES 80/20 (O que aprendi)
- **O que eu errei?** (Ex: "Passei tempo demais enumerando HTTP e a falha era no FTP")
- **Qual foi o 20% que deu 80% do resultado?** (Ex: "Rodar LinPEAS imediatamente")
- **O que devo revisar?** (Ex: "Sintaxe de reverse shell em Python")
`;

  noteEditorInstance.value(template);
  showToast("✅ Template de Write-up inserido!", "success");
  noteEditorInstance.codemirror.focus();
}

/**
 * Insere o template na instância do EasyMDE.
 */
function insertMindMapTemplate() {
  if (!noteEditorInstance) {
    showToast("Abra-o formulário de nota primeiro.", "warning");
    return;
  }

  const template = `# Mind Map: [Tópico Central - Ex: SQL Injection]

## 🎯 Conceito Central
- (Definição: O que é? Por que acontece?)

## 📌 Ramo 1: Tipos de Ataque
- **In-Band (Baseado em Erro):**
  - (Descrição)
- **Blind (Inferencial):**
  - Boolean-based: (Descrição)
  - Time-based: (Descrição)
- **Out-of-Band:**
  - (Descrição)

## 📌 Ramo 2: Ferramentas
- **sqlmap:**
  - Uso: Automação
  - Comando: \`sqlmap -u "URL" --dbs\`
- **Burp Suite:**
  - Uso: Interceptação manual, Intruder

## 📌 Ramo 3: Técnicas de Bypass
- (Ex: Comentários, codificação de URL, etc.)

## 📌 Ramo 4: Mitigação
- **Prepared Statements (Consultas Parametrizadas):** (O MAIS IMPORTANTE)
- **Input Validation (Whitelist):**
- **Princípio do Menor Privilégio:** (Usuário do banco de dados)

## 💡 Insights & Conexões
- (Ex: "Sempre testar em todos os parâmetros: GET, POST, Headers (User-Agent, etc.)")
`;

  noteEditorInstance.value(template);
  showToast("🧠 Template de Mind Map inserido!", "success");
  noteEditorInstance.codemirror.focus();
}

// === EXPORTS ===
window.renderNotesTab = renderNotesTab;
window.showNoteForm = showNoteForm;
window.hideNoteForm = hideNoteForm;
window.saveNote = saveNote;
window.editNote = editNote;
window.deleteNote = deleteNote;
window.insertWriteupTemplate = insertWriteupTemplate;
window.insertMindMapTemplate = insertMindMapTemplate;

// Exporta as novas funções do modal
window.showNoteView = showNoteView;
window.closeNoteView = closeNoteView;
window.handleNoteViewEsc = handleNoteViewEsc;
window.simpleMarkdownToHtml = simpleMarkdownToHtml;
window.simpleMarkdownToInlineHtml = simpleMarkdownToInlineHtml; // <-- Exporta a nova função

console.log("✅ Módulo Notas & Templates (v5.3.12 - Título MD) carregado.");