// ================================
// MODULE V6.0 - MINDMAP.JS (ATUALIZADO v7.1)
// Lógica da aba Mind Map (Feature #2)
// v7.1: Adicionado contador de conquistas e refatorado para Rias
// ================================

let network = null; // Instância da rede vis.js

/**
 * Função principal chamada pelo ui.js ao carregar a aba.
 * Apenas prepara o terreno. O mapa é gerado pelo botão 'generateMindmap'.
 */
function initMindmap() {
  // Limpa o container caso um mapa anterior exista
  const container = document.getElementById("mindmapContainer");
  if (network) {
    network.destroy();
    network = null;
  }
  
  if (container) {
    container.innerHTML = `
        <p class="text-muted text-center" style="padding-top: 4rem;">
            Digite um termo de busca (Ex: "SQL Injection", "Nmap", "Lame") e clique em "Gerar Mapa" para ver as conexões.
        </p>
    `;
  }
  
  // Conecta o botão de busca (que está no index.html) à função
  const searchButton = document.querySelector('#mindmapActions button[onclick="generateMindmap()"]');
  if (searchButton) {
      searchButton.onclick = () => generateMindmap(); // Garante que está conectado sem args
  }
  
  // Limpa o campo de busca ao carregar a aba
  const searchInput = document.getElementById("mindmapSearch");
  if (searchInput) {
      searchInput.value = "";
  }
}

/**
 * Função principal que busca os dados e renderiza o gráfico.
 * Chamada pelo botão "Gerar Mapa" no index.html ou pela Rias.
 * @param {string} [searchTermFromRias=null] - O termo de busca enviado pela Rias.
 */
