// Emberfall boot and input: canvas scaling, click/key routing into the
// engine, enemy-turn pacing, and the deterministic screenshot scenes the
// entry's shots.json points at (?shot=combat|map|reward|boss&seed=N).

import { Game, makeCard } from './state.js';
import { draw, W, H, PLAYER_POS, foePositions } from './render.js';
import { CARDS, POTIONS } from './data.js';
import { initAudio, setMuted, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
const G = new Game(seed);

const ui = {
  mouse: { x: -100, y: -100 },
  hits: [],
  tooltip: null,
  floaters: [],
  particles: [],
  shakeUntil: 0,
  shakeMag: 0,
  hurtFlash: new Map(),
  lungeUntil: new Map(),
  picking: null,
  muted: false,
  enemyNextAt: 0,
  wonAt: 0,
};
ui.hurtFlash.player = 0;

function resize() {
  // Screenshot scenes render at exactly 1280x720 so the entry's shots are
  // framed full-bleed whatever the capturing window does.
  if (params.get('shot')) {
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    return;
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}

canvas.addEventListener('pointermove', (e) => { ui.mouse = toLogical(e); });
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (G.combat) { G.combat.selected = -1; G.combat.potionArm = -1; }
});
canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  const p = toLogical(e);
  ui.mouse = p;
  handleClick(p.x, p.y);
});

function hitAt(x, y) {
  for (let i = ui.hits.length - 1; i >= 0; i--) {
    const h = ui.hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

function handleClick(x, y) {
  const hit = hitAt(x, y);
  const c = G.combat;
  if (!hit) {
    if (c && G.screen === 'combat') { c.selected = -1; c.potionArm = -1; }
    return;
  }
  switch (hit.id) {
    case 'start': G.newRun(); G.screen = 'map'; sfx.select(); break;
    case 'again': G.newRun(); G.screen = 'map'; sfx.select(); break;
    case 'help': G.helpOpen = true; break;
    case 'closeHelp': G.helpOpen = false; break;
    case 'deck': G.deckOpen = !G.deckOpen; break;
    case 'closeDeck': G.deckOpen = false; ui.picking = null; break;
    case 'mute': ui.muted = !ui.muted; setMuted(ui.muted); break;
    case 'node': {
      const node = G.map.get(hit.data);
      if (node && G.availableNodes().includes(node)) { sfx.select(); G.enterNode(node); }
      break;
    }
    case 'card': {
      if (!c || c.phase !== 'player') break;
      const card = c.hand[hit.data];
      if (!card) break;
      const def = CARDS[card.id];
      if (c.selected === hit.data && def.target !== 'enemy') {
        G.playCard(hit.data);
      } else {
        c.selected = hit.data;
        c.potionArm = -1;
        sfx.select();
      }
      break;
    }
    case 'foe': {
      if (!c || c.phase !== 'player') break;
      const foe = c.foes[hit.data];
      if (c.potionArm >= 0) G.usePotion(c.potionArm, foe);
      else if (c.selected >= 0) G.playCard(c.selected, foe);
      break;
    }
    case 'potion': {
      if (!c || G.screen !== 'combat' || c.phase !== 'player') break;
      const id = G.potions[hit.data];
      if (!id) break;
      if (POTIONS[id].target === 'self') G.usePotion(hit.data);
      else { c.potionArm = c.potionArm === hit.data ? -1 : hit.data; c.selected = -1; sfx.select(); }
      break;
    }
    case 'endTurn': G.endTurn(); ui.enemyNextAt = performance.now() + 650; break;
    case 'rewardCard': G.takeRewardCard(hit.data); break;
    case 'skipCard': G.takeRewardCard(-1); break;
    case 'claimPotion': G.claimPotion(); break;
    case 'continue': G.finishNode(); break;
    case 'shopCard': G.buyShopCard(hit.data); break;
    case 'shopRelic': G.buyShopRelic(hit.data); break;
    case 'shopPotion': G.buyShopPotion(hit.data); break;
    case 'shopRemove': ui.picking = 'remove'; break;
    case 'restHeal': G.restHeal(); break;
    case 'restUpgrade': ui.picking = 'upgrade'; break;
    case 'deckPick': {
      if (ui.picking === 'upgrade') { if (G.restUpgrade(hit.data)) ui.picking = null; }
      else if (ui.picking === 'remove') { if (G.shopRemoveCard(hit.data)) ui.picking = null; }
      break;
    }
    case 'eventChoice': G.chooseEvent(hit.data); break;
    default: break;
  }
  syncStatus();
}

window.addEventListener('keydown', (e) => {
  initAudio();
  const c = G.combat;
  if (e.key === 'Escape') {
    if (G.helpOpen) G.helpOpen = false;
    else if (ui.picking) ui.picking = null;
    else if (G.deckOpen) G.deckOpen = false;
    else if (c) { c.selected = -1; c.potionArm = -1; }
    return;
  }
  if (e.key === 'd' || e.key === 'D') { G.deckOpen = !G.deckOpen; return; }
  if (e.key === 'm' || e.key === 'M') { ui.muted = !ui.muted; setMuted(ui.muted); return; }
  if (G.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
    G.newRun(); G.screen = 'map'; return;
  }
  if (!c || G.screen !== 'combat' || c.phase !== 'player') return;
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    G.endTurn();
    ui.enemyNextAt = performance.now() + 650;
    return;
  }
  const num = Number(e.key);
  if (num >= 1 && num <= 9) {
    const i = num - 1;
    const card = c.hand[i];
    if (!card) return;
    if (c.selected === i && CARDS[card.id].target !== 'enemy') G.playCard(i);
    else { c.selected = i; c.potionArm = -1; sfx.select(); }
  }
});

function syncStatus() {
  status.textContent = G.screen === 'combat' && G.combat
    ? `Act ${G.act}. Health ${G.hp} of ${G.maxHp}. Energy ${G.combat.energy}. `
      + G.combat.foes.filter((f) => f.hp > 0).map((f) => `${f.name} ${f.hp} health`).join('. ')
    : `Emberfall. Act ${G.act}. Health ${G.hp} of ${G.maxHp}. Gold ${G.gold}.`;
}

// Turn engine beats into floaters, particles, flashes and shakes.
function targetPos(G, target) {
  if (target === 'player') return { x: PLAYER_POS.x, y: PLAYER_POS.y - 60 };
  const c = G.combat;
  if (!c) return { x: 900, y: 300 };
  const i = c.foes.indexOf(target);
  const pos = foePositions(c.foes.length)[Math.max(0, i)];
  return { x: pos.x, y: pos.y - 70 };
}

function burst(x, y, color, n = 16, speed = 150) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    ui.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70,
      size: 2 + Math.random() * 3.6, color,
      born: performance.now(), life: 480 + Math.random() * 420,
    });
  }
}

