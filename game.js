"use strict";

const bosses = [
  { name: "Scrap Hound", type: "Metallic", era: "Lost Industry", level: 1, hp: 62, attack: 8, xp: 75, threat: "Low", shape: "hound", color: "#ff9b72", x: 430, y: 890, zone: "Verdant Verge", directive: "Locate the Scrap Hound", description: "A feral machine assembled from the bones of a forgotten city." },
  { name: "Gamma Ray", type: "Energized", era: "Neon Collapse", level: 2, hp: 98, attack: 12, xp: 115, threat: "Low", shape: "ray", color: "#ffe56f", x: 770, y: 940, zone: "Sunken Relay", directive: "Track the Gamma Ray", description: "Living radiation trapped inside an obsolete defense chassis." },
  { name: "Faultline Titan", type: "Earth", era: "Continental Fall", level: 3, hp: 148, attack: 17, xp: 155, threat: "Raised", shape: "titan", color: "#d2a56f", x: 1080, y: 780, zone: "Riven Steps", directive: "Find the Faultline Titan", description: "A mountain-sized memory compressed into stone and anger." },
  { name: "Magma Core", type: "Molten", era: "The Red Century", level: 4, hp: 205, attack: 22, xp: 210, threat: "Raised", shape: "core", color: "#ff7061", x: 1480, y: 930, zone: "Cinder Reach", directive: "Reach the Magma Core", description: "The furnace-heart of a world that burned before its time." },
  { name: "Abyssal Leviathan", type: "Aqua", era: "Sunken Orbit", level: 6, hp: 276, attack: 28, xp: 275, threat: "High", shape: "leviathan", color: "#5bd8d4", x: 1510, y: 580, zone: "Mirror Fen", directive: "Seek the Abyssal Leviathan", description: "An ancient signal given teeth beneath an impossible ocean." },
  { name: "Aero Strider", type: "Flying", era: "Skyward Exodus", level: 7, hp: 355, attack: 34, xp: 350, threat: "High", shape: "strider", color: "#b3d5ff", x: 1270, y: 270, zone: "Windscar Rise", directive: "Intercept the Aero Strider", description: "A silent hunter that moves between seconds, never through them." },
  { name: "Overgrowth Ancient", type: "Nature", era: "Verdant Ruin", level: 9, hp: 450, attack: 41, xp: 440, threat: "Severe", shape: "ancient", color: "#92f47f", x: 790, y: 250, zone: "Oldgrowth", directive: "Enter the Oldgrowth", description: "A patient forest mind that remembers civilization as a brief fever." },
  { name: "Nebula Weaver", type: "Celestial", era: "First Starlight", level: 11, hp: 575, attack: 48, xp: 550, threat: "Severe", shape: "weaver", color: "#c9a5ff", x: 350, y: 270, zone: "Starfall Basin", directive: "Follow the Nebula Weaver", description: "It knots dead stars together and calls the pattern destiny." },
  { name: "Master Orion", type: "Prismatic", era: "The Last Lesson", level: 13, hp: 730, attack: 56, xp: 680, threat: "Critical", shape: "orion", color: "#f5f0ff", x: 190, y: 580, zone: "Orion Gate", directive: "Face Master Orion", description: "Your teacher waits at the edge of history with one lesson left." },
  { name: "Liger", type: "Corrupted Celestial", era: "Timeline Zero", level: 15, hp: 980, attack: 65, xp: 840, threat: "Extinction", shape: "liger", color: "#ff6484", x: 920, y: 560, zone: "Timeline Zero", directive: "Find Liger at the world's heart", description: "Kiger's shadow across every possible future. The final contradiction." }
];

const forms = [
  { name: "Faint Signal", copy: "Critical strikes deal 1.6x damage.", unlockLevel: 1 },
  { name: "Echo Mantle", copy: "Caught allies reduce incoming damage.", unlockLevel: 4 },
  { name: "Star Current", copy: "Capture cores synchronize more easily.", unlockLevel: 7 },
  { name: "Full Awakening", copy: "Maximum resonance with every ally.", unlockLevel: 10 }
];

const defaultState = {
  version: 3,
  started: false,
  bossIndex: 0,
  caught: [],
  level: 1,
  xp: 0,
  power: 18,
  form: 1,
  maxHp: 100,
  hp: 100,
  orbs: 6,
  bossHp: bosses[0].hp,
  battleActive: false,
  completed: false,
  sound: false,
  player: { x: 220, y: 980, facing: "up" }
};

function xpNeeded(level) {
  return 60 + level * 40;
}

function formForLevel(level) {
  if (level >= 10) return 4;
  if (level >= 7) return 3;
  if (level >= 4) return 2;
  return 1;
}

function progressionForCaught(caughtNames) {
  let level = 1;
  let xp = 0;
  bosses.filter((boss) => caughtNames.includes(boss.name)).forEach((boss) => {
    xp += boss.xp;
    while (xp >= xpNeeded(level)) {
      xp -= xpNeeded(level);
      level += 1;
    }
  });
  return { level, xp };
}

function totalEarnedXp(level, xp) {
  let total = xp;
  for (let current = 1; current < level; current += 1) total += xpNeeded(current);
  return total;
}

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const cloneState = (value) => typeof globalThis.structuredClone === "function" ? globalThis.structuredClone(value) : JSON.parse(JSON.stringify(value));
const pad = (value) => String(value).padStart(2, "0");
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const SAVE_KEY = "project-kiger-save";
const WORLD = { width: 1800, height: 1200 };

const obstacles = [
  { x: 510, y: 740, w: 170, h: 95, kind: "ruin" },
  { x: 1010, y: 900, w: 220, h: 78, kind: "ruin" },
  { x: 1310, y: 720, w: 120, h: 150, kind: "ruin" },
  { x: 910, y: 350, w: 90, h: 160, kind: "ruin" },
  { x: 350, y: 400, w: 190, h: 75, kind: "ruin" },
  { x: 610, y: 500, w: 170, h: 95, kind: "water" },
  { x: 1410, y: 360, w: 230, h: 140, kind: "water" },
  { x: 1180, y: 1040, w: 270, h: 90, kind: "water" }
];

