const COLORS = [
  '#ff4757', '#2e86de', '#2ed573', '#ffa502',
  '#9b59b6', '#ff6b81', '#00d2d3', '#feca57'
];

const RANDOM_NAMES = [
  'SpaceBean', 'ChaosSprout', 'TurboPea', 'CosmicPickle',
  'SuperLentil', 'MegaBean', 'NinjaPea', 'MeteorJelly'
];

const HATS = [
  { id: '', label: 'None' },
  { id: 'cowboy', label: 'Cowboy' },
  { id: 'killer', label: 'KILLER Cap' },
  { id: 'santa', label: 'Santa' },
  { id: 'crown', label: 'Crown' },
  { id: 'viking', label: 'Viking' },
  { id: 'halo', label: 'Halo' },
];

// Apple iOS Emoji CDN (used for HUD/Spectator reactions)
const APPLE_EMOJI_HEX = {
  '🚀': '1f680',
  '⚡': '26a1',
  '🔗': '1f517',
  '✅': '2705',
  '👑': '1f451',
  '🛡️': '1f6e1-fe0f',
  '💥': '1f4a5',
  '😂': '1f602',
  '💀': '1f480',
  '🔥': '1f525',
  '👏': '1f44f',
  '👀': '1f440',
  '🏆': '1f3c6',
  '✨': '2728',
  '🔊': '1f50a',
  '🔇': '1f507',
  '❄️': '2744-fe0f',
  '🔰': '1f530',
  '👻': '1f47b',
};

const emojiImages = {};
function getAppleEmojiUrl(emoji) {
  const hex = APPLE_EMOJI_HEX[emoji];
  if (!hex) return null;
  return `https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.1.2/img/apple/64/${hex}.png`;
}

Object.keys(APPLE_EMOJI_HEX).forEach((emoji) => {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = getAppleEmojiUrl(emoji);
  emojiImages[emoji] = img;
});

function renderAppleEmojiHtml(emoji) {
  const url = getAppleEmojiUrl(emoji);
  if (!url) return emoji;
  return `<img class="apple-emoji-img" src="${url}" alt="${emoji}" draggable="false" />`;
}

function replaceTextWithAppleEmojis(text) {
  let html = escapeHtml(text);
  for (const emoji of Object.keys(APPLE_EMOJI_HEX)) {
    html = html.split(emoji).join(renderAppleEmojiHtml(emoji));
  }
  return html;
}

function hydrateDomEmojis() {
  document.querySelectorAll('[data-emoji]').forEach((el) => {
    const emoji = el.getAttribute('data-emoji');
    const url = getAppleEmojiUrl(emoji);
    if (url) {
      el.innerHTML = `<img class="apple-emoji-img" src="${url}" alt="${emoji}" draggable="false" />`;
    }
  });
}

function drawAppleEmoji(targetCtx, emoji, x, y, size) {
  const img = emojiImages[emoji];
  if (img && img.complete && img.naturalWidth > 0) {
    targetCtx.drawImage(img, x - size / 2, y - size / 2, size, size);
  } else {
    targetCtx.font = `${size}px sans-serif`;
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';
    targetCtx.fillText(emoji, x, y);
  }
}