function consumeFx(now) {
  for (const beat of G.fx.splice(0)) {
    if (beat.type === 'floater') {
      const p = targetPos(G, beat.target);
      ui.floaters.push({ x: p.x + (Math.random() - 0.5) * 40, y: p.y, text: beat.text, color: beat.color, born: now, big: false });
    } else if (beat.type === 'hit') {
      const p = targetPos(G, beat.target);
      ui.hurtFlash.set(beat.target, now + 190);
      if (beat.target === 'player') ui.hurtFlash.player = now + 190;
      burst(p.x, p.y + 40, beat.target === 'player' ? '#ff8a7a' : '#ffb86a', beat.big ? 30 : 17, beat.big ? 230 : 160);
      if (beat.big || beat.target === 'player') {
        ui.shakeUntil = now + 240;
        ui.shakeMag = beat.big ? 11 : 7;
      }
    } else if (beat.type === 'lunge') {
      ui.lungeUntil.set(beat.target, now + 340);
    } else if (beat.type === 'cardPlayed') {
      burst(PLAYER_POS.x + 70, PLAYER_POS.y - 30, '#ffd166', 12, 110);
    } else if (beat.type === 'shuffle') {
      ui.floaters.push({ x: 64, y: 640, text: 'reshuffled', color: '#9fb2cc', born: now, big: false });
    }
  }
}

function frame(now) {
  // Pace the enemy phase one foe at a time.
  const c = G.combat;
  if (c && G.screen === 'combat' && c.phase === 'enemy' && now >= ui.enemyNextAt) {
    const more = G.stepEnemy();
    ui.enemyNextAt = now + (more ? 640 : 420);
  }
  if (c && G.screen === 'combat' && c.phase === 'won') {
    if (!ui.wonAt) ui.wonAt = now;
    if (now - ui.wonAt > 1050) { G.screen = 'reward'; ui.wonAt = 0; syncStatus(); }
  } else {
    ui.wonAt = 0;
  }
  consumeFx(now);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07081a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  draw(ctx, G, ui, now);
  requestAnimationFrame(frame);
}

