const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const TICK_RATE = 30;
const DT = 1 / TICK_RATE;
const ROUND_DURATION = 60;
const END_DURATION = 5;
const INITIAL_RADIUS = 420;
const MIN_RADIUS = 140;
const BASE_PLAYER_RADIUS = 20;
const TARGET_BOT_FILL = 6;
const MAX_HUMANS_PER_ROOM = 12;
const POWERUP_INTERVAL = 15;
const METEOR_INTERVAL = 12;
const BUMPER_RADIUS = 24;
const ALLOWED_HATS = ['', 'cowboy', 'killer', 'santa', 'crown', 'viking', 'halo'];

const BOT_NAMES = [
  'ChaosBean', 'SpacePickle', 'TurboPea', 'AstroBean',
  'CosmicPea', 'MegaLentil', 'OrbitSprout', 'HyperJelly',
  'NinjaPea', 'MeteorBean'
];

const COLORS = [
  '#ff4757', '#2e86de', '#2ed573', '#ffa502',
  '#9b59b6', '#ff6b81', '#00d2d3', '#feca57'
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
    return;
  }
  let filePath = path.join(PUBLIC_DIR, urlPath === '/' ? 'index.html' : urlPath);

  if (urlPath.startsWith('/r/')) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (err2, fallback) => {
          if (err2) {
            res.writeHead(404);
            res.end('Not found');
            return;
          }
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(fallback);
        });
      } else {
        res.writeHead(500);
        res.end('Server error');
      }
      return;
    }

    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
});

const wss = new WebSocketServer({ server });
const rooms = new Map();
let nextId = 1;

function createPlayer({ id, name, color, hat = '', isBot = false, ws = null }) {
  return {
    id,
    name: (name || 'SpaceBean').slice(0, 16),
    color: COLORS.includes(color) ? color : COLORS[Math.floor(Math.random() * COLORS.length)],
    hat: ALLOWED_HATS.includes(hat) ? hat : '',
    isBot,
    ws,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: BASE_PLAYER_RADIUS,
    alive: true,
    falling: false,
    fallTime: 0,
    facing: 0,
    input: { dx: 0, dy: 0, dash: false },
    dashCooldown: 0,
    dashActive: 0,
    giantTimer: 0,
    turboTimer: 0,
    shieldTimer: 0,
    ghostTimer: 0,
    slowTimer: 0,
    kills: 0,
    streak: 0,
    wins: 0,
    lastHitBy: null,
    lastHitTime: 0,
    botThinkTimer: 0,
    botTargetAngle: Math.random() * Math.PI * 2,
  };
}

function getOrCreateRoom(roomId) {
  const baseId = (roomId || 'global').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'global';
  let suffix = 1;
  let targetId = baseId;

  while (true) {
    if (rooms.has(targetId)) {
      const existing = rooms.get(targetId);
      const humanCount = Array.from(existing.players.values()).filter((p) => !p.isBot).length;
      if (humanCount < MAX_HUMANS_PER_ROOM) {
        return existing;
      }
      suffix += 1;
      targetId = `${baseId}-${suffix}`;
      continue;
    }

    const room = {
      id: targetId,
      players: new Map(),
      powerups: [],
      shockwaves: [],
      meteors: [],
      bumpers: [],
      meteorTimer: METEOR_INTERVAL,
      state: 'playing',
      timeLeft: ROUND_DURATION,
      endTimer: 0,
      radius: INITIAL_RADIUS,
      powerupTimer: POWERUP_INTERVAL,
      chaosEvent: null,
      chaosTimer: 0,
      nextChaosIn: 14,
      winnerName: null,
      winnerColor: null,
      events: [],
      nextPowerupId: 1,
    };
    rooms.set(targetId, room);
    syncBots(room);
    spawnAllPlayers(room);
    return room;
  }
}

function syncBots(room) {
  const humans = Array.from(room.players.values()).filter((p) => !p.isBot);
  const bots = Array.from(room.players.values()).filter((p) => p.isBot);
  const desiredBots = Math.max(0, TARGET_BOT_FILL - humans.length);

  if (bots.length < desiredBots) {
    const needed = desiredBots - bots.length;
    for (let i = 0; i < needed; i++) {
      const id = `bot_${nextId++}`;
      const name = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const bot = createPlayer({ id, name, color, isBot: true });
      placePlayerRandomly(bot, room.radius * 0.65);
      if (room.state !== 'playing') bot.alive = false;
      room.players.set(id, bot);
    }
  } else if (bots.length > desiredBots) {
    const toRemove = bots.length - desiredBots;
    for (let i = 0; i < toRemove; i++) {
      room.players.delete(bots[i].id);
    }
  }
}