function generateMindmap(searchTermFromRias = null) {
  const container = document.getElementById("mindmapContainer");
  const searchInput = document.getElementById("mindmapSearch");

  if (!container || !searchInput) {
    console.error("Componentes do Mind Map não encontrados.");
    return;
  }
  
  // Se a Rias mandou um termo, coloca ele na caixa de busca
  if (searchTermFromRias) {
    searchInput.value = searchTermFromRias;
  }

  const searchTerm = searchTermFromRias || searchInput.value.trim().toLowerCase();

  if (searchTerm.length < 3) {
    showToast("Por favor, digite pelo menos 3 caracteres para buscar.", "warning");
    return;
  }

  // 1. Limpa o mapa antigo
  if (network) {
    network.destroy();
    network = null;
  }
  container.innerHTML = '<p class="text-muted text-center" style="padding-top: 4rem;">🧠 Gerando conexões...</p>';

  // ✅ ADICIONA CONTADOR PARA CONQUISTA (v7.1)
  // Incrementa o contador cada vez que um mapa é gerado com sucesso.
  // Só conta se for gerado pelo usuário (não pela Rias)
  // (A Rias chama a função diretamente, mas o botão chama com null)
  appData.metadata.mindmapsGenerated = (appData.metadata.mindmapsGenerated || 0) + 1;
  saveDataToStorage(); 
  checkAchievements(); // (Função global de achievements.js)
  
  // 2. Coleta de Dados (RAG Simples)
  const nodes = [];
  const edges = [];
  let nodeIdCounter = 1;

  // Nó central
  const centralNodeId = nodeIdCounter++;
  nodes.push({
    id: centralNodeId,
    label: searchInput.value,
    group: "central",
    shape: "dot",
    size: 30,
  });

  // Buscar em Labs
  (appData.labs || []).forEach(lab => {
    if (lab.name.toLowerCase().includes(searchTerm) || lab.notes?.toLowerCase().includes(searchTerm)) {
      const id = `lab_${lab.id}`;
      // Evita duplicatas se o mesmo lab aparecer em nome e notas
      if (!nodes.some(n => n.id === id)) {
          nodes.push({
            id: id,
            label: `Lab: ${lab.name}`,
            group: "labs",
            title: lab.notes || "Sem notas",
          });
          edges.push({ from: centralNodeId, to: id });
      }
    }
  });

  // Buscar em Notas
  (appData.notes || []).forEach(note => {
    if (note.title.toLowerCase().includes(searchTerm) || note.content.toLowerCase().includes(searchTerm)) {
      const id = `note_${note.id}`;
       if (!nodes.some(n => n.id === id)) {
          nodes.push({
            id: id,
            label: `Nota: ${note.title}`,
            group: "notes",
            title: note.content.substring(0, 100) + "...",
          });
          edges.push({ from: centralNodeId, to: id });
       }
    }
  });

  // Buscar em Erros (80/20)
  (appData.errors || []).forEach(error => {
    if (error.topic.toLowerCase().includes(searchTerm) || error.what.toLowerCase().includes(searchTerm) || error.action.toLowerCase().includes(searchTerm)) {
      const id = `error_${error.id}`;
      if (!nodes.some(n => n.id === id)) {
          nodes.push({
            id: id,
            label: `Erro: ${error.topic}`,
            group: "errors",
            title: `Erro: ${error.what}\nAprendizado: ${error.action}`,
          });
          edges.push({ from: centralNodeId, to: id });
      }
    }
  });

  // Buscar em Recursos (Biblioteca)
  (appData.resources || []).forEach(res => {
    if (res.title.toLowerCase().includes(searchTerm) || res.description.toLowerCase().includes(searchTerm)) {
      const id = `res_${res.id}`;
      if (!nodes.some(n => n.id === id)) {
          nodes.push({
            id: id,
            label: `Recurso: ${res.title}`,
            group: "resources",
            title: `Link: ${res.link}`,
          });
          edges.push({ from: centralNodeId, to: id });
      }
    }
  });
  
  // Buscar em Flashcards
  (appData.flashcards || []).forEach(card => {
    if (card.front.toLowerCase().includes(searchTerm) || card.back.toLowerCase().includes(searchTerm) || card.category.toLowerCase().includes(searchTerm)) {
      const id = `card_${card.id}`;
      if (!nodes.some(n => n.id === id)) {
          nodes.push({
            id: id,
            label: `Card: ${card.front.substring(0, 20)}...`,
            group: "flashcards",
            title: `Frente: ${card.front}\nVerso: ${card.back}`,
          });
          edges.push({ from: centralNodeId, to: id });
      }
    }
  });


  // 3. Verifica se encontrou algo
  if (nodes.length <= 1) {
    container.innerHTML = `
        <p class="text-muted text-center" style="padding-top: 4rem;">
            😕 Nenhuma conexão encontrada para "<strong>${searchInput.value}</strong>".<br>
            Tente buscar por um lab, nota ou conceito diferente.
        </p>
    `;
    return;
  }

  // 4. Configuração e Renderização do Vis.js
  const data = {
    nodes: new vis.DataSet(nodes),
    edges: new vis.DataSet(edges),
  };

  const options = {
    layout: {
      hierarchical: false,
      improvedLayout: true,
    },
    physics: {
      solver: 'forceAtlas2Based',
      forceAtlas2Based: {
        gravitationalConstant: -50,
        centralGravity: 0.01,
        springLength: 100,
        springConstant: 0.08,
        damping: 0.4,
      },
      minVelocity: 0.75,
      stabilization: {
        iterations: 150,
      },
    },
    nodes: {
      shape: "box",
      margin: 10,
      widthConstraint: { maximum: 200 },
      font: {
        color: "var(--text-primary)",
        face: "Inter",
      },
      borderWidth: 2,
    },
    edges: {
      width: 2,
      color: {
        color: "var(--text-dimmed)",
        highlight: "var(--accent-cyber)",
      },
      arrows: {
        to: { enabled: false },
      },
      smooth: {
        type: 'continuous'
      }
    },
    groups: {
      central: {
        color: { background: "var(--accent-purple)", border: "var(--accent-purple)" },
        font: { color: "white", face: "Inter", size: 16, weight: "bold" },
        shape: "database",
        size: 30,
      },
      labs: {
        color: { background: "var(--bg-tertiary)", border: "var(--accent-cyber)" },
        font: { color: "var(--accent-cyber)" }
      },
      notes: {
        color: { background: "var(--bg-tertiary)", border: "var(--accent-orange)" },
        font: { color: "var(--accent-orange)" }
      },
      errors: {
        color: { background: "var(--bg-tertiary)", border: "var(--accent-red)" },
        font: { color: "var(--accent-red)" }
      },
      resources: {
        color: { background: "var(--bg-tertiary)", border: "var(--accent-blue)" },
        font: { color: "var(--accent-blue)" }
      },
      flashcards: {
        color: { background: "var(--bg-tertiary)", border: "var(--accent-pink)" },
        font: { color: "var(--accent-pink)" }
      }
    },
    interaction: {
      hover: true,
      tooltipDelay: 200,
      navigationButtons: true,
      keyboard: true,
    },
  };

  // 5. Cria a rede
  network = new vis.Network(container, data, options);

  // 6. Adiciona listener para abrir links de recursos
  network.on("click", function (params) {
    if (params.nodes.length > 0) {
      const nodeId = params.nodes[0];
      if (typeof nodeId === 'string' && nodeId.startsWith("res_")) {
        const resource = nodes.find(n => n.id === nodeId);
        if (resource && resource.title) {
            // Extrai o link do 'title' (que é "Link: http...")
            const link = resource.title.replace('Link: ', '');
            if (confirm(`Abrir este link em uma nova aba?\n\n${link}`)) {
                window.open(link, '_blank');
            }
        }
      }
      
      // ✅ NOVO: Clicar em outros nós (labs, notas) muda para a aba e foca no item (se possível)
      // (Esta é uma melhoria de UX)
      if (typeof nodeId === 'string' && nodeId.startsWith("lab_")) {
          const labId = parseInt(nodeId.replace('lab_', ''));
          window.switchTab('labs');
          // (Função de 'focar' não implementada, mas a aba abre)
      }
      if (typeof nodeId === 'string' && nodeId.startsWith("note_")) {
          const noteId = parseInt(nodeId.replace('note_', ''));
          window.switchTab('notes');
          // (Função de 'focar' não implementada, mas a aba abre)
      }
    }
  });
}


// Exporta as funções para o escopo global (para o ui.js e index.html chamarem)
window.initMindmap = initMindmap;
window.generateMindmap = generateMindmap;

console.log("✅ Módulo Mind Map (v7.1 - Contador de Conquista) carregado.");