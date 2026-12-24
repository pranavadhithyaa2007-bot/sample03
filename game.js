// Calibrate Lost-and-Found Bots — 2D Puzzle Game

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const levelIndicator = document.getElementById("level-indicator");
const sortedIndicator = document.getElementById("sorted-indicator");
const stepsIndicator = document.getElementById("steps-indicator");
const energyIndicator = document.getElementById("energy-indicator");
const storageIndicator = document.getElementById("storage-indicator");
const attemptsIndicator = document.getElementById("attempts-indicator");
const scoreIndicator = document.getElementById("score-indicator");
const levelTitleEl = document.getElementById("level-title");
const levelDescEl = document.getElementById("level-desc");
const paletteEl = document.getElementById("palette");

const runBtn = document.getElementById("run-btn");
const resetBtn = document.getElementById("reset-btn");
const clearPadsBtn = document.getElementById("clear-pads-btn");
const prevLevelBtn = document.getElementById("prev-level-btn");
const nextLevelBtn = document.getElementById("next-level-btn");
const soundToggleBtn = document.getElementById("sound-toggle");

const overlayBanner = document.getElementById("overlay-banner");
const overlayIcon = document.getElementById("overlay-icon");
const overlayTitle = document.getElementById("overlay-title");
const overlayMsg = document.getElementById("overlay-msg");
const overlayRetryBtn = document.getElementById("overlay-retry-btn");
const overlayNextBtn = document.getElementById("overlay-next-btn");
const overlayScoreEl = document.getElementById("overlay-score");
const overlaySortedEl = document.getElementById("overlay-sorted");

// Main Menu Elements
const mainMenu = document.getElementById("main-menu");
const appShell = document.getElementById("app-shell");
const menuActions = document.querySelector(".menu-actions");
const menuStartBtn = document.getElementById("menu-start-btn");
const menuLevelsBtn = document.getElementById("menu-levels-btn");
const menuInstructionsBtn = document.getElementById("menu-instructions-btn");
const menuExitBtn = document.getElementById("menu-exit-btn");
const menuLevelsPanel = document.getElementById("menu-levels-panel");
const menuInstructionsPanel = document.getElementById("menu-instructions-panel");
const menuExitPanel = document.getElementById("menu-exit-panel");
const levelsBackBtn = document.getElementById("levels-back-btn");
const instructionsBackBtn = document.getElementById("instructions-back-btn");
const exitBackBtn = document.getElementById("exit-back-btn");
const levelGrid = document.getElementById("level-grid");
const backToMenuBtn = document.getElementById("back-to-menu-btn");
const supervisorMsgEl = document.getElementById("supervisor-msg");
const clueScannerEl = document.getElementById("clue-scanner");
const freqSlider = document.getElementById("freq-slider");
const sensSlider = document.getElementById("sens-slider");
const freqValEl = document.getElementById("freq-val");
const sensValEl = document.getElementById("sens-val");
const signalFillEl = document.getElementById("signal-fill");
const matchStatusEl = document.getElementById("match-status");
const calibrationFeedbackEl = document.getElementById("calibration-feedback");

function setSupervisorMsg(msg) {
  if (supervisorMsgEl) supervisorMsgEl.textContent = msg;
}

// Directions: 0 = Right, 1 = Down, 2 = Left, 3 = Up
const DIRS = [
  { dx: 1, dy: 0, angle: 0, label: "→" },
  { dx: 0, dy: 1, angle: Math.PI / 2, label: "↓" },
  { dx: -1, dy: 0, angle: Math.PI, label: "←" },
  { dx: 0, dy: -1, angle: -Math.PI / 2, label: "↑" },
];

const ITEM_COLORS = {
  keys: { main: "#0ea5e9", light: "#e0f2fe", dark: "#0369a1", name: "Holo-Keys", colour: "Cyan", shape: "Notched Ring", size: "Small", category: "Access" },
  bag: { main: "#f59e0b", light: "#fef3c7", dark: "#b45309", name: "Travel Bag", colour: "Amber", shape: "Rounded Satchel", size: "Large", category: "Luggage" },
  book: { main: "#10b981", light: "#d1fae5", dark: "#047857", name: "Lost Book", colour: "Emerald", shape: "Rectangular Volume", size: "Medium", category: "Print" },
  phone: { main: "#8b5cf6", light: "#ede9fe", dark: "#5b21b6", name: "Smart Phone", colour: "Violet", shape: "Slim Slab", size: "Compact", category: "Electronics" },
  toy: { main: "#f43f5e", light: "#ffe4e6", dark: "#be123c", name: "Robot Toy", colour: "Coral", shape: "Boxy Figure", size: "Small", category: "Recreation" },
  device: { main: "#6366f1", light: "#e0e7ff", dark: "#4338ca", name: "Electronic Device", colour: "Indigo", shape: "Flat Module", size: "Medium", category: "Tech" },
};

function identifyObjectByClues(itemType) {
  const spec = ITEM_COLORS[itemType];
  const allClues = [
    { label: "Colour", value: spec.colour },
    { label: "Shape", value: spec.shape },
    { label: "Size", value: spec.size },
    { label: "Category", value: spec.category },
  ];
  // Sample 2 partial clues on hard levels (confusing clues), 3 on normal levels
  const clueCount = state && state.isHard ? 2 : 3;
  const shuffled = allClues.sort(() => Math.random() - 0.5).slice(0, clueCount);
  const matched = Object.entries(ITEM_COLORS).find(([, s]) =>
    shuffled.every((c) => s[c.label.toLowerCase()] === c.value)
  );
  return {
    clues: shuffled,
    identifiedName: matched ? matched[1].name : spec.name,
  };
}

function updateClueScanner(botId, scan) {
  if (!clueScannerEl) return;
  if (!scan) {
    clueScannerEl.innerHTML = `<p class="hint-text">Bots identify objects using partial clues (colour, shape, size, category) on pickup.</p>`;
    return;
  }
  const tags = scan.clues.map((c) => `<span class="clue-tag">${c.label}: ${c.value}</span>`).join("");
  clueScannerEl.innerHTML = `
    <div><strong>${botId}</strong> scanned partial clues:</div>
    <div class="clue-tags">${tags}</div>
    <div class="clue-result">Identified: ${scan.identifiedName}</div>
  `;
}