function placePlayerRandomly(p, maxDist) {
  const angle = Math.random() * Math.PI * 2;
  const dist = (0.2 + Math.random() * 0.7) * Math.max(40, maxDist);
  p.x = Math.cos(angle) * dist;
  p.y = Math.sin(angle) * dist;
  p.vx = 0;
  p.vy = 0;
  p.facing = angle + Math.PI;
}

function spawnAllPlayers(room) {
  room.radius = INITIAL_RADIUS;
  room.powerups = [];
  room.shockwaves = [];
  room.meteors = [];
  room.meteorTimer = METEOR_INTERVAL;
  room.bumpers = [{ x: 0, y: 0, r: BUMPER_RADIUS + 4, hit: 0 }];
  room.powerupTimer = POWERUP_INTERVAL;
  room.chaosEvent = null;
  room.chaosTimer = 0;
  room.nextChaosIn = 14;
  room.winnerName = null;
  room.winnerColor = null;

  const list = Array.from(room.players.values());
  const count = Math.max(1, list.length);
  list.forEach((p, idx) => {
    const angle = (idx / count) * Math.PI * 2;
    const dist = Math.min(room.radius * 0.6, 220);
    p.x = Math.cos(angle) * dist;
    p.y = Math.sin(angle) * dist;
    p.vx = 0;
    p.vy = 0;
    p.facing = angle + Math.PI;
    p.alive = true;
    p.falling = false;
    p.fallTime = 0;
    p.radius = BASE_PLAYER_RADIUS;
    p.dashCooldown = 0;
    p.dashActive = 0;
    p.giantTimer = 0;
    p.turboTimer = 0;
    p.shieldTimer = 0;
    p.ghostTimer = 0;
    p.slowTimer = 0;
    p.kills = 0;
    p.streak = 0;
    p.lastHitBy = null;
    p.lastHitTime = 0;
  });
}

function pushEvent(room, text, color = '#ffffff') {
  room.events.push({ text, color, ts: Date.now() });
  if (room.events.length > 5) room.events.shift();
}

function updateBotAI(bot, room) {
  bot.botThinkTimer -= DT;
  const distCenter = Math.hypot(bot.x, bot.y);
  const safeLimit = room.radius * 0.72;

  // Urgent: stay on platform!
  if (distCenter > safeLimit) {
    const toCenter = Math.atan2(-bot.y, -bot.x);
    bot.input.dx = Math.cos(toCenter);
    bot.input.dy = Math.sin(toCenter);
    bot.input.dash = distCenter > room.radius * 0.85 && bot.dashCooldown <= 0;
    return;
  }

  // Look for nearby target to bump
  let nearest = null;
  let nearestDist = 170;
  for (const other of room.players.values()) {
    if (other.id === bot.id || !other.alive) continue;
    const d = Math.hypot(other.x - bot.x, other.y - bot.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = other;
    }
  }

  if (nearest) {
    const angle = Math.atan2(nearest.y - bot.y, nearest.x - bot.x);
    bot.input.dx = Math.cos(angle);
    bot.input.dy = Math.sin(angle);
    bot.input.dash = nearestDist < 85 && bot.dashCooldown <= 0 && Math.random() < 0.25;
  } else if (bot.botThinkTimer <= 0) {
    bot.botThinkTimer = 0.5 + Math.random() * 1.1;
    // Slight bias toward center
    const wander = Math.random() * Math.PI * 2;
    const toCenter = Math.atan2(-bot.y, -bot.x);
    bot.botTargetAngle = distCenter > room.radius * 0.45 ? toCenter + (Math.random() - 0.5) * 1.1 : wander;
    bot.input.dx = Math.cos(bot.botTargetAngle);
    bot.input.dy = Math.sin(bot.botTargetAngle);
    bot.input.dash = false;
  }
}

function triggerShockwave(source, room) {
  const BLAST_RADIUS = 195;
  room.shockwaves.push({ x: source.x, y: source.y, age: 0, maxAge: 0.45 });
  for (const other of room.players.values()) {
    if (other.id === source.id || !other.alive || other.shieldTimer > 0) continue;
    const dx = other.x - source.x;
    const dy = other.y - source.y;
    const dist = Math.hypot(dx, dy);
    if (dist < BLAST_RADIUS && dist > 0.01) {
      const strength = (1 - dist / BLAST_RADIUS) * 780 + 280;
      other.vx += (dx / dist) * strength;
      other.vy += (dy / dist) * strength;
      other.lastHitBy = source.id;
      other.lastHitTime = Date.now();
    }
  }
  pushEvent(room, `💥 ${source.name} unleashed a SHOCKWAVE!`, source.color);
}

