const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const menuOverlay = document.getElementById("menuOverlay");
const playBtn = document.getElementById("playBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const settingsBtn = document.getElementById("settingsBtn");
const modalOverlay = document.getElementById("modalOverlay");
const modalTitle = document.getElementById("modalTitle");
const modalBody = document.getElementById("modalBody");
const closeModalBtn = document.getElementById("closeModalBtn");
const settingsControls = document.getElementById("settingsControls");
const volumeSlider = document.getElementById("volumeSlider");
const volumeValue = document.getElementById("volumeValue");
const muteBtn = document.getElementById("muteBtn");
const pauseOverlay = document.getElementById("pauseOverlay");
const resumeBtn = document.getElementById("resumeBtn");
const restartBtn = document.getElementById("restartBtn");
const mainMenuBtn = document.getElementById("mainMenuBtn");
const gameOverOverlay = document.getElementById("gameOverOverlay");
const gameOverTitle = document.getElementById("gameOverTitle");
const gameOverReason = document.getElementById("gameOverReason");
const gameOverScore = document.getElementById("gameOverScore");
const gameOverRestartBtn = document.getElementById("gameOverRestartBtn");
const gameOverMenuBtn = document.getElementById("gameOverMenuBtn");
const victoryOverlay = document.getElementById("victoryOverlay");
const victoryScore = document.getElementById("victoryScore");
const playAgainBtn = document.getElementById("playAgainBtn");
const victoryMenuBtn = document.getElementById("victoryMenuBtn");

// Web Audio API Synthesizer for Ambient Music & Sound Effects
let audioCtx = null;
let masterGain = null;
let musicStarted = false;
let isMuted = false;
let masterVolume = 0.5;
let stepTimer = 0;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = isMuted ? 0 : masterVolume;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  if (!musicStarted) {
    startAmbientMusic();
    musicStarted = true;
  }
}

function updateAudioGain() {
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(isMuted ? 0 : masterVolume, audioCtx.currentTime, 0.05);
  }
}

function startAmbientMusic() {
  const freqs = [73.42, 110.0, 146.83, 174.61]; // Mysterious D minor cave drone
  for (const f of freqs) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = f;
    gain.gain.value = 0.045;
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start();
  }
}