const PAD_TYPES = {
  left: { id: "left", name: "Turn Left", symbol: "↺", color: "#8b5cf6" },
  right: { id: "right", name: "Turn Right", symbol: "↻", color: "#0ea5e9" },
  uturn: { id: "uturn", name: "U-Turn", symbol: "⇄", color: "#f59e0b" },
};

// 5 Handcrafted Levels (Grid 9x6)
const LEVELS = [
  {
    title: "Level 1: First Shift",
    desc: "Simple sorting bay: click LF-01 to face right, then press Calibrate & Run!",
    cols: 9,
    rows: 6,
    maxSteps: 20,
    padsAvailable: { left: 0, right: 0, uturn: 0 },
    walls: [],
    bots: [{ id: "LF-01", x: 1, y: 2, dir: 1, color: "#0ea5e9" }],
    items: [{ id: 1, x: 4, y: 2, type: "keys" }],
    boxes: [{ x: 7, y: 2, type: "keys", capacity: 1 }],
  },
  {
    title: "Level 2: Corner Turn",
    desc: "Place a Turn Right (↻) pad on the floor to guide LF-01 around the sorting pillar.",
    cols: 9,
    rows: 6,
    maxSteps: 18,
    padsAvailable: { left: 0, right: 1, uturn: 0 },
    walls: [
      [4, 1], [4, 2], [4, 3],
    ],
    bots: [{ id: "LF-01", x: 1, y: 1, dir: 0, color: "#0ea5e9" }],
    items: [{ id: 1, x: 3, y: 1, type: "bag" }],
    boxes: [{ x: 3, y: 4, type: "bag" }],
  },
  {
    title: "Level 3: Dual Sorting",
    desc: "Two bots, two misplaced items. Calibrate both bots and use Turn Pads to sort them.",
    cols: 9,
    rows: 6,
    maxSteps: 20,
    padsAvailable: { left: 1, right: 1, uturn: 0 },
    walls: [
      [4, 0], [4, 1], [4, 4], [4, 5],
    ],
    bots: [
      { id: "LF-01", x: 1, y: 1, dir: 0, color: "#0ea5e9" },
      { id: "LF-02", x: 7, y: 4, dir: 2, color: "#10b981" },
    ],
    items: [
      { id: 1, x: 2, y: 1, type: "keys" },
      { id: 2, x: 6, y: 4, type: "book" },
    ],
    boxes: [
      { x: 2, y: 4, type: "keys" },
      { x: 6, y: 1, type: "book" },
    ],
  },
  {
    title: "Level 4: Cross-Traffic",
    desc: "Use a U-Turn pad or Turn Pads to bounce back after grabbing the Travel Bag and Smart Phone.",
    cols: 9,
    rows: 6,
    maxSteps: 22,
    padsAvailable: { left: 1, right: 1, uturn: 1 },
    walls: [
      [2, 2], [3, 2], [5, 2], [6, 2],
      [2, 4], [6, 4],
    ],
    movingObstacles: [
      { x: 4, y: 2, dx: 0, dy: 1, minX: 4, maxX: 4, minY: 2, maxY: 4 },
    ],
    bots: [
      { id: "LF-01", x: 1, y: 1, dir: 0, color: "#0ea5e9" },
      { id: "LF-02", x: 7, y: 5, dir: 2, color: "#f59e0b" },
    ],
    items: [
      { id: 1, x: 4, y: 1, type: "bag" },
      { id: 2, x: 4, y: 5, type: "phone" },
    ],
    boxes: [
      { x: 1, y: 1, type: "bag" },
      { x: 4, y: 3, type: "phone" },
    ],
  },
  {
    title: "Level 5: Master Calibration",
    desc: "Three bots in the main sorting bay. Route the Toy, Book, and Electronic Device to their boxes!",
    cols: 9,
    rows: 6,
    maxSteps: 26,
    padsAvailable: { left: 2, right: 2, uturn: 1 },
    walls: [
      [3, 1], [5, 1], [3, 4], [5, 4],
    ],
    bots: [
      { id: "LF-01", x: 0, y: 0, dir: 0, color: "#0ea5e9" },
      { id: "LF-02", x: 8, y: 2, dir: 2, color: "#10b981" },
      { id: "LF-03", x: 0, y: 5, dir: 0, color: "#6366f1" },
    ],
    items: [
      { id: 1, x: 2, y: 0, type: "toy" },
      { id: 2, x: 6, y: 2, type: "book" },
      { id: 3, x: 2, y: 5, type: "device" },
    ],
    boxes: [
      { x: 4, y: 0, type: "toy" },
      { x: 4, y: 2, type: "book" },
      { x: 4, y: 5, type: "device" },
    ],
  },
  {
    title: "Level 6: High-Security Bay",
    desc: "4 objects, confusing clues, restricted 1-slot storage, and limited calibration attempts!",
    cols: 9,
    rows: 6,
    maxSteps: 28,
    maxCalibrationAttempts: 8,
    isHard: true,
    padsAvailable: { left: 2, right: 2, uturn: 1 },
    walls: [
      [2, 1], [4, 1], [6, 1],
      [2, 4], [4, 4], [6, 4],
    ],
    movingObstacles: [
      { x: 3, y: 1, dx: 0, dy: 1, minX: 3, maxX: 3, minY: 1, maxY: 4 },
      { x: 5, y: 4, dx: 0, dy: -1, minX: 5, maxX: 5, minY: 1, maxY: 4 },
    ],
    bots: [
      { id: "LF-01", x: 0, y: 0, dir: 0, color: "#0ea5e9" },
      { id: "LF-02", x: 8, y: 2, dir: 2, color: "#8b5cf6" },
      { id: "LF-03", x: 0, y: 5, dir: 0, color: "#6366f1" },
    ],
    items: [
      { id: 1, x: 3, y: 0, type: "keys", hidden: true },
      { id: 2, x: 5, y: 2, type: "phone", hidden: true },
      { id: 3, x: 3, y: 5, type: "device", hidden: true },
      { id: 4, x: 6, y: 3, type: "toy", hidden: false },
    ],
    boxes: [
      { x: 7, y: 0, type: "keys", capacity: 1 },
      { x: 1, y: 2, type: "phone", capacity: 1 },
      { x: 7, y: 5, type: "device", capacity: 1 },
      { x: 8, y: 3, type: "toy", capacity: 1 },
    ],
  },
];

