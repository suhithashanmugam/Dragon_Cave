const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const playBtn = document.getElementById("playBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const settingsBtn = document.getElementById("settingsBtn");
const modalOverlay = document.getElementById("modalOverlay");
const modalTitle = document.getElementById("modalTitle");
const modalBody = document.getElementById("modalBody");
const closeModalBtn = document.getElementById("closeModalBtn");

let lastTime = 0;
let elapsedTime = 0;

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
  { x: 78, y: 408, scale: 1.0, tilt: -0.15 },
  { x: 145, y: 416, scale: 0.72, tilt: 0.12 },
  { x: 830, y: 414, scale: 0.85, tilt: -0.1 },
  { x: 895, y: 405, scale: 1.1, tilt: 0.18 },
  { x: 260, y: 74, scale: 0.65, tilt: 2.9 },
  { x: 690, y: 68, scale: 0.75, tilt: 3.25 },
];

function openModal(title, body) {
  modalTitle.textContent = title;
  modalBody.textContent = body;
  modalOverlay.classList.remove("hidden");
}

function closeModal() {
  modalOverlay.classList.add("hidden");
}

playBtn.addEventListener("click", () => {
  openModal("Dragon Cave", "Gameplay is coming soon. Prepare for your adventure!");
});

instructionsBtn.addEventListener("click", () => {
  openModal(
    "Instructions",
    "Explore the mysterious dragon cave, avoid hidden traps, and uncover ancient treasures. Controls will be added with gameplay."
  );
});

settingsBtn.addEventListener("click", () => {
  openModal("Settings", "Audio and display options will be available here soon.");
});

closeModalBtn.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});

function update(deltaTime) {
  elapsedTime += deltaTime;

  for (const light of magicalLights) {
    light.y -= light.speedY * deltaTime;
    light.x += Math.sin(elapsedTime * 1.5 + light.drift) * 10 * deltaTime;
    if (light.y < -10) {
      light.y = canvas.height - 95;
      light.x = Math.random() * canvas.width;
    }
  }
}

function drawBackground() {
  // Deep mysterious cavern gradient
  const bgGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bgGradient.addColorStop(0, "#07060e");
  bgGradient.addColorStop(0.5, "#101226");
  bgGradient.addColorStop(1, "#181529");
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Distant cavern arches / depth silhouettes
  ctx.fillStyle = "#0b0c18";
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.quadraticCurveTo(180, 140, 380, 420);
  ctx.quadraticCurveTo(540, 170, 740, 420);
  ctx.quadraticCurveTo(860, 210, 960, 420);
  ctx.lineTo(960, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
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

  // Right rocky wall framing the entrance
  ctx.beginPath();
  ctx.moveTo(canvas.width, 0);
  ctx.lineTo(canvas.width - 115, 0);
  ctx.lineTo(canvas.width - 82, 140);
  ctx.lineTo(canvas.width - 110, 260);
  ctx.lineTo(canvas.width - 78, 365);
  ctx.lineTo(canvas.width - 108, 425);
  ctx.lineTo(canvas.width, 425);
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
  const floorY = 420;

  // Clear, walkable stone pathway
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, canvas.height);
  floorGrad.addColorStop(0, "#242236");
  floorGrad.addColorStop(0.35, "#191727");
  floorGrad.addColorStop(1, "#0d0b14");
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, canvas.width, canvas.height - floorY);

  // Subtle top highlight along the clear pathway edge
  ctx.fillStyle = "rgba(130, 185, 255, 0.14)";
  ctx.fillRect(0, floorY, canvas.width, 3);

  // Stone slab seams
  ctx.strokeStyle = "rgba(8, 7, 14, 0.65)";
  ctx.lineWidth = 2;
  for (let x = 40; x < canvas.width; x += 95) {
    ctx.beginPath();
    ctx.moveTo(x, floorY + 2);
    ctx.lineTo(x - 18, canvas.height);
    ctx.stroke();
  }
}

function drawAtmosphere() {
  // Soft mysterious mist above the stone pathway
  const mistGrad = ctx.createLinearGradient(0, 320, 0, 440);
  mistGrad.addColorStop(0, "rgba(70, 120, 180, 0)");
  mistGrad.addColorStop(0.6, "rgba(55, 95, 150, 0.12)");
  mistGrad.addColorStop(1, "rgba(30, 50, 90, 0)");
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, 320, canvas.width, 120);

  // Magical floating lights
  for (const light of magicalLights) {
    ctx.beginPath();
    ctx.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
    ctx.fillStyle = light.isBlue
      ? `rgba(110, 215, 255, ${light.alpha})`
      : `rgba(255, 185, 110, ${light.alpha * 0.85})`;
    ctx.fill();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawBackground();
  drawRockyWalls();

  for (const crystal of crystals) {
    drawCrystalCluster(crystal.x, crystal.y, crystal.scale, crystal.tilt);
  }

  drawStoneFloor();
  drawAtmosphere();
}

function gameLoop(timestamp) {
  const deltaTime = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  update(deltaTime);
  draw();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