function playTone(freq, duration, type = "sine", vol = 0.18, slideTo = null) {
  if (!audioCtx || isMuted) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + duration);
  }
  gain.gain.setValueAtTime(vol, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function playStep() {
  playTone(110, 0.06, "triangle", player.isSneaking ? 0.03 : 0.08, 70);
}

function playDash() {
  playTone(320, 0.16, "sine", 0.16, 120);
}

function playRelic() {
  playTone(587.33, 0.14, "sine", 0.16);
  setTimeout(() => playTone(880, 0.22, "sine", 0.18), 70);
}

function playHurt() {
  playTone(150, 0.2, "sawtooth", 0.2, 55);
}

function playDragonAlert() {
  playTone(95, 0.55, "sawtooth", 0.25, 42);
}

function playVictory() {
  playTone(523.25, 0.18, "triangle", 0.2);
  setTimeout(() => playTone(659.25, 0.18, "triangle", 0.2), 110);
  setTimeout(() => playTone(783.99, 0.35, "triangle", 0.22), 220);
}

let lastTime = 0;
let elapsedTime = 0;
let gameStarted = false;
let isPaused = false;
let levelCompleted = false;
let currentLevel = 1;
let dragonAwareness = 0; // 0 to 100
let dragonAlerted = false;

const levels = {
  1: {
    name: "LEVEL 1",
    timeLimit: 60,
    playerStart: { x: 160, y: 290 },
    dragonPos: { x: 480, y: 290 },
    goal: { x: 825, y: 145, radius: 26 },
    awarenessMultiplier: 1.0,
    floorInner: "#26233a",
    floorMid: "#191728",
    floorOuter: "#0f0d19",
    obstacles: [
      { type: "rock", x: 260, y: 210, rx: 28, ry: 20 },
      { type: "bones", x: 380, y: 390, rx: 30, ry: 18 },
      { type: "stalagmite", x: 470, y: 180, rx: 24, ry: 20 },
      { type: "rock", x: 540, y: 360, rx: 28, ry: 20 },
      { type: "bones", x: 330, y: 295, rx: 26, ry: 16 },
    ],
    relics: [
      { x: 210, y: 160, collected: false },
      { x: 320, y: 155, collected: false },
      { x: 250, y: 420, collected: false },
      { x: 680, y: 425, collected: false },
    ],
  },
  2: {
    name: "LEVEL 2 (FINAL)",
    timeLimit: 90,
    playerStart: { x: 145, y: 290 },
    dragonPos: { x: 480, y: 290 },
    goal: { x: 825, y: 145, radius: 26 },
    awarenessMultiplier: 1.6,
    floorInner: "#241938",
    floorMid: "#150e24",
    floorOuter: "#090612",
    obstacles: [
      { type: "stalagmite", x: 240, y: 220, rx: 24, ry: 20 },
      { type: "bones", x: 260, y: 365, rx: 28, ry: 18 },
      { type: "rock", x: 375, y: 170, rx: 28, ry: 20 },
      { type: "stalagmite", x: 405, y: 315, rx: 24, ry: 20 },
      { type: "rock", x: 515, y: 225, rx: 28, ry: 20 },
      { type: "bones", x: 545, y: 405, rx: 30, ry: 18 },
      { type: "stalagmite", x: 670, y: 390, rx: 24, ry: 20 },
    ],
    relics: [
      { x: 165, y: 145, collected: false },
      { x: 335, y: 445, collected: false },
      { x: 305, y: 145, collected: false },
      { x: 635, y: 145, collected: false },
      { x: 635, y: 325, collected: false },
      { x: 775, y: 435, collected: false },
    ],
    seals: [
      { x: 185, y: 425, activated: false },
      { x: 530, y: 145, activated: false },
    ],
    hazards: [
      { x1: 215, y1: 165, x2: 215, y2: 410, speed: 1.6, phase: 0, radius: 14 },
      { x1: 350, y1: 145, x2: 495, y2: 425, speed: 1.3, phase: 1.5, radius: 15 },
      { x1: 600, y1: 165, x2: 600, y2: 420, speed: 1.8, phase: 3.1, radius: 14 },
    ],
  },
};

function getActiveLevel() {
  return levels[currentLevel];
}

function loadLevel(levelNum) {
  currentLevel = levelNum;
  const lvl = getActiveLevel();
  levelCompleted = false;
  dragonAwareness = 0;
  dragonAlerted = false;
  relicCount = 0;
  timeLeft = lvl.timeLimit;
  relicEffects.length = 0;
  for (const relic of lvl.relics) {
    relic.collected = false;
  }
  if (lvl.seals) {
    for (const seal of lvl.seals) {
      seal.activated = false;
    }
  }
  player.x = lvl.playerStart.x;
  player.y = lvl.playerStart.y;
  player.vx = 0;
  player.vy = 0;
  player.isDashing = false;
  player.dashTime = 0;
  player.dashCooldownTimer = 0;
  dashTrail.length = 0;
  player.health = player.maxHealth;
  player.invulnTimer = 0;
  screenFade = 1;
}

let relicCount = 0;
let score = 0;
let timeLeft = 60;
let screenFade = 1;
const relicEffects = [];

const player = {
  x: 160,
  y: 290,
  vx: 0,
  vy: 0,
  speed: 310,
  facing: 1,
  scaleX: 1,
  walkCycle: 0,
  health: 100,
  maxHealth: 100,
  invulnTimer: 0,
  isSneaking: false,
  isDashing: false,
  dashTime: 0,
  dashDuration: 0.18,
  dashCooldown: 1.2,
  dashCooldownTimer: 0,
  dashSpeed: 680,
  dashDirX: 1,
  dashDirY: 0,
};

const dashTrail = [];
const dragonFlames = [];

const keys = {};

window.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if ((e.code === "Escape" || e.code === "KeyP") && gameStarted && !levelCompleted && !dragonAlerted) {
    togglePause();
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

// Magical floating light motes
const magicalLights = Array.from({ length: 42 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * (canvas.height - 110),
  radius: Math.random() * 2.4 + 0.8,
  speedY: Math.random() * 14 + 6,
  drift: Math.random() * Math.PI * 2,
  alpha: Math.random() * 0.55 + 0.25,
  isBlue: Math.random() > 0.3,
}));

// Glowing blue crystal clusters placed along walls and background edges (leaving pathway clear)
const crystals = [
  { x: 105, y: 120, scale: 0.9, tilt: 0.35 },
  { x: 105, y: 450, scale: 0.85, tilt: 0.25 },
  { x: 855, y: 125, scale: 0.9, tilt: -0.35 },
  { x: 855, y: 450, scale: 0.95, tilt: -0.25 },
  { x: 480, y: 88, scale: 0.75, tilt: 3.14 },
];

function damagePlayer(amount) {
  if (player.invulnTimer > 0 || levelCompleted || dragonAlerted) return;
  player.health = Math.max(0, player.health - amount);
  player.invulnTimer = 1.0;
  playHurt();

  if (player.health <= 0) {
    showGameOver(
      "You Were Defeated!",
      "Your health ran out in the depths of the Dragon Cave."
    );
  }
}

function openModal(title, body, showSettings = false) {
  modalTitle.textContent = title;
  modalBody.textContent = body;
  settingsControls.classList.toggle("hidden", !showSettings);
  modalOverlay.classList.remove("hidden");
}

function togglePause() {
  isPaused = !isPaused;
  pauseOverlay.classList.toggle("hidden", !isPaused);
}

resumeBtn.addEventListener("click", () => {
  isPaused = false;
  pauseOverlay.classList.add("hidden");
});

restartBtn.addEventListener("click", () => {
  isPaused = false;
  pauseOverlay.classList.add("hidden");
  loadLevel(currentLevel);
});

mainMenuBtn.addEventListener("click", () => {
  isPaused = false;
  gameStarted = false;
  pauseOverlay.classList.add("hidden");
  menuOverlay.classList.remove("hidden");
});

function showGameOver(title, reason) {
  dragonAlerted = true;
  gameOverTitle.textContent = title;
  gameOverReason.textContent = reason;
  gameOverScore.textContent = `FINAL SCORE: ${score}`;
  gameOverOverlay.classList.remove("hidden");
}

gameOverRestartBtn.addEventListener("click", () => {
  gameOverOverlay.classList.add("hidden");
  loadLevel(currentLevel);
});

gameOverMenuBtn.addEventListener("click", () => {
  gameOverOverlay.classList.add("hidden");
  gameStarted = false;
  menuOverlay.classList.remove("hidden");
});

playAgainBtn.addEventListener("click", () => {
  victoryOverlay.classList.add("hidden");
  score = 0;
  loadLevel(1);
});

victoryMenuBtn.addEventListener("click", () => {
  victoryOverlay.classList.add("hidden");
  gameStarted = false;
  menuOverlay.classList.remove("hidden");
});

function closeModal() {
  modalOverlay.classList.add("hidden");
  if (gameStarted && levelCompleted && currentLevel === 1) {
    loadLevel(2);
  } else if (gameStarted && dragonAlerted) {
    loadLevel(currentLevel);
  }
}

playBtn.addEventListener("click", () => {
  initAudio();
  gameStarted = true;
  score = 0;
  loadLevel(1);
  menuOverlay.classList.add("hidden");
});

instructionsBtn.addEventListener("click", () => {
  openModal("Instructions", "");
  modalBody.innerHTML = `
    <div style="text-align:left; font-size:0.92rem; line-height:1.55;">
      <p><strong>Controls:</strong> Move with <b>Arrow Keys</b> or <b>WASD</b>. Press <b>Esc</b> or <b>P</b> to Pause.</p>
      <p><strong>Dash (Space / Shift):</strong> Burst forward quickly. <em>Warning:</em> Dashing makes loud noise!</p>
      <p><strong>Sneak (Hold C / Ctrl):</strong> Move quietly to keep <b>Dragon Awareness</b> low.</p>
      <p><strong>Dragon Danger:</strong> Getting too close or making noise wakes the dragon (100% = Game Over).</p>
      <p><strong>Level 1:</strong> Collect <b>4 Relics</b> &amp; reach the Runic Gate within <b>60s</b>.</p>
      <p><strong>Level 2 (Final):</strong> Collect <b>6 Relics</b>, activate <b>2 Runic Seals</b>, dodge shadow orbs, and reach the final Runic Gate within <b>90s</b>.</p>
    </div>
  `;
});

settingsBtn.addEventListener("click", () => {
  initAudio();
  openModal("Settings", "Adjust master volume or mute audio below.", true);
});

volumeSlider.addEventListener("input", (e) => {
  masterVolume = Number(e.target.value) / 100;
  volumeValue.textContent = `${e.target.value}%`;
  updateAudioGain();
});

muteBtn.addEventListener("click", () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? "Unmute Audio" : "Mute Audio";
  updateAudioGain();
});

closeModalBtn.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});