// Audio Synthesizer & Ambient Background Music
let audioCtx = null;
let soundEnabled = true;
let bgmTimer = null;
let bgmStep = 0;
const BGM_NOTES = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63];

function ensureAudioCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function startBackgroundMusic() {
  if (!soundEnabled || bgmTimer) return;
  try {
    ensureAudioCtx();
    bgmTimer = setInterval(() => {
      if (!soundEnabled || !audioCtx) return;
      const freq = BGM_NOTES[bgmStep % BGM_NOTES.length];
      bgmStep++;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.018, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.45);
    }, 520);
  } catch {
    // Ignore audio errors if blocked
  }
}

function stopBackgroundMusic() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function playTone(freq, duration = 0.08, type = "sine", vol = 0.08) {
  if (!soundEnabled) return;
  try {
    ensureAudioCtx();
    startBackgroundMusic();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Ignore audio errors if blocked
  }
}

function playSuccessJingle() {
  playTone(523.25, 0.1, "triangle", 0.09);
  setTimeout(() => playTone(659.25, 0.1, "triangle", 0.09), 90);
  setTimeout(() => playTone(783.99, 0.18, "triangle", 0.1), 180);
}

// Game State
let currentLevelIdx = 0;
let state = null;
let selectedPadType = null;
let simTimer = null;
let animTick = 0;
let draggingItem = null;
let dragX = 0;
let dragY = 0;
let suppressNextClick = false;
let score = 0;
let unlockedLevelIdx = 0;

function addScore(delta) {
  score = Math.max(0, score + delta);
  if (scoreIndicator) scoreIndicator.textContent = score;
}

function loadLevel(idx) {
  stopSimulation();
  currentLevelIdx = (idx + LEVELS.length) % LEVELS.length;
  const lvl = LEVELS[currentLevelIdx];

  state = {
    cols: lvl.cols,
    rows: lvl.rows,
    maxSteps: lvl.maxSteps,
    steps: 0,
    running: false,
    bots: lvl.bots.map((b) => ({
      ...b,
      startX: b.x,
      startY: b.y,
      startDir: b.dir,
      renderX: b.x,
      renderY: b.y,
      renderAngle: DIRS[b.dir].angle,
      carrying: null,
    })),
    effects: [],
    items: lvl.items.map((it) => ({ ...it, collected: false, sorted: false, identified: false })),
    boxes: lvl.boxes.map((bx) => ({ ...bx, count: 0, capacity: bx.capacity ?? 1 })),
    walls: new Set(lvl.walls.map(([x, y]) => `${x},${y}`)),
    movingObstacles: (lvl.movingObstacles || []).map((ob) => ({
      ...ob,
      startX: ob.x,
      startY: ob.y,
      startDx: ob.dx,
      startDy: ob.dy,
      renderX: ob.x,
      renderY: ob.y,
    })),
    pads: {}, // "x,y" -> "left" | "right" | "uturn"
    padsRemaining: { ...lvl.padsAvailable },
    targetFreq: idx === 0 ? 50 : 20 + ((idx * 23 + 17) % 65),
    targetSens: idx === 0 ? 50 : 25 + ((idx * 31 + 13) % 60),
    toolLocked: idx === 0,
    isHard: Boolean(lvl.isHard),
    calibrationAttemptsLeft: lvl.maxCalibrationAttempts ?? Infinity,
    energy: lvl.maxEnergy ?? lvl.maxSteps * 2,
    maxEnergy: lvl.maxEnergy ?? lvl.maxSteps * 2,
  };

  selectedPadType = null;
  for (const key of Object.keys(state.padsRemaining)) {
    if (state.padsRemaining[key] > 0) {
      selectedPadType = key;
      break;
    }
  }

  overlayBanner.classList.add("hidden");
  setSupervisorMsg("Ready to calibrate! Tune the Detection Tool and press Run.");
  updateClueScanner(null, null);
  updateDetectionTool();
  updateUI();
  renderPalette();
}

function resetSimulationOnly() {
  stopSimulation();
  state.steps = 0;
  state.energy = state.maxEnergy;
  state.bots.forEach((b) => {
    b.x = b.startX;
    b.y = b.startY;
    b.dir = b.startDir;
    b.renderX = b.startX;
    b.renderY = b.startY;
    b.renderAngle = DIRS[b.startDir].angle;
    b.carrying = null;
  });
  state.effects = [];
  state.movingObstacles.forEach((ob) => {
    ob.x = ob.startX;
    ob.y = ob.startY;
    ob.dx = ob.startDx;
    ob.dy = ob.startDy;
    ob.renderX = ob.startX;
    ob.renderY = ob.startY;
  });
  updateClueScanner(null, null);
  setSupervisorMsg("Positions reset. Ready when you are!");
  const lvl = LEVELS[currentLevelIdx];
  state.items = lvl.items.map((it) => ({ ...it, collected: false, sorted: false, identified: false }));
  state.boxes = lvl.boxes.map((bx) => ({ ...bx, count: 0, capacity: bx.capacity ?? 1 }));
  overlayBanner.classList.add("hidden");
  updateUI();
}

function stopSimulation() {
  if (simTimer) {
    clearInterval(simTimer);
    simTimer = null;
  }
  if (state) state.running = false;
  runBtn.disabled = false;
  runBtn.textContent = "▶ Calibrate & Run";
}

function checkLevelCompletion() {
  const allSorted = state.items.every((it) => it.sorted);
  if (!allSorted) return false;

  if (!state.toolLocked) {
    setSupervisorMsg("All items sorted! Now lock the Detection Tool sliders to complete the level.");
    return false;
  }

  stopSimulation();
  playSuccessJingle();
  if (currentLevelIdx + 1 > unlockedLevelIdx && currentLevelIdx + 1 < LEVELS.length) {
    unlockedLevelIdx = currentLevelIdx + 1;
  }
  setSupervisorMsg("Calibration & sorting complete! Next level unlocked.");
  showOverlay("✨", "Calibration Complete!", `Sorted all items in ${state.steps} steps.`, true);
  return true;
}