function triggerFrostNova(source, room) {
  const FROST_RADIUS = 200;
  for (const other of room.players.values()) {
    if (other.id === source.id || !other.alive || other.shieldTimer > 0) continue;
    const dist = Math.hypot(other.x - source.x, other.y - source.y);
    if (dist < FROST_RADIUS) {
      other.slowTimer = 2.0;
    }
  }
  pushEvent(room, `❄️ ${source.name} froze nearby rivals!`, '#38bdf8');
}

function stepRoom(room) {
  if (room.state === 'playing') {
    room.timeLeft = Math.max(0, room.timeLeft - DT);
    const elapsed = ROUND_DURATION - room.timeLeft;

    // Shrink arena smoothly after 8 seconds
    if (elapsed > 8) {
      const progress = Math.min(1, (elapsed - 8) / (ROUND_DURATION - 8));
      room.radius = INITIAL_RADIUS - (INITIAL_RADIUS - MIN_RADIUS) * progress;
    }

    // Arena-wide chaos events (Ice Floor / Super Push / Low Gravity)
    if (room.chaosTimer > 0) {
      room.chaosTimer -= DT;
      if (room.chaosTimer <= 0) room.chaosEvent = null;
    } else {
      room.nextChaosIn -= DT;
      if (room.nextChaosIn <= 0 && room.timeLeft > 10) {
        const modes = [
          { id: 'ice', label: '❄️ ICE FLOOR! Everything is slippery!' },
          { id: 'superpush', label: '💥 SUPER PUSH! 2x Knockback!' },
          { id: 'lowgrav', label: '🚀 HYPER SPEED! Fast movement!' },
        ];
        const picked = modes[Math.floor(Math.random() * modes.length)];
        room.chaosEvent = picked.id;
        room.chaosTimer = 9;
        room.nextChaosIn = 18;
        pushEvent(room, picked.label, '#38bdf8');
      }
    }

    // Powerup spawning every 15 seconds (2s lifetime if uncollected)
    room.powerupTimer -= DT;
    if (room.powerupTimer <= 0 && room.powerups.length < 3) {
      room.powerupTimer = POWERUP_INTERVAL;
      const types = ['giant', 'shockwave', 'turbo', 'shield', 'frost', 'ghost'];
      const type = types[Math.floor(Math.random() * types.length)];
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * Math.max(30, room.radius * 0.65);
      room.powerups.push({
        id: room.nextPowerupId++,
        type,
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        ttl: 2.0,
        maxTtl: 2.0,
      });
    }

    for (let i = room.powerups.length - 1; i >= 0; i--) {
      room.powerups[i].ttl -= DT;
      if (room.powerups[i].ttl <= 0) {
        room.powerups.splice(i, 1);
      }
    }

    for (let i = room.shockwaves.length - 1; i >= 0; i--) {
      room.shockwaves[i].age += DT;
      if (room.shockwaves[i].age >= room.shockwaves[i].maxAge) {
        room.shockwaves.splice(i, 1);
      }
    }

    // Decay center bumper hit pulse
    for (const b of room.bumpers) {
      if (b.hit > 0) b.hit = Math.max(0, b.hit - DT);
    }

    // Meteor Warning & Impact every 12 seconds
    room.meteorTimer -= DT;
    if (room.meteorTimer <= 0 && room.timeLeft > 2) {
      room.meteorTimer = METEOR_INTERVAL;
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * Math.max(25, room.radius * 0.65);
      room.meteors.push({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        timer: 1.5,
        maxTimer: 1.5,
        radius: 85,
      });
    }

    for (let i = room.meteors.length - 1; i >= 0; i--) {
      const m = room.meteors[i];
      m.timer -= DT;
      if (m.timer <= 0) {
        room.shockwaves.push({ x: m.x, y: m.y, age: 0, maxAge: 0.45 });
        for (const p of room.players.values()) {
          if (!p.alive || p.shieldTimer > 0) continue;
          const dx = p.x - m.x;
          const dy = p.y - m.y;
          const dist = Math.hypot(dx, dy);
          if (dist < m.radius) {
            const nx = dist > 0.01 ? dx / dist : Math.cos(Math.random() * Math.PI * 2);
            const ny = dist > 0.01 ? dy / dist : Math.sin(Math.random() * Math.PI * 2);
            const force = (1 - dist / m.radius) * 650 + 260;
            p.vx += nx * force;
            p.vy += ny * force;
          }
        }
        pushEvent(room, `☄️ Meteor struck the arena!`, '#f97316');
        room.meteors.splice(i, 1);
      }
    }

    const aliveList = [];

    for (const p of room.players.values()) {
      if (p.falling) {
        p.fallTime += DT;
        p.x += p.vx * DT * 0.4;
        p.y += p.vy * DT * 0.4;
        if (p.fallTime > 1.2) p.falling = false;
        continue;
      }
      if (!p.alive) continue;

      aliveList.push(p);

      if (p.isBot) updateBotAI(p, room);

      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - DT);
      if (p.dashActive > 0) p.dashActive = Math.max(0, p.dashActive - DT);
      if (p.giantTimer > 0) {
        p.giantTimer = Math.max(0, p.giantTimer - DT);
        p.radius = p.giantTimer > 0 ? BASE_PLAYER_RADIUS * 1.45 : BASE_PLAYER_RADIUS;
      }
      if (p.turboTimer > 0) p.turboTimer = Math.max(0, p.turboTimer - DT);
      if (p.shieldTimer > 0) p.shieldTimer = Math.max(0, p.shieldTimer - DT);
      if (p.ghostTimer > 0) p.ghostTimer = Math.max(0, p.ghostTimer - DT);
      if (p.slowTimer > 0) p.slowTimer = Math.max(0, p.slowTimer - DT);

      const moveLen = Math.hypot(p.input.dx, p.input.dy);
      const nx = moveLen > 0 ? p.input.dx / moveLen : 0;
      const ny = moveLen > 0 ? p.input.dy / moveLen : 0;

      if (moveLen > 0.05) {
        p.facing = Math.atan2(ny, nx);
      }

      const accelBase = room.chaosEvent === 'lowgrav' ? 1600 : 1180;
      let accel = accelBase;
      if (p.turboTimer > 0) accel *= 3.0;
      else if (p.ghostTimer > 0) accel *= 1.3;
      if (p.slowTimer > 0) accel *= 0.45;
      p.vx += nx * accel * DT;
      p.vy += ny * accel * DT;

      // Dash! (Sudden Death halves cooldown in last 15s)
      const suddenDeath = room.timeLeft <= 15;
      if (p.input.dash && p.dashCooldown <= 0) {
        const dashAngle = moveLen > 0.05 ? Math.atan2(ny, nx) : p.facing;
        const dashSpeed = p.turboTimer > 0 ? 640 : 520;
        p.vx += Math.cos(dashAngle) * dashSpeed;
        p.vy += Math.sin(dashAngle) * dashSpeed;
        p.dashActive = 0.28;
        let cd = p.turboTimer > 0 ? 0.65 : 1.25;
        if (suddenDeath) cd *= 0.5;
        p.dashCooldown = cd;
        p.input.dash = false;
      }

      // Friction
      const frictionBase = room.chaosEvent === 'ice' ? 0.25 : 0.018;
      const friction = Math.pow(frictionBase, DT);
      p.vx *= friction;
      p.vy *= friction;

      p.x += p.vx * DT;
      p.y += p.vy * DT;

      // Bumper collisions (disabled in last 15s Sudden Death)
      if (room.timeLeft > 15) {
        for (const b of room.bumpers) {
          const dx = p.x - b.x;
          const dy = p.y - b.y;
          const dist = Math.hypot(dx, dy);
          const minDist = p.radius + b.r;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            p.x = b.x + nx * minDist;
            p.y = b.y + ny * minDist;
            p.vx = nx * 560;
            p.vy = ny * 560;
            b.hit = 0.25;
          }
        }
      }

      // Check powerup pickup
      for (let i = room.powerups.length - 1; i >= 0; i--) {
        const pu = room.powerups[i];
        if (Math.hypot(p.x - pu.x, p.y - pu.y) < p.radius + 16) {
          room.powerups.splice(i, 1);
          if (pu.type === 'giant') {
            p.giantTimer = 2.5;
            p.radius = BASE_PLAYER_RADIUS * 1.45;
            pushEvent(room, `🛡️ ${p.name} became TITAN!`, p.color);
          } else if (pu.type === 'turbo') {
            p.turboTimer = 3.0;
            pushEvent(room, `⚡ ${p.name} grabbed TURBO!`, p.color);
          } else if (pu.type === 'shield') {
            p.shieldTimer = 2.0;
            pushEvent(room, `🔰 ${p.name} activated SHIELD!`, '#2ed573');
          } else if (pu.type === 'ghost') {
            p.ghostTimer = 2.0;
            pushEvent(room, `👻 ${p.name} went GHOST!`, '#a55eea');
          } else if (pu.type === 'frost') {
            triggerFrostNova(p, room);
          } else if (pu.type === 'shockwave') {
            triggerShockwave(p, room);
          }
        }
      }
    }

    // Player-to-player collisions & knockback
    for (let i = 0; i < aliveList.length; i++) {
      for (let j = i + 1; j < aliveList.length; j++) {
        const a = aliveList[i];
        const b = aliveList[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.radius + b.radius;

        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;

          a.x -= nx * overlap * 0.5;
          a.y -= ny * overlap * 0.5;
          b.x += nx * overlap * 0.5;
          b.y += ny * overlap * 0.5;

          const aMass = a.giantTimer > 0 ? 1.8 : 1;
          const bMass = b.giantTimer > 0 ? 1.8 : 1;
          const pushMult = room.chaosEvent === 'superpush' ? 1.75 : 1;
          const aTurbo = a.turboTimer > 0 ? 2.0 : 1;
          const bTurbo = b.turboTimer > 0 ? 2.0 : 1;

          let aPush = (a.dashActive > 0 ? 520 : 190) * (aMass / bMass) * pushMult * aTurbo;
          let bPush = (b.dashActive > 0 ? 520 : 190) * (bMass / aMass) * pushMult * bTurbo;

          if (b.shieldTimer > 0) {
            aPush *= 0.2;
            bPush *= 1.5;
          }
          if (a.shieldTimer > 0) {
            bPush *= 0.2;
            aPush *= 1.5;
          }

          b.vx += nx * aPush;
          b.vy += ny * aPush;
          a.vx -= nx * bPush;
          a.vy -= ny * bPush;

          const now = Date.now();
          if (a.dashActive > 0 || b.dashActive <= 0) {
            b.lastHitBy = a.id;
            b.lastHitTime = now;
          }
          if (b.dashActive > 0 || a.dashActive <= 0) {
            a.lastHitBy = b.id;
            a.lastHitTime = now;
          }
        }
      }
    }

    // Check arena boundary elimination
    const now = Date.now();
    for (const p of aliveList) {
      if (Math.hypot(p.x, p.y) > room.radius + 8) {
        p.alive = false;
        p.falling = true;
        p.fallTime = 0;

        if (p.lastHitBy && now - p.lastHitTime < 4000) {
          const killer = room.players.get(p.lastHitBy);
          if (killer && killer.id !== p.id) {
            killer.kills += 1;
            killer.streak += 1;
            const streakTag = killer.streak >= 5 ? ' 🔥 GODLIKE!' : killer.streak === 3 ? ' 🔥 UNSTOPPABLE!' : killer.streak === 2 ? ' ⚡ DOUBLE KO!' : '';
            pushEvent(room, `🚀 ${killer.name} KO'd ${p.name}!${streakTag}`, killer.color);
          } else {
            pushEvent(room, `💀 ${p.name} fell into the void`, p.color);
          }
        } else {
          pushEvent(room, `💀 ${p.name} fell into the void`, p.color);
        }
      }
    }

    const remaining = Array.from(room.players.values()).filter((p) => p.alive);
    if (room.timeLeft <= 0 || (remaining.length <= 1 && room.players.size >= 2)) {
      room.state = 'ended';
      room.endTimer = END_DURATION;
      if (remaining.length === 1) {
        remaining[0].wins += 1;
        room.winnerName = remaining[0].name;
        room.winnerColor = remaining[0].color;
        pushEvent(room, `🏆 ${remaining[0].name} won the round!`, remaining[0].color);
      } else if (remaining.length > 1) {
        remaining.sort((a, b) => b.kills - a.kills);
        remaining[0].wins += 1;
        room.winnerName = remaining[0].name;
        room.winnerColor = remaining[0].color;
        pushEvent(room, `🏆 Time's up! Leader: ${remaining[0].name}`, remaining[0].color);
      } else {
        room.winnerName = 'No One';
        room.winnerColor = '#ffffff';
      }
    }
  } else if (room.state === 'ended') {
    room.endTimer -= DT;
    for (const p of room.players.values()) {
      if (p.falling) {
        p.fallTime += DT;
        if (p.fallTime > 1.2) p.falling = false;
      }
    }
    if (room.endTimer <= 0) {
      room.state = 'playing';
      room.timeLeft = ROUND_DURATION;
      syncBots(room);
      spawnAllPlayers(room);
    }
  }
}