function update(deltaTime) {
  if (isPaused) return;
  elapsedTime += deltaTime;
  if (screenFade > 0) {
    screenFade = Math.max(0, screenFade - deltaTime * 1.8);
  }

  let moveX = 0;
  let moveY = 0;

  if (keys["ArrowLeft"] || keys["KeyA"]) moveX -= 1;
  if (keys["ArrowRight"] || keys["KeyD"]) moveX += 1;
  if (keys["ArrowUp"] || keys["KeyW"]) moveY -= 1;
  if (keys["ArrowDown"] || keys["KeyS"]) moveY += 1;

  // Normalize diagonal movement
  if (moveX !== 0 && moveY !== 0) {
    const inv = 1 / Math.SQRT2;
    moveX *= inv;
    moveY *= inv;
  }

  // Sneak mode (hold C or Ctrl)
  player.isSneaking =
    gameStarted &&
    Boolean(keys["KeyC"] || keys["ControlLeft"] || keys["ControlRight"]);

  // Dash cooldown & trigger (Space or Shift, disabled while sneaking)
  if (player.dashCooldownTimer > 0) {
    player.dashCooldownTimer = Math.max(0, player.dashCooldownTimer - deltaTime);
  }

  const dashPressed = keys["Space"] || keys["ShiftLeft"] || keys["ShiftRight"];
  if (
    gameStarted &&
    dashPressed &&
    !player.isDashing &&
    !player.isSneaking &&
    player.dashCooldownTimer <= 0
  ) {
    player.isDashing = true;
    player.dashTime = player.dashDuration;
    player.dashCooldownTimer = player.dashCooldown;
    player.dashDirX = moveX !== 0 || moveY !== 0 ? moveX : player.facing;
    player.dashDirY = moveY;
    playDash();
  }

  if (player.isDashing) {
    player.dashTime -= deltaTime;
    player.vx = player.dashDirX * player.dashSpeed;
    player.vy = player.dashDirY * player.dashSpeed * 0.65;

    dashTrail.push({ x: player.x, y: player.y, alpha: 0.65, facing: player.scaleX });
    if (player.dashTime <= 0) {
      player.isDashing = false;
    }
  } else {
    // Smooth velocity interpolation (slower, quieter movement when sneaking)
    const activeSpeed = player.isSneaking ? player.speed * 0.45 : player.speed;
    const smoothing = Math.min(1, deltaTime * 14);
    player.vx += (moveX * activeSpeed - player.vx) * smoothing;
    player.vy += (moveY * activeSpeed * 0.65 - player.vy) * smoothing;
  }

  // Fade out dash afterimages
  for (let i = dashTrail.length - 1; i >= 0; i--) {
    dashTrail[i].alpha -= deltaTime * 3.2;
    if (dashTrail[i].alpha <= 0) {
      dashTrail.splice(i, 1);
    }
  }

  player.x += player.vx * deltaTime;
  player.y += player.vy * deltaTime;

  if (moveX !== 0) {
    player.facing = moveX > 0 ? 1 : -1;
  }

  // Smoothly turn between left and right
  player.scaleX += (player.facing - player.scaleX) * Math.min(1, deltaTime * 16);

  const speedMag = Math.hypot(player.vx, player.vy);
  if (speedMag > 10) {
    player.walkCycle += deltaTime * (7 + (speedMag / player.speed) * 5);
    stepTimer -= deltaTime;
    if (gameStarted && stepTimer <= 0 && !player.isDashing) {
      playStep();
      stepTimer = player.isSneaking ? 0.45 : 0.28;
    }
  } else {
    player.walkCycle = 0;
  }

  // Keep player inside the 360-degree underground cave room boundaries
  const minX = 110;
  const maxX = canvas.width - 110;
  const minY = 125;
  const maxY = canvas.height - 55;

  player.x = Math.max(minX, Math.min(maxX, player.x));
  player.y = Math.max(minY, Math.min(maxY, player.y));

  const activeLevel = getActiveLevel();

  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - deltaTime);
  }

  // Push player smoothly out of static cave obstacles
  for (const obs of activeLevel.obstacles) {
    const dx = player.x - obs.x;
    const dy = player.y - obs.y;
    const dist = Math.hypot(dx / (obs.rx + 14), dy / (obs.ry + 10));
    if (dist < 1 && dist > 0.001) {
      player.x = obs.x + (dx / dist);
      player.y = obs.y + (dy / dist);
      if (gameStarted && obs.type === "stalagmite") {
        damagePlayer(25);
      }
    }
  }

  // Level countdown timer
  if (gameStarted && !levelCompleted && !dragonAlerted) {
    timeLeft = Math.max(0, timeLeft - deltaTime);
    if (timeLeft <= 0) {
      showGameOver(
        "Time's Up!",
        "You ran out of time before escaping the Dragon's Chamber."
      );
    }
  }

  // Dragon Awareness System (reacts to noise and proximity)
  if (gameStarted && !levelCompleted && !dragonAlerted) {
    const dragonX = activeLevel.dragonPos.x - 60;
    const dragonY = activeLevel.dragonPos.y;
    const distToDragon = Math.hypot(player.x - dragonX, player.y - dragonY);
    const isMoving = speedMag > 15;

    let awarenessRate = -12; // Slowly calms down when quiet/far

    if (distToDragon < 95) {
      // Dragon attacks when player gets very close
      if (player.invulnTimer <= 0) {
        playDragonAlert();
        damagePlayer(40);
      }
      awarenessRate = 65 * activeLevel.awarenessMultiplier;
    } else if (player.isDashing && distToDragon < 380) {
      awarenessRate = 75 * activeLevel.awarenessMultiplier;
    } else if (distToDragon < 150) {
      awarenessRate = (player.isSneaking ? 12 : 45) * activeLevel.awarenessMultiplier;
    } else if (distToDragon < 260 && isMoving && !player.isSneaking) {
      awarenessRate = 28 * activeLevel.awarenessMultiplier;
    } else if (player.isSneaking && distToDragon >= 150) {
      awarenessRate = -18;
    }

    dragonAwareness = Math.max(0, Math.min(100, dragonAwareness + awarenessRate * deltaTime));

    if (dragonAwareness >= 100) {
      playDragonAlert();
      showGameOver(
        "The Dragon Awoke!",
        "You made too much noise or got too close! Use Sneak (C / Ctrl) to stay quiet."
      );
    }
  }

  // Check relic collection
  if (gameStarted && !dragonAlerted) {
    for (const relic of activeLevel.relics) {
      if (!relic.collected) {
        const dist = Math.hypot(player.x - relic.x, player.y - (relic.y - 10));
        if (dist < 30) {
          relic.collected = true;
          relicCount += 1;
          score += 100;
          playRelic();
          relicEffects.push({ x: relic.x, y: relic.y - 14, radius: 8, alpha: 1 });
        }
      }
    }
  }

  // Update relic collection animations
  for (let i = relicEffects.length - 1; i >= 0; i--) {
    const eff = relicEffects[i];
    eff.radius += deltaTime * 75;
    eff.alpha -= deltaTime * 2.2;
    if (eff.alpha <= 0) {
      relicEffects.splice(i, 1);
    }
  }

  // Check Level 2 Runic Seals activation
  if (gameStarted && !dragonAlerted && activeLevel.seals) {
    for (const seal of activeLevel.seals) {
      if (!seal.activated && Math.hypot(player.x - seal.x, player.y - seal.y) < 30) {
        seal.activated = true;
        score += 250;
        playRelic();
        relicEffects.push({ x: seal.x, y: seal.y - 10, radius: 10, alpha: 1 });
      }
    }
  }

  // Check Level 2 moving cave hazards
  if (gameStarted && !levelCompleted && !dragonAlerted && activeLevel.hazards) {
    for (const h of activeLevel.hazards) {
      const t = (Math.sin(elapsedTime * h.speed + h.phase) + 1) / 2;
      const hx = h.x1 + (h.x2 - h.x1) * t;
      const hy = h.y1 + (h.y2 - h.y1) * t;
      if (Math.hypot(player.x - hx, player.y - (hy - 12)) < h.radius + 12) {
        damagePlayer(35);
        break;
      }
    }
  }

  // Check Level goal (unlocked magical runic gate)
  const sealsReady = !activeLevel.seals || activeLevel.seals.every((s) => s.activated);
  if (
    gameStarted &&
    !levelCompleted &&
    !dragonAlerted &&
    relicCount >= activeLevel.relics.length &&
    sealsReady
  ) {
    const distToGoal = Math.hypot(
      player.x - activeLevel.goal.x,
      player.y - activeLevel.goal.y
    );
    if (distToGoal < activeLevel.goal.radius + 16) {
      levelCompleted = true;
      playVictory();
      if (currentLevel === 1) {
        score += 500;
        openModal(
          "Level 1 Complete!",
          `You unlocked the Runic Gate! Current Score: ${score}. Click Back to enter the Final Level.`
        );
      } else {
        score += 1000;
        victoryScore.textContent = `FINAL SCORE: ${score}`;
        victoryOverlay.classList.remove("hidden");
      }
    }
  }

  for (const light of magicalLights) {
    light.y -= light.speedY * deltaTime;
    light.x += Math.sin(elapsedTime * 1.5 + light.drift) * 10 * deltaTime;
    if (light.y < -10) {
      light.y = canvas.height - 95;
      light.x = Math.random() * canvas.width;
    }
  }

  // Magical fire-breathing cycle (gentle exhale every ~4 seconds)
  const breathCycle = elapsedTime % 4.5;
  if (breathCycle < 1.3 && Math.random() < 0.75) {
    const dPos = getActiveLevel().dragonPos;
    dragonFlames.push({
      x: dPos.x - 115,
      y: dPos.y - 12 + (Math.random() - 0.5) * 6,
      vx: -(Math.random() * 110 + 70),
      vy: (Math.random() - 0.65) * 35,
      radius: Math.random() * 9 + 5,
      alpha: 0.85,
      life: 0,
      maxLife: Math.random() * 0.55 + 0.45,
      isMagic: Math.random() > 0.72,
    });
  }

  for (let i = dragonFlames.length - 1; i >= 0; i--) {
    const f = dragonFlames[i];
    f.life += deltaTime;
    f.x += f.vx * deltaTime;
    f.y += f.vy * deltaTime;
    f.radius += deltaTime * 14;
    f.alpha = Math.max(0, 0.85 * (1 - f.life / f.maxLife));
    if (f.life >= f.maxLife) {
      dragonFlames.splice(i, 1);
    }
  }
}