function updateUI() {
  const lvl = LEVELS[currentLevelIdx];
  levelIndicator.textContent = `${currentLevelIdx + 1} / ${LEVELS.length}`;
  levelTitleEl.textContent = lvl.title;
  levelDescEl.textContent = lvl.desc;
  if (nextLevelBtn) {
    nextLevelBtn.disabled = currentLevelIdx >= unlockedLevelIdx;
  }

  const sortedCount = state.items.filter((i) => i.sorted).length;
  sortedIndicator.textContent = `${sortedCount} / ${state.items.length}`;
  stepsIndicator.textContent = `${state.steps} / ${state.maxSteps}`;
  if (energyIndicator) energyIndicator.textContent = `${state.energy}/${state.maxEnergy}`;
  if (storageIndicator) {
    const used = state.boxes.reduce((sum, b) => sum + b.count, 0);
    const cap = state.boxes.reduce((sum, b) => sum + b.capacity, 0);
    storageIndicator.textContent = `${used} / ${cap}`;
  }
  if (attemptsIndicator) {
    attemptsIndicator.textContent = state.calibrationAttemptsLeft === Infinity ? "∞" : state.calibrationAttemptsLeft;
  }
  if (scoreIndicator) scoreIndicator.textContent = score;
}

function renderPalette() {
  paletteEl.innerHTML = "";
  const keys = Object.keys(PAD_TYPES);
  let hasAny = false;

  keys.forEach((key) => {
    const pad = PAD_TYPES[key];
    const count = state.padsRemaining[key] || 0;
    if (LEVELS[currentLevelIdx].padsAvailable[key] === 0) return;
    hasAny = true;

    const btn = document.createElement("button");
    btn.className = "pad-option" + (selectedPadType === key ? " selected" : "") + (count === 0 ? " disabled" : "");
    btn.innerHTML = `
      <span class="pad-info">
        <span class="pad-badge" style="background:${pad.color}">${pad.symbol}</span>
        <span>${pad.name}</span>
      </span>
      <span class="pad-count">×${count}</span>
    `;
    btn.addEventListener("click", () => {
      if (state.running) return;
      selectedPadType = key;
      renderPalette();
      playTone(440, 0.05);
    });
    paletteEl.appendChild(btn);
  });

  if (!hasAny) {
    paletteEl.innerHTML = `<p class="hint-text">No calibration pads needed for this level — just click the bot to rotate it!</p>`;
  }
}

// Simulation Step
function stepSimulation() {
  if (!state.running) return;
  state.steps++;
  state.energy = Math.max(0, state.energy - 1);

  // Move patrolling obstacles first
  state.movingObstacles.forEach((ob) => {
    const nx = ob.x + ob.dx;
    const ny = ob.y + ob.dy;
    if (nx < ob.minX || nx > ob.maxX) ob.dx *= -1;
    if (ny < ob.minY || ny > ob.maxY) ob.dy *= -1;
    ob.x += ob.dx;
    ob.y += ob.dy;
  });

  state.bots.forEach((bot) => {
    const d = DIRS[bot.dir];
    const nx = bot.x + d.dx;
    const ny = bot.y + d.dy;

    const outOfBounds = nx < 0 || nx >= state.cols || ny < 0 || ny >= state.rows;
    const hitWall = state.walls.has(`${nx},${ny}`);
    const hitObstacle = state.movingObstacles.some((ob) => ob.x === nx && ob.y === ny);

    if (outOfBounds || hitWall || hitObstacle) {
      // Bounce / turn right on wall or obstacle
      bot.dir = (bot.dir + 1) % 4;
      if (hitObstacle) {
        state.effects.push({ x: nx, y: ny, color: "#ef4444", life: 1 });
        if (bot.carrying) {
          const dropped = bot.carrying;
          dropped.collected = false;
          dropped.x = bot.x;
          dropped.y = bot.y;
          bot.carrying = null;
          setSupervisorMsg(`Collision! ${bot.id} hit a patrol obstacle and dropped ${ITEM_COLORS[dropped.type].name}!`);
        } else {
          setSupervisorMsg(`${bot.id} dodged a moving obstacle!`);
        }
      }
      playTone(220, 0.06, "square", 0.04);
    } else {
      bot.x = nx;
      bot.y = ny;

      // Check pad
      const padType = state.pads[`${bot.x},${bot.y}`];
      if (padType === "left") {
        bot.dir = (bot.dir + 3) % 4;
        playTone(520, 0.06);
      } else if (padType === "right") {
        bot.dir = (bot.dir + 1) % 4;
        playTone(580, 0.06);
      } else if (padType === "uturn") {
        bot.dir = (bot.dir + 2) % 4;
        playTone(480, 0.07);
      }

      // Check item pickup
      if (!bot.carrying) {
        const item = state.items.find((it) => !it.collected && it.x === bot.x && it.y === bot.y);
        if (item) {
          item.collected = true;
          item.identified = true;
          bot.carrying = item;
          const scan = identifyObjectByClues(item.type);
          addScore(50);
          state.effects.push({ x: bot.x, y: bot.y, color: ITEM_COLORS[item.type].main, life: 1 });
          updateClueScanner(bot.id, scan);
          setSupervisorMsg(`${bot.id} scanned clues → Identified ${scan.identifiedName}! (+50 pts)`);
          playTone(660, 0.09, "triangle");
        }
      }

      // Check storage box deposit
      if (bot.carrying) {
        const box = state.boxes.find((bx) => bx.x === bot.x && bx.y === bot.y && bx.type === bot.carrying.type);
        if (box) {
          if (box.count >= box.capacity) {
            addScore(-30);
            playTone(200, 0.12, "sawtooth", 0.06);
            setSupervisorMsg(`Storage box for ${ITEM_COLORS[box.type].name} is full (${box.count}/${box.capacity})! (-30 pts)`);
          } else {
            const itemName = ITEM_COLORS[bot.carrying.type].name;
            bot.carrying.sorted = true;
            bot.carrying = null;
            box.count++;
            addScore(100);
            state.effects.push({ x: bot.x, y: bot.y, color: ITEM_COLORS[box.type].main, life: 1 });
            setSupervisorMsg(`Awesome! ${itemName} delivered (${box.count}/${box.capacity}). (+100 pts)`);
            playTone(880, 0.12, "triangle", 0.1);
          }
        }
      }
    }
  });

  updateUI();

  // Check win/loss
  if (checkLevelCompletion()) return;

  if (state.energy <= 0) {
    stopSimulation();
    playTone(180, 0.2, "sawtooth", 0.06);
    setSupervisorMsg("Out of energy! Optimize your bot routes to conserve power.");
    showOverlay("🔋", "Out of Energy", "You ran out of sorting bay energy. Reset and optimize your route.", false);
    return;
  }

  if (state.steps >= state.maxSteps) {
    stopSimulation();
    playTone(180, 0.2, "sawtooth", 0.06);
    setSupervisorMsg("Out of steps! Let's adjust the bots or pads and try again.");
    showOverlay("⏱️", "Out of Steps", "Adjust bot directions or calibration pads and try again.", false);
  }
}