function broadcastRoom(room) {
  const humans = Array.from(room.players.values()).filter((p) => !p.isBot && p.ws && p.ws.readyState === 1);
  if (humans.length === 0) return;

  const payload = JSON.stringify({
    type: 'state',
    roomId: room.id,
    state: room.state,
    timeLeft: Math.ceil(room.timeLeft),
    endTimer: Math.ceil(room.endTimer),
    radius: Math.round(room.radius),
    initialRadius: INITIAL_RADIUS,
    chaosEvent: room.chaosEvent,
    suddenDeath: room.state === 'playing' && room.timeLeft <= 15,
    winnerName: room.winnerName,
    winnerColor: room.winnerColor,
    powerups: room.powerups,
    shockwaves: room.shockwaves,
    meteors: room.meteors,
    bumpers: room.bumpers,
    bumperAlpha: room.timeLeft > 15 ? 1 : Math.max(0, 1 - (15 - room.timeLeft) / 1.5),
    events: room.events,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      hat: p.hat,
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      vx: Math.round(p.vx),
      vy: Math.round(p.vy),
      radius: p.radius,
      alive: p.alive,
      falling: p.falling,
      fallTime: p.fallTime,
      facing: Math.round(p.facing * 100) / 100,
      dashActive: p.dashActive > 0,
      dashCooldown: Math.round(p.dashCooldown * 10) / 10,
      giant: p.giantTimer > 0,
      turbo: p.turboTimer > 0,
      shield: p.shieldTimer > 0,
      ghost: p.ghostTimer > 0,
      slowed: p.slowTimer > 0,
      kills: p.kills,
      streak: p.streak,
      wins: p.wins,
      isBot: p.isBot,
    })),
  });

  for (const h of humans) {
    h.ws.send(payload);
  }
}