function drawBackground() {
  // Outer dark rock surrounding the underground room
  ctx.fillStyle = "#08060e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawRockyWalls() {
  // Ceiling stalactites
  ctx.fillStyle = "#08070f";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 95);
  ctx.lineTo(75, 42);
  ctx.lineTo(140, 108);
  ctx.lineTo(225, 38);
  ctx.lineTo(310, 88);
  ctx.lineTo(420, 32);
  ctx.lineTo(525, 92);
  ctx.lineTo(645, 28);
  ctx.lineTo(745, 86);
  ctx.lineTo(855, 36);
  ctx.lineTo(960, 98);
  ctx.lineTo(960, 0);
  ctx.closePath();
  ctx.fill();

  // Left rocky wall framing the entrance
  ctx.fillStyle = "#0b0a14";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(115, 0);
  ctx.lineTo(88, 130);
  ctx.lineTo(112, 245);
  ctx.lineTo(76, 360);
  ctx.lineTo(110, 425);
  ctx.lineTo(0, 425);
  ctx.closePath();
  ctx.fill();

  // Right rocky wall framing the chamber
  ctx.beginPath();
  ctx.moveTo(canvas.width, 0);
  ctx.lineTo(canvas.width - 115, 0);
  ctx.lineTo(canvas.width - 82, 140);
  ctx.lineTo(canvas.width - 110, 260);
  ctx.lineTo(canvas.width - 78, 365);
  ctx.lineTo(canvas.width - 108, 425);
  ctx.lineTo(canvas.width - 70, canvas.height);
  ctx.lineTo(canvas.width, canvas.height);
  ctx.closePath();
  ctx.fill();

  // Foreground bottom rocky rim to enclose the 360-degree underground room
  ctx.fillStyle = "#06050b";
  ctx.beginPath();
  ctx.moveTo(0, canvas.height);
  ctx.lineTo(0, canvas.height - 22);
  ctx.lineTo(140, canvas.height - 14);
  ctx.lineTo(310, canvas.height - 24);
  ctx.lineTo(490, canvas.height - 12);
  ctx.lineTo(680, canvas.height - 22);
  ctx.lineTo(840, canvas.height - 14);
  ctx.lineTo(canvas.width, canvas.height - 24);
  ctx.lineTo(canvas.width, canvas.height);
  ctx.closePath();
  ctx.fill();
}

function drawCrystalCluster(x, y, scale, tilt) {
  const pulse = 0.75 + Math.sin(elapsedTime * 2.2 + x) * 0.25;

  // Ambient blue crystal glow
  const glow = ctx.createRadialGradient(x, y - 16 * scale, 4, x, y - 16 * scale, 75 * scale);
  glow.addColorStop(0, `rgba(70, 195, 255, ${0.38 * pulse})`);
  glow.addColorStop(1, "rgba(70, 195, 255, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 16 * scale, 75 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  const shards = [
    { dx: -10, h: 28, w: 9, angle: -0.22 },
    { dx: 0, h: 42, w: 12, angle: 0.02 },
    { dx: 11, h: 25, w: 8, angle: 0.25 },
  ];

  for (const shard of shards) {
    ctx.save();
    ctx.translate(shard.dx, 0);
    ctx.rotate(shard.angle);

    const grad = ctx.createLinearGradient(0, -shard.h, 0, 0);
    grad.addColorStop(0, "#b8f3ff");
    grad.addColorStop(0.45, "#3bb8ff");
    grad.addColorStop(1, "#124273");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -shard.h);
    ctx.lineTo(shard.w / 2, -shard.h * 0.35);
    ctx.lineTo(shard.w / 2.2, 0);
    ctx.lineTo(-shard.w / 2.2, 0);
    ctx.lineTo(-shard.w / 2, -shard.h * 0.35);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}

function drawStoneFloor() {
  const lvl = getActiveLevel();
  // Full 360-degree underground chamber stone floor
  const floorGrad = ctx.createRadialGradient(
    canvas.width / 2,
    canvas.height / 2,
    40,
    canvas.width / 2,
    canvas.height / 2,
    480
  );
  floorGrad.addColorStop(0, lvl.floorInner);
  floorGrad.addColorStop(0.65, lvl.floorMid);
  floorGrad.addColorStop(1, lvl.floorOuter);
  ctx.fillStyle = floorGrad;
  ctx.beginPath();
  ctx.roundRect(75, 75, canvas.width - 150, canvas.height - 120, 48);
  ctx.fill();

  // Subtle stone tile grid across the chamber floor
  ctx.strokeStyle = "rgba(8, 7, 14, 0.45)";
  ctx.lineWidth = 1.5;
  for (let x = 130; x < canvas.width - 110; x += 85) {
    ctx.beginPath();
    ctx.moveTo(x, 85);
    ctx.lineTo(x, canvas.height - 55);
    ctx.stroke();
  }
  for (let y = 130; y < canvas.height - 60; y += 70) {
    ctx.beginPath();
    ctx.moveTo(85, y);
    ctx.lineTo(canvas.width - 85, y);
    ctx.stroke();
  }
}