function showOverlay(icon, title, msg, isWin) {
  overlayIcon.textContent = icon;
  overlayTitle.textContent = title;
  overlayMsg.textContent = msg;
  if (overlayScoreEl) overlayScoreEl.textContent = score;
  if (overlaySortedEl && state) {
    const sortedCount = state.items.filter((i) => i.sorted).length;
    overlaySortedEl.textContent = `${sortedCount} / ${state.items.length}`;
  }
  overlayNextBtn.style.display = isWin ? "inline-block" : "none";
  overlayNextBtn.textContent = currentLevelIdx === LEVELS.length - 1 ? "Play Again" : "Continue →";
  overlayBanner.classList.remove("hidden");
}

// Drag and Drop for Identified Objects
function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    mx: (e.clientX - rect.left) * (canvas.width / rect.width),
    my: (e.clientY - rect.top) * (canvas.height / rect.height),
  };
}

function getGridMetrics() {
  const tileSize = Math.min(canvas.width / state.cols, canvas.height / state.rows);
  const offsetX = (canvas.width - tileSize * state.cols) / 2;
  const offsetY = (canvas.height - tileSize * state.rows) / 2;
  return { tileSize, offsetX, offsetY };
}

canvas.addEventListener("pointerdown", (e) => {
  if (!state) return;
  const { mx, my } = getCanvasCoords(e);
  const { tileSize, offsetX, offsetY } = getGridMetrics();
  const gx = Math.floor((mx - offsetX) / tileSize);
  const gy = Math.floor((my - offsetY) / tileSize);

  // Allow dragging any un-sorted item that has been identified (or if detection tool is locked)
  const item = state.items.find((it) => !it.sorted && (it.identified || state.toolLocked) && it.x === gx && it.y === gy);
  if (item) {
    draggingItem = item;
    dragX = mx;
    dragY = my;
    suppressNextClick = true;
    playTone(500, 0.05);
  }
});

canvas.addEventListener("pointermove", (e) => {
  if (!draggingItem) return;
  const { mx, my } = getCanvasCoords(e);
  dragX = mx;
  dragY = my;
});

canvas.addEventListener("pointerup", (e) => {
  if (!draggingItem) return;
  const { mx, my } = getCanvasCoords(e);
  const { tileSize, offsetX, offsetY } = getGridMetrics();
  const gx = Math.floor((mx - offsetX) / tileSize);
  const gy = Math.floor((my - offsetY) / tileSize);

  const box = state.boxes.find((bx) => bx.x === gx && bx.y === gy);
  if (box) {
    if (box.type === draggingItem.type) {
      if (box.count >= box.capacity) {
        addScore(-30);
        playTone(200, 0.12, "sawtooth", 0.06);
        setSupervisorMsg(`Storage box is full (${box.count}/${box.capacity})! (-30 pts)`);
      } else {
        draggingItem.sorted = true;
        draggingItem.collected = true;
        state.bots.forEach((b) => {
          if (b.carrying === draggingItem) b.carrying = null;
        });
        box.count++;
        state.energy = Math.max(0, state.energy - 2);
        addScore(100);
        state.effects.push({ x: box.x, y: box.y, color: ITEM_COLORS[box.type].main, life: 1 });
        setSupervisorMsg(`Manual sort! ${ITEM_COLORS[draggingItem.type].name} stored (${box.count}/${box.capacity}). (+100 pts)`);
        playTone(880, 0.12, "triangle", 0.1);
        updateUI();
        checkLevelCompletion();
      }
    } else {
      addScore(-30);
      playTone(200, 0.12, "sawtooth", 0.06);
      setSupervisorMsg("Wrong storage box! Match the object's colour and category. (-30 pts)");
    }
  }
  draggingItem = null;
});

// Canvas Interaction
canvas.addEventListener("click", (e) => {
  if (suppressNextClick) {
    suppressNextClick = false;
    return;
  }
  if (state.running) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;

  const tileSize = Math.min(canvas.width / state.cols, canvas.height / state.rows);
  const offsetX = (canvas.width - tileSize * state.cols) / 2;
  const offsetY = (canvas.height - tileSize * state.rows) / 2;

  const gx = Math.floor((mx - offsetX) / tileSize);
  const gy = Math.floor((my - offsetY) / tileSize);

  if (gx < 0 || gx >= state.cols || gy < 0 || gy >= state.rows) return;

  // 1. Check if clicked on a bot -> rotate bot
  const bot = state.bots.find((b) => b.x === gx && b.y === gy);
  if (bot) {
    bot.dir = (bot.dir + 1) % 4;
    bot.startDir = bot.dir;
    playTone(400 + bot.dir * 60, 0.06);
    return;
  }

  // 2. Check if wall
  const key = `${gx},${gy}`;
  if (state.walls.has(key)) return;

  // 3. Remove existing pad if clicked
  if (state.pads[key]) {
    const removed = state.pads[key];
    delete state.pads[key];
    state.padsRemaining[removed]++;
    selectedPadType = removed;
    renderPalette();
    playTone(300, 0.05);
    return;
  }

  // 4. Place selected pad
  if (selectedPadType && state.padsRemaining[selectedPadType] > 0) {
    state.pads[key] = selectedPadType;
    state.padsRemaining[selectedPadType]--;
    renderPalette();
    playTone(540, 0.06);
  }
});