// ---- screenshot scenes: rich, honest mid-run states, frozen for the camera ----
function shotSetup(kind) {
  G.newRun();
  G.banner = null;
  if (kind === 'map') {
    G.act = 2;
    G.buildMap();
    G.hp = 58; G.gold = 214;
    G.relics = ['ember_charm', 'sunshard', 'venom_vial'];
    G.potions = ['fire', 'mending', null];
    G.deck.push(makeCard('firestorm'), makeCard('ember_heart', true), makeCard('venom_fangs'), makeCard('aegis'));
    // Walk a plausible path so done/available states read clearly.
    let node = G.availableNodes()[1] || G.availableNodes()[0];
    for (let step = 0; step < 4 && node; step++) {
      node.done = true;
      G.pos = node.id;
      const nexts = G.availableNodes();
      node = nexts[Math.min(1, nexts.length - 1)];
    }
    G.screen = 'map';
    return;
  }
  if (kind === 'reward') {
    G.act = 1; G.hp = 63; G.gold = 156;
    G.relics = ['ember_charm', 'whetstone'];
    G.potions = ['stone', null, null];
    G.pendingNode = [...G.map.values()].find((n) => n.type === 'elite') || null;
    G.reward = {
      gold: 67, kind: 'elite', relic: 'sunshard', potion: 'fire',
      cards: [makeCard('firestorm'), makeCard('toxic_bloom'), makeCard('flurry')],
      claimed: {}, cardPicked: false,
    };
    G.gainRelic('sunshard');
    G.screen = 'reward';
    return;
  }
  // combat and boss share a dressed-up battlefield.
  const boss = kind === 'boss';
  G.act = boss ? 3 : 2;
  G.hp = boss ? 47 : 58;
  G.maxHp = 87;
  G.gold = boss ? 342 : 214;
  G.relics = boss
    ? ['ember_charm', 'sunshard', 'venom_vial', 'thorn_brooch', 'card_case']
    : ['ember_charm', 'sunshard', 'venom_vial'];
  G.potions = ['fire', 'surge', 'mending'];
  G.deck.push(
    makeCard('firestorm'), makeCard('ember_heart', true), makeCard('venom_fangs'),
    makeCard('aegis'), makeCard('flurry'), makeCard('iron_stance'),
    ...(boss ? [makeCard('dragonfall'), makeCard('phoenix_heart'), makeCard('starfall')] : []),
  );
  G.pendingNode = { id: 'shot', row: 5, col: 3, type: boss ? 'boss' : 'fight', next: [], done: false };
  G.startCombat(boss ? 'boss' : 'fight');
  const c = G.combat;
  if (!boss) {
    c.foes = [G.spawnFoe('slag_brute'), G.spawnFoe('venom_widow')];
    c.foes[0].hp = 41; c.foes[0].poison = 4; c.foes[0].vuln = 2;
    c.foes[1].hp = 33; c.foes[1].block = 6;
    // Fixed intents so the cover shot teaches the telegraphs at a glance.
    c.foes[0].intent = { kind: 'attack', dmg: 12 };
    c.foes[1].intent = { kind: 'mixed', dmg: 6, poison: 3 };
    c.hand = [makeCard('ember_slash', true), makeCard('firestorm'), makeCard('ashen_guard'),
      makeCard('venom_fangs'), makeCard('kindle')];
    c.energy = 3; c.block = 8; c.str = 2; c.turn = 3;
  } else {
    c.foes[0].hp = 168; c.foes[0].poison = 6; c.foes[0].str = 3;
    c.foes[0].intent = { kind: 'attack', dmg: 9, hits: 3 };
    c.hand = [makeCard('dragonfall'), makeCard('aegis'), makeCard('ember_slash', true),
      makeCard('starfall'), makeCard('kindle')];
    c.energy = 4; c.block = 12; c.str = 3; c.powers.plated = 3; c.turn = 6;
  }
  c.drawPile = G.deck.slice(0, 9).map((card) => ({ ...card }));
  c.discard = G.deck.slice(9, 14).map((card) => ({ ...card }));
  G.banner = null;
  G.screen = 'combat';
}

const shot = params.get('shot');
if (shot) shotSetup(shot);
syncStatus();
requestAnimationFrame(frame);