function drawObstacles() {
  for (const obs of getActiveLevel().obstacles) {
    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.beginPath();
    ctx.ellipse(obs.x, obs.y + obs.ry * 0.4, obs.rx + 4, obs.ry * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (obs.type === "bones") {
      // Bone pile
      ctx.fillStyle = "#c9bfa8";
      ctx.save();
      ctx.translate(obs.x, obs.y);
      ctx.rotate(-0.3);
      ctx.fillRect(-16, -3, 32, 5);
      ctx.rotate(0.65);
      ctx.fillRect(-14, -2, 28, 5);
      ctx.restore();

      // Skull on top
      ctx.fillStyle = "#e2d9c5";
      ctx.beginPath();
      ctx.arc(obs.x - 4, obs.y - 6, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1a1423";
      ctx.beginPath();
      ctx.arc(obs.x - 7, obs.y - 6, 2, 0, Math.PI * 2);
      ctx.arc(obs.x - 1, obs.y - 6, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (obs.type === "stalagmite") {
      // Jagged cave stalagmite obstacle
      const stalGrad = ctx.createLinearGradient(obs.x, obs.y - 36, obs.x, obs.y + 10);
      stalGrad.addColorStop(0, "#625d80");
      stalGrad.addColorStop(1, "#1a1728");
      ctx.fillStyle = stalGrad;
      ctx.beginPath();
      ctx.moveTo(obs.x - obs.rx, obs.y + 6);
      ctx.lineTo(obs.x - 6, obs.y - 34);
      ctx.lineTo(obs.x + 4, obs.y - 22);
      ctx.lineTo(obs.x + obs.rx, obs.y + 6);
      ctx.closePath();
      ctx.fill();
    } else {
      // Static cave boulder
      const grad = ctx.createRadialGradient(
        obs.x - obs.rx * 0.3,
        obs.y - obs.ry * 0.4,
        3,
        obs.x,
        obs.y,
        obs.rx + 6
      );
      grad.addColorStop(0, "#4a4663");
      grad.addColorStop(0.6, "#2a273b");
      grad.addColorStop(1, "#14121f");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(obs.x, obs.y, obs.rx, obs.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSeals() {
  const seals = getActiveLevel().seals;
  if (!seals) return;
  for (const seal of seals) {
    ctx.save();
    ctx.strokeStyle = seal.activated ? "#ffd97d" : "#6c5b8c";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(seal.x, seal.y, 16, 0, Math.PI * 2);
    ctx.stroke();

    if (seal.activated) {
      ctx.fillStyle = "rgba(255, 200, 80, 0.35)";
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawHazards() {
  const hazards = getActiveLevel().hazards;
  if (!hazards) return;

  for (const h of hazards) {
    const t = (Math.sin(elapsedTime * h.speed + h.phase) + 1) / 2;
    const hx = h.x1 + (h.x2 - h.x1) * t;
    const hy = h.y1 + (h.y2 - h.y1) * t;

    // Subtle path line so the player can read and avoid the hazard
    ctx.save();
    ctx.strokeStyle = "rgba(255, 80, 120, 0.14)";
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(h.x1, h.y1);
    ctx.lineTo(h.x2, h.y2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glowing crimson-violet hazard orb
    const glow = ctx.createRadialGradient(hx, hy - 12, 2, hx, hy - 12, h.radius + 14);
    glow.addColorStop(0, "rgba(255, 95, 130, 0.85)");
    glow.addColorStop(0.5, "rgba(180, 30, 90, 0.45)");
    glow.addColorStop(1, "rgba(180, 30, 90, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(hx, hy - 12, h.radius + 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ff4d79";
    ctx.beginPath();
    ctx.arc(hx, hy - 12, h.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawRelics() {
  for (const relic of getActiveLevel().relics) {
    if (relic.collected) continue;

    const floatY = relic.y - 14 + Math.sin(elapsedTime * 3.5 + relic.x) * 4;
    const pulse = 0.75 + Math.sin(elapsedTime * 4 + relic.x) * 0.25;

    // Magical cyan-gold aura
    const glow = ctx.createRadialGradient(relic.x, floatY, 2, relic.x, floatY, 26);
    glow.addColorStop(0, `rgba(130, 235, 255, ${0.55 * pulse})`);
    glow.addColorStop(0.5, `rgba(255, 215, 110, ${0.25 * pulse})`);
    glow.addColorStop(1, "rgba(130, 235, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(relic.x, floatY, 26, 0, Math.PI * 2);
    ctx.fill();

    // Diamond-shaped magical relic
    ctx.save();
    ctx.translate(relic.x, floatY);
    ctx.fillStyle = "#b8f4ff";
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#ffd97d";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawRelicEffects() {
  for (const eff of relicEffects) {
    ctx.save();
    ctx.strokeStyle = `rgba(140, 240, 255, ${eff.alpha})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(eff.x, eff.y, eff.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 225, 120, ${eff.alpha})`;
    ctx.font = "bold 13px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("+1", eff.x, eff.y - eff.radius * 0.4);
    ctx.restore();
  }
}

function drawLevelGoal() {
  const lvl = getActiveLevel();
  const { x, y } = lvl.goal;
  const sealsReady = !lvl.seals || lvl.seals.every((s) => s.activated);
  const isUnlocked = relicCount >= lvl.relics.length && sealsReady;
  const pulse = 0.75 + Math.sin(elapsedTime * 3) * 0.25;

  // Portal / gate aura
  const glow = ctx.createRadialGradient(x, y - 28, 6, x, y - 28, 52);
  if (isUnlocked) {
    glow.addColorStop(0, `rgba(110, 235, 255, ${0.55 * pulse})`);
    glow.addColorStop(1, "rgba(110, 235, 255, 0)");
  } else {
    glow.addColorStop(0, "rgba(160, 80, 120, 0.22)");
    glow.addColorStop(1, "rgba(160, 80, 120, 0)");
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 28, 52, 0, Math.PI * 2);
  ctx.fill();

  // Stone runic arch
  ctx.strokeStyle = isUnlocked ? "#8ee8ff" : "#4b435c";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(x, y - 22, 24, Math.PI, 0);
  ctx.lineTo(x + 24, y + 6);
  ctx.moveTo(x - 24, y - 22);
  ctx.lineTo(x - 24, y + 6);
  ctx.stroke();

  // Swirling portal inside the gate when unlocked
  if (isUnlocked) {
    const portalGrad = ctx.createRadialGradient(x, y - 16, 2, x, y - 16, 22);
    portalGrad.addColorStop(0, "#ffffff");
    portalGrad.addColorStop(0.5, "rgba(90, 220, 255, 0.85)");
    portalGrad.addColorStop(1, "rgba(40, 100, 200, 0.15)");
    ctx.fillStyle = portalGrad;
    ctx.beginPath();
    ctx.ellipse(x, y - 14, 17, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "rgba(18, 14, 28, 0.75)";
    ctx.beginPath();
    ctx.ellipse(x, y - 14, 17, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gate status label
  ctx.fillStyle = isUnlocked ? "#b8f4ff" : "#c79aa8";
  ctx.font = "bold 11px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(isUnlocked ? "RUNIC GATE OPEN" : `LOCKED (${relicCount}/${lvl.relics.length})`, x, y - 54);
}

function drawSleepingDragon() {
  const { x: baseX, y: baseY } = getActiveLevel().dragonPos;
  const breath = Math.sin(elapsedTime * 1.35);
  const chestRise = breath * 4.5;
  const wingRise = breath * 3;
  const eyePulse = 0.65 + Math.sin(elapsedTime * 2.2) * 0.35;

  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.scale(0.75, 0.75);

  // Warm ambient dragon-heat glow on the cave floor
  const heatGlow = ctx.createRadialGradient(-30, -35, 15, -30, -35, 180);
  heatGlow.addColorStop(0, "rgba(255, 95, 30, 0.22)");
  heatGlow.addColorStop(1, "rgba(255, 95, 30, 0)");
  ctx.fillStyle = heatGlow;
  ctx.beginPath();
  ctx.arc(-30, -35, 180, 0, Math.PI * 2);
  ctx.fill();

  // Ground shadow beneath the dragon
  ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
  ctx.beginPath();
  ctx.ellipse(-10, 6, 155, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Curled tail sweeping around the back and right
  ctx.strokeStyle = "#4d1215";
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(95, -18);
  ctx.quadraticCurveTo(155, -24 + breath * 2, 138, 2);
  ctx.quadraticCurveTo(122, 16, 82, 12);
  ctx.stroke();

  // Tail ridge spines
  ctx.fillStyle = "#c9853b";
  for (let i = 0; i < 4; i++) {
    const tx = 105 + i * 11;
    const ty = -24 + i * 3;
    ctx.beginPath();
    ctx.moveTo(tx - 4, ty);
    ctx.lineTo(tx, ty - 10);
    ctx.lineTo(tx + 5, ty);
    ctx.closePath();
    ctx.fill();
  }

  // Main coiled body (crimson-mahogany with breathing rise)
  const bodyGrad = ctx.createRadialGradient(10, -45 + chestRise, 15, 10, -35, 125);
  bodyGrad.addColorStop(0, "#9e2422");
  bodyGrad.addColorStop(0.55, "#611317");
  bodyGrad.addColorStop(1, "#2b090d");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(15, -34 + chestRise * 0.5, 108, 48 + chestRise * 0.4, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Warm segmented underbelly plates
  ctx.fillStyle = "#b8743c";
  ctx.beginPath();
  ctx.ellipse(-5, -8 + chestRise * 0.3, 76, 16, 0.02, 0, Math.PI);
  ctx.fill();

  // Detailed overlapping scales along the body
  ctx.strokeStyle = "rgba(255, 145, 95, 0.22)";
  ctx.lineWidth = 1.4;
  for (let row = 0; row < 3; row++) {
    for (let col = -4; col <= 4; col++) {
      const sx = 15 + col * 19 + (row % 2) * 9;
      const sy = -52 + row * 14 + chestRise * 0.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }

  // Folded leathery wing (draped over the back with subtle breathing & tilt)
  const wingTilt = Math.sin(elapsedTime * 1.35 - 0.5) * 0.035;
  ctx.save();
  ctx.translate(20, -62 + wingRise);
  ctx.rotate(wingTilt);
  const wingGrad = ctx.createLinearGradient(-40, -50, 75, 35);
  wingGrad.addColorStop(0, "#75191d");
  wingGrad.addColorStop(0.6, "#3b0c12");
  wingGrad.addColorStop(1, "#1f060a");
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-35, 10);
  ctx.quadraticCurveTo(15, -62, 85, -35);
  ctx.quadraticCurveTo(95, 8, 65, 36);
  ctx.quadraticCurveTo(20, 22, -35, 10);
  ctx.closePath();
  ctx.fill();

  // Wing membrane ribs
  ctx.strokeStyle = "#9c3028";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-30, 8);
  ctx.quadraticCurveTo(18, -36, 78, -28);
  ctx.moveTo(-25, 10);
  ctx.quadraticCurveTo(22, -12, 72, 6);
  ctx.moveTo(-20, 12);
  ctx.quadraticCurveTo(18, 8, 56, 28);
  ctx.stroke();
  ctx.restore();

  // Neck & resting dragon head (facing left toward the player)
  ctx.fillStyle = "#7a1a1c";
  ctx.beginPath();
  ctx.moveTo(-65, -42 + chestRise * 0.4);
  ctx.quadraticCurveTo(-110, -52, -122, -26);
  ctx.quadraticCurveTo(-115, -2, -62, -6);
  ctx.closePath();
  ctx.fill();

  // Dragon snout & jaw resting on the stone floor
  const headGrad = ctx.createLinearGradient(-165, -38, -95, -4);
  headGrad.addColorStop(0, "#8f2020");
  headGrad.addColorStop(1, "#4a0e13");
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(-105, -38);
  ctx.lineTo(-155, -24);
  ctx.quadraticCurveTo(-165, -14, -152, -6);
  ctx.lineTo(-102, -4);
  ctx.closePath();
  ctx.fill();

  // Curved horns sweeping back
  ctx.fillStyle = "#d9b37c";
  ctx.beginPath();
  ctx.moveTo(-112, -35);
  ctx.quadraticCurveTo(-92, -62, -68, -56);
  ctx.quadraticCurveTo(-88, -46, -104, -30);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-102, -32);
  ctx.quadraticCurveTo(-82, -52, -62, -44);
  ctx.quadraticCurveTo(-80, -38, -96, -26);
  ctx.closePath();
  ctx.fill();

  // Glowing slitted amber eye (widens and glows red-gold as awareness rises)
  const alertRatio = dragonAwareness / 100;
  const eyeColor =
    alertRatio > 0.6
      ? `rgba(255, 70, 35, ${0.8 + alertRatio * 0.2})`
      : `rgba(255, 190, 55, ${eyePulse})`;
  ctx.fillStyle = eyeColor;
  ctx.shadowColor = alertRatio > 0.6 ? "rgba(255, 50, 20, 0.95)" : "rgba(255, 150, 30, 0.9)";
  ctx.shadowBlur = 10 + alertRatio * 10;
  ctx.beginPath();
  ctx.ellipse(-122, -23, 6 + alertRatio * 2, 2.6 + alertRatio * 3.5, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Soft warm nostril ember breath
  const breathGlow = ctx.createRadialGradient(-154, -16, 1, -154, -16, 18 + breath * 4);
  breathGlow.addColorStop(0, "rgba(255, 130, 45, 0.35)");
  breathGlow.addColorStop(1, "rgba(255, 130, 45, 0)");
  ctx.fillStyle = breathGlow;
  ctx.beginPath();
  ctx.arc(-154, -16, 18 + breath * 4, 0, Math.PI * 2);
  ctx.fill();

  // Front clawed paw resting on the stone floor
  ctx.fillStyle = "#5c1216";
  ctx.beginPath();
  ctx.ellipse(-78, -2, 20, 9, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Sharp curved claws
  ctx.fillStyle = "#e3cba2";
  for (let i = 0; i < 3; i++) {
    const cx = -93 + i * 7;
    ctx.beginPath();
    ctx.moveTo(cx, 2);
    ctx.lineTo(cx - 8, 8);
    ctx.lineTo(cx + 2, 5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawDragonFlames() {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const f of dragonFlames) {
    const grad = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, f.radius);
    if (f.isMagic) {
      grad.addColorStop(0, `rgba(180, 245, 255, ${f.alpha})`);
      grad.addColorStop(0.5, `rgba(80, 190, 255, ${f.alpha * 0.6})`);
      grad.addColorStop(1, "rgba(80, 190, 255, 0)");
    } else {
      grad.addColorStop(0, `rgba(255, 235, 130, ${f.alpha})`);
      grad.addColorStop(0.45, `rgba(255, 115, 30, ${f.alpha * 0.75})`);
      grad.addColorStop(1, "rgba(180, 30, 10, 0)");
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDashTrail() {
  for (const ghost of dashTrail) {
    ctx.save();
    ctx.globalAlpha = ghost.alpha * 0.55;
    const grad = ctx.createRadialGradient(ghost.x, ghost.y - 42, 4, ghost.x, ghost.y - 42, 34);
    grad.addColorStop(0, "rgba(255, 225, 120, 0.9)");
    grad.addColorStop(1, "rgba(255, 150, 40, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y - 42, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawAdventurer() {
  if (player.invulnTimer > 0 && Math.floor(elapsedTime * 16) % 2 === 0) {
    return;
  }

  const x = player.x;
  const floorY = player.y;
  const speedRatio = Math.min(1, Math.hypot(player.vx, player.vy) / player.speed);
  const isMoving = speedRatio > 0.08;

  // Natural stride bob, leg swing, arm swing, and forward lean
  const bob = isMoving
    ? Math.abs(Math.sin(player.walkCycle)) * -4.5 * speedRatio
    : Math.sin(elapsedTime * 2.4) * 2.5;
  const legSwing = isMoving ? Math.sin(player.walkCycle) * 6 * speedRatio : 0;
  const armSwing = isMoving
    ? Math.sin(player.walkCycle) * 0.22 * speedRatio
    : Math.sin(elapsedTime * 1.8) * 0.06;
  const idleBreath = isMoving ? 1 : 1 + Math.sin(elapsedTime * 2.4) * 0.025;
  const isBlinking = !isMoving && elapsedTime % 4.2 > 4.05;
  const lean = (player.vx / player.speed) * 0.08;
  const depthScale = (0.92 + ((floorY - 125) / 360) * 0.14) * 0.78;

  // Warm golden aura (dims to a cool stealthy blue-silver tint when sneaking)
  const aura = ctx.createRadialGradient(x, floorY - 45, 8, x, floorY - 45, 68);
  if (gameStarted) {
    // Player Health Bar (top-left)
    ctx.save();
    const hpW = 160;
    const hpH = 12;
    const hpX = 22;
    const hpY = 26;

    ctx.fillStyle = "rgba(12, 14, 24, 0.8)";
    ctx.strokeStyle = "#6b4d36";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(hpX - 4, hpY - 4, hpW + 8, hpH + 8, 6);
    ctx.fill();
    ctx.stroke();

    const hpFill = (player.health / player.maxHealth) * hpW;
    ctx.fillStyle = player.health > 50 ? "#48d17a" : player.health > 25 ? "#f5a623" : "#ff4444";
    if (hpFill > 0) {
      ctx.beginPath();
      ctx.roundRect(hpX, hpY, hpFill, hpH, 4);
      ctx.fill();
    }

    ctx.fillStyle = "#e6d8c3";
    ctx.font = "bold 11px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(`HEALTH: ${player.health}%`, hpX, hpY - 12);

    // Countdown Timer (top-left below health)
    const secs = Math.ceil(timeLeft);
    ctx.fillStyle = secs <= 15 ? "#ff5c5c" : "#f6d58e";
    ctx.font = "bold 13px Georgia, serif";
    ctx.fillText(`TIME: ${secs}s`, hpX, hpY + 26);
    ctx.restore();

    // Level badge (top-right)
    ctx.save();
    ctx.fillStyle = "rgba(12, 18, 32, 0.78)";
    ctx.strokeStyle = "#c99746";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(canvas.width - 118, 18, 100, 32, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f6d58e";
    ctx.font = "bold 12px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getActiveLevel().name, canvas.width - 78, 34);

    // Dragon Awareness meter (top-center)
    const barW = 200;
    const barH = 12;
    const barX = canvas.width / 2 - barW / 2;
    const barY = 26;

    ctx.fillStyle = "rgba(12, 14, 24, 0.8)";
    ctx.strokeStyle = "#6b4d36";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(barX - 4, barY - 4, barW + 8, barH + 8, 6);
    ctx.fill();
    ctx.stroke();

    const fillW = (dragonAwareness / 100) * barW;
    const barColor =
      dragonAwareness > 65 ? "#ff4a2b" : dragonAwareness > 35 ? "#ffaa33" : "#4ec2ff";
    ctx.fillStyle = barColor;
    if (fillW > 0) {
      ctx.beginPath();
      ctx.roundRect(barX, barY, fillW, barH, 4);
      ctx.fill();
    }

    ctx.fillStyle = "#e6d8c3";
    ctx.font = "bold 11px Georgia, serif";
    ctx.fillText("DRAGON AWARENESS", canvas.width / 2, barY - 12);

    ctx.fillStyle = "#ffe59e";
    ctx.font = "bold 14px Georgia, serif";
    ctx.fillText(`SCORE: ${score}`, canvas.width / 2, barY + 28);

    // Relic counter (top-right below Level 1)
    ctx.fillStyle = "rgba(12, 18, 32, 0.78)";
    ctx.strokeStyle = "#70d6ff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(canvas.width - 138, 58, 120, 30, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#b8f4ff";
    ctx.font = "bold 13px Georgia, serif";
    ctx.fillText(`RELICS: ${relicCount} / ${getActiveLevel().relics.length}`, canvas.width - 78, 73);

    const seals = getActiveLevel().seals;
    if (seals) {
      const activeSeals = seals.filter((s) => s.activated).length;
      ctx.fillStyle = "rgba(12, 18, 32, 0.78)";
      ctx.strokeStyle = "#ffd97d";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(canvas.width - 138, 94, 120, 30, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffe59e";
      ctx.fillText(`SEALS: ${activeSeals} / ${seals.length}`, canvas.width - 78, 109);
    }
    ctx.restore();
  }

  if (player.isSneaking) {
    aura.addColorStop(0, "rgba(110, 190, 255, 0.24)");
    aura.addColorStop(0.6, "rgba(80, 140, 210, 0.08)");
    aura.addColorStop(1, "rgba(80, 140, 210, 0)");
  } else {
    aura.addColorStop(0, "rgba(255, 210, 90, 0.35)");
    aura.addColorStop(0.6, "rgba(255, 165, 45, 0.12)");
    aura.addColorStop(1, "rgba(255, 165, 45, 0)");
  }
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(x, floorY - 45, 68, 0, Math.PI * 2);
  ctx.fill();

  // Ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.beginPath();
  ctx.ellipse(x, floorY + 2, 22 * depthScale, 6 * depthScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, floorY + bob);
  const crouchScaleY = player.isSneaking ? 0.86 : 1;
  ctx.scale(player.scaleX * depthScale, depthScale * crouchScaleY);
  ctx.rotate(lean * player.facing);

  // Flowing crimson-amber cape
  const capeWave = Math.sin(elapsedTime * 3.2) * 4 - (isMoving ? 5 : 0);
  const capeGrad = ctx.createLinearGradient(-22, -62, -4, -10);
  capeGrad.addColorStop(0, "#b83227");
  capeGrad.addColorStop(1, "#5c1312");
  ctx.fillStyle = capeGrad;
  ctx.beginPath();
  ctx.moveTo(-6, -60);
  ctx.quadraticCurveTo(-24 + capeWave, -35, -20 + capeWave, -8);
  ctx.lineTo(-4, -14);
  ctx.closePath();
  ctx.fill();

  // Golden boots / legs
  ctx.fillStyle = "#b87d24";
  ctx.fillRect(-10 + legSwing, -22, 7, 20);
  ctx.fillRect(3 - legSwing, -22, 7, 20);
  ctx.fillStyle = "#f7cf68";
  ctx.fillRect(-11 + legSwing, -6, 9, 6);
  ctx.fillRect(3 - legSwing, -6, 9, 6);

  // Golden breastplate / torso (subtle breathing expansion when idle)
  ctx.save();
  ctx.scale(idleBreath, 1);
  const armorGrad = ctx.createLinearGradient(-12, -62, 12, -22);
  armorGrad.addColorStop(0, "#ffe896");
  armorGrad.addColorStop(0.5, "#e0a534");
  armorGrad.addColorStop(1, "#8c5b14");
  ctx.fillStyle = armorGrad;
  ctx.beginPath();
  ctx.roundRect(-12, -60, 24, 38, 5);
  ctx.fill();
  ctx.restore();

  // Glowing chest emblem
  ctx.fillStyle = "#70e4ff";
  ctx.beginPath();
  ctx.arc(0, -45, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Golden pauldrons (shoulder armor)
  ctx.fillStyle = "#f7cf68";
  ctx.beginPath();
  ctx.arc(-13, -55, 7, 0, Math.PI * 2);
  ctx.arc(13, -55, 7, 0, Math.PI * 2);
  ctx.fill();

  // Crested golden helm
  ctx.fillStyle = "#f5c85c";
  ctx.beginPath();
  ctx.arc(0, -72, 12, 0, Math.PI * 2);
  ctx.fill();

  // Helm crest / plume
  ctx.fillStyle = "#ffd97d";
  ctx.beginPath();
  ctx.moveTo(-3, -83);
  ctx.quadraticCurveTo(0, -96, 8, -86);
  ctx.lineTo(3, -80);
  ctx.closePath();
  ctx.fill();

  // Visor & glowing eyes (with occasional idle blink)
  ctx.fillStyle = "#1c1218";
  ctx.fillRect(-7, -74, 15, 5);
  if (!isBlinking) {
    ctx.fillStyle = "#7ef0ff";
    ctx.fillRect(1, -73, 4, 3);
  }

  // Gleaming golden sword held forward with natural arm swing
  ctx.save();
  ctx.translate(15, -42);
  ctx.rotate(-0.35 + armSwing);
  ctx.fillStyle = "#fff2b2";
  ctx.fillRect(-2, -32, 4, 28);
  ctx.fillStyle = "#d48f2a";
  ctx.fillRect(-7, -4, 14, 4);
  ctx.fillStyle = "#6e3b14";
  ctx.fillRect(-2, 0, 4, 8);
  ctx.restore();

  ctx.restore();
}

function drawAtmosphere() {
  // Soft mysterious mist above the stone pathway
  const mistGrad = ctx.createLinearGradient(0, 320, 0, 440);
  mistGrad.addColorStop(0, "rgba(70, 120, 180, 0)");
  mistGrad.addColorStop(0.6, "rgba(55, 95, 150, 0.12)");
  mistGrad.addColorStop(1, "rgba(30, 50, 90, 0)");
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, 320, canvas.width, 120);

  // Magical floating lights & cave dust
  for (const light of magicalLights) {
    ctx.beginPath();
    ctx.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
    ctx.fillStyle = light.isBlue
      ? `rgba(110, 215, 255, ${light.alpha})`
      : `rgba(255, 185, 110, ${light.alpha * 0.85})`;
    ctx.fill();
  }

  // Twinkling crystal sparkles
  for (const c of crystals) {
    const twinkle = Math.max(0, Math.sin(elapsedTime * 3.8 + c.x));
    if (twinkle > 0.35) {
      const sx = c.x + Math.sin(elapsedTime + c.y) * 14;
      const sy = c.y - 18 * c.scale + Math.cos(elapsedTime * 1.4 + c.x) * 10;
      ctx.fillStyle = `rgba(210, 250, 255, ${twinkle * 0.85})`;
      ctx.fillRect(sx - 1.5, sy - 4, 3, 8);
      ctx.fillRect(sx - 4, sy - 1.5, 8, 3);
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawBackground();

  for (const crystal of crystals) {
    drawCrystalCluster(crystal.x, crystal.y, crystal.scale, crystal.tilt);
  }

  drawStoneFloor();
  drawObstacles();
  drawSeals();
  drawRelics();
  drawHazards();
  drawLevelGoal();
  drawSleepingDragon();
  drawDragonFlames();
  drawDashTrail();
  drawAdventurer();
  drawRelicEffects();
  drawRockyWalls();
  drawAtmosphere();

  if (gameStarted) {
    // Player Health Bar (top-left)
    ctx.save();
    const hpW = 160;
    const hpH = 12;
    const hpX = 22;
    const hpY = 26;

    ctx.fillStyle = "rgba(12, 14, 24, 0.8)";
    ctx.strokeStyle = "#6b4d36";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(hpX - 4, hpY - 4, hpW + 8, hpH + 8, 6);
    ctx.fill();
    ctx.stroke();

    const hpFill = (player.health / player.maxHealth) * hpW;
    ctx.fillStyle = player.health > 50 ? "#48d17a" : player.health > 25 ? "#f5a623" : "#ff4444";
    if (hpFill > 0) {
      ctx.beginPath();
      ctx.roundRect(hpX, hpY, hpFill, hpH, 4);
      ctx.fill();
    }

    ctx.fillStyle = "#e6d8c3";
    ctx.font = "bold 11px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(`HEALTH: ${player.health}%`, hpX, hpY - 12);

    // Countdown Timer (top-left below health)
    const secs = Math.ceil(timeLeft);
    ctx.fillStyle = secs <= 15 ? "#ff5c5c" : "#f6d58e";
    ctx.font = "bold 13px Georgia, serif";
    ctx.fillText(`TIME: ${secs}s`, hpX, hpY + 26);
    ctx.restore();

    // Level badge (top-right)
    ctx.save();
    ctx.fillStyle = "rgba(12, 18, 32, 0.78)";
    ctx.strokeStyle = "#c99746";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(canvas.width - 118, 18, 100, 32, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f6d58e";
    ctx.font = "bold 12px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getActiveLevel().name, canvas.width - 78, 34);

    // Dragon Awareness meter (top-center)
    const barW = 200;
    const barH = 12;
    const barX = canvas.width / 2 - barW / 2;
    const barY = 26;

    ctx.fillStyle = "rgba(12, 14, 24, 0.8)";
    ctx.strokeStyle = "#6b4d36";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(barX - 4, barY - 4, barW + 8, barH + 8, 6);
    ctx.fill();
    ctx.stroke();

    const fillW = (dragonAwareness / 100) * barW;
    const barColor =
      dragonAwareness > 65 ? "#ff4a2b" : dragonAwareness > 35 ? "#ffaa33" : "#4ec2ff";
    ctx.fillStyle = barColor;
    if (fillW > 0) {
      ctx.beginPath();
      ctx.roundRect(barX, barY, fillW, barH, 4);
      ctx.fill();
    }

    ctx.fillStyle = "#e6d8c3";
    ctx.font = "bold 11px Georgia, serif";
    ctx.fillText("DRAGON AWARENESS", canvas.width / 2, barY - 12);

    ctx.fillStyle = "#ffe59e";
    ctx.font = "bold 14px Georgia, serif";
    ctx.fillText(`SCORE: ${score}`, canvas.width / 2, barY + 28);

    // Relic counter (top-right below Level 1)
    ctx.fillStyle = "rgba(12, 18, 32, 0.78)";
    ctx.strokeStyle = "#70d6ff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(canvas.width - 138, 58, 120, 30, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#b8f4ff";
    ctx.font = "bold 13px Georgia, serif";
    ctx.fillText(`RELICS: ${relicCount} / ${getActiveLevel().relics.length}`, canvas.width - 78, 73);

    const seals = getActiveLevel().seals;
    if (seals) {
      const activeSeals = seals.filter((s) => s.activated).length;
      ctx.fillStyle = "rgba(12, 18, 32, 0.78)";
      ctx.strokeStyle = "#ffd97d";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(canvas.width - 138, 94, 120, 30, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffe59e";
      ctx.fillText(`SEALS: ${activeSeals} / ${seals.length}`, canvas.width - 78, 109);
    }
    ctx.restore();
  }

  if (player.isSneaking) {
    ctx.save();
    ctx.fillStyle = "rgba(12, 18, 32, 0.78)";
    ctx.strokeStyle = "#70c4ff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(18, 56, 118, 32, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#b8e6ff";
    ctx.font = "bold 14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SNEAKING", 77, 72);
    ctx.restore();
  }

  if (screenFade > 0) {
    ctx.fillStyle = `rgba(6, 5, 12, ${screenFade})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

function gameLoop(timestamp) {
  const deltaTime = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  update(deltaTime);
  draw();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