function updateDetectionTool() {
  if (!state || !freqSlider || !sensSlider) return;
  const f = Number(freqSlider.value);
  const s = Number(sensSlider.value);
  freqValEl.textContent = f;
  sensValEl.textContent = s;

  const dist = Math.hypot(f - state.targetFreq, s - state.targetSens);
  const matchPct = Math.max(0, Math.min(100, Math.round(100 - dist * 1.15)));
  const tol = currentLevelIdx === 0 ? 15 : 8;
  const freqOk = Math.abs(f - state.targetFreq) <= tol;
  const sensOk = Math.abs(s - state.targetSens) <= tol;
  const wasLocked = state.toolLocked;
  state.toolLocked = freqOk && sensOk;

  signalFillEl.style.width = `${state.toolLocked ? 100 : matchPct}%`;
  signalFillEl.classList.toggle("locked", state.toolLocked);
  matchStatusEl.classList.toggle("locked", state.toolLocked);
  matchStatusEl.textContent = state.toolLocked ? "LOCKED ✓" : `${matchPct}%`;

  if (state.calibrationAttemptsLeft !== Infinity && !state.toolLocked) {
    state.calibrationAttemptsLeft = Math.max(0, state.calibrationAttemptsLeft - 1);
    updateUI();
    if (state.calibrationAttemptsLeft === 0) {
      stopSimulation();
      playTone(180, 0.2, "sawtooth", 0.06);
      showOverlay("🔒", "Calibration Locked Out", "You ran out of calibration attempts! Reset the level to try again.", false);
      return;
    }
  }

  if (calibrationFeedbackEl) {
    calibrationFeedbackEl.classList.remove("correct", "partial", "off");
    if (state.toolLocked) {
      calibrationFeedbackEl.classList.add("correct");
      calibrationFeedbackEl.textContent = "Correct! Both Frequency and Sensitivity are locked onto the target.";
    } else if (freqOk || sensOk) {
      calibrationFeedbackEl.classList.add("partial");
      const freqHint = freqOk ? "Frequency is correct" : f > state.targetFreq ? "Frequency is too high" : "Frequency is too low";
      const sensHint = sensOk ? "Sensitivity is correct" : s > state.targetSens ? "Sensitivity is too high" : "Sensitivity is too low";
      calibrationFeedbackEl.textContent = `Partially correct: ${freqHint}; ${sensHint}.`;
    } else {
      calibrationFeedbackEl.classList.add("off");
      const freqHint = f > state.targetFreq ? "too high" : "too low";
      const sensHint = s > state.targetSens ? "too high" : "too low";
      calibrationFeedbackEl.textContent = `Incorrect: Frequency is ${freqHint}, Sensitivity is ${sensHint}.`;
    }
  }

  if (state.toolLocked && !wasLocked) {
    playTone(740, 0.1, "triangle", 0.08);
    setSupervisorMsg("Detection Tool locked onto hidden target! Ready to run.");
    checkLevelCompletion();
  } else if (wasLocked && !state.toolLocked && currentLevelIdx > 0) {
    addScore(-10);
    setSupervisorMsg("Unnecessary calibration adjustment! Tool unlocked. (-10 pts)");
  }
}

freqSlider.addEventListener("input", updateDetectionTool);
sensSlider.addEventListener("input", updateDetectionTool);

// Controls
runBtn.addEventListener("click", () => {
  if (state.running) return;
  resetSimulationOnly();
  state.running = true;
  runBtn.disabled = true;
  runBtn.textContent = "Running...";
  setSupervisorMsg("Sorting in progress... Go, bots!");
  simTimer = setInterval(stepSimulation, 340);
});

resetBtn.addEventListener("click", () => {
  resetSimulationOnly();
  playTone(320, 0.05);
});

clearPadsBtn.addEventListener("click", () => {
  if (state.running) return;
  Object.keys(state.pads).forEach((k) => {
    const t = state.pads[k];
    state.padsRemaining[t]++;
    delete state.pads[k];
  });
  renderPalette();
  playTone(280, 0.05);
});

prevLevelBtn.addEventListener("click", () => loadLevel(currentLevelIdx - 1));
nextLevelBtn.addEventListener("click", () => {
  if (currentLevelIdx < unlockedLevelIdx) loadLevel(currentLevelIdx + 1);
});

overlayRetryBtn.addEventListener("click", () => resetSimulationOnly());
overlayNextBtn.addEventListener("click", () => loadLevel(currentLevelIdx + 1));

soundToggleBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggleBtn.textContent = soundEnabled ? "🔊" : "🔇";
  if (soundEnabled) {
    startBackgroundMusic();
  } else {
    stopBackgroundMusic();
  }
});

// Keyboard Controls
window.addEventListener("keydown", (e) => {
  if (!state || mainMenu && !mainMenu.classList.contains("hidden")) return;

  if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    if (!state.running && overlayBanner.classList.contains("hidden")) {
      runBtn.click();
    }
  } else if (e.key === "r" || e.key === "R") {
    resetSimulationOnly();
    playTone(320, 0.05);
  } else if (e.key === "m" || e.key === "M") {
    soundToggleBtn.click();
  } else if (e.key === "Escape") {
    backToMenuBtn.click();
  } else if (!state.running && state.bots.length > 0) {
    const dirMap = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3 };
    if (e.key in dirMap) {
      e.preventDefault();
      state.bots[0].dir = dirMap[e.key];
      state.bots[0].startDir = dirMap[e.key];
      playTone(400 + dirMap[e.key] * 60, 0.06);
    } else if (e.key === "1") {
      selectedPadType = "left";
      renderPalette();
    } else if (e.key === "2") {
      selectedPadType = "right";
      renderPalette();
    } else if (e.key === "3") {
      selectedPadType = "uturn";
      renderPalette();
    }
  }
});