// Custom Vector Hats (drawn directly on canvas, zero emoji look)
function drawCustomHat(targetCtx, hatId, radius, topY, dir = 1) {
  if (!hatId) return;
  targetCtx.save();
  targetCtx.translate(0, topY);
  targetCtx.lineJoin = 'round';
  targetCtx.lineCap = 'round';

  if (hatId === 'cowboy') {
    // Wide curved brim
    targetCtx.fillStyle = '#8b5a2b';
    targetCtx.strokeStyle = '#0f172a';
    targetCtx.lineWidth = 2.2;
    targetCtx.beginPath();
    targetCtx.ellipse(0, 2, radius * 1.15, radius * 0.28, 0, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.stroke();
    // Crown
    targetCtx.fillStyle = '#a06b38';
    targetCtx.beginPath();
    targetCtx.moveTo(-radius * 0.58, 0);
    targetCtx.lineTo(-radius * 0.44, -radius * 0.62);
    targetCtx.quadraticCurveTo(0, -radius * 0.45, radius * 0.44, -radius * 0.62);
    targetCtx.lineTo(radius * 0.58, 0);
    targetCtx.closePath();
    targetCtx.fill();
    targetCtx.stroke();
    // Gold band
    targetCtx.fillStyle = '#facc15';
    targetCtx.fillRect(-radius * 0.53, -radius * 0.16, radius * 1.06, radius * 0.13);
  } else if (hatId === 'killer') {
    // Black cap with red visor & bold red "KILLER" text
    targetCtx.strokeStyle = '#0f172a';
    targetCtx.lineWidth = 2;
    // Cap dome
    targetCtx.fillStyle = '#111827';
    targetCtx.beginPath();
    targetCtx.arc(0, 2, radius * 0.72, Math.PI, 0);
    targetCtx.closePath();
    targetCtx.fill();
    targetCtx.stroke();
    // Red visor facing direction
    targetCtx.fillStyle = '#ef4444';
    targetCtx.beginPath();
    targetCtx.ellipse(dir * radius * 0.42, 2, radius * 0.62, radius * 0.17, dir * 0.08, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.stroke();
    // "KILLER" red text on cap front
    targetCtx.fillStyle = '#ef4444';
    targetCtx.font = `900 ${Math.max(7, Math.round(radius * 0.32))}px "Plus Jakarta Sans", sans-serif`;
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';
    targetCtx.fillText('KILLER', 0, -radius * 0.25);
  } else if (hatId === 'santa') {
    targetCtx.strokeStyle = '#0f172a';
    targetCtx.lineWidth = 2;
    // Red drooping cone
    targetCtx.fillStyle = '#ef4444';
    targetCtx.beginPath();
    targetCtx.moveTo(-radius * 0.7, 0);
    targetCtx.quadraticCurveTo(-radius * 0.2, -radius * 1.15, radius * 0.72, -radius * 0.55);
    targetCtx.quadraticCurveTo(radius * 0.55, -radius * 0.15, radius * 0.7, 0);
    targetCtx.closePath();
    targetCtx.fill();
    targetCtx.stroke();
    // White fur trim
    targetCtx.fillStyle = '#f8fafc';
    targetCtx.beginPath();
    targetCtx.roundRect(-radius * 0.76, -radius * 0.16, radius * 1.52, radius * 0.28, 6);
    targetCtx.fill();
    targetCtx.stroke();
    // Pom-pom
    targetCtx.beginPath();
    targetCtx.arc(radius * 0.76, -radius * 0.52, radius * 0.2, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.stroke();
  } else if (hatId === 'crown') {
    targetCtx.fillStyle = '#facc15';
    targetCtx.strokeStyle = '#0f172a';
    targetCtx.lineWidth = 2;
    targetCtx.beginPath();
    targetCtx.moveTo(-radius * 0.62, 2);
    targetCtx.lineTo(-radius * 0.7, -radius * 0.62);
    targetCtx.lineTo(-radius * 0.28, -radius * 0.28);
    targetCtx.lineTo(0, -radius * 0.76);
    targetCtx.lineTo(radius * 0.28, -radius * 0.28);
    targetCtx.lineTo(radius * 0.7, -radius * 0.62);
    targetCtx.lineTo(radius * 0.62, 2);
    targetCtx.closePath();
    targetCtx.fill();
    targetCtx.stroke();
    // Ruby gem
    targetCtx.fillStyle = '#ef4444';
    targetCtx.beginPath();
    targetCtx.arc(0, -radius * 0.22, radius * 0.13, 0, Math.PI * 2);
    targetCtx.fill();
  } else if (hatId === 'viking') {
    targetCtx.strokeStyle = '#0f172a';
    targetCtx.lineWidth = 2;
    // Horns
    targetCtx.fillStyle = '#fef3c7';
    [-1, 1].forEach((side) => {
      targetCtx.beginPath();
      targetCtx.moveTo(side * radius * 0.52, -radius * 0.18);
      targetCtx.quadraticCurveTo(side * radius * 1.15, -radius * 0.35, side * radius * 0.92, -radius * 0.85);
      targetCtx.quadraticCurveTo(side * radius * 0.82, -radius * 0.45, side * radius * 0.42, -radius * 0.38);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.stroke();
    });
    // Steel dome
    targetCtx.fillStyle = '#94a3b8';
    targetCtx.beginPath();
    targetCtx.arc(0, 2, radius * 0.72, Math.PI, 0);
    targetCtx.closePath();
    targetCtx.fill();
    targetCtx.stroke();
    // Gold nose/rim strip
    targetCtx.fillStyle = '#f59e0b';
    targetCtx.fillRect(-radius * 0.72, -2, radius * 1.44, 5);
  } else if (hatId === 'halo') {
    targetCtx.strokeStyle = '#38bdf8';
    targetCtx.lineWidth = 3.5;
    targetCtx.shadowColor = '#38bdf8';
    targetCtx.shadowBlur = 10;
    targetCtx.beginPath();
    targetCtx.ellipse(0, -radius * 0.45, radius * 0.68, radius * 0.18, 0, 0, Math.PI * 2);
    targetCtx.stroke();
  }

  targetCtx.restore();
}

// Web Audio API Sound Synthesizer
const SoundFX = {
  ctx: null,
  muted: false,
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },
  playDash() {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.14);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  },
  playBump() {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  },
  playDeath() {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.55);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.56);
  },
  playPowerup() {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.05);
      gain.gain.setValueAtTime(0.12, t + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.05 + 0.15);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t + idx * 0.05);
      osc.stop(t + idx * 0.05 + 0.16);
    });
  },
  playShockwave() {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(35, t + 0.35);
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.36);
  },
  playWin() {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.08);
      gain.gain.setValueAtTime(0.15, t + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.35);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.36);
    });
  },
};

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const previewCanvas = document.getElementById('previewCanvas');
const previewCtx = previewCanvas.getContext('2d');

