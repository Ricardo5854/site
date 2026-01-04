// ================================
// MODULE - MATRIX.JS (v2 - MULTICOLOR)
// Lógica do fundo animado "Digital Rain"
// ================================

let matrixInterval = null;
let matrixCanvas = null;
let matrixCtx = null;
let matrixColumns = 0;
let matrixDrops = [];
let matrixDropColors = [];

// ✅ NOVAS CORES CYBERPUNK
const matrixColors = [
  "#00ff88", // Verde Cyber
  "#a855f7", // Roxo
  "#ec4899", // Rosa
  "#00d4ff", // Ciano
  "#f59e0b", // Laranja (mais raro)
];

function startMatrixBackground() {
  // Se já estiver a correr, não faz nada
  if (matrixInterval) return;

  matrixCanvas = document.getElementById("matrix-bg");
  if (!matrixCanvas) return;

  matrixCtx = matrixCanvas.getContext("2d");

  // Define o tamanho do canvas para o tamanho da janela
  matrixCanvas.height = window.innerHeight;
  matrixCanvas.width = window.innerWidth;

  // Caracteres (Katakana)
  const katakana = "アァカサタナハマヤャラワガザダバパイィキシチニヒミリヰギジヂビピウゥクスツヌフムユュルグズブヅプエェケセテネヘメレヱゲゼデベペオォコソトノホモヨョロヲゴゾドボポヴッン";
  const latin = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const nums = "0123456789";
  const alphabet = katakana + latin + nums;

  const fontSize = 16;
  matrixColumns = matrixCanvas.width / fontSize;

  matrixDrops = [];
  matrixDropColors = []; // ✅ Array para guardar a cor de cada "drop"

  for (let x = 0; x < matrixColumns; x++) {
    matrixDrops[x] = 1;
    // ✅ Define uma cor aleatória para cada "drop"
    matrixDropColors[x] = matrixColors[Math.floor(Math.random() * matrixColors.length)];
  }

  function draw() {
    // Fundo preto semi-transparente para dar o efeito de "rasto"
    // Usa a cor de fundo primária do tema para o "rasto"
    const bgColor = getComputedStyle(document.documentElement).getPropertyValue("--bg-primary").trim() || "#0a0a0f";
    matrixCtx.fillStyle = `rgba(${parseInt(bgColor.slice(1,3), 16)}, ${parseInt(bgColor.slice(3,5), 16)}, ${parseInt(bgColor.slice(5,7), 16)}, 0.05)`;
    matrixCtx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);

    matrixCtx.font = fontSize + "px monospace";

    for (let i = 0; i < matrixDrops.length; i++) {
      // ✅ Usa a cor guardada para este "drop"
      matrixCtx.fillStyle = matrixDropColors[i];

      const text = alphabet.charAt(Math.floor(Math.random() * alphabet.length));
      matrixCtx.fillText(text, i * fontSize, matrixDrops[i] * fontSize);

      // Reset aleatório para alguns "drops"
      if (matrixDrops[i] * fontSize > matrixCanvas.height && Math.random() > 0.975) {
        matrixDrops[i] = 0;
        
        // ✅ Escolhe uma nova cor (70% chance de ser verde, 30% outra cor)
        if (Math.random() < 0.7) {
            matrixDropColors[i] = matrixColors[0]; // Verde
        } else {
            matrixDropColors[i] = matrixColors[Math.floor(Math.random() * (matrixColors.length - 1)) + 1]; // Outras cores
        }
      }

      matrixDrops[i]++;
    }
  }

  matrixInterval = setInterval(draw, 33); // Desenha a ~30fps
  matrixCanvas.style.display = "block";
}

function stopMatrixBackground() {
  if (matrixInterval) {
    clearInterval(matrixInterval);
    matrixInterval = null;
  }
  if (matrixCanvas) {
    matrixCanvas.style.display = "none";
    // Limpa o canvas para poupar recursos
    if (matrixCtx) {
        matrixCtx.clearRect(0, 0, matrixCanvas.width, matrixCanvas.height);
    }
  }
}

// Recalcula o tamanho se a janela mudar
window.addEventListener("resize", () => {
    if (matrixInterval) {
        if(matrixCanvas) {
            matrixCanvas.height = window.innerHeight;
            matrixCanvas.width = window.innerWidth;
            
            // Recalcula colunas
            const fontSize = 16;
            matrixColumns = matrixCanvas.width / fontSize;
            matrixDrops = [];
            matrixDropColors = [];
            for (let x = 0; x < matrixColumns; x++) {
                matrixDrops[x] = 1;
                matrixDropColors[x] = matrixColors[Math.floor(Math.random() * matrixColors.length)];
            }
        }
    }
});