const zones = [
  { name: "Verdant Verge", x: 0, y: 720, w: 900, h: 480 },
  { name: "Sunken Relay", x: 900, y: 760, w: 480, h: 440 },
  { name: "Cinder Reach", x: 1380, y: 680, w: 420, h: 520 },
  { name: "Mirror Fen", x: 1280, y: 330, w: 520, h: 350 },
  { name: "Windscar Rise", x: 950, y: 0, w: 850, h: 330 },
  { name: "Oldgrowth", x: 520, y: 0, w: 430, h: 500 },
  { name: "Starfall Basin", x: 0, y: 0, w: 520, h: 400 },
  { name: "Orion Gate", x: 0, y: 400, w: 610, h: 320 },
  { name: "Timeline Zero", x: 780, y: 450, w: 500, h: 310 }
];

const elements = {
  intro: $("#intro-screen"), shell: $("#game-shell"), begin: $("#begin-btn"), beginLabel: $("#begin-label"),
  canvas: $("#world-canvas"), worldFrame: $("#world-frame"), zoneName: $("#zone-name"), areaBanner: $("#area-banner"),
  directive: $("#directive-title"), caught: $("#caught-value"), orbs: $("#orb-value"), sideOrbs: $("#side-orb-value"),
  formChip: $("#form-chip"), level: $("#level-value"), xp: $("#xp-value"), xpNext: $("#xp-next-value"), xpBar: $("#xp-bar"), traitName: $("#trait-name"), traitCopy: $("#trait-copy"),
  hp: $("#hp-value"), maxHp: $("#max-hp-value"), hpBar: $("#hp-bar"), power: $("#power-value"), captureBonus: $("#capture-bonus-value"), milestone: $("#next-milestone"), fieldHint: $("#field-hint"),
  prompt: $("#proximity-prompt"), promptCopy: $("#prompt-copy"), toast: $("#toast"), coordinates: $("#coordinates"), worldStatus: $("#world-status"),
  encounter: $("#encounter-card"), bossName: $("#boss-name"), bossType: $("#boss-type"), bossLevel: $("#boss-level"), bossHp: $("#boss-hp-value"), bossMaxHp: $("#boss-max-hp-value"), bossHpBar: $("#boss-hp-bar"),
  threat: $("#threat-chip"), battleMessage: $("#battle-message"), catchChance: $("#catch-chance"), catchCopy: $("#catch-copy"), foeSprite: $("#foe-sprite"), foePortrait: $("#foe-portrait"), captureFlare: $("#capture-flare"),
  roster: $("#roster"), rosterCount: $("#roster-count"), rosterTemplate: $("#roster-item-template"),
  modal: $("#modal-backdrop"), modalEyebrow: $("#modal-eyebrow"), modalTitle: $("#modal-title"), modalCopy: $("#modal-copy"), rewards: $("#reward-grid"), continue: $("#continue-btn"),
  sound: $("#sound-btn"), reset: $("#reset-btn"), saveStatus: $("#save-status"), clock: $("#footer-clock"), touchAction: $("#touch-action"), levelBurst: $("#level-up-burst"), levelUpValue: $("#level-up-value")
};

let state = loadState();
let ctx = elements.canvas.getContext("2d");
let keys = new Set();
let camera = { x: state.player.x, y: state.player.y };
let lastFrame = performance.now();
let actionLocked = false;
let nearTarget = false;
let currentZone = "";
let toastTimer = 0;
let audioContext = null;
let pendingLevelBurst = 0;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!saved) return cloneState(defaultState);
    if (saved.version !== 3) {
      const savedCaught = Array.isArray(saved.caught) ? saved.caught : bosses.slice(0, clamp(Number(saved.bossIndex) || 0, 0, bosses.length)).map((boss) => boss.name);
      const caught = savedCaught.filter((name) => bosses.some((boss) => boss.name === name));
      const progress = progressionForCaught(caught);
      return {
        ...cloneState(defaultState), started: Boolean(saved.started), sound: Boolean(saved.sound),
        caught, bossIndex: caught.length, completed: caught.length === bosses.length,
        level: progress.level, xp: progress.xp, power: 18 + (progress.level - 1) * 3,
        form: formForLevel(progress.level), maxHp: 100 + (progress.level - 1) * 8,
        hp: 100 + (progress.level - 1) * 8, orbs: Math.max(1, Number(saved.orbs) || 6),
        player: { ...defaultState.player, ...(saved.player || {}) }
      };
    }
    const restored = { ...cloneState(defaultState), ...saved };
    restored.player = { ...defaultState.player, ...(saved.player || {}) };
    restored.caught = Array.isArray(saved.caught) ? saved.caught.filter((name) => bosses.some((boss) => boss.name === name)) : [];
    restored.bossIndex = clamp(restored.caught.length, 0, bosses.length);
    restored.completed = restored.bossIndex === bosses.length;
    restored.level = Math.max(1, Math.floor(Number(restored.level) || 1));
    restored.xp = clamp(Math.floor(Number(restored.xp) || 0), 0, xpNeeded(restored.level) - 1);
    const rosterProgress = progressionForCaught(restored.caught);
    if (totalEarnedXp(restored.level, restored.xp) < totalEarnedXp(rosterProgress.level, rosterProgress.xp)) {
      restored.level = rosterProgress.level;
      restored.xp = rosterProgress.xp;
    }
    restored.form = formForLevel(restored.level);
    restored.maxHp = Math.max(100 + (restored.level - 1) * 8, Number(restored.maxHp) || 100);
    restored.power = Math.max(18 + (restored.level - 1) * 3, Number(restored.power) || 18);
    restored.battleActive = false;
    restored.hp = clamp(Number(restored.hp) || restored.maxHp, 1, restored.maxHp);
    restored.orbs = Math.max(1, Number(restored.orbs) || 1);
    restored.bossHp = restored.completed ? 0 : bosses[restored.bossIndex].hp;
    return restored;
  } catch {
    return cloneState(defaultState);
  }
}

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, battleActive: false }));
    elements.saveStatus.textContent = "Field data saved";
    window.setTimeout(() => { elements.saveStatus.textContent = "Autosave ready"; }, 1000);
  } catch {
    elements.saveStatus.textContent = "Autosave unavailable";
  }
}

function startGame() {
  state.started = true;
  elements.intro.classList.add("is-leaving");
  elements.shell.setAttribute("aria-hidden", "false");
  window.setTimeout(() => { elements.intro.hidden = true; resizeCanvas(); }, 650);
  saveState();
  renderUI();
  tone(440, 0.08);
}