const lobbyOverlay = document.getElementById('lobbyOverlay');
const statLevel = document.getElementById('statLevel');
const displayNickname = document.getElementById('displayNickname');
const xpBarFill = document.getElementById('xpBarFill');
const statWins = document.getElementById('statWins');
const statKills = document.getElementById('statKills');
const displayRoomCode = document.getElementById('displayRoomCode');
const profileEditBtn = document.getElementById('profileEditBtn');
const openRoomModalBtn = document.getElementById('openRoomModalBtn');
const skinsModal = document.getElementById('skinsModal');
const ranksModal = document.getElementById('ranksModal');
const roomModal = document.getElementById('roomModal');
const currentRankBadge = document.getElementById('currentRankBadge');
const rankProgressText = document.getElementById('rankProgressText');
const rankLadder = document.getElementById('rankLadder');
const nameInput = document.getElementById('nameInput');
const roomInput = document.getElementById('roomInput');
const colorPicker = document.getElementById('colorPicker');
const hatPicker = document.getElementById('hatPicker');
const randomRoomBtn = document.getElementById('randomRoomBtn');
const copyRoomBtn = document.getElementById('copyRoomBtn');
const joinBtn = document.getElementById('joinBtn');

const hud = document.getElementById('hud');
const hudRoom = document.getElementById('hudRoom');
const hudCopyBtn = document.getElementById('hudCopyBtn');
const soundToggleBtn = document.getElementById('soundToggleBtn');
const soundIcon = document.getElementById('soundIcon');
const timerBox = document.getElementById('timerBox');
const timerText = document.getElementById('timerText');
const aliveText = document.getElementById('aliveText');
const leaderboard = document.getElementById('leaderboard');
const eventFeed = document.getElementById('eventFeed');
const spectatorBar = document.getElementById('spectatorBar');
const dashBarFill = document.getElementById('dashBarFill');
const chaosBanner = document.getElementById('chaosBanner');
const roundEndBanner = document.getElementById('roundEndBanner');
const winnerTitle = document.getElementById('winnerTitle');
const winnerSub = document.getElementById('winnerSub');
const shareXBtn = document.getElementById('shareXBtn');

const joystickZone = document.getElementById('joystickZone');
const joystickKnob = document.getElementById('joystickKnob');
const mobileDashBtn = document.getElementById('mobileDashBtn');

let selectedColor = COLORS[Math.floor(Math.random() * COLORS.length)];
let selectedHat = localStorage.getItem('ca_hat') || 'killer';
let ws = null;
let myId = null;
let gameState = null;
let prevState = null;
let particles = [];
let floatingEmojis = [];
let stars = [];
let viewW = window.innerWidth;
let viewH = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 3);
let mousePos = { x: 0, y: 0, active: false };
let joyInput = { dx: 0, dy: 0 };
let pendingDash = false;
let animTime = 0;
let screenShake = 0;

const RANK_TIERS = [
  { minLevel: 1, title: 'SPACE ROOKIE' },
  { minLevel: 3, title: 'ORBIT FIGHTER' },
  { minLevel: 5, title: 'METEOR STRIKER' },
  { minLevel: 8, title: 'GALAXY CHAMP' },
  { minLevel: 12, title: 'VOID LEGEND' },
];

// Career stats in localStorage
let career = {
  wins: Number(localStorage.getItem('ca_wins') || 0),
  kills: Number(localStorage.getItem('ca_kills') || 0),
  xp: Number(localStorage.getItem('ca_xp') || 0),
};

function getLevelInfo(xp) {
  let level = 1;
  let rem = xp;
  while (rem >= level * 100) {
    rem -= level * 100;
    level += 1;
  }
  return { level, currentXp: rem, neededXp: level * 100 };
}

function addXp(amount) {
  career.xp += amount;
  localStorage.setItem('ca_xp', String(career.xp));
  refreshCareerUI();
}

function refreshCareerUI() {
  const { level, currentXp, neededXp } = getLevelInfo(career.xp);
  statLevel.textContent = level;
  xpBarFill.style.width = `${Math.max(8, Math.round((currentXp / neededXp) * 100))}%`;
  statWins.textContent = career.wins;
  statKills.textContent = career.kills;

  let currentRank = RANK_TIERS[0].title;
  for (const t of RANK_TIERS) {
    if (level >= t.minLevel) currentRank = t.title;
  }
  currentRankBadge.textContent = currentRank;
  rankProgressText.textContent = `${currentXp} / ${neededXp} XP to Lv.${level + 1}`;
  rankLadder.innerHTML = RANK_TIERS.map((t) => `
    <div class="rank-tier ${level >= t.minLevel ? 'unlocked' : ''}">
      <span>${t.title}</span>
      <span>Lv.${t.minLevel}+</span>
    </div>
  `).join('');
}
refreshCareerUI();
hydrateDomEmojis();

function getInitialRoom() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('room')) return params.get('room');
  const match = window.location.pathname.match(/^\/r\/([^/]+)/);
  if (match) return match[1];
  return 'global';
}

nameInput.value = localStorage.getItem('ca_name') || RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
roomInput.value = getInitialRoom();
displayNickname.textContent = nameInput.value;
displayRoomCode.textContent = roomInput.value;

nameInput.addEventListener('input', () => {
  const v = nameInput.value.trim() || 'SpaceBean';
  displayNickname.textContent = v;
  localStorage.setItem('ca_name', v);
});

roomInput.addEventListener('input', () => {
  displayRoomCode.textContent = roomInput.value.trim() || 'global';
});

// Bottom nav tabs & modals
function setActiveTab(tabName) {
  document.querySelectorAll('.nav-tab').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });
}