// 2D Rendering
function drawRoom() {
  if (appShell && appShell.classList.contains("hidden")) {
    requestAnimationFrame(drawRoom);
    return;
  }
  animTick += 0.05;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Clean futuristic lab background
  ctx.fillStyle = "#f4f8fc";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const tileSize = Math.min(canvas.width / state.cols, canvas.height / state.rows);
  const offsetX = (canvas.width - tileSize * state.cols) / 2;
  const offsetY = (canvas.height - tileSize * state.rows) / 2;

  // Floor tiles
  for (let y = 0; y < state.rows; y++) {
    for (let x = 0; x < state.cols; x++) {
      const px = offsetX + x * tileSize;
      const py = offsetY + y * tileSize;

      ctx.fillStyle = (x + y) % 2 === 0 ? "#ffffff" : "#f7fafd";
      ctx.fillRect(px + 1, py + 1, tileSize - 2, tileSize - 2);

      ctx.strokeStyle = "#e2ebf4";
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, tileSize - 1, tileSize - 1);

      // Subtle corner tech dot
      ctx.fillStyle = "#dbe6f2";
      ctx.fillRect(px + 4, py + 4, 2, 2);
    }
  }

  // Walls / Sorting Pillars
  state.walls.forEach((key) => {
    const [wx, wy] = key.split(",").map(Number);
    const px = offsetX + wx * tileSize;
    const py = offsetY + wy * tileSize;
    const pad = 6;

    ctx.fillStyle = "#cbd5e1";
    roundRect(ctx, px + pad, py + pad, tileSize - pad * 2, tileSize - pad * 2, 10);
    ctx.fill();

    ctx.fillStyle = "#94a3b8";
    roundRect(ctx, px + pad + 4, py + pad + 4, tileSize - (pad + 4) * 2, tileSize - (pad + 4) * 2, 6);
    ctx.fill();

    // Tech stripe
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(px + tileSize * 0.3, py + tileSize * 0.46, tileSize * 0.4, 4);
  });

  // Calibration Pads
  Object.entries(state.pads).forEach(([key, type]) => {
    const [pxGrid, pyGrid] = key.split(",").map(Number);
    const px = offsetX + pxGrid * tileSize;
    const py = offsetY + pyGrid * tileSize;
    const padInfo = PAD_TYPES[type];

    ctx.fillStyle = padInfo.color + "22";
    roundRect(ctx, px + 8, py + 8, tileSize - 16, tileSize - 16, 10);
    ctx.fill();

    ctx.strokeStyle = padInfo.color;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = padInfo.color;
    ctx.font = `bold ${Math.floor(tileSize * 0.42)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(padInfo.symbol, px + tileSize / 2, py + tileSize / 2 + 1);
  });

  // Storage Boxes
  state.boxes.forEach((box) => {
    const px = offsetX + box.x * tileSize;
    const py = offsetY + box.y * tileSize;
    const c = ITEM_COLORS[box.type];

    ctx.fillStyle = c.light;
    roundRect(ctx, px + 7, py + 7, tileSize - 14, tileSize - 14, 10);
    ctx.fill();

    ctx.strokeStyle = c.main;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Box lid / label
    ctx.fillStyle = c.main;
    ctx.fillRect(px + 12, py + 11, tileSize - 24, 6);

    ctx.fillStyle = c.dark;
    ctx.font = `bold ${Math.floor(tileSize * 0.17)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const isFull = box.count >= box.capacity;
    ctx.fillText(isFull ? `FULL ${box.count}/${box.capacity}` : `BOX ${box.count}/${box.capacity}`, px + tileSize / 2, py + tileSize * 0.62);
  });

  // Misplaced Objects
  state.items.forEach((item) => {
    if (item.collected || item.sorted || item === draggingItem) return;
    const px = offsetX + item.x * tileSize + tileSize / 2;
    const py = offsetY + item.y * tileSize + tileSize / 2 + Math.sin(animTick * 2 + item.id) * 2.5;

    if (item.hidden && !item.identified) {
      // Hidden object: render mystery parcel until scanned
      ctx.beginPath();
      ctx.arc(px, py, tileSize * 0.27, 0, Math.PI * 2);
      ctx.fillStyle = "#e2e8f0";
      ctx.fill();
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#334155";
      ctx.font = `bold ${Math.floor(tileSize * 0.28)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", px, py + 1);
      return;
    }

    const c = ITEM_COLORS[item.type];

    // Glow
    ctx.beginPath();
    ctx.arc(px, py, tileSize * 0.27, 0, Math.PI * 2);
    ctx.fillStyle = c.light;
    ctx.fill();

    drawItemIcon(ctx, item.type, px, py, tileSize * 0.34);
  });

  // Dragged Object
  if (draggingItem && !draggingItem.sorted) {
    const c = ITEM_COLORS[draggingItem.type];
    ctx.beginPath();
    ctx.arc(dragX, dragY, tileSize * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = c.light;
    ctx.fill();
    drawItemIcon(ctx, draggingItem.type, dragX, dragY, tileSize * 0.38);
  }

  // Moving Obstacles (Patrol Drones)
  state.movingObstacles.forEach((ob) => {
    ob.renderX += (ob.x - ob.renderX) * 0.22;
    ob.renderY += (ob.y - ob.renderY) * 0.22;
    const cx = offsetX + ob.renderX * tileSize + tileSize / 2;
    const cy = offsetY + ob.renderY * tileSize + tileSize / 2;
    const r = tileSize * 0.28;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = "#334155";
    roundRect(ctx, -r, -r, r * 2, r * 2, 8);
    ctx.fill();
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Warning beacon
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = Math.sin(animTick * 4) > 0 ? "#ef4444" : "#f59e0b";
    ctx.fill();
    ctx.restore();
  });

  // Robotic Characters (with smooth movement & bobbing)
  state.bots.forEach((bot) => {
    bot.renderX += (bot.x - bot.renderX) * 0.22;
    bot.renderY += (bot.y - bot.renderY) * 0.22;

    const targetAngle = DIRS[bot.dir].angle;
    let diff = targetAngle - bot.renderAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    bot.renderAngle += diff * 0.25;

    const bob = Math.sin(animTick * 2.5 + bot.startX) * (state.running ? 2.5 : 1.2);
    const cx = offsetX + bot.renderX * tileSize + tileSize / 2;
    const cy = offsetY + bot.renderY * tileSize + tileSize / 2 + bob;
    const r = tileSize * 0.3;

    ctx.save();
    ctx.translate(cx, cy);

    // Shadow
    ctx.beginPath();
    ctx.ellipse(0, r * 0.85, r * 0.75, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 23, 42, 0.12)";
    ctx.fill();

    // Antenna
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.8);
    ctx.lineTo(0, -r * 1.15);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -r * 1.2, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = bot.color;
    ctx.fill();

    // Bot Body
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, -r, -r * 0.8, r * 2, r * 1.6, 10);
    ctx.fill();
    ctx.strokeStyle = bot.color;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Visor
    ctx.fillStyle = "#0f172a";
    roundRect(ctx, -r * 0.65, -r * 0.45, r * 1.3, r * 0.65, 6);
    ctx.fill();

    // Glowing Eyes
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(-r * 0.26, -r * 0.12, 3, 0, Math.PI * 2);
    ctx.arc(r * 0.26, -r * 0.12, 3, 0, Math.PI * 2);
    ctx.fill();

    // Direction Arrow
    ctx.save();
    ctx.rotate(bot.renderAngle);
    ctx.fillStyle = bot.color;
    ctx.beginPath();
    ctx.moveTo(r + 9, 0);
    ctx.lineTo(r + 1, -5);
    ctx.lineTo(r + 1, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Carried Item
    if (bot.carrying) {
      drawItemIcon(ctx, bot.carrying.type, 0, -r * 1.4, 14);
    }

    ctx.restore();
  });

  // Pop ring effects on pickup / deposit
  if (state.effects) {
    for (let i = state.effects.length - 1; i >= 0; i--) {
      const ef = state.effects[i];
      ef.life -= 0.04;
      if (ef.life <= 0) {
        state.effects.splice(i, 1);
        continue;
      }
      const ex = offsetX + ef.x * tileSize + tileSize / 2;
      const ey = offsetY + ef.y * tileSize + tileSize / 2;
      const radius = tileSize * (0.25 + (1 - ef.life) * 0.45);
      ctx.beginPath();
      ctx.arc(ex, ey, radius, 0, Math.PI * 2);
      ctx.strokeStyle = ef.color;
      ctx.globalAlpha = ef.life;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  requestAnimationFrame(drawRoom);
}

function drawItemIcon(ctx, type, x, y, size) {
  const c = ITEM_COLORS[type] || ITEM_COLORS.keys;
  const s = size * 0.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = c.main;
  ctx.strokeStyle = c.dark;
  ctx.lineWidth = 1.8;

  if (type === "book") {
    roundRect(ctx, -s * 0.85, -s * 0.7, s * 1.7, s * 1.4, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-s * 0.45, -s * 0.4, s * 0.9, s * 0.25);
  } else if (type === "keys") {
    ctx.beginPath();
    ctx.arc(-s * 0.45, 0, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-s * 0.05, -s * 0.14, s * 1.0, s * 0.28);
    ctx.fillRect(s * 0.55, s * 0.14, s * 0.2, s * 0.28);
    ctx.fillRect(s * 0.8, s * 0.14, s * 0.18, s * 0.22);
  } else if (type === "bag") {
    ctx.beginPath();
    ctx.arc(0, -s * 0.55, s * 0.4, Math.PI, 0);
    ctx.stroke();
    roundRect(ctx, -s * 0.8, -s * 0.5, s * 1.6, s * 1.25, 4);
    ctx.fill();
    ctx.stroke();
  } else if (type === "phone") {
    roundRect(ctx, -s * 0.55, -s * 0.9, s * 1.1, s * 1.8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-s * 0.38, -s * 0.65, s * 0.76, s * 1.15);
  } else if (type === "toy") {
    roundRect(ctx, -s * 0.7, -s * 0.55, s * 1.4, s * 1.2, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-s * 0.28, -s * 0.05, s * 0.16, 0, Math.PI * 2);
    ctx.arc(s * 0.28, -s * 0.05, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Electronic device
    roundRect(ctx, -s * 0.85, -s * 0.6, s * 1.7, s * 1.2, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-s * 0.5, -s * 0.25, s * 1.0, s * 0.5);
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Main Menu Logic
function showMenuPanel(panel) {
  menuActions.classList.add("hidden");
  menuLevelsPanel.classList.add("hidden");
  menuInstructionsPanel.classList.add("hidden");
  menuExitPanel.classList.add("hidden");
  if (panel) {
    panel.classList.remove("hidden");
  } else {
    menuActions.classList.remove("hidden");
  }
}

function enterGame(levelIndex = 0) {
  loadLevel(levelIndex);
  mainMenu.classList.add("hidden");
  appShell.classList.remove("hidden");
  playTone(520, 0.08, "triangle");
}

function populateLevelGrid() {
  levelGrid.innerHTML = "";
  LEVELS.forEach((lvl, idx) => {
    const locked = idx > unlockedLevelIdx;
    const btn = document.createElement("button");
    btn.className = "level-item-btn";
    btn.disabled = locked;
    btn.innerHTML = `<span>${lvl.title}</span><span>${locked ? "🔒 Locked" : "Play →"}</span>`;
    if (!locked) {
      btn.addEventListener("click", () => enterGame(idx));
    }
    levelGrid.appendChild(btn);
  });
}

menuStartBtn.addEventListener("click", () => enterGame(0));
menuLevelsBtn.addEventListener("click", () => {
  populateLevelGrid();
  showMenuPanel(menuLevelsPanel);
  playTone(440, 0.05);
});
menuInstructionsBtn.addEventListener("click", () => {
  showMenuPanel(menuInstructionsPanel);
  playTone(440, 0.05);
});
menuExitBtn.addEventListener("click", () => {
  playTone(300, 0.06);
  window.close();
  showMenuPanel(menuExitPanel);
});

levelsBackBtn.addEventListener("click", () => showMenuPanel(null));
instructionsBackBtn.addEventListener("click", () => showMenuPanel(null));
exitBackBtn.addEventListener("click", () => showMenuPanel(null));

backToMenuBtn.addEventListener("click", () => {
  stopSimulation();
  appShell.classList.add("hidden");
  mainMenu.classList.remove("hidden");
  showMenuPanel(null);
  playTone(360, 0.05);
});

// Start
loadLevel(0);
requestAnimationFrame(drawRoom);