function renderUI() {
  const boss = state.completed ? bosses[bosses.length - 1] : bosses[state.bossIndex];
  const nextForm = forms.find((form) => form.unlockLevel > state.level);
  const captureBonus = Math.round(((state.form - 1) * .025 + Math.min(.06, (state.level - 1) * .005)) * 100);
  elements.directive.textContent = state.completed ? "All wild signals synchronized" : boss.directive;
  elements.caught.textContent = pad(state.caught.length);
  elements.rosterCount.textContent = pad(state.caught.length);
  elements.orbs.textContent = pad(state.orbs);
  elements.sideOrbs.textContent = state.orbs;
  elements.formChip.textContent = state.form === 4 ? "AWAKENED" : `FORM ${pad(state.form)}`;
  elements.level.textContent = pad(state.level);
  elements.xp.textContent = state.xp;
  elements.xpNext.textContent = xpNeeded(state.level);
  elements.xpBar.style.width = `${state.xp / xpNeeded(state.level) * 100}%`;
  elements.traitName.textContent = forms[state.form - 1].name;
  elements.traitCopy.textContent = forms[state.form - 1].copy;
  elements.hp.textContent = Math.ceil(state.hp);
  elements.maxHp.textContent = state.maxHp;
  elements.hpBar.style.width = `${clamp(state.hp / state.maxHp * 100, 0, 100)}%`;
  elements.hpBar.style.background = state.hp < state.maxHp * 0.3 ? "var(--danger)" : "var(--mint)";
  elements.power.textContent = state.power;
  elements.captureBonus.textContent = `+${captureBonus}%`;
  elements.milestone.textContent = nextForm ? `Form ${pad(forms.indexOf(nextForm) + 1)} at level ${pad(nextForm.unlockLevel)}` : "All forms awakened";
  elements.worldStatus.textContent = state.completed ? "The wilds are quiet. Every signal is part of the archive." : `Current target: ${boss.name} // ${boss.zone}`;
  elements.fieldHint.querySelector("p").textContent = state.completed
    ? "The archive is complete. Explore freely or reset the field study."
    : `Target telemetry points toward ${boss.zone}. A weak signal is easier to catch.`;
  renderRoster();
  if (state.battleActive) renderBattle();
}

function renderRoster() {
  elements.roster.replaceChildren();
  bosses.forEach((boss, index) => {
    const item = elements.rosterTemplate.content.firstElementChild.cloneNode(true);
    const caught = state.caught.includes(boss.name);
    const target = !state.completed && index === state.bossIndex;
    item.classList.toggle("caught", caught);
    item.classList.toggle("target", target);
    item.querySelector(".roster-index").textContent = pad(index + 1);
    item.querySelector(".roster-copy b").textContent = caught || target ? boss.name : "Unknown signal";
    item.querySelector(".roster-copy small").textContent = caught || target ? `${boss.type} // LV ${pad(boss.level)}` : "Undiscovered";
    item.querySelector("em").textContent = caught ? "caught" : target ? "target" : "locked";
    elements.roster.appendChild(item);
  });
}