document.querySelectorAll('.nav-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    skinsModal.classList.add('hidden');
    ranksModal.classList.add('hidden');
    roomModal.classList.add('hidden');
    if (tab === 'skins') {
      skinsModal.classList.remove('hidden');
      setActiveTab('skins');
    } else if (tab === 'ranks') {
      ranksModal.classList.remove('hidden');
      setActiveTab('ranks');
    } else {
      setActiveTab('arena');
    }
  });
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
    setActiveTab('arena');
  });
});

profileEditBtn.addEventListener('click', () => roomModal.classList.remove('hidden'));
openRoomModalBtn.addEventListener('click', () => roomModal.classList.remove('hidden'));

COLORS.forEach((c) => {
  const el = document.createElement('div');
  el.className = 'color-swatch' + (c === selectedColor ? ' active' : '');
  el.style.background = c;
  el.addEventListener('click', () => {
    selectedColor = c;
    document.querySelectorAll('.color-swatch').forEach((s) => s.classList.remove('active'));
    el.classList.add('active');
  });
  colorPicker.appendChild(el);
});

HATS.forEach((h) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.title = h.label;
  btn.className = 'hat-btn' + (h.id === selectedHat ? ' active' : '');
  if (!h.id) {
    btn.textContent = 'NONE';
    btn.style.fontSize = '10px';
  } else {
    const mini = document.createElement('canvas');
    mini.width = 48;
    mini.height = 44;
    const mCtx = mini.getContext('2d');
    mCtx.save();
    const offsetX = h.id === 'santa' ? 20 : 24;
    const offsetY = h.id === 'halo' ? 32 : 30;
    mCtx.translate(offsetX, offsetY);
    drawCustomHat(mCtx, h.id, 14, 0, 1);
    mCtx.restore();
    btn.appendChild(mini);
  }
  btn.addEventListener('click', () => {
    selectedHat = h.id;
    localStorage.setItem('ca_hat', h.id);
    document.querySelectorAll('.hat-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
  hatPicker.appendChild(btn);
});

function getRoomUrl(roomId) {
  const clean = (roomId || 'global').trim() || 'global';
  return `${window.location.origin}/?room=${encodeURIComponent(clean)}`;
}

function copyRoomLink(btn) {
  const url = getRoomUrl(roomInput.value);
  navigator.clipboard?.writeText(url);
  const old = btn.innerHTML;
  btn.innerHTML = 'Copied!';
  setTimeout(() => (btn.innerHTML = old), 1400);
}

randomRoomBtn.addEventListener('click', () => {
  roomInput.value = 'arena-' + Math.random().toString(36).slice(2, 7);
  displayRoomCode.textContent = roomInput.value;
});

copyRoomBtn.addEventListener('click', () => copyRoomLink(copyRoomBtn));
hudCopyBtn.addEventListener('click', () => copyRoomLink(hudCopyBtn));

soundToggleBtn.addEventListener('click', () => {
  SoundFX.muted = !SoundFX.muted;
  const emoji = SoundFX.muted ? '🔇' : '🔊';
  soundIcon.innerHTML = renderAppleEmojiHtml(emoji);
});

function resize() {
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  stars = Array.from({ length: 130 }, () => ({
    x: Math.random() * viewW,
    y: Math.random() * viewH,
    r: 0.6 + Math.random() * 1.8,
    alpha: 0.25 + Math.random() * 0.75,
    speed: 0.3 + Math.random() * 0.8,
  }));
}
window.addEventListener('resize', resize);
resize();

function drawBean(targetCtx, x, y, radius, color, facing, options = {}) {
  const {
    name = '',
    hat = '',
    isMe = false,
    isLeader = false,
    dashActive = false,
    giant = false,
    turbo = false,
    shield = false,
    ghost = false,
    slowed = false,
    walking = false,
    fallScale = 1,
    fallSpin = 0,
    time = 0,
  } = options;

  targetCtx.save();
  targetCtx.translate(x, y);

  if (ghost) {
    targetCtx.globalAlpha = 0.42;
  }

  if (fallScale < 1) {
    targetCtx.scale(fallScale, fallScale);
    targetCtx.rotate(fallSpin);
  } else {
    targetCtx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    targetCtx.beginPath();
    targetCtx.ellipse(0, radius * 0.85, radius * 0.9, radius * 0.35, 0, 0, Math.PI * 2);
    targetCtx.fill();
  }

  if (giant || turbo || dashActive || shield) {
    targetCtx.beginPath();
    targetCtx.arc(0, 0, radius * 1.35, 0, Math.PI * 2);
    targetCtx.strokeStyle = shield ? '#2ed573' : giant ? '#facc15' : turbo ? '#38bdf8' : 'rgba(255,255,255,0.6)';
    targetCtx.lineWidth = shield ? 3.5 : 3;
    targetCtx.stroke();
  }

  const faceRight = Math.cos(facing) >= 0;
  const dir = faceRight ? 1 : -1;
  const bob = walking ? Math.sin(time * 16) * 2.5 : 0;
  const footOffset = walking ? Math.sin(time * 16) * 5 : 0;

  const bodyColor = slowed ? '#7dd3fc' : color;
  targetCtx.fillStyle = bodyColor;
  targetCtx.strokeStyle = '#0f172a';
  targetCtx.lineWidth = 2.5;

  targetCtx.beginPath();
  targetCtx.ellipse(-radius * 0.35 + footOffset, radius * 0.72, radius * 0.24, radius * 0.18, 0, 0, Math.PI * 2);
  targetCtx.fill();
  targetCtx.stroke();

  targetCtx.beginPath();
  targetCtx.ellipse(radius * 0.35 - footOffset, radius * 0.72, radius * 0.24, radius * 0.18, 0, 0, Math.PI * 2);
  targetCtx.fill();
  targetCtx.stroke();

  targetCtx.fillStyle = bodyColor;
  targetCtx.beginPath();
  targetCtx.roundRect(-dir * radius * 0.92 - (dir < 0 ? radius * 0.28 : 0), -radius * 0.35 + bob, radius * 0.32, radius * 0.72, 6);
  targetCtx.fill();
  targetCtx.stroke();

  targetCtx.fillStyle = bodyColor;
  targetCtx.beginPath();
  targetCtx.roundRect(-radius * 0.78, -radius * 0.95 + bob, radius * 1.56, radius * 1.65, radius * 0.75);
  targetCtx.fill();
  targetCtx.stroke();

  targetCtx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  targetCtx.beginPath();
  targetCtx.ellipse(-radius * 0.2, -radius * 0.58 + bob, radius * 0.38, radius * 0.18, -0.3, 0, Math.PI * 2);
  targetCtx.fill();

  const visorX = dir * radius * 0.28;
  targetCtx.fillStyle = '#bae6fd';
  targetCtx.beginPath();
  targetCtx.roundRect(visorX - radius * 0.42, -radius * 0.45 + bob, radius * 0.84, radius * 0.46, radius * 0.22);
  targetCtx.fill();
  targetCtx.stroke();

  targetCtx.fillStyle = '#ffffff';
  targetCtx.beginPath();
  targetCtx.ellipse(visorX - radius * 0.12, -radius * 0.32 + bob, radius * 0.2, radius * 0.08, -0.2, 0, Math.PI * 2);
  targetCtx.fill();

  if (hat && fallScale === 1) {
    drawCustomHat(targetCtx, hat, radius, -radius * 0.92 + bob, dir);
  }

  if (isLeader && fallScale === 1 && hat !== 'crown') {
    drawAppleEmoji(targetCtx, '👑', 0, -radius * (hat ? 1.85 : 1.35) + bob, Math.round(radius * 0.9));
  }

  targetCtx.restore();

  if (name && fallScale === 1 && (!ghost || isMe)) {
    targetCtx.save();
    targetCtx.font = isMe ? '700 13px "Plus Jakarta Sans", sans-serif' : '600 12px "Plus Jakarta Sans", sans-serif';
    targetCtx.textAlign = 'center';
    targetCtx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    targetCtx.fillText(name, x + 1, y - radius - 14);
    targetCtx.fillStyle = isMe ? '#38bdf8' : '#f8fafc';
    targetCtx.fillText(name, x, y - radius - 15);
    targetCtx.restore();
  }
}

const BOOST_META = {
  giant: { label: 'TITAN', color: '#facc15', icon: '🛡️' },
  turbo: { label: 'TURBO', color: '#38bdf8', icon: '⚡' },
  shockwave: { label: 'BLAST', color: '#ef4444', icon: '💥' },
  shield: { label: 'SHIELD', color: '#2ed573', icon: '🔰' },
  frost: { label: 'FROST', color: '#60a5fa', icon: '❄️' },
  ghost: { label: 'GHOST', color: '#c084fc', icon: '👻' },
};

function renderPreview() {
  if (!lobbyOverlay.classList.contains('hidden')) {
    previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    drawBean(previewCtx, 70, 84, 28, selectedColor, 0, {
      hat: selectedHat,
      walking: true,
      time: performance.now() / 1000,
    });
  }
  requestAnimationFrame(renderPreview);
}
renderPreview();

function handleSoundTriggers(next, prev) {
  if (!prev) return;
  const meNext = next.players.find((p) => p.id === myId);
  const mePrev = prev.players.find((p) => p.id === myId);

  if (meNext && mePrev) {
    if (!mePrev.dashActive && meNext.dashActive) SoundFX.playDash();
    if (mePrev.alive && !meNext.alive) SoundFX.playDeath();
    if (
      (!mePrev.giant && meNext.giant) ||
      (!mePrev.turbo && meNext.turbo) ||
      (!mePrev.shield && meNext.shield) ||
      (!mePrev.ghost && meNext.ghost)
    ) {
      SoundFX.playPowerup();
    }
    if (meNext.kills > mePrev.kills) {
      const gained = meNext.kills - mePrev.kills;
      career.kills += gained;
      localStorage.setItem('ca_kills', String(career.kills));
      addXp(gained * 25);
    }
    const prevSpeed = Math.hypot(mePrev.vx, mePrev.vy);
    const nextSpeed = Math.hypot(meNext.vx, meNext.vy);
    if (!meNext.dashActive && nextSpeed - prevSpeed > 240) SoundFX.playBump();
  }

  if (next.events.length > 0 && prev.events.length > 0) {
    const lastEv = next.events[next.events.length - 1];
    const prevLast = prev.events[prev.events.length - 1];
    if (lastEv.ts !== prevLast.ts) {
      if (lastEv.text.includes('💥') || lastEv.text.includes('☄️')) {
        SoundFX.playShockwave();
        screenShake = 14;
      } else if (lastEv.text.includes('🚀') && !(mePrev && mePrev.alive && !meNext?.alive)) {
        SoundFX.playBump();
      }
    }
  }

  if (prev.state === 'playing' && next.state === 'ended') {
    SoundFX.playWin();
    addXp(15);
    if (meNext && next.winnerName === meNext.name) {
      career.wins += 1;
      localStorage.setItem('ca_wins', String(career.wins));
      addXp(100);
    }
  }
}

const PROD_WS_URL = 'wss://chaos-arena-ws.onrender.com';

function getWsUrl() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('ws')) return params.get('ws');
  if (window.CHAOS_WS_URL) return window.CHAOS_WS_URL;
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}`;
  }
  return PROD_WS_URL;
}

function joinGame() {
  SoundFX.init();
  const roomId = (roomInput.value || 'global').trim() || 'global';
  const name = (nameInput.value || 'SpaceBean').trim() || 'SpaceBean';
  localStorage.setItem('ca_name', name);

  window.history.replaceState({}, '', `/?room=${encodeURIComponent(roomId)}`);

  const btnText = joinBtn.querySelector('span');
  if (btnText) btnText.textContent = 'CONNECTING...';
  joinBtn.disabled = true;

  ws = new WebSocket(getWsUrl());

  let connected = false;
  ws.onopen = () => {
    connected = true;
    if (btnText) btnText.textContent = 'BATTLE';
    joinBtn.disabled = false;
    ws.send(JSON.stringify({ type: 'join', roomId, name, color: selectedColor, hat: selectedHat }));
  };

  ws.onerror = () => {
    if (!connected) {
      if (btnText) btnText.textContent = 'BATTLE';
      joinBtn.disabled = false;
      alert('Arena server is waking up! Please try again in a few seconds.');
    }
  };

  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === 'joined') {
      myId = msg.id;
      hudRoom.textContent = msg.roomId;
      lobbyOverlay.classList.add('hidden');
      hud.classList.remove('hidden');
    } else if (msg.type === 'state') {
      handleSoundTriggers(msg, prevState);
      prevState = gameState;
      gameState = msg;
      updateHUD(msg);
    } else if (msg.type === 'emoji') {
      floatingEmojis.push({
        emoji: msg.emoji,
        name: msg.name,
        x: viewW * (0.2 + Math.random() * 0.6),
        y: viewH - 130,
        vy: -90 - Math.random() * 50,
        life: 2.2,
      });
    }
  };

  ws.onclose = () => {
    lobbyOverlay.classList.remove('hidden');
    hud.classList.add('hidden');
  };
}

joinBtn.addEventListener('click', joinGame);
nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') joinGame();
});

document.querySelectorAll('.emoji-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify({ type: 'emoji', emoji: btn.dataset.sendEmoji }));
    }
  });
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    SoundFX.init();
    pendingDash = true;
  }
});

canvas.addEventListener('mousemove', (e) => {
  mousePos.x = e.clientX;
  mousePos.y = e.clientY;
  mousePos.active = true;
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0 && lobbyOverlay.classList.contains('hidden')) {
    SoundFX.init();
    pendingDash = true;
  }
});

let joyTouchId = null;
joystickZone.addEventListener('touchstart', (e) => {
  SoundFX.init();
  const t = e.changedTouches[0];
  joyTouchId = t.identifier;
  updateJoystick(t);
}, { passive: true });

joystickZone.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) updateJoystick(t);
  }
}, { passive: true });

joystickZone.addEventListener('touchend', () => {
  joyTouchId = null;
  joyInput.dx = 0;
  joyInput.dy = 0;
  joystickKnob.style.transform = 'translate(-50%, -50%)';
});

function updateJoystick(touch) {
  const rect = joystickZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = touch.clientX - cx;
  let dy = touch.clientY - cy;
  const maxR = rect.width * 0.38;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  joyInput.dx = dx / maxR;
  joyInput.dy = dy / maxR;
}

mobileDashBtn.addEventListener('touchstart', (e) => {
  e.preventDefault();
  SoundFX.init();
  pendingDash = true;
});

setInterval(() => {
  if (!ws || ws.readyState !== 1) return;
  let dx = joyInput.dx;
  let dy = joyInput.dy;

  if (dx === 0 && dy === 0 && mousePos.active && gameState) {
    const me = gameState.players.find((p) => p.id === myId);
    if (me && me.alive) {
      const isPortrait = viewH > viewW;
      const scale = isPortrait
        ? Math.min(viewW / 852, viewH / 980)
        : Math.min(viewW, viewH) / 960;
      const centerY = isPortrait ? viewH * 0.5 : viewH / 2;
      const myScreenX = viewW / 2 + me.x * scale;
      const myScreenY = centerY + me.y * scale;
      const mdx = mousePos.x - myScreenX;
      const mdy = mousePos.y - myScreenY;
      const dist = Math.hypot(mdx, mdy);
      if (dist > 14) {
        const strength = Math.min(1, dist / 55);
        dx = (mdx / dist) * strength;
        dy = (mdy / dist) * strength;
      }
    }
  }

  ws.send(JSON.stringify({ type: 'input', dx, dy, dash: pendingDash }));
  pendingDash = false;
}, 33);

function updateHUD(state) {
  timerText.textContent = state.timeLeft;
  timerBox.classList.toggle('urgent', state.timeLeft <= 10);

  const aliveCount = state.players.filter((p) => p.alive).length;
  aliveText.textContent = `${aliveCount} alive`;

  if (state.chaosEvent === 'ice') {
    chaosBanner.classList.remove('hidden');
    chaosBanner.innerHTML = `${renderAppleEmojiHtml('❄️')} ICE FLOOR! SLIPPERY!`;
  } else if (state.chaosEvent === 'superpush') {
    chaosBanner.classList.remove('hidden');
    chaosBanner.innerHTML = `${renderAppleEmojiHtml('💥')} SUPER PUSH! 2x KNOCKBACK!`;
  } else if (state.chaosEvent === 'lowgrav') {
    chaosBanner.classList.remove('hidden');
    chaosBanner.innerHTML = `${renderAppleEmojiHtml('🚀')} HYPER SPEED!`;
  } else if (state.suddenDeath) {
    chaosBanner.classList.remove('hidden');
    chaosBanner.innerHTML = `${renderAppleEmojiHtml('⚡')} SUDDEN DEATH • 2X DASH!`;
  } else {
    chaosBanner.classList.add('hidden');
  }

  const sorted = [...state.players].sort((a, b) => (b.wins * 10 + b.kills) - (a.wins * 10 + a.kills)).slice(0, 5);
  leaderboard.innerHTML = sorted
    .map((p) => `
      <div class="lb-row">
        <div class="lb-name"><span class="lb-dot" style="background:${p.color}"></span>${escapeHtml(p.name)}</div>
        <span>${renderAppleEmojiHtml('🏆')}${p.wins} ${renderAppleEmojiHtml('⚡')}${p.kills}</span>
      </div>
    `)
    .join('');

  eventFeed.innerHTML = state.events
    .map((ev) => `<div class="event-item" style="border-color:${ev.color}">${replaceTextWithAppleEmojis(ev.text)}</div>`)
    .join('');

  const me = state.players.find((p) => p.id === myId);
  if (me) {
    spectatorBar.classList.toggle('hidden', me.alive || state.state === 'ended');
    const ratio = Math.max(0, Math.min(1, 1 - me.dashCooldown / 1.25));
    dashBarFill.style.width = `${Math.round(ratio * 100)}%`;
  }

  if (state.state === 'ended') {
    roundEndBanner.classList.remove('hidden');
    winnerTitle.innerHTML = `${renderAppleEmojiHtml('🏆')} ${escapeHtml(state.winnerName)} Won!`;
    winnerTitle.style.color = state.winnerColor || '#facc15';
    winnerSub.textContent = `Next round starts in ${state.endTimer}s...`;

    const myKills = me ? me.kills : 0;
    const tweetText = encodeURIComponent(
      `Just survived a 60s round in CHAOS ARENA! 🚀 (${myKills} knockouts)\nDrop into this room and fight me 👇\n${getRoomUrl(state.roomId)}`
    );
    shareXBtn.href = `https://twitter.com/intent/tweet?text=${tweetText}`;
  } else {
    roundEndBanner.classList.add('hidden');
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

let lastTs = performance.now();
function render(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  animTime += dt;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#060811';
  ctx.fillRect(0, 0, viewW, viewH);

  for (const s of stars) {
    const twinkle = 0.6 + 0.4 * Math.sin(animTime * 2 * s.speed + s.x);
    ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha * twinkle})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const cx = viewW / 2;
  const isPortrait = viewH > viewW;
  const cy = isPortrait ? viewH * 0.5 : viewH / 2;
  const scale = isPortrait
    ? Math.min(viewW / 852, viewH / 980)
    : Math.min(viewW, viewH) / 960;

  if (!gameState) {
    // Live animated background arena even while in lobby!
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 380, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      const a = animTime * 0.45 + (i * Math.PI) / 2;
      drawBean(ctx, Math.cos(a) * 240, Math.sin(a) * 180, 20, COLORS[i], a + Math.PI / 2, {
        hat: HATS[(i % 4) + 1].id,
        walking: true,
        time: animTime,
      });
    }
    ctx.restore();
  } else {
    let shakeX = 0;
    let shakeY = 0;
    if (screenShake > 0.2) {
      shakeX = (Math.random() - 0.5) * screenShake;
      shakeY = (Math.random() - 0.5) * screenShake;
      screenShake *= Math.pow(0.001, dt);
    } else {
      screenShake = 0;
    }

    ctx.save();
    ctx.translate(cx + shakeX, cy + shakeY);
    ctx.scale(scale, scale);

    const r = gameState.radius;

    // 3D Platform Rim Depth
    ctx.fillStyle = '#0b1120';
    ctx.beginPath();
    ctx.arc(0, 26, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 14, r, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
    if (gameState.chaosEvent === 'ice') {
      grad.addColorStop(0, '#0c4a6e');
      grad.addColorStop(0.85, '#075985');
      grad.addColorStop(1, '#38bdf8');
    } else if (gameState.chaosEvent === 'superpush') {
      grad.addColorStop(0, '#451a03');
      grad.addColorStop(0.85, '#7c2d12');
      grad.addColorStop(1, '#f97316');
    } else {
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(0.85, '#0f172a');
      grad.addColorStop(1, gameState.suddenDeath ? '#450a0a' : '#1e1b4b');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Clean Grid clipped to platform
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1.5;
    for (let gx = -450; gx <= 450; gx += 45) {
      ctx.beginPath();
      ctx.moveTo(gx, -450);
      ctx.lineTo(gx, 450);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-450, gx);
      ctx.lineTo(450, gx);
      ctx.stroke();
    }
    ctx.restore();

    // Glowing Laser Border
    ctx.save();
    ctx.strokeStyle = gameState.suddenDeath || gameState.timeLeft <= 52 ? '#ef4444' : '#38bdf8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Pinball Bumpers (fade & shrink smoothly in last 15s Sudden Death)
    const bumperAlpha = gameState.bumperAlpha !== undefined ? gameState.bumperAlpha : 1;
    if (gameState.bumpers && bumperAlpha > 0.01) {
      for (const b of gameState.bumpers) {
        const bScale = (b.hit > 0 ? 1.25 : 1) * (0.3 + 0.7 * bumperAlpha);
        ctx.save();
        ctx.globalAlpha = bumperAlpha;
        ctx.translate(b.x, b.y);
        ctx.scale(bScale, bScale);
        ctx.fillStyle = '#1e1b4b';
        ctx.strokeStyle = b.hit > 0 ? '#fde047' : '#ec4899';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = b.hit > 0 ? '#fde047' : '#f472b6';
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Meteor Warning Targets
    if (gameState.meteors) {
      for (const m of gameState.meteors) {
        const prog = 1 - Math.max(0, m.timer / m.maxTimer);
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(249, 115, 22, 0.32)';
        ctx.beginPath();
        ctx.arc(0, 0, m.radius * prog, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Boost Orbs with 2s fade-out animation
    for (const pu of gameState.powerups) {
      const meta = BOOST_META[pu.type] || { label: 'BOOST', color: '#38bdf8', icon: '⚡' };
      const lifeRatio = pu.maxTtl ? Math.max(0, Math.min(1, pu.ttl / pu.maxTtl)) : 1;
      const pulse = (0.75 + 0.25 * lifeRatio) * (1 + Math.sin(animTime * 8) * 0.08);
      ctx.save();
      ctx.globalAlpha = lifeRatio;
      ctx.translate(pu.x, pu.y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawAppleEmoji(ctx, meta.icon, 0, 0, 18);
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = meta.color;
      ctx.fillText(meta.label, 0, 31);
      ctx.restore();
    }

    // Shockwave Blast Ring Animations
    if (gameState.shockwaves) {
      for (const sw of gameState.shockwaves) {
        const progress = Math.min(1, sw.age / sw.maxAge);
        const blastR = 25 + progress * 175;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - progress);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 10 * (1 - progress) + 2;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, blastR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4 * (1 - progress);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, blastR * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    let leaderId = null;
    let bestScore = -1;
    for (const p of gameState.players) {
      const score = p.wins * 10 + p.kills;
      if (score > bestScore && score > 0) {
        bestScore = score;
        leaderId = p.id;
      }
    }

    const renderList = [...gameState.players]
      .filter((p) => p.alive || p.falling)
      .sort((a, b) => a.y - b.y);

    for (const p of renderList) {
      const speed = Math.hypot(p.vx, p.vy);
      if (p.dashActive && Math.random() < 0.7) {
        particles.push({
          x: p.x,
          y: p.y,
          vx: (Math.random() - 0.5) * 60,
          vy: (Math.random() - 0.5) * 60,
          r: 4 + Math.random() * 4,
          color: p.color,
          life: 0.35,
        });
      }
      if (speed > 380 && Math.random() < 0.45) {
        particles.push({
          x: p.x,
          y: p.y,
          vx: (Math.random() - 0.5) * 180,
          vy: (Math.random() - 0.5) * 180,
          r: 2.5 + Math.random() * 3,
          color: '#fde047',
          life: 0.25,
        });
      }

      drawBean(ctx, p.x, p.y, p.radius, p.color, p.facing, {
        name: p.name,
        hat: p.hat,
        isMe: p.id === myId,
        isLeader: p.id === leaderId,
        dashActive: p.dashActive,
        giant: p.giant,
        turbo: p.turbo,
        shield: p.shield,
        ghost: p.ghost,
        slowed: p.slowed,
        walking: speed > 25,
        fallScale: p.falling ? Math.max(0, 1 - p.fallTime / 1.2) : 1,
        fallSpin: p.falling ? p.fallTime * 9 : 0,
        time: animTime,
      });
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, pt.life / 0.35);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  for (let i = floatingEmojis.length - 1; i >= 0; i--) {
    const fe = floatingEmojis[i];
    fe.y += fe.vy * dt;
    fe.life -= dt;
    if (fe.life <= 0) {
      floatingEmojis.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.min(1, fe.life);
    drawAppleEmoji(ctx, fe.emoji, fe.x, fe.y, 34);
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(fe.name, fe.x, fe.y + 26);
    ctx.restore();
  }

  requestAnimationFrame(render);
}

requestAnimationFrame(render);