wss.on('connection', (ws) => {
  let player = null;
  let currentRoom = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.type === 'join') {
      currentRoom = getOrCreateRoom(msg.roomId);
      const id = `p_${nextId++}`;
      player = createPlayer({
        id,
        name: msg.name || 'SpaceBean',
        color: msg.color,
        hat: msg.hat || '',
        isBot: false,
        ws,
      });

      // Join mid-round as spectator if round is already under 45s, otherwise spawn right in!
      if (currentRoom.state === 'playing' && currentRoom.timeLeft > 45) {
        placePlayerRandomly(player, currentRoom.radius * 0.5);
        player.alive = true;
      } else {
        player.alive = false;
      }

      currentRoom.players.set(id, player);
      syncBots(currentRoom);
      pushEvent(currentRoom, `✨ ${player.name} joined the arena!`, player.color);

      ws.send(JSON.stringify({ type: 'joined', id, roomId: currentRoom.id }));
    } else if (msg.type === 'input' && player && currentRoom) {
      player.input.dx = Math.max(-1, Math.min(1, Number(msg.dx) || 0));
      player.input.dy = Math.max(-1, Math.min(1, Number(msg.dy) || 0));
      if (msg.dash) player.input.dash = true;
    } else if (msg.type === 'emoji' && player && currentRoom) {
      const allowed = ['😂', '💀', '🔥', '👏', '🚀'];
      if (!allowed.includes(msg.emoji)) return;
      const out = JSON.stringify({
        type: 'emoji',
        emoji: msg.emoji,
        name: player.name,
      });
      for (const p of currentRoom.players.values()) {
        if (!p.isBot && p.ws && p.ws.readyState === 1) {
          p.ws.send(out);
        }
      }
    }
  });

  ws.on('close', () => {
    if (player && currentRoom) {
      currentRoom.players.delete(player.id);
      const humansLeft = Array.from(currentRoom.players.values()).filter((p) => !p.isBot).length;
      if (humansLeft === 0) {
        rooms.delete(currentRoom.id);
      } else {
        syncBots(currentRoom);
      }
    }
  });
});

setInterval(() => {
  for (const room of rooms.values()) {
    stepRoom(room);
    broadcastRoom(room);
  }
}, 1000 / TICK_RATE);

server.listen(PORT, () => {
  console.log(`Chaos Arena running at http://localhost:${PORT}`);
});