function resizeCanvas() {
  const rect = elements.canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  elements.canvas.width = Math.max(1, Math.round(rect.width * ratio));
  elements.canvas.height = Math.max(1, Math.round(rect.height * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function getZone(point) {
  const found = zones.find((zone) => point.x >= zone.x && point.x < zone.x + zone.w && point.y >= zone.y && point.y < zone.y + zone.h);
  return found ? found.name : "Fracture Wilds";
}

function showZone(name) {
  currentZone = name;
  elements.zoneName.textContent = name;
  elements.areaBanner.querySelector("b").textContent = name;
  elements.areaBanner.style.opacity = "1";
  window.setTimeout(() => { elements.areaBanner.style.opacity = ".18"; }, 1700);
}

function canMoveTo(x, y) {
  const radius = 16;
  if (x < radius || y < radius || x > WORLD.width - radius || y > WORLD.height - radius) return false;
  return !obstacles.some((obstacle) => {
    const margin = obstacle.kind === "water" ? 7 : 3;
    return x + radius > obstacle.x - margin && x - radius < obstacle.x + obstacle.w + margin && y + radius > obstacle.y - margin && y - radius < obstacle.y + obstacle.h + margin;
  });
}

function update(dt) {
  if (!state.started || state.battleActive || !elements.modal.hidden) return;
  let dx = 0;
  let dy = 0;
  if (keys.has("arrowleft") || keys.has("a")) dx -= 1;
  if (keys.has("arrowright") || keys.has("d")) dx += 1;
  if (keys.has("arrowup") || keys.has("w")) dy -= 1;
  if (keys.has("arrowdown") || keys.has("s")) dy += 1;
  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    const speed = keys.has("shift") ? 270 : 175;
    dx = dx / length * speed * dt;
    dy = dy / length * speed * dt;
    if (Math.abs(dx) > Math.abs(dy)) state.player.facing = dx > 0 ? "right" : "left";
    else state.player.facing = dy > 0 ? "down" : "up";
    if (canMoveTo(state.player.x + dx, state.player.y)) state.player.x += dx;
    if (canMoveTo(state.player.x, state.player.y + dy)) state.player.y += dy;
  }
  const zone = getZone(state.player);
  if (zone !== currentZone) showZone(zone);
  const target = state.completed ? null : bosses[state.bossIndex];
  const targetDistance = target ? distance(state.player, target) : Infinity;
  nearTarget = targetDistance < 72;
  elements.prompt.hidden = !nearTarget;
  if (nearTarget) elements.promptCopy.textContent = `Engage ${target.name}`;
  elements.coordinates.textContent = `X ${pad(Math.round(state.player.x))} / Y ${pad(Math.round(state.player.y))}`;
  camera.x += (state.player.x - camera.x) * Math.min(1, dt * 6);
  camera.y += (state.player.y - camera.y) * Math.min(1, dt * 6);
}

function drawWorld(time) {
  const width = elements.canvas.clientWidth;
  const height = elements.canvas.clientHeight;
  ctx.clearRect(0, 0, width, height);
  const camX = clamp(camera.x - width / 2, 0, Math.max(0, WORLD.width - width));
  const camY = clamp(camera.y - height / 2, 0, Math.max(0, WORLD.height - height));
  ctx.save();
  ctx.translate(-camX, -camY);
  ctx.fillStyle = "#12291c";
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  drawGround(camX, camY, width, height);
  drawPaths();
  obstacles.forEach(drawObstacle);
  drawFoliage(camX, camY, width, height);
  drawAtmosphere(time, camX, camY, width, height);
  drawLandmarks();
  bosses.forEach((boss, index) => drawFoe(boss, index, time));
  drawPlayer(time);
  ctx.restore();
  drawMinimap(width);
}

function drawGround(camX, camY, width, height) {
  const grid = 52;
  const startX = Math.floor(camX / grid) * grid;
  const startY = Math.floor(camY / grid) * grid;
  ctx.strokeStyle = "rgba(177,255,200,.035)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = startX; x < camX + width + grid; x += grid) { ctx.moveTo(x, camY); ctx.lineTo(x, camY + height); }
  for (let y = startY; y < camY + height + grid; y += grid) { ctx.moveTo(camX, y); ctx.lineTo(camX + width, y); }
  ctx.stroke();
  const zoneTints = ["rgba(116,214,133,.045)","rgba(79,210,189,.04)","rgba(255,112,97,.04)","rgba(72,180,190,.04)","rgba(179,213,255,.035)","rgba(146,244,127,.04)","rgba(201,165,255,.04)","rgba(245,240,255,.025)","rgba(255,100,132,.035)"];
  zones.forEach((zone, index) => {
    ctx.fillStyle = zoneTints[index];
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    ctx.strokeStyle = zoneTints[index].replace(/\.0\d+\)/, ".12)");
    ctx.strokeRect(zone.x + .5, zone.y + .5, zone.w - 1, zone.h - 1);
  });
}

function drawPaths() {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(96,122,89,.25)";
  ctx.lineWidth = 70;
  ctx.beginPath();
  ctx.moveTo(160, 1050); ctx.bezierCurveTo(480, 880, 730, 1030, 920, 690); ctx.bezierCurveTo(1120, 400, 1370, 550, 1600, 260);
  ctx.moveTo(920, 690); ctx.bezierCurveTo(700, 470, 430, 570, 250, 210);
  ctx.moveTo(920, 690); ctx.bezierCurveTo(1240, 820, 1420, 980, 1650, 900);
  ctx.stroke();
  ctx.strokeStyle = "rgba(177,255,200,.055)";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 17]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawObstacle(obstacle) {
  if (obstacle.kind === "water") {
    ctx.fillStyle = "rgba(38,115,105,.52)";
    ctx.strokeStyle = "rgba(92,220,199,.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(obstacle.x + obstacle.w / 2, obstacle.y + obstacle.h / 2, obstacle.w / 2, obstacle.h / 2, -.08, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(140,255,232,.16)";
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath(); ctx.ellipse(obstacle.x + obstacle.w / 2, obstacle.y + obstacle.h / 2, obstacle.w / 2 - i * 15, obstacle.h / 2 - i * 8, -.08, 0, Math.PI * 2); ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = "#263a2b";
  ctx.strokeStyle = "rgba(169,255,200,.18)";
  ctx.lineWidth = 2;
  ctx.fillRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
  ctx.strokeRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
  ctx.fillStyle = "rgba(5,15,9,.42)";
  for (let x = obstacle.x + 13; x < obstacle.x + obstacle.w - 10; x += 34) ctx.fillRect(x, obstacle.y + 12, 18, obstacle.h - 24);
}

function drawFoliage(camX, camY, width, height) {
  for (let i = 0; i < 105; i += 1) {
    const x = 35 + (i * 197) % 1730;
    const y = 30 + (i * 313) % 1130;
    if (x < camX - 30 || x > camX + width + 30 || y < camY - 30 || y > camY + height + 30) continue;
    const nearPath = Math.abs(y - (1060 - x * .22)) < 55;
    const inObstacle = obstacles.some((o) => x > o.x - 20 && x < o.x + o.w + 20 && y > o.y - 20 && y < o.y + o.h + 20);
    if (nearPath || inObstacle) continue;
    const size = 8 + (i % 4) * 3;
    if (i % 3 === 0) {
      ctx.fillStyle = "#172d20"; ctx.fillRect(x - 2, y + 3, 4, size + 5);
      ctx.fillStyle = i % 5 === 0 ? "#315b3c" : "#244a31";
      [[0,0],[-size*.55,size*.2],[size*.52,size*.28],[0,-size*.55]].forEach(([ox,oy], part) => {
        ctx.beginPath(); ctx.arc(x+ox,y+oy,size*(part ? .72 : .9),0,Math.PI*2); ctx.fill();
      });
      ctx.strokeStyle = "rgba(169,255,200,.1)"; ctx.beginPath(); ctx.arc(x,y,size*.95,0,Math.PI*2); ctx.stroke();
    } else {
      ctx.strokeStyle = i % 5 === 0 ? "rgba(221,255,114,.25)" : "rgba(169,255,200,.16)";
      ctx.beginPath(); ctx.moveTo(x,y+size); ctx.lineTo(x,y-size*.35); ctx.moveTo(x,y); ctx.lineTo(x-size*.65,y-size*.5); ctx.moveTo(x,y+2); ctx.lineTo(x+size*.7,y-size*.35); ctx.stroke();
    }
  }
}

function drawAtmosphere(time, camX, camY, width, height) {
  ctx.save();
  for (let i = 0; i < 26; i += 1) {
    const drift = time * (.006 + i % 3 * .002);
    const x = camX + ((i * 137 + drift) % (width + 80)) - 40;
    const y = camY + ((i * 83 + Math.sin(time / 900 + i) * 28) % (height + 80)) - 40;
    const alpha = .08 + (i % 4) * .025;
    ctx.fillStyle = i % 6 === 0 ? `rgba(221,255,114,${alpha})` : `rgba(169,255,200,${alpha})`;
    ctx.beginPath(); ctx.arc(x,y,1 + i % 2,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}

function drawLandmarks() {
  const points = [{ x: 220, y: 1030, label: "FIELD CAMP" }, { x: 910, y: 620, label: "ZERO MONOLITH" }];
  points.forEach((point, index) => {
    ctx.save(); ctx.translate(point.x, point.y);
    ctx.fillStyle = index ? "rgba(202,166,255,.13)" : "rgba(169,255,200,.12)";
    ctx.strokeStyle = index ? "#c9a5ff" : "#a9ffc8";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -31); ctx.lineTo(25, 17); ctx.lineTo(-25, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(230,255,235,.55)"; ctx.font = "8px DM Mono"; ctx.textAlign = "center"; ctx.fillText(point.label, 0, 38);
    ctx.restore();
  });
}

function polygon(drawCtx, points) {
  drawCtx.beginPath();
  points.forEach(([x, y], index) => index ? drawCtx.lineTo(x, y) : drawCtx.moveTo(x, y));
  drawCtx.closePath();
  drawCtx.fill();
  drawCtx.stroke();
}

function drawEntityShape(drawCtx, boss, scale = 1, locked = false) {
  const ink = locked ? "#183326" : "#09150f";
  const glow = locked ? "#496455" : boss.color;
  drawCtx.save();
  drawCtx.scale(scale, scale);
  drawCtx.fillStyle = ink;
  drawCtx.strokeStyle = glow;
  drawCtx.lineWidth = 2.2;
  drawCtx.lineJoin = "round";
  drawCtx.lineCap = "round";
  drawCtx.shadowColor = glow;
  drawCtx.shadowBlur = locked ? 0 : 8;

  if (boss.shape === "hound") {
    polygon(drawCtx, [[-25,-8],[-10,-19],[16,-17],[28,-7],[23,12],[-16,15],[-28,5]]);
    polygon(drawCtx, [[13,-17],[18,-34],[25,-20],[32,-28],[31,-5],[22,1]]);
    drawCtx.beginPath(); drawCtx.moveTo(-25,-6); drawCtx.lineTo(-38,-19); drawCtx.lineTo(-34,-2); drawCtx.stroke();
    [[-15,13],[-3,14],[15,12],[23,10]].forEach(([x,y]) => { drawCtx.beginPath(); drawCtx.moveTo(x,y); drawCtx.lineTo(x - 2,26); drawCtx.stroke(); });
  } else if (boss.shape === "ray") {
    polygon(drawCtx, [[0,-34],[36,-2],[11,8],[0,29],[-11,8],[-36,-2]]);
    drawCtx.beginPath(); drawCtx.moveTo(0,22); drawCtx.bezierCurveTo(13,34,-10,39,4,48); drawCtx.stroke();
    drawCtx.beginPath(); drawCtx.moveTo(-27,-1); drawCtx.lineTo(27,-1); drawCtx.stroke();
  } else if (boss.shape === "titan") {
    polygon(drawCtx, [[-17,-34],[13,-31],[22,-17],[17,15],[8,31],[-14,30],[-23,11],[-25,-17]]);
    polygon(drawCtx, [[-25,-13],[-39,-4],[-34,19],[-21,14]]);
    polygon(drawCtx, [[21,-14],[38,-5],[34,20],[18,14]]);
    drawCtx.beginPath(); drawCtx.moveTo(-13,-4); drawCtx.lineTo(13,-4); drawCtx.stroke();
  } else if (boss.shape === "core") {
    for (let i = 0; i < 6; i += 1) {
      const angle = i / 6 * Math.PI * 2;
      polygon(drawCtx, [[Math.cos(angle)*18,Math.sin(angle)*18],[Math.cos(angle-.24)*39,Math.sin(angle-.24)*39],[Math.cos(angle+.24)*39,Math.sin(angle+.24)*39]]);
    }
    drawCtx.beginPath(); drawCtx.arc(0,0,20,0,Math.PI*2); drawCtx.fill(); drawCtx.stroke();
    drawCtx.fillStyle = glow; drawCtx.beginPath(); drawCtx.arc(0,0,7,0,Math.PI*2); drawCtx.fill();
  } else if (boss.shape === "leviathan") {
    drawCtx.lineWidth = 15; drawCtx.beginPath(); drawCtx.moveTo(-29,24); drawCtx.bezierCurveTo(-5,35,11,17,-5,5); drawCtx.bezierCurveTo(-22,-9,-2,-30,23,-17); drawCtx.stroke();
    drawCtx.lineWidth = 2.2; polygon(drawCtx, [[14,-26],[35,-19],[25,-3],[8,-10]]);
    polygon(drawCtx, [[-3,5],[-22,-4],[-15,13]]);
  } else if (boss.shape === "strider") {
    polygon(drawCtx, [[0,-25],[10,-8],[7,14],[-5,17],[-11,-7]]);
    polygon(drawCtx, [[-6,-10],[-39,-24],[-24,5],[-8,7]]);
    polygon(drawCtx, [[7,-10],[38,-25],[25,6],[8,7]]);
    drawCtx.beginPath(); drawCtx.moveTo(-4,15); drawCtx.lineTo(-13,34); drawCtx.moveTo(5,14); drawCtx.lineTo(14,34); drawCtx.stroke();
  } else if (boss.shape === "ancient") {
    polygon(drawCtx, [[-10,-22],[9,-22],[15,27],[3,34],[-15,29]]);
    drawCtx.lineWidth = 5; drawCtx.beginPath(); drawCtx.moveTo(0,-18); drawCtx.lineTo(-26,-35); drawCtx.moveTo(1,-13); drawCtx.lineTo(28,-33); drawCtx.moveTo(-3,-5); drawCtx.lineTo(-34,-10); drawCtx.stroke();
    drawCtx.lineWidth = 2.2;
    [[-27,-34],[28,-32],[-35,-10],[0,-31]].forEach(([x,y]) => { drawCtx.beginPath(); drawCtx.arc(x,y,9,0,Math.PI*2); drawCtx.fill(); drawCtx.stroke(); });
  } else if (boss.shape === "weaver") {
    drawCtx.beginPath(); drawCtx.arc(0,-5,16,0,Math.PI*2); drawCtx.fill(); drawCtx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const side = i < 4 ? -1 : 1;
      const row = i % 4;
      drawCtx.beginPath(); drawCtx.moveTo(side*10,-14+row*7); drawCtx.lineTo(side*(25+row*3),-26+row*15); drawCtx.lineTo(side*(40-row*2),-22+row*17); drawCtx.stroke();
    }
    polygon(drawCtx, [[0,-31],[7,-19],[0,-12],[-7,-19]]);
  } else if (boss.shape === "orion") {
    drawCtx.beginPath(); drawCtx.arc(0,-27,9,0,Math.PI*2); drawCtx.fill(); drawCtx.stroke();
    polygon(drawCtx, [[-9,-16],[10,-16],[18,22],[0,34],[-18,22]]);
    polygon(drawCtx, [[-8,-12],[-32,12],[-15,7]]); polygon(drawCtx, [[9,-12],[31,10],[15,7]]);
    drawCtx.beginPath(); drawCtx.arc(0,0,29,0,Math.PI*2); drawCtx.stroke();
  } else {
    polygon(drawCtx, [[-24,-18],[-14,-34],[-2,-21],[12,-35],[26,-17],[20,20],[0,34],[-21,20]]);
    polygon(drawCtx, [[-21,7],[-39,18],[-25,23]]); polygon(drawCtx, [[21,7],[39,17],[25,24]]);
    drawCtx.beginPath(); drawCtx.moveTo(18,19); drawCtx.bezierCurveTo(40,27,41,-6,31,-13); drawCtx.stroke();
  }

  drawCtx.shadowBlur = locked ? 0 : 5;
  drawCtx.strokeStyle = glow;
  drawCtx.fillStyle = glow;
  if (boss.shape !== "core") {
    drawCtx.fillRect(-10, -6, 7, 2.5);
    drawCtx.fillRect(4, -6, 7, 2.5);
  }
  drawCtx.restore();
}

function drawFoe(boss, index, time) {
  if (index < state.bossIndex || state.completed) return;
  const active = index === state.bossIndex;
  const pulse = 1 + Math.sin(time / 320 + index) * .08;
  ctx.save(); ctx.translate(boss.x, boss.y + Math.sin(time / 500 + index) * 4);
  ctx.globalAlpha = active ? 1 : .18;
  if (active) {
    ctx.strokeStyle = boss.color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 2, 34 * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `${boss.color}55`; ctx.beginPath(); ctx.arc(0, 2, 48 * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = boss.color; ctx.beginPath(); ctx.moveTo(0, -66); ctx.lineTo(7, -54); ctx.lineTo(-7, -54); ctx.closePath(); ctx.fill();
  }
  drawEntityShape(ctx, boss, active ? .9 : .78, !active);
  ctx.fillStyle = active ? "rgba(235,255,240,.86)" : "rgba(235,255,240,.25)"; ctx.font = "9px DM Mono"; ctx.textAlign = "center";
  ctx.fillText(active ? `${boss.name.toUpperCase()} // LV ${pad(boss.level)}` : "LOCKED SIGNAL", 0, 54);
  ctx.restore();
}

function drawFoePortrait(boss) {
  const portraitCtx = elements.foePortrait.getContext("2d");
  portraitCtx.clearRect(0, 0, elements.foePortrait.width, elements.foePortrait.height);
  portraitCtx.save();
  portraitCtx.translate(110, 125);
  portraitCtx.strokeStyle = `${boss.color}35`;
  portraitCtx.lineWidth = 1;
  for (let radius = 42; radius <= 94; radius += 26) {
    portraitCtx.beginPath(); portraitCtx.arc(0, 0, radius, 0, Math.PI * 2); portraitCtx.stroke();
  }
  drawEntityShape(portraitCtx, boss, 2.15);
  portraitCtx.restore();
}

function drawPlayer(time) {
  const moving = keys.has("w") || keys.has("a") || keys.has("s") || keys.has("d") || keys.has("arrowup") || keys.has("arrowdown") || keys.has("arrowleft") || keys.has("arrowright");
  const bob = moving ? Math.sin(time / 75) * 2 : Math.sin(time / 400);
  ctx.save(); ctx.translate(state.player.x, state.player.y + bob);
  const formScale = 1 + (state.form - 1) * .07;
  ctx.scale(formScale, formScale);
  ctx.fillStyle = "rgba(0,0,0,.34)"; ctx.beginPath(); ctx.ellipse(0, 18, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
  for (let ring = 0; ring < state.form; ring += 1) {
    const radius = 27 + ring * 5 + Math.sin(time / 430 + ring) * 1.5;
    ctx.strokeStyle = ring === state.form - 1 ? "rgba(221,255,114,.32)" : "rgba(169,255,200,.18)";
    ctx.lineWidth = 1; ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
  }
  ctx.strokeStyle = "#a9ffc8"; ctx.lineWidth = 2.2; ctx.shadowColor = "#a9ffc8"; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(14,10); ctx.bezierCurveTo(34,17,34,-11,24,-16); ctx.stroke();
  ctx.fillStyle = state.form >= 3 ? "#163c27" : "#102c1c";
  ctx.beginPath(); ctx.moveTo(-16,-17);ctx.lineTo(-6,-10);ctx.lineTo(0,-27);ctx.lineTo(7,-10);ctx.lineTo(17,-18);ctx.lineTo(15,14);ctx.lineTo(0,23);ctx.lineTo(-15,14);ctx.closePath();ctx.fill();ctx.stroke();
  if (state.form >= 2) {
    polygon(ctx, [[-15,-5],[-26,3],[-16,8]]); polygon(ctx, [[15,-5],[26,3],[16,8]]);
  }
  if (state.form >= 4) {
    ctx.strokeStyle = "#ddff72"; ctx.beginPath(); ctx.moveTo(-7,-23);ctx.lineTo(-14,-34);ctx.moveTo(7,-23);ctx.lineTo(14,-34);ctx.stroke();
  }
  ctx.shadowBlur = 5; ctx.fillStyle = "#ddff72"; ctx.fillRect(-10,-3,7,2.5);ctx.fillRect(4,-3,7,2.5);
  ctx.shadowBlur = 0; ctx.fillStyle = "rgba(235,255,240,.72)";ctx.font="8px DM Mono";ctx.textAlign="center";ctx.fillText(`KIGER // LV ${pad(state.level)}`,0,43);
  ctx.restore();
}

function drawMinimap(width) {
  const mapW = 126; const mapH = 84; const left = width - mapW - 13; const top = 13;
  ctx.fillStyle = "rgba(3,12,7,.75)"; ctx.fillRect(left, top, mapW, mapH);
  ctx.strokeStyle = "rgba(169,255,200,.25)"; ctx.strokeRect(left, top, mapW, mapH);
  obstacles.forEach((o) => { ctx.fillStyle = o.kind === "water" ? "rgba(79,210,189,.35)" : "rgba(169,255,200,.12)"; ctx.fillRect(left + o.x / WORLD.width * mapW, top + o.y / WORLD.height * mapH, Math.max(2, o.w / WORLD.width * mapW), Math.max(2, o.h / WORLD.height * mapH)); });
  if (!state.completed) {
    const boss = bosses[state.bossIndex]; ctx.fillStyle = boss.color; ctx.beginPath();ctx.arc(left + boss.x / WORLD.width * mapW, top + boss.y / WORLD.height * mapH, 3, 0, Math.PI * 2);ctx.fill();
  }
  ctx.fillStyle = "#ddff72"; ctx.beginPath();ctx.arc(left + state.player.x / WORLD.width * mapW, top + state.player.y / WORLD.height * mapH, 3, 0, Math.PI * 2);ctx.fill();
  ctx.fillStyle = "rgba(220,255,230,.5)";ctx.font="7px DM Mono";ctx.textAlign="left";ctx.fillText("FIELD MAP",left + 6,top + mapH - 6);
}

function loop(now) {
  const dt = Math.min((now - lastFrame) / 1000, .05);
  lastFrame = now;
  update(dt);
  if (state.started && !elements.shell.getAttribute("aria-hidden").includes("true")) drawWorld(now);
  requestAnimationFrame(loop);
}

function beginEncounter() {
  if (state.completed || state.battleActive || actionLocked || !elements.modal.hidden) return;
  state.battleActive = true;
  state.bossHp = bosses[state.bossIndex].hp;
  elements.encounter.hidden = false;
  elements.prompt.hidden = true;
  elements.battleMessage.textContent = `${bosses[state.bossIndex].description} Weaken its signal, then throw a core.`;
  renderBattle();
  tone(190, .12);
}

function catchProbability() {
  const boss = bosses[state.bossIndex];
  const missing = 1 - state.bossHp / boss.hp;
  const levelEdge = clamp((state.level - boss.level) * .012, -.06, .08);
  const trainingBonus = Math.min(.06, (state.level - 1) * .005);
  return clamp(.12 + missing * .74 + (state.form - 1) * .025 + trainingBonus + levelEdge, .08, .96);
}

function renderBattle() {
  const boss = bosses[state.bossIndex];
  if (!boss) return;
  const hpPercent = clamp(state.bossHp / boss.hp * 100, 0, 100);
  elements.bossName.textContent = boss.name;
  elements.bossType.textContent = boss.type;
  elements.bossLevel.textContent = `LV ${pad(boss.level)}`;
  elements.bossHp.textContent = Math.ceil(state.bossHp);
  elements.bossMaxHp.textContent = boss.hp;
  elements.bossHpBar.style.width = `${hpPercent}%`;
  elements.bossHpBar.style.background = hpPercent < 30 ? "var(--acid)" : "var(--danger)";
  elements.threat.textContent = boss.threat.toUpperCase();
  elements.catchChance.textContent = `${Math.round(catchProbability() * 100)}%`;
  elements.catchCopy.textContent = `${state.orbs} core${state.orbs === 1 ? "" : "s"} available`;
  elements.foeSprite.style.setProperty("--foe-color", boss.color);
  drawFoePortrait(boss);
  $$('[data-action]').forEach((button) => { button.disabled = actionLocked || (button.dataset.action === "catch" && state.orbs < 1); });
  renderUIVitalsOnly();
}

function renderUIVitalsOnly() {
  elements.hp.textContent = Math.ceil(state.hp);
  elements.maxHp.textContent = state.maxHp;
  elements.hpBar.style.width = `${clamp(state.hp / state.maxHp * 100, 0, 100)}%`;
  elements.orbs.textContent = pad(state.orbs);
  elements.sideOrbs.textContent = state.orbs;
}

function battleAction(action) {
  if (!state.battleActive || actionLocked) return;
  if (action === "retreat") { endEncounter("Kiger withdraws to the field. The wild signal remains nearby."); return; }
  if (action === "catch") { attemptCatch(); return; }
  actionLocked = true;
  const boss = bosses[state.bossIndex];
  if (action === "strike") {
    const critical = Math.random() < .13 + state.form * .02;
    const damage = Math.max(1, Math.round(state.power * (.82 + Math.random() * .24) * (critical ? 1.6 : 1)));
    state.bossHp = Math.max(1, state.bossHp - damage);
    elements.battleMessage.textContent = `Pulse Strike lowers the signal by ${damage}${critical ? ". Critical resonance!" : "."}`;
    elements.foeSprite.classList.add("is-hit");
    window.setTimeout(() => elements.foeSprite.classList.remove("is-hit"), 300);
  } else if (action === "guard") {
    const repair = Math.round(state.maxHp * .12);
    state.hp = clamp(state.hp + repair, 0, state.maxHp);
    elements.battleMessage.textContent = `Phase Guard restores ${repair} integrity and braces for impact.`;
  }
  renderBattle();
  window.setTimeout(() => enemyTurn(action === "guard"), 650);
}

function attemptCatch() {
  if (state.orbs < 1) return;
  actionLocked = true;
  state.orbs -= 1;
  const boss = bosses[state.bossIndex];
  const chance = catchProbability();
  elements.battleMessage.textContent = "Capture core deployed... synchronizing signal.";
  elements.captureFlare.classList.add("active");
  elements.foeSprite.classList.add("is-throw");
  renderBattle();
  tone(620, .1);
  window.setTimeout(() => {
    elements.captureFlare.classList.remove("active");
    elements.foeSprite.classList.remove("is-throw");
    if (Math.random() < chance) captureBoss();
    else {
      elements.battleMessage.textContent = `${boss.name} breaks free. Lower its signal before trying another core.`;
      tone(130, .08);
      window.setTimeout(() => enemyTurn(false), 600);
    }
  }, 1250);
}

function enemyTurn(guarded) {
  if (!state.battleActive) return;
  const boss = bosses[state.bossIndex];
  const allyReduction = Math.min(.28, state.caught.length * .025);
  const guardReduction = guarded ? .35 : 1;
  const damage = Math.max(1, Math.round(boss.attack * (.85 + Math.random() * .3) * (1 - allyReduction) * guardReduction));
  state.hp = Math.max(0, state.hp - damage);
  elements.battleMessage.textContent += ` ${boss.name} answers for ${damage} integrity.`;
  tone(110, .06);
  if (state.hp <= 0) { defeat(); return; }
  actionLocked = false;
  renderBattle();
  saveState();
}

function captureBoss() {
  const caughtBoss = bosses[state.bossIndex];
  state.caught.push(caughtBoss.name);
  state.bossIndex = state.caught.length;
  const progress = grantXp(caughtBoss.xp);
  state.orbs += 2;
  state.completed = state.bossIndex >= bosses.length;
  state.hp = state.maxHp;
  state.battleActive = false;
  actionLocked = false;
  elements.encounter.hidden = true;
  const evolved = progress.newForm > progress.oldForm;
  elements.modalEyebrow.textContent = state.completed ? "Archive complete" : evolved ? "New form awakened" : progress.levelsGained ? `Level ${pad(state.level)} reached` : "Signal synchronized";
  elements.modalTitle.textContent = `${caughtBoss.name} caught`;
  elements.modalCopy.textContent = state.completed
    ? "Liger's signal settles beside the others. The Fracture Wilds are whole again."
    : `${caughtBoss.name} joins Kiger's archive. ${progress.levelsGained ? `Kiger rose to level ${state.level}. ` : ""}A new signal has appeared in ${bosses[state.bossIndex].zone}.`;
  elements.rewards.innerHTML = `<div><span>Experience</span><b>+${caughtBoss.xp} XP</b></div><div><span>Kiger level</span><b>LV ${pad(state.level)}</b></div><div><span>Capture cores</span><b>+2</b></div>`;
  pendingLevelBurst = progress.levelsGained ? state.level : 0;
  elements.continue.querySelector("span").textContent = state.completed ? "Explore restored wilds" : "Track next signal";
  if (!state.completed) state.bossHp = bosses[state.bossIndex].hp;
  saveState();
  renderUI();
  elements.modal.hidden = false;
  elements.continue.focus();
  tone(760, .22);
}

function grantXp(amount) {
  const oldLevel = state.level;
  const oldForm = state.form;
  state.xp += amount;
  while (state.xp >= xpNeeded(state.level)) {
    state.xp -= xpNeeded(state.level);
    state.level += 1;
    state.power += 3;
    state.maxHp += 8;
  }
  state.form = formForLevel(state.level);
  return { oldLevel, oldForm, newForm: state.form, levelsGained: state.level - oldLevel };
}

function showLevelUp(level) {
  elements.levelUpValue.textContent = pad(level);
  elements.levelBurst.hidden = false;
  window.setTimeout(() => { elements.levelBurst.hidden = true; }, 1900);
  tone(880, .25);
}

function defeat() {
  const boss = bosses[state.bossIndex];
  const trainingXp = Math.max(10, Math.round(boss.xp * .1));
  const progress = grantXp(trainingXp);
  state.battleActive = false;
  state.hp = state.maxHp;
  state.bossHp = boss.hp;
  state.player = { x: 250, y: 1010, facing: "up" };
  actionLocked = false;
  elements.encounter.hidden = true;
  showToast(`${boss.name} disrupted the link. Field training earned ${trainingXp} XP${progress.levelsGained ? ` and level ${state.level}` : ""}.`);
  if (progress.levelsGained) showLevelUp(state.level);
  saveState();
  renderUI();
}

function endEncounter(message) {
  state.battleActive = false;
  state.bossHp = bosses[state.bossIndex].hp;
  actionLocked = false;
  elements.encounter.hidden = true;
  const boss = bosses[state.bossIndex];
  const dx = state.player.x - boss.x;
  const dy = state.player.y - boss.y;
  const length = Math.max(1, Math.hypot(dx, dy));
  state.player.x = boss.x + dx / length * 90;
  state.player.y = boss.y + dy / length * 90;
  showToast(message);
  renderUI();
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  toastTimer = window.setTimeout(() => { elements.toast.hidden = true; }, 2800);
}

function tone(frequency, duration) {
  if (!state.sound) return;
  try {
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.frequency.value = frequency;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(.04, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
  } catch { /* Sound is optional. */ }
}

function handleKey(event, down) {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  if (down) keys.add(key); else keys.delete(key);
  if (!down || event.repeat) return;
  if (state.battleActive && ["1", "2", "3", "4"].includes(key)) {
    battleAction({ "1": "strike", "2": "catch", "3": "guard", "4": "retreat" }[key]);
  } else if (!state.battleActive && (key === "e" || key === " ") && nearTarget) beginEncounter();
}

function nudgePlayer(key, amount = 30) {
  if (state.battleActive || !elements.modal.hidden) return;
  const movement = {
    arrowup: { x: 0, y: -amount, facing: "up" }, arrowdown: { x: 0, y: amount, facing: "down" },
    arrowleft: { x: -amount, y: 0, facing: "left" }, arrowright: { x: amount, y: 0, facing: "right" }
  }[key];
  if (!movement) return;
  state.player.facing = movement.facing;
  if (canMoveTo(state.player.x + movement.x, state.player.y)) state.player.x += movement.x;
  if (canMoveTo(state.player.x, state.player.y + movement.y)) state.player.y += movement.y;
}

elements.begin.addEventListener("click", startGame);
elements.continue.addEventListener("click", () => {
  elements.modal.hidden = true;
  elements.canvas.focus();
  if (pendingLevelBurst) {
    showLevelUp(pendingLevelBurst);
    pendingLevelBurst = 0;
  }
});
elements.sound.addEventListener("click", () => { state.sound = !state.sound; elements.sound.setAttribute("aria-pressed", String(state.sound)); saveState(); tone(460, .08); });
elements.reset.addEventListener("click", () => {
  if (!window.confirm("Reset the field archive and release every caught entity?")) return;
  try { localStorage.removeItem(SAVE_KEY); } catch { /* Autosave may be unavailable. */ }
  state = cloneState(defaultState);
  camera = { x: state.player.x, y: state.player.y };
  elements.modal.hidden = true; elements.encounter.hidden = true; actionLocked = false;
  renderUI(); showZone(getZone(state.player)); saveState();
});
$$('[data-action]').forEach((button) => button.addEventListener("click", () => battleAction(button.dataset.action)));
window.addEventListener("keydown", (event) => handleKey(event, true));
window.addEventListener("keyup", (event) => handleKey(event, false));
window.addEventListener("blur", () => keys.clear());
window.addEventListener("resize", resizeCanvas);
elements.touchAction.addEventListener("click", () => { if (nearTarget) beginEncounter(); });
$$('[data-move]').forEach((button) => {
  const key = { up: "arrowup", down: "arrowdown", left: "arrowleft", right: "arrowright" }[button.dataset.move];
  button.addEventListener("pointerdown", (event) => { event.preventDefault(); keys.add(key); button.setPointerCapture(event.pointerId); });
  button.addEventListener("pointerup", () => keys.delete(key));
  button.addEventListener("pointercancel", () => keys.delete(key));
  button.addEventListener("click", () => nudgePlayer(key));
});
window.setInterval(() => { elements.clock.textContent = new Date().toLocaleTimeString([], { hour12: false }); }, 1000);

if (state.started) {
  elements.intro.hidden = true;
  elements.shell.setAttribute("aria-hidden", "false");
}
elements.beginLabel.textContent = state.started ? "Resume field study" : "Enter the wilds";
elements.sound.setAttribute("aria-pressed", String(state.sound));
renderUI();
showZone(getZone(state.player));
resizeCanvas();
requestAnimationFrame(loop);
