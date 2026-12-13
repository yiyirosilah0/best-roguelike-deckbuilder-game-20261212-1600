// Emberfall renderer: everything is drawn on one 1280x720 canvas — the
// spire backdrop, procedural card art, creatures built from layered shapes,
// and every screen. Each frame it also records hit regions in ui.hits so
// main.js can route clicks without duplicating layout math.

import { CARDS, RELICS, POTIONS, ACT_NAMES, cardText, cardCost } from './data.js';

export const W = 1280;
export const H = 720;

const RARITY_COLORS = { starter: '#8d99ae', common: '#c8cfd8', uncommon: '#4cc9f0', rare: '#ffd166' };
const TYPE_COLORS = { attack: '#e4572e', skill: '#2e86ab', power: '#9b5de5' };

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, { size = 16, color = '#f2ead9', align = 'left', weight = 600, font = 'Georgia, serif', shadow = true } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(str, x + 1.5, y + 1.5); }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxWidth, lineHeight, opts = {}) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  ctx.font = `${opts.weight || 600} ${opts.size || 14}px ${opts.font || 'Georgia, serif'}`;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, opts));
  return lines.length;
}

// Deterministic pseudo-random from an integer, for backdrop silhouettes that
// must not shimmer between frames.
function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const embers = Array.from({ length: 90 }, (_, i) => ({
  x: hash(i * 3 + 1) * W, y: hash(i * 3 + 2) * H,
  s: 0.8 + hash(i * 3 + 3) * 2.4, v: 12 + hash(i * 7) * 30, drift: hash(i * 11) * Math.PI * 2,
}));

export function drawBackground(ctx, G, now) {
  const actHue = [24, 12, 350][G.act - 1] || 24;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0b0e24');
  sky.addColorStop(0.45, '#1b1638');
  sky.addColorStop(0.78, `hsl(${actHue}, 55%, 22%)`);
  sky.addColorStop(1, `hsl(${actHue}, 70%, 16%)`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // A low ember moon.
  const moon = ctx.createRadialGradient(1050, 120, 8, 1050, 120, 130);
  moon.addColorStop(0, 'rgba(255,196,110,0.9)');
  moon.addColorStop(0.25, 'rgba(255,140,60,0.35)');
  moon.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(880, 0, 340, 300);
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath(); ctx.arc(1050, 120, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(214,120,50,0.35)';
  ctx.beginPath(); ctx.arc(1038, 108, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1064, 134, 6, 0, Math.PI * 2); ctx.fill();
  // Two silhouette ridges of broken towers, nearer one darker.
  for (const [base, amp, color, seed] of [[520, 190, 'rgba(24,18,48,0.85)', 5], [600, 150, 'rgba(13,10,28,0.95)', 9]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, H);
    let x = 0;
    let i = 0;
    while (x < W) {
      const wdt = 60 + hash(seed + i) * 130;
      const top = base - hash(seed + i * 2) * amp;
      ctx.lineTo(x, top);
      ctx.lineTo(x + wdt * 0.5, top - 26 - hash(seed + i * 3) * 60); // spire tip
      ctx.lineTo(x + wdt, top);
      x += wdt; i++;
    }
    ctx.lineTo(W, H);
    ctx.closePath(); ctx.fill();
    // Lit windows in the nearer ridge.
    if (seed === 9) {
      ctx.fillStyle = 'rgba(255,176,84,0.75)';
      for (let k = 0; k < 46; k++) {
        const wx = hash(k * 13 + 2) * W;
        const wy = 470 + hash(k * 17 + 4) * 190;
        if (hash(k * 19) > 0.45) ctx.fillRect(wx, wy, 3.5, 5);
      }
    }
  }
  // Ground haze and drifting embers.
  const haze = ctx.createLinearGradient(0, 520, 0, H);
  haze.addColorStop(0, 'rgba(255,120,50,0)');
  haze.addColorStop(1, 'rgba(255,110,40,0.13)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 520, W, H - 520);
  for (const e of embers) {
    const y = H - ((e.y + now / 1000 * e.v) % (H + 20));
    const x = e.x + Math.sin(now / 1600 + e.drift) * 16;
    ctx.fillStyle = `rgba(255,${150 + Math.floor(e.s * 30)},70,${0.35 + e.s * 0.2})`;
    ctx.beginPath(); ctx.arc(x, y, e.s, 0, Math.PI * 2); ctx.fill();
  }
  // Vignette.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

// Little procedural icons: card art windows, relics, potions, map nodes and
// status pips all share this glyph set, tinted by hue.
export function drawGlyph(ctx, glyph, x, y, size, hue, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 40, size / 40);
  ctx.globalAlpha = alpha;
  const main = `hsl(${hue}, 78%, 62%)`;
  const light = `hsl(${hue}, 90%, 80%)`;
  const dark = `hsl(${hue}, 60%, 34%)`;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const blade = (x1, y1, x2, y2, wdt = 5) => {
    ctx.strokeStyle = light; ctx.lineWidth = wdt;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x1, y1 + 3); ctx.lineTo(x2, y2 + 3); ctx.stroke();
  };
  switch (glyph) {
    case 'slash': case 'cut': case 'jab': case 'pommel':
      blade(-14, 14, 13, -13, 6);
      ctx.strokeStyle = main; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(2, 14); ctx.stroke();
      break;
    case 'shield': case 'aegis': case 'brace': case 'plate': case 'stance':
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.moveTo(0, -17); ctx.lineTo(14, -11); ctx.lineTo(14, 2);
      ctx.quadraticCurveTo(14, 13, 0, 18); ctx.quadraticCurveTo(-14, 13, -14, 2);
      ctx.lineTo(-14, -11); ctx.closePath(); ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(0, -2, 5.5, 0, Math.PI * 2); ctx.fill();
      break;
    case 'flame': case 'flare': case 'inferno': case 'storm': case 'phoenix':
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(13, -4, 10, 8);
      ctx.quadraticCurveTo(8, 17, 0, 17);
      ctx.quadraticCurveTo(-8, 17, -10, 8);
      ctx.quadraticCurveTo(-13, -4, 0, -18);
      ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(6, 2, 4, 9);
      ctx.quadraticCurveTo(2, 14, 0, 14);
      ctx.quadraticCurveTo(-4, 12, -4, 6);
      ctx.quadraticCurveTo(-4, 0, 0, -6);
      ctx.fill();
      break;
    case 'venom': case 'cloud': case 'bloom': case 'fangs':
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(12, 2, 9, 10);
      ctx.quadraticCurveTo(6, 17, 0, 17);
      ctx.quadraticCurveTo(-6, 17, -9, 10);
      ctx.quadraticCurveTo(-12, 2, 0, -16);
      ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(-3, 6, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'heart': case 'blood':
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.bezierCurveTo(-18, 2, -13, -14, -5, -14);
      ctx.bezierCurveTo(-1, -14, 0, -9, 0, -7);
      ctx.bezierCurveTo(0, -9, 1, -14, 5, -14);
      ctx.bezierCurveTo(13, -14, 18, 2, 0, 15);
      ctx.fill();
      break;
    case 'eye': case 'trance': case 'veil':
      ctx.strokeStyle = main; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-17, 0); ctx.quadraticCurveTo(0, -15, 17, 0); ctx.quadraticCurveTo(0, 15, -17, 0);
      ctx.stroke();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, Math.PI * 2); ctx.fill();
      break;
    case 'star': case 'sparks': case 'flurry':
      ctx.fillStyle = main;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? 6 : 17;
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      break;
    case 'coin':
      ctx.fillStyle = main;
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'stone': case 'maul': case 'break': case 'shatter': case 'colossus':
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.moveTo(-13, 12); ctx.lineTo(-15, -4); ctx.lineTo(-6, -15); ctx.lineTo(9, -13);
      ctx.lineTo(15, 0); ctx.lineTo(11, 13); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-6, -15); ctx.lineTo(-1, 0); ctx.lineTo(11, 13); ctx.stroke();
      break;
    case 'wave': case 'wind': case 'breath':
      ctx.strokeStyle = main; ctx.lineWidth = 5;
      for (const dy of [-9, 0, 9]) {
        ctx.beginPath();
        ctx.moveTo(-16, dy);
        ctx.quadraticCurveTo(-6, dy - 8, 3, dy);
        ctx.quadraticCurveTo(10, dy + 6, 16, dy - 2);
        ctx.stroke();
      }
      break;
    case 'wire': case 'sap':
      ctx.strokeStyle = main; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-16, 12); ctx.quadraticCurveTo(0, -16, 16, 12); ctx.stroke();
      ctx.fillStyle = light;
      for (const [px, py] of [[-11, 2], [0, -6], [11, 2]]) {
        ctx.beginPath(); ctx.moveTo(px, py - 7); ctx.lineTo(px - 4, py + 4); ctx.lineTo(px + 4, py + 4); ctx.closePath(); ctx.fill();
      }
      break;
    case 'axe': case 'sickle': case 'dragon':
      ctx.strokeStyle = dark; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-8, 16); ctx.lineTo(6, -12); ctx.stroke();
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.moveTo(6, -16); ctx.quadraticCurveTo(19, -8, 15, 6); ctx.quadraticCurveTo(9, -2, 3, -4);
      ctx.closePath(); ctx.fill();
      break;
    case 'banner':
      ctx.strokeStyle = dark; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-10, -17); ctx.lineTo(-10, 17); ctx.stroke();
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.moveTo(-10, -16); ctx.lineTo(15, -11); ctx.lineTo(8, -2); ctx.lineTo(15, 5); ctx.lineTo(-10, 8);
      ctx.closePath(); ctx.fill();
      break;
    case 'hourglass':
      ctx.strokeStyle = main; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-11, -16); ctx.lineTo(11, -16); ctx.lineTo(-11, 16); ctx.lineTo(11, 16); ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(6, 12); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill();
      break;
    default:
      ctx.fillStyle = main;
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(-4, -4, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function button(ctx, ui, id, x, y, w, h, label, { color = '#e4572e', size = 18, disabled = false, data = null } = {}) {
  const hover = !disabled && ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
  ctx.save();
  if (hover) { ctx.shadowColor = color; ctx.shadowBlur = 18; }
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, disabled ? '#3a3f52' : color);
  grad.addColorStop(1, disabled ? '#262a3a' : shade(color, -28));
  ctx.fillStyle = grad;
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(255,255,255,0.12)' : 'rgba(255,220,170,0.65)';
  ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.restore();
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size, align: 'center', color: disabled ? '#8d99ae' : '#fff6e8', weight: 700 });
  if (!disabled) ui.hits.push({ id, x, y, w, h, data });
  return hover;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

// Persistent top bar: health, gold, act, relics, potions, deck and toggles.
export function drawTopBar(ctx, G, ui) {
  ctx.fillStyle = 'rgba(10,10,24,0.72)';
  ctx.fillRect(0, 0, W, 52);
  ctx.fillStyle = 'rgba(255,170,90,0.35)';
  ctx.fillRect(0, 52, W, 1.5);
  drawGlyph(ctx, 'heart', 34, 26, 30, 350);
  // HP bar
  const hpW = 190;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, 56, 15, hpW, 22, 6); ctx.fill();
  const frac = Math.max(0, G.hp / G.maxHp);
  const hpGrad = ctx.createLinearGradient(56, 0, 56 + hpW, 0);
  hpGrad.addColorStop(0, frac > 0.3 ? '#d64550' : '#ff2e4d');
  hpGrad.addColorStop(1, '#ff8a5c');
  ctx.fillStyle = hpGrad;
  if (frac > 0) { rr(ctx, 56, 15, Math.max(14, hpW * frac), 22, 6); ctx.fill(); }
  text(ctx, `${G.hp} / ${G.maxHp}`, 56 + hpW / 2, 27, { size: 15, align: 'center', weight: 700 });
  drawGlyph(ctx, 'coin', 282, 26, 28, 45);
  text(ctx, `${G.gold}`, 302, 27, { size: 18, weight: 700, color: '#ffd166' });
  text(ctx, `Act ${G.act} — ${ACT_NAMES[G.act]}`, 392, 27, { size: 16, color: '#cfd6e4' });
  // Relics row
  G.relics.forEach((id, i) => {
    const x = 664 + i * 40;
    if (x > 970) return;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.arc(x, 26, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x, 26, 17, 0, Math.PI * 2); ctx.stroke();
    drawGlyph(ctx, RELICS[id].glyph, x, 26, 24, RELICS[id].hue);
    if (ui.mouse.x > x - 18 && ui.mouse.x < x + 18 && ui.mouse.y < 52) {
      ui.tooltip = { title: RELICS[id].name, body: RELICS[id].desc, x, y: 60 };
    }
  });
  // Potions
  G.potions.forEach((id, i) => {
    const x = 1010 + i * 42;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    rr(ctx, x - 18, 8, 36, 36, 9); ctx.fill();
    ctx.strokeStyle = G.combat && G.combat.potionArm === i ? '#ffd166' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = G.combat && G.combat.potionArm === i ? 2.6 : 1.4;
    rr(ctx, x - 18, 8, 36, 36, 9); ctx.stroke();
    if (id) {
      drawGlyph(ctx, POTIONS[id].glyph, x, 27, 26, POTIONS[id].hue);
      ui.hits.push({ id: 'potion', x: x - 18, y: 8, w: 36, h: 36, data: i });
      if (ui.mouse.x > x - 18 && ui.mouse.x < x + 18 && ui.mouse.y < 52) {
        ui.tooltip = { title: POTIONS[id].name, body: POTIONS[id].desc + ' Click to use.', x, y: 60 };
      }
    }
  });
  // Deck + help + mute buttons
  button(ctx, ui, 'deck', 1188, 8, 40, 36, `${G.deck.length}`, { color: '#2e4a6b', size: 16 });
  text(ctx, 'deck', 1208, 62, { size: 11, align: 'center', color: '#9fb2cc', shadow: false });
  button(ctx, ui, 'help', 1140, 8, 40, 36, '?', { color: '#2e4a6b', size: 18 });
}

// ---- cards ----
export const CARD_W = 150;
export const CARD_H = 212;

export function drawCard(ctx, card, x, y, { scale = 1, angle = 0, dim = false, glow = false, price = null } = {}) {
  const def = CARDS[card.id];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  const w = CARD_W, h = CARD_H;
  if (glow) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 26; }
  // Body
  const body = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, '#2b2340');
  body.addColorStop(0.5, '#1d1832');
  body.addColorStop(1, '#141126');
  ctx.fillStyle = body;
  rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = RARITY_COLORS[def.rarity];
  ctx.lineWidth = def.rarity === 'rare' ? 3 : 2;
  rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  rr(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 9); ctx.stroke();
  // Art window: ember sky, spire silhouette, big glyph.
  ctx.save();
  rr(ctx, -w / 2 + 10, -h / 2 + 34, w - 20, 74, 7);
  ctx.clip();
  const art = ctx.createLinearGradient(0, -h / 2 + 34, 0, -h / 2 + 108);
  art.addColorStop(0, `hsl(${def.hue}, 45%, 20%)`);
  art.addColorStop(1, `hsl(${def.hue}, 75%, 34%)`);
  ctx.fillStyle = art;
  ctx.fillRect(-w / 2 + 10, -h / 2 + 34, w - 20, 74);
  ctx.fillStyle = 'rgba(10,8,24,0.8)';
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 10, -h / 2 + 108);
  ctx.lineTo(-34, -h / 2 + 74); ctx.lineTo(-18, -h / 2 + 92);
  ctx.lineTo(6, -h / 2 + 66); ctx.lineTo(30, -h / 2 + 90);
  ctx.lineTo(w / 2 - 10, -h / 2 + 80); ctx.lineTo(w / 2 - 10, -h / 2 + 108);
  ctx.closePath(); ctx.fill();
  const glowGrad = ctx.createRadialGradient(0, -h / 2 + 70, 4, 0, -h / 2 + 70, 52);
  glowGrad.addColorStop(0, `hsla(${def.hue}, 95%, 70%, 0.55)`);
  glowGrad.addColorStop(1, 'hsla(0,0%,0%,0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(-w / 2 + 10, -h / 2 + 34, w - 20, 74);
  drawGlyph(ctx, def.glyph, 0, -h / 2 + 70, 62, def.hue);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, -w / 2 + 10, -h / 2 + 34, w - 20, 74, 7); ctx.stroke();
  // Name banner
  text(ctx, def.name + (card.up ? '+' : ''), 6, -h / 2 + 18, {
    size: def.name.length > 14 ? 13.5 : 15.5, align: 'center', weight: 700,
    color: card.up ? '#8be26a' : '#f6ecd8',
  });
  // Cost gem
  const cost = cardCost(card);
  const gem = ctx.createRadialGradient(-w / 2 + 13, -h / 2 + 13, 2, -w / 2 + 16, -h / 2 + 16, 19);
  gem.addColorStop(0, '#ffe3a3');
  gem.addColorStop(0.55, '#f59e42');
  gem.addColorStop(1, '#b34a12');
  ctx.fillStyle = gem;
  ctx.beginPath(); ctx.arc(-w / 2 + 16, -h / 2 + 16, 16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(-w / 2 + 16, -h / 2 + 16, 16, 0, Math.PI * 2); ctx.stroke();
  text(ctx, `${cost}`, -w / 2 + 16, -h / 2 + 17, { size: 19, align: 'center', weight: 800, color: '#2a1404', shadow: false });
  // Type ribbon
  ctx.fillStyle = TYPE_COLORS[def.type];
  rr(ctx, -34, -h / 2 + 104, 68, 17, 8); ctx.fill();
  text(ctx, def.type.toUpperCase(), 0, -h / 2 + 113, { size: 10.5, align: 'center', weight: 800, color: '#fff6e8', shadow: false });
  // Rules text
  wrapText(ctx, cardText(card), 0, -h / 2 + 140, w - 24, 16.5, {
    size: 13.5, align: 'center', color: '#e8dfc9', weight: 600,
  });
  if (price !== null) {
    drawGlyph(ctx, 'coin', -16, h / 2 + 16, 24, 45);
    text(ctx, `${price}`, 0, h / 2 + 17, { size: 17, weight: 800, color: '#ffd166' });
  }
  if (dim) {
    ctx.fillStyle = 'rgba(8,8,18,0.55)';
    rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.fill();
  }
  ctx.restore();
}

// ---- creatures ----
// Player and foes are layered silhouettes with glowing eyes; each art kind
// gets its own silhouette so the roster reads at a glance.
function eyes(ctx, x, y, gap, size, color = '#ffd166') {
  ctx.fillStyle = color;
  ctx.shadowColor = color; ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.arc(x - gap, y, size, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + gap, y, size, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
}

export function drawPlayer(ctx, x, y, scale, now, hurtFlash = 0) {
  ctx.save();
  ctx.translate(x, y + Math.sin(now / 620) * 3);
  ctx.scale(scale, scale);
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 96, 62, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak
  const cloak = ctx.createLinearGradient(0, -70, 0, 96);
  cloak.addColorStop(0, hurtFlash > 0 ? '#8a3b46' : '#37406e');
  cloak.addColorStop(1, '#171c38');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.quadraticCurveTo(38, -70, 42, -20);
  ctx.quadraticCurveTo(52, 40, 58, 94);
  ctx.quadraticCurveTo(28, 82, 0, 92);
  ctx.quadraticCurveTo(-30, 82, -56, 94);
  ctx.quadraticCurveTo(-48, 34, -40, -22);
  ctx.quadraticCurveTo(-36, -70, 0, -78);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,170,90,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-40, -22); ctx.quadraticCurveTo(-48, 34, -56, 94);
  ctx.stroke();
  // Hood and face shadow
  ctx.fillStyle = '#232a4e';
  ctx.beginPath(); ctx.arc(0, -58, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0d0f22';
  ctx.beginPath(); ctx.ellipse(2, -54, 18, 20, 0, 0, Math.PI * 2); ctx.fill();
  eyes(ctx, 3, -58, 7, 2.8, '#ffb86a');
  // Scarf
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(-24, -36); ctx.quadraticCurveTo(0, -26, 26, -36);
  ctx.quadraticCurveTo(20, -22, 0, -18); ctx.quadraticCurveTo(-20, -22, -24, -36);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -26); ctx.quadraticCurveTo(34, -6, 30, 26); ctx.lineTo(18, 28);
  ctx.quadraticCurveTo(18, 2, 8, -20); ctx.closePath(); ctx.fill();
  // Lantern arm (left) with real glow
  ctx.strokeStyle = '#232a4e'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-30, -18); ctx.quadraticCurveTo(-58, 2, -62, 26); ctx.stroke();
  const flicker = 0.85 + Math.sin(now / 90) * 0.08 + Math.sin(now / 37) * 0.05;
  const lampGlow = ctx.createRadialGradient(-62, 48, 4, -62, 48, 92 * flicker);
  lampGlow.addColorStop(0, 'rgba(255,190,90,0.5)');
  lampGlow.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(-160, -50, 200, 200);
  ctx.strokeStyle = '#0d0f22'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-62, 26); ctx.lineTo(-62, 34); ctx.stroke();
  ctx.fillStyle = '#2c2c3e';
  rr(ctx, -74, 34, 24, 30, 4); ctx.fill();
  ctx.fillStyle = '#ffcf87';
  rr(ctx, -69, 39, 14, 20, 3); ctx.fill();
  drawGlyph(ctx, 'flame', -62, 49, 17, 32);
  // Sword arm (right)
  ctx.strokeStyle = '#232a4e'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(32, -16); ctx.quadraticCurveTo(56, -2, 64, -26); ctx.stroke();
  ctx.strokeStyle = '#dfe7f5'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(64, -26); ctx.lineTo(96, -74); ctx.stroke();
  ctx.strokeStyle = '#ffb86a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(56, -34); ctx.lineTo(72, -18); ctx.stroke();
  ctx.restore();
}
export function drawFoe(ctx, foe, x, y, scale, now, hurtFlash = 0) {
  const hue = foe.hue;
  const bob = Math.sin(now / 540 + foe.maxHp) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(0, 92 - bob, 58, 12, 0, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createLinearGradient(0, -80, 0, 92);
  body.addColorStop(0, hurtFlash > 0 ? '#a33b46' : `hsl(${hue}, 42%, 34%)`);
  body.addColorStop(1, hurtFlash > 0 ? '#5e1f28' : `hsl(${hue}, 55%, 16%)`);
  const accent = `hsl(${hue}, 85%, 62%)`;
  const dark = `hsl(${hue}, 50%, 12%)`;
  ctx.fillStyle = body;
  ctx.strokeStyle = dark;
  const blob = (wTop, wBot, top, bot) => {
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.quadraticCurveTo(wTop, top + 8, wTop * 0.9, (top + bot) / 2);
    ctx.quadraticCurveTo(wBot, bot - 14, wBot * 0.72, bot);
    ctx.quadraticCurveTo(0, bot - 12, -wBot * 0.72, bot);
    ctx.quadraticCurveTo(-wBot, bot - 14, -wTop * 0.9, (top + bot) / 2);
    ctx.quadraticCurveTo(-wTop, top + 8, 0, top);
    ctx.fill();
  };
  const horns = (spread, len, lift = -62) => {
    ctx.fillStyle = dark;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * spread * 0.55, lift + 12);
      ctx.quadraticCurveTo(s * spread, lift - len * 0.4, s * (spread + 8), lift - len);
      ctx.quadraticCurveTo(s * spread * 0.8, lift - len * 0.25, s * spread * 0.95, lift + 16);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = body;
  };
  const wings = (span, lift, flap) => {
    ctx.fillStyle = `hsla(${hue}, 60%, 26%, 0.92)`;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 14, lift);
      ctx.quadraticCurveTo(s * span * 0.7, lift - 46 - flap, s * span, lift - 18 - flap);
      ctx.quadraticCurveTo(s * span * 0.72, lift + 6, s * span * 0.8, lift + 26);
      ctx.quadraticCurveTo(s * span * 0.45, lift + 12, s * 16, lift + 30);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = body;
  };
  const flap = Math.sin(now / 160 + foe.maxHp) * 9;
  switch (foe.art) {
    case 'imp': case 'ogre': case 'brute': {
      horns(40, 42);
      // Arms with clawed hands, raised either side of the belly.
      ctx.strokeStyle = body; ctx.lineWidth = 17; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-36, -6); ctx.quadraticCurveTo(-62, 14, -58, 48); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(36, -6); ctx.quadraticCurveTo(62, 14, 58, 48); ctx.stroke();
      ctx.strokeStyle = '#fff2d8'; ctx.lineWidth = 3.4;
      for (const s of [-1, 1]) for (const dx of [-7, 0, 7]) {
        ctx.beginPath(); ctx.moveTo(s * 58 + dx, 52); ctx.lineTo(s * 58 + dx * 1.5, 66); ctx.stroke();
      }
      blob(40, 52, -66, 90);
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.ellipse(0, 34, 24, 34, 0, 0, Math.PI * 2); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
      eyes(ctx, 0, -38, 13, 4.2);
      ctx.strokeStyle = '#fff2d8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-12, -16); ctx.lineTo(-7, -4); ctx.lineTo(-2, -16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, -16); ctx.lineTo(7, -4); ctx.lineTo(2, -16); ctx.stroke();
      break;
    }
    case 'hound': {
      // Four-legged ember beast, head low and forward.
      ctx.fillRect(-44, 34, 13, 56); ctx.fillRect(28, 34, 13, 56);
      ctx.fillRect(-30, 40, 11, 50); ctx.fillRect(12, 40, 11, 50);
      ctx.beginPath(); ctx.ellipse(0, 16, 58, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-58, -8, 26, 21, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(-44, -26); ctx.lineTo(-34, -52); ctx.lineTo(-26, -24); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-64, -24); ctx.lineTo(-62, -50); ctx.lineTo(-48, -26); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(54, 2); ctx.quadraticCurveTo(84, -22, 76, -48); ctx.stroke();
      drawGlyph(ctx, 'flame', 76, -56, 26, hue);
      eyes(ctx, -64, -12, 8, 3.6, '#ff9d5c');
      ctx.strokeStyle = '#fff2d8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-80, 2); ctx.lineTo(-74, 13); ctx.lineTo(-68, 2); ctx.stroke();
      break;
    }
    case 'sprite': case 'moth': case 'roc': {
      wings(foe.art === 'roc' ? 96 : 78, -34, flap);
      blob(26, 34, -58, 62);
      if (foe.art === 'roc') {
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.moveTo(-12, -34); ctx.lineTo(0, -16); ctx.lineTo(12, -34); ctx.lineTo(0, -42); ctx.closePath(); ctx.fill();
      }
      eyes(ctx, 0, -34, 10, 4);
      drawGlyph(ctx, 'flame', 0, 6, 30, hue);
      break;
    }
    case 'golem': case 'colossus': case 'titan': {
      ctx.fillRect(-58, -34, 26, 84); ctx.fillRect(32, -34, 26, 84); // arms
      ctx.fillRect(-34, 44, 24, 48); ctx.fillRect(10, 44, 24, 48);   // legs
      rr(ctx, -46, -58, 92, 108, 14); ctx.fill();
      ctx.fillStyle = dark;
      rr(ctx, -26, -86, 52, 40, 9); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.moveTo(-30, -30); ctx.lineTo(-8, 4); ctx.lineTo(-22, 34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(28, -44); ctx.lineTo(12, -6); ctx.lineTo(30, 26); ctx.stroke();
      ctx.globalAlpha = 1;
      drawGlyph(ctx, 'flame', 0, 6, 38, hue);
      eyes(ctx, 0, -68, 11, 3.8, '#ffb86a');
      break;
    }
    case 'widow': {
      ctx.strokeStyle = dark; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const lift = -18 + i * 20;
        ctx.beginPath();
        ctx.moveTo(s * 26, 6 + i * 8);
        ctx.quadraticCurveTo(s * 74, lift - 26, s * 88, 66 + i * 6);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(0, 22, 44, 40, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -26, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.ellipse(0, 26, 15, 20, 0, 0, Math.PI * 2); ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
      eyes(ctx, 0, -30, 9, 3.8, '#b6ff7a');
      eyes(ctx, 0, -18, 15, 2.6, '#b6ff7a');
      break;
    }
    case 'wraith': case 'cultist': case 'void': {
      blob(38, 56, -74, 88);
      ctx.fillStyle = 'rgba(8,6,20,0.9)';
      ctx.beginPath(); ctx.ellipse(0, -46, 21, 25, 0, 0, Math.PI * 2); ctx.fill();
      eyes(ctx, 0, -50, 8, 3.4, foe.art === 'void' ? '#e0aaff' : '#9be7ff');
      ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.moveTo(-30, 60); ctx.quadraticCurveTo(0, 78, 30, 60); ctx.stroke();
      ctx.globalAlpha = 1;
      if (foe.art === 'cultist') {
        ctx.strokeStyle = dark; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(46, 88); ctx.lineTo(52, -52); ctx.stroke();
        drawGlyph(ctx, 'flame', 53, -66, 34, hue);
      }
      if (foe.art === 'void') {
        ctx.strokeStyle = accent; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, -6, 52, 15, -0.35, 0, Math.PI * 2); ctx.stroke();
        drawGlyph(ctx, 'eye', 0, 22, 40, hue);
      }
      break;
    }
    case 'wyrm': {
      ctx.strokeStyle = body; ctx.lineWidth = 34; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-56, 84);
      ctx.quadraticCurveTo(-70, 20, -24, 26);
      ctx.quadraticCurveTo(24, 32, 22, -22);
      ctx.quadraticCurveTo(20, -58, 44, -66);
      ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 5; ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.moveTo(-56, 74); ctx.quadraticCurveTo(-62, 24, -24, 18); ctx.stroke();
      ctx.globalAlpha = 1;
      horns(22, 26, -78);
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(48, -62, 27, 21, 0.3, 0, Math.PI * 2); ctx.fill();
      eyes(ctx, 52, -68, 9, 3.8, '#ff9d5c');
      ctx.strokeStyle = '#fff2d8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(64, -50); ctx.lineTo(58, -38); ctx.lineTo(52, -50); ctx.stroke();
      wings(70, -6, flap);
      break;
    }
    default: { // knight, warden, mother, pyrelord: armored crowned figures
      if (foe.art === 'pyrelord' || foe.art === 'mother') wings(92, -30, flap * 0.6);
      blob(42, 56, -64, 92);
      // Pauldrons
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(-42, -34, 20, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(42, -34, 20, 0, Math.PI * 2); ctx.fill();
      // Helm
      ctx.fillStyle = `hsl(${hue}, 30%, 30%)`;
      ctx.beginPath(); ctx.arc(0, -56, 27, Math.PI, 0); ctx.lineTo(27, -34); ctx.lineTo(-27, -34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(8,6,20,0.92)';
      rr(ctx, -19, -52, 38, 15, 6); ctx.fill();
      eyes(ctx, 0, -45, 9, 3.4, foe.art === 'pyrelord' ? '#ff5c39' : '#ffd166');
      if (foe.art === 'pyrelord' || foe.art === 'warden') {
        if (foe.art === 'pyrelord') horns(38, 46, -72);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(-26, -76); ctx.lineTo(-21, -108); ctx.lineTo(-8, -86); ctx.lineTo(0, -116);
        ctx.lineTo(8, -86); ctx.lineTo(21, -108); ctx.lineTo(26, -76); ctx.closePath(); ctx.fill();
        drawGlyph(ctx, 'flame', 0, -92, 22, foe.hue);
      }
      if (foe.art === 'mother') horns(36, 40, -70);
      // Chest core and weapon
      drawGlyph(ctx, 'flame', 0, 2, 44, hue);
      ctx.strokeStyle = '#dfe7f5'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(58, 30); ctx.lineTo(88, -44); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(50, 14); ctx.lineTo(68, 30); ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

// ---- combat layout + screen ----
export const PLAYER_POS = { x: 218, y: 366 };
export function foePositions(count) {
  if (count <= 1) return [{ x: 918, y: 360 }];
  if (count === 2) return [{ x: 792, y: 366 }, { x: 1058, y: 360 }];
  return [{ x: 688, y: 370 }, { x: 918, y: 356 }, { x: 1140, y: 370 }];
}

function statusPips(ctx, x, y, statuses) {
  let cx = x;
  for (const [glyph, hue, value, label] of statuses) {
    if (!value) continue;
    ctx.fillStyle = 'rgba(10,10,24,0.78)';
    rr(ctx, cx, y, 52, 24, 7); ctx.fill();
    ctx.strokeStyle = `hsla(${hue}, 80%, 65%, 0.7)`; ctx.lineWidth = 1.3;
    rr(ctx, cx, y, 52, 24, 7); ctx.stroke();
    drawGlyph(ctx, glyph, cx + 13, y + 12, 19, hue);
    text(ctx, `${value}`, cx + 34, y + 13, { size: 14, align: 'center', weight: 800 });
    cx += 57;
    void label;
  }
  return cx - x;
}

function hpBar(ctx, x, y, w, hp, maxHp, block) {
  ctx.fillStyle = 'rgba(8,8,20,0.8)';
  rr(ctx, x - w / 2, y, w, 19, 6); ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  const grad = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  grad.addColorStop(0, '#c92a3d'); grad.addColorStop(1, '#ff7a4d');
  ctx.fillStyle = grad;
  if (frac > 0) { rr(ctx, x - w / 2 + 2, y + 2, Math.max(10, (w - 4) * frac), 15, 5); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1.2;
  rr(ctx, x - w / 2, y, w, 19, 6); ctx.stroke();
  text(ctx, `${Math.max(0, hp)} / ${maxHp}`, x, y + 10, { size: 13, align: 'center', weight: 800 });
  if (block > 0) {
    ctx.fillStyle = '#2e5f8a';
    ctx.beginPath(); ctx.arc(x - w / 2 - 4, y + 9, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9ecbff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x - w / 2 - 4, y + 9, 17, 0, Math.PI * 2); ctx.stroke();
    drawGlyph(ctx, 'shield', x - w / 2 - 4, y + 9, 22, 210);
    text(ctx, `${block}`, x - w / 2 - 4, y + 10, { size: 13, align: 'center', weight: 800, color: '#eaf4ff' });
  }
}

function intentBubble(ctx, G, foe, x, y, now) {
  const move = foe.intent;
  if (!move) return;
  const c = G.combat;
  const bob = Math.sin(now / 480 + foe.maxHp) * 3;
  const parts = [];
  if (move.dmg) {
    let dmg = move.dmg + foe.str;
    if (foe.weak > 0) dmg = Math.floor(dmg * 0.75);
    const boosted = c.vuln > 0;
    if (boosted) dmg = Math.floor(dmg * 1.5);
    parts.push({ glyph: 'slash', hue: 8, label: move.hits > 1 ? `${dmg}x${move.hits}` : `${dmg}`, hot: boosted });
  }
  if (move.block) parts.push({ glyph: 'shield', hue: 210, label: `${move.block}` });
  if (move.str) parts.push({ glyph: 'heart', hue: 24, label: `+${move.str}` });
  if (move.weak) parts.push({ glyph: 'sap', hue: 265, label: `${move.weak}` });
  if (move.vuln) parts.push({ glyph: 'eye', hue: 350, label: `${move.vuln}` });
  if (move.poison) parts.push({ glyph: 'venom', hue: 120, label: `${move.poison}` });
  const w = parts.length * 52 + 14;
  const bx = x - w / 2, by = y + bob;
  ctx.fillStyle = 'rgba(12,10,28,0.88)';
  rr(ctx, bx, by, w, 38, 12); ctx.fill();
  ctx.strokeStyle = parts.some((p) => p.hot) ? '#ff5c39' : 'rgba(255,190,110,0.65)';
  ctx.lineWidth = 1.8;
  rr(ctx, bx, by, w, 38, 12); ctx.stroke();
  ctx.fillStyle = 'rgba(12,10,28,0.88)';
  ctx.beginPath(); ctx.moveTo(x - 8, by + 38); ctx.lineTo(x + 8, by + 38); ctx.lineTo(x, by + 48); ctx.closePath(); ctx.fill();
  parts.forEach((p, i) => {
    const px = bx + 14 + i * 52;
    drawGlyph(ctx, p.glyph, px + 11, by + 19, 26, p.hue);
    text(ctx, p.label, px + 36, by + 20, { size: 16, align: 'center', weight: 800, color: p.hot ? '#ff8a6a' : '#f6ecd8' });
  });
}

export function drawCombat(ctx, G, ui, now) {
  const c = G.combat;
  if (!c) return;
  // Battlefield floor
  ctx.fillStyle = 'rgba(16,12,34,0.55)';
  ctx.beginPath(); ctx.ellipse(640, 462, 600, 44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,150,80,0.22)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(640, 462, 600, 44, 0, 0, Math.PI * 2); ctx.stroke();

  const shakeX = ui.shakeUntil > now ? (Math.random() - 0.5) * ui.shakeMag : 0;
  const shakeY = ui.shakeUntil > now ? (Math.random() - 0.5) * ui.shakeMag * 0.6 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Player
  const pFlash = ui.hurtFlash.player > now ? 1 : 0;
  drawPlayer(ctx, PLAYER_POS.x, PLAYER_POS.y, 1.06, now, pFlash);
  text(ctx, 'Ember Warden', PLAYER_POS.x, PLAYER_POS.y + 114, { size: 16, align: 'center', weight: 700, color: '#ffe9c9' });
  hpBar(ctx, PLAYER_POS.x, PLAYER_POS.y + 126, 168, G.hp, G.maxHp, c.block);
  statusPips(ctx, PLAYER_POS.x - 78, PLAYER_POS.y + 150, [
    ['heart', 24, c.str], ['venom', 120, c.poison], ['eye', 350, c.vuln], ['sap', 265, c.weak],
    ['plate', 205, c.powers.plated], ['wire', 100, c.powers.thorns], ['phoenix', 40, c.powers.regen], ['bloom', 100, c.powers.toxic],
  ]);

  // Foes
  const positions = foePositions(c.foes.length);
  const targeting = (c.selected >= 0 && CARDS[c.hand[c.selected]?.id]?.target === 'enemy')
    || (c.potionArm >= 0 && POTIONS[G.potions[c.potionArm]]?.target === 'enemy');
  c.foes.forEach((foe, i) => {
    const pos = positions[i];
    if (foe.hp <= 0) {
      ctx.globalAlpha = 0.25;
      drawFoe(ctx, foe, pos.x, pos.y + 26, 0.9, now);
      ctx.globalAlpha = 1;
      text(ctx, 'slain', pos.x, pos.y + 96, { size: 15, align: 'center', color: '#8d99ae', weight: 700 });
      return;
    }
    const scale = (foe.boss ? 1.34 : foe.elite ? 1.18 : 1.0) * (c.foes.length === 3 ? 0.9 : 1);
    const lunge = ui.lungeUntil.get(foe) > now ? -46 : 0;
    const flash = ui.hurtFlash.get(foe) > now ? 1 : 0;
    if (targeting) {
      const pulse = 1 + Math.sin(now / 180) * 0.05;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.beginPath(); ctx.ellipse(pos.x, pos.y + 8, 92 * pulse, 118 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    drawFoe(ctx, foe, pos.x + lunge, pos.y, scale, now, flash);
    intentBubble(ctx, G, foe, pos.x, pos.y - 150 * scale - 6, now);
    text(ctx, foe.name, pos.x, pos.y + 114, { size: 16, align: 'center', weight: 700, color: foe.boss ? '#ffd166' : '#ffe9c9' });
    hpBar(ctx, pos.x, pos.y + 126, 168, foe.hp, foe.maxHp, foe.block);
    statusPips(ctx, pos.x - 84, pos.y + 150, [
      ['heart', 24, foe.str], ['venom', 120, foe.poison], ['eye', 350, foe.vuln], ['sap', 265, foe.weak],
    ]);
    ui.hits.push({ id: 'foe', x: pos.x - 95, y: pos.y - 150, w: 190, h: 270, data: i });
  });
  ctx.restore();

  // Energy orb
  const ex = 92, ey = 584;
  const orb = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 46);
  orb.addColorStop(0, '#ffe9b0'); orb.addColorStop(0.5, '#f59e42'); orb.addColorStop(1, '#9c3d10');
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(ex, ey, 42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(ex, ey, 42, 0, Math.PI * 2); ctx.stroke();
  drawGlyph(ctx, 'flame', ex, ey - 8, 40, 30, 0.9);
  text(ctx, `${c.energy}/${c.maxEnergy}`, ex, ey + 22, { size: 19, align: 'center', weight: 800, color: '#fff6e8' });
  text(ctx, 'ENERGY', ex, ey - 56, { size: 12, align: 'center', weight: 800, color: '#ffcf9e' });

  // Piles
  pileIcon(ctx, 48, 676, c.drawPile.length, 'DRAW');
  pileIcon(ctx, 1232, 676, c.discard.length, 'DISCARD');
  if (c.exhausted.length) text(ctx, `exhausted ${c.exhausted.length}`, 1232, 628, { size: 12, align: 'center', color: '#9fb2cc' });

  // Turn state + End Turn
  if (!targeting) {
    text(ctx, c.phase === 'player' ? `Turn ${c.turn} — your move` : c.phase === 'enemy' ? 'Enemy turn…' : 'Victory!',
      640, 82, { size: 17, align: 'center', weight: 800, color: '#cfd6e4' });
  }
  if (c.phase === 'player') {
    button(ctx, ui, 'endTurn', 1096, 548, 156, 54, 'End Turn', { color: '#b34a12', size: 20 });
    text(ctx, 'Enter', 1174, 618, { size: 12, align: 'center', color: '#9fb2cc', shadow: false });
  }
  if (targeting) {
    text(ctx, 'Choose a target', 640, 82, { size: 21, align: 'center', weight: 800, color: '#ffd166' });
  }

  // Hand fan
  const hand = c.hand;
  const n = hand.length;
  if (n > 0) {
    const spacing = Math.min(136, 920 / n);
    const startX = 656 - (spacing * (n - 1)) / 2;
    hand.forEach((card, i) => {
      const isSel = i === c.selected;
      const cx = startX + i * spacing;
      const angle = (i - (n - 1) / 2) * 0.045;
      const lift = Math.abs(i - (n - 1) / 2) * 5;
      let cy = 600 + lift;
      let scale = 0.96;
      const hover = ui.mouse.x > cx - 62 && ui.mouse.x < cx + 62 && ui.mouse.y > cy - 108 && ui.mouse.y < 720;
      if (isSel) { cy = 532; scale = 1.14; }
      else if (hover && c.phase === 'player') { cy -= 34; scale = 1.06; }
      const playable = cardCost(card) <= c.energy && c.phase === 'player';
      drawCard(ctx, card, cx, cy, { scale, angle: isSel ? 0 : angle, dim: !playable, glow: isSel || (hover && playable) });
      ui.hits.push({ id: 'card', x: cx - 66, y: cy - 106, w: 132, h: 212, data: i });
    });
  }
}

function pileIcon(ctx, x, y, count, label) {
  ctx.fillStyle = '#241d42';
  rr(ctx, x - 26, y - 38, 52, 72, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,110,0.55)'; ctx.lineWidth = 1.6;
  rr(ctx, x - 26, y - 38, 52, 72, 7); ctx.stroke();
  drawGlyph(ctx, 'flame', x, y - 8, 34, 30);
  text(ctx, `${count}`, x, y + 20, { size: 16, align: 'center', weight: 800 });
  text(ctx, label, x, y + 30, { size: 10, align: 'center', weight: 800, color: '#9fb2cc', shadow: false });
}

// ---- map ----
const NODE_STYLE = {
  fight: { glyph: 'slash', hue: 16, label: 'Fight' },
  elite: { glyph: 'axe', hue: 350, label: 'Elite' },
  rest: { glyph: 'flame', hue: 42, label: 'Rest' },
  shop: { glyph: 'coin', hue: 45, label: 'Shop' },
  event: { glyph: 'eye', hue: 275, label: 'Mystery' },
  treasure: { glyph: 'star', hue: 48, label: 'Treasure' },
  boss: { glyph: 'dragon', hue: 6, label: 'Boss' },
};

export function nodePos(node) {
  const x = 150 + node.col * 163 + node.jx * 60;
  const y = node.type === 'boss' ? 150 : 634 - node.row * 60 + node.jy * 20;
  return { x, y };
}

export function drawMap(ctx, G, ui, now) {
  text(ctx, `Act ${G.act} — ${ACT_NAMES[G.act]}`, 640, 82, { size: 30, align: 'center', weight: 800, color: '#ffe9c9' });
  text(ctx, G.pos === null ? 'Choose your first room. The boss waits at the crown.'
    : 'Choose the next room. Paths only climb.', 48, 112, { size: 15, color: '#cfd6e4' });
  const available = new Set(G.availableNodes().map((n) => n.id));
  // Paths
  for (const node of G.map.values()) {
    const from = nodePos(node);
    for (const nextId of node.next) {
      const to = nodePos(G.map.get(nextId));
      const lit = node.done && G.map.get(nextId).done;
      const open = (G.pos === node.id && available.has(nextId));
      ctx.strokeStyle = open ? 'rgba(255,209,102,0.9)' : lit ? 'rgba(255,150,80,0.65)' : 'rgba(160,170,200,0.28)';
      ctx.lineWidth = open ? 3.4 : 2.2;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = open ? -now / 40 : 0;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 - 14, to.x, to.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // Entrance marker
  if (G.pos === null) {
    text(ctx, '▲ you enter here', 640, 692, { size: 15, align: 'center', weight: 700, color: '#ffd166' });
  }
  for (const node of G.map.values()) {
    const { x, y } = nodePos(node);
    const style = NODE_STYLE[node.type];
    const isAvail = available.has(node.id);
    const isHere = G.pos === node.id;
    const r = node.type === 'boss' ? 34 : 25;
    if (isAvail) {
      const pulse = 1 + Math.sin(now / 220) * 0.12;
      ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, (r + 8) * pulse, 0, Math.PI * 2); ctx.stroke();
    }
    const grad = ctx.createRadialGradient(x - 8, y - 10, 4, x, y, r + 4);
    grad.addColorStop(0, node.done ? '#4a4368' : `hsl(${style.hue}, 45%, 30%)`);
    grad.addColorStop(1, node.done ? '#262040' : `hsl(${style.hue}, 60%, 16%)`);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isHere ? '#ffd166' : isAvail ? '#ffe9b0' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = isHere || isAvail ? 3 : 1.6;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    drawGlyph(ctx, style.glyph, x, y, r * 1.25, style.hue, node.done ? 0.45 : 1);
    if (node.done) text(ctx, '✓', x + r - 4, y - r + 6, { size: 17, align: 'center', weight: 800, color: '#8be26a' });
    if (isHere) {
      drawGlyph(ctx, 'flame', x, y - r - 20 + Math.sin(now / 300) * 3, 30, 32);
      text(ctx, 'you are here', x, y + r + 16, { size: 12.5, align: 'center', weight: 700, color: '#ffd166' });
    }
    if (isAvail) {
      text(ctx, style.label, x, y + r + 16, { size: 14, align: 'center', weight: 800, color: '#ffe9c9' });
      ui.hits.push({ id: 'node', x: x - r - 8, y: y - r - 8, w: (r + 8) * 2, h: (r + 8) * 2, data: node.id });
    }
  }
  // Legend
  let lx = 330;
  for (const [type, style] of Object.entries(NODE_STYLE)) {
    drawGlyph(ctx, style.glyph, lx, 700, 22, style.hue);
    text(ctx, style.label, lx + 15, 701, { size: 13, color: '#cfd6e4' });
    lx += 108;
  }
}

// ---- title ----
export function drawTitle(ctx, G, ui, now) {
  // The spire itself, center stage.
  ctx.fillStyle = 'rgba(18,14,40,0.92)';
  ctx.beginPath();
  ctx.moveTo(470, 720); ctx.lineTo(596, 210); ctx.lineTo(640, 128); ctx.lineTo(684, 210); ctx.lineTo(810, 720);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,150,80,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(596, 210); ctx.lineTo(640, 128); ctx.lineTo(684, 210); ctx.stroke();
  ctx.fillStyle = 'rgba(255,176,84,0.85)';
  for (let k = 0; k < 26; k++) {
    const wy = 250 + hash(k * 7 + 1) * 420;
    const spread = 26 + (wy - 210) * 0.24;
    const wx = 640 + (hash(k * 11 + 3) - 0.5) * 2 * spread;
    if (hash(k * 13) > 0.4) ctx.fillRect(wx, wy, 4, 6);
  }
  drawGlyph(ctx, 'flame', 640, 104 + Math.sin(now / 500) * 4, 64, 30);
  drawPlayer(ctx, 392, 470, 1.25, now);
  const title = 'EMBERFALL';
  ctx.save();
  ctx.shadowColor = 'rgba(255,120,40,0.75)'; ctx.shadowBlur = 34;
  text(ctx, title, 640, 196, { size: 92, align: 'center', weight: 800, color: '#ffe3b3', shadow: false });
  ctx.restore();
  text(ctx, 'Climb of the Ashen Spire', 640, 252, { size: 30, align: 'center', weight: 700, color: '#ffb86a' });
  wrapText(ctx, 'A roguelike deckbuilder. Fight room by room up a burning spire: read enemy intents, '
    + 'spend your energy, draft cards, gather relics — and face the Pyrelord at the crown.',
    640, 302, 620, 24, { size: 17, align: 'center', color: '#e8dfc9' });
  button(ctx, ui, 'start', 520, 392, 240, 60, 'Begin the Climb', { size: 22 });
  button(ctx, ui, 'help', 545, 466, 190, 48, 'How to Play', { color: '#2e4a6b', size: 18 });
  text(ctx, 'Mouse or keys 1-9 to play cards · Enter ends the turn · D views your deck',
    640, 548, { size: 15, align: 'center', color: '#9fb2cc' });
  void G;
}

// ---- reward / shop / rest / event ----
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,13,34,0.92)';
  rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,110,0.45)'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 18); ctx.stroke();
}

export function drawReward(ctx, G, ui, now) {
  const r = G.reward;
  if (!r) return;
  // Keep the battlefield foes visible behind, dimmed.
  if (G.combat) { drawCombat(ctx, G, ui, now); ui.hits.length = 0; }
  ctx.fillStyle = 'rgba(6,6,16,0.62)';
  ctx.fillRect(0, 52, W, H - 52);
  panel(ctx, 240, 84, 800, 560);
  const title = r.kind === 'treasure' ? 'A Hidden Cache' : r.kind === 'boss' ? 'Boss Slain!' : 'Victory Spoils';
  text(ctx, title, 640, 126, { size: 36, align: 'center', weight: 800, color: '#ffe9c9' });
  let y = 168;
  drawGlyph(ctx, 'coin', 520, y, 30, 45);
  text(ctx, `+${r.gold} Gold`, 545, y + 1, { size: 20, weight: 800, color: '#ffd166' });
  if (r.relic) {
    drawGlyph(ctx, RELICS[r.relic].glyph, 700, y, 30, RELICS[r.relic].hue);
    text(ctx, RELICS[r.relic].name, 725, y + 1, { size: 19, weight: 800, color: '#ffe9c9' });
    text(ctx, RELICS[r.relic].desc, 640, y + 30, { size: 15, align: 'center', color: '#cfd6e4' });
    y += 34;
  }
  if (r.potion) {
    const label = r.claimed.potion ? `${POTIONS[r.potion].name} — taken` : `Take ${POTIONS[r.potion].name}`;
    button(ctx, ui, 'claimPotion', 500, y + 16, 280, 44, label, {
      color: '#2e6b4f', size: 17, disabled: !!r.claimed.potion,
    });
    y += 70;
  }
  if (r.cards.length && !r.cardPicked) {
    text(ctx, 'Choose a card for your deck', 640, y + 34, { size: 21, align: 'center', weight: 800 });
    r.cards.forEach((card, i) => {
      const cx = 430 + i * 210;
      const cy = y + 190;
      const hover = ui.mouse.x > cx - 80 && ui.mouse.x < cx + 80 && ui.mouse.y > cy - 112 && ui.mouse.y < cy + 112;
      drawCard(ctx, card, cx, cy - (hover ? 12 : 0), { scale: hover ? 1.07 : 1, glow: hover });
      ui.hits.push({ id: 'rewardCard', x: cx - 80, y: cy - 112, w: 160, h: 224, data: i });
    });
    button(ctx, ui, 'skipCard', 560, y + 322, 160, 46, 'Skip', { color: '#3a3f52', size: 17 });
  } else {
    if (r.cards.length) text(ctx, 'Card added to your deck.', 640, y + 60, { size: 18, align: 'center', color: '#cfd6e4' });
    button(ctx, ui, 'continue', 530, 540, 220, 56, 'Climb On', { size: 21 });
  }
}

export function drawShop(ctx, G, ui, now) {
  const s = G.shop;
  if (!s) return;
  text(ctx, 'The Ember Merchant', 640, 92, { size: 34, align: 'center', weight: 800, color: '#ffe9c9' });
  text(ctx, '"Coin first, climber. The spire gives no credit."', 640, 126, { size: 16, align: 'center', color: '#cfd6e4' });
  drawGlyph(ctx, 'coin', 596, 156, 28, 45);
  text(ctx, `${G.gold} Gold`, 620, 157, { size: 19, weight: 800, color: '#ffd166' });
  s.cards.forEach((item, i) => {
    const cx = 268 + i * 248;
    const cy = 330;
    const afford = G.gold >= item.price;
    const hover = !item.sold && ui.mouse.x > cx - 80 && ui.mouse.x < cx + 80 && ui.mouse.y > cy - 112 && ui.mouse.y < cy + 130;
    drawCard(ctx, item.card, cx, cy - (hover ? 10 : 0), {
      scale: hover ? 1.06 : 1, dim: item.sold || !afford, glow: hover && afford,
      price: item.sold ? null : item.price,
    });
    if (item.sold) text(ctx, 'SOLD', cx, cy, { size: 24, align: 'center', weight: 800, color: '#ff8a7a' });
    else ui.hits.push({ id: 'shopCard', x: cx - 80, y: cy - 112, w: 160, h: 252, data: i });
  });
  // Relics and potions shelf
  let x = 268;
  s.relics.forEach((item, i) => {
    panel(ctx, x - 108, 500, 216, 104);
    drawGlyph(ctx, RELICS[item.id].glyph, x - 74, 538, 44, RELICS[item.id].hue, item.sold ? 0.35 : 1);
    text(ctx, RELICS[item.id].name, x - 44, 524, { size: 16, weight: 800, color: item.sold ? '#8d99ae' : '#ffe9c9' });
    wrapText(ctx, RELICS[item.id].desc, x - 44, 548, 140, 17, { size: 12.5, color: '#cfd6e4' });
    if (!item.sold) {
      drawGlyph(ctx, 'coin', x - 74, 586, 22, 45);
      text(ctx, `${item.price}`, x - 58, 587, { size: 16, weight: 800, color: G.gold >= item.price ? '#ffd166' : '#ff8a7a' });
      ui.hits.push({ id: 'shopRelic', x: x - 108, y: 500, w: 216, h: 104, data: i });
    } else text(ctx, 'SOLD', x, 586, { size: 15, align: 'center', weight: 800, color: '#ff8a7a' });
    x += 248;
  });
  s.potions.forEach((item, i) => {
    panel(ctx, x - 108, 500, 216, 104);
    drawGlyph(ctx, POTIONS[item.id].glyph, x - 74, 538, 44, POTIONS[item.id].hue, item.sold ? 0.35 : 1);
    text(ctx, POTIONS[item.id].name, x - 44, 524, { size: 16, weight: 800, color: item.sold ? '#8d99ae' : '#ffe9c9' });
    wrapText(ctx, POTIONS[item.id].desc, x - 44, 548, 140, 17, { size: 12.5, color: '#cfd6e4' });
    if (!item.sold) {
      drawGlyph(ctx, 'coin', x - 74, 586, 22, 45);
      text(ctx, `${item.price}`, x - 58, 587, { size: 16, weight: 800, color: G.gold >= item.price ? '#ffd166' : '#ff8a7a' });
      ui.hits.push({ id: 'shopPotion', x: x - 108, y: 500, w: 216, h: 104, data: i });
    } else text(ctx, 'SOLD', x, 586, { size: 15, align: 'center', weight: 800, color: '#ff8a7a' });
    x += 248;
  });
  const removeLabel = s.removeUsed ? 'Card removal used' : `Remove a card — ${G.removeCost} Gold`;
  button(ctx, ui, 'shopRemove', 430, 632, 300, 50, removeLabel, {
    color: '#6b2e4f', size: 17, disabled: s.removeUsed || G.gold < G.removeCost,
  });
  button(ctx, ui, 'continue', 760, 632, 200, 50, 'Leave Shop', { size: 18 });
  void now;
}

export function drawRest(ctx, G, ui, now) {
  text(ctx, 'A Quiet Landing', 640, 120, { size: 36, align: 'center', weight: 800, color: '#ffe9c9' });
  text(ctx, 'The wind drops. Somewhere below, the city sleeps in ash.', 640, 158, { size: 17, align: 'center', color: '#cfd6e4' });
  drawGlyph(ctx, 'flame', 640, 300 + Math.sin(now / 480) * 5, 150, 32);
  const glow = ctx.createRadialGradient(640, 310, 10, 640, 310, 240);
  glow.addColorStop(0, 'rgba(255,170,80,0.35)');
  glow.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(380, 60, 520, 500);
  if (!G.restUsed) {
    const healAmt = Math.floor(G.maxHp * 0.35);
    button(ctx, ui, 'restHeal', 330, 470, 280, 64, `Rest — heal ${healAmt} HP`, { color: '#2e6b4f', size: 19 });
    button(ctx, ui, 'restUpgrade', 670, 470, 280, 64, 'Forge — upgrade a card', { color: '#6b4a2e', size: 19 });
    text(ctx, 'Choose one. The climb will not wait forever.', 640, 576, { size: 15, align: 'center', color: '#9fb2cc' });
  } else {
    text(ctx, 'You feel ready for the next rooms.', 640, 486, { size: 19, align: 'center', color: '#e8dfc9' });
    button(ctx, ui, 'continue', 530, 524, 220, 56, 'Climb On', { size: 21 });
  }
}

export function drawEvent(ctx, G, ui) {
  const ev = G.event;
  if (!ev) return;
  panel(ctx, 340, 130, 600, 470);
  drawGlyph(ctx, 'eye', 640, 196, 56, 275);
  text(ctx, ev.def.title, 640, 252, { size: 30, align: 'center', weight: 800, color: '#ffe9c9' });
  wrapText(ctx, ev.def.body, 640, 306, 510, 25, { size: 17, align: 'center', color: '#e8dfc9' });
  if (!ev.result) {
    ev.def.choices.forEach((choice, i) => {
      const y = 392 + i * 66;
      const disabled = choice.needGold && G.gold < choice.needGold;
      button(ctx, ui, 'eventChoice', 440, y, 400, 54, choice.label, {
        color: '#4a3a7a', size: 18, disabled, data: i,
      });
      text(ctx, choice.detail, 640, y + 62, { size: 13, align: 'center', color: '#9fb2cc', shadow: false });
    });
  } else {
    wrapText(ctx, ev.result, 640, 420, 510, 26, { size: 18, align: 'center', color: '#ffd9a0' });
    button(ctx, ui, 'continue', 530, 500, 220, 56, 'Climb On', { size: 21 });
  }
}

// ---- overlays and end screens ----
export function drawDeckOverlay(ctx, G, ui) {
  ctx.fillStyle = 'rgba(6,6,16,0.82)';
  ctx.fillRect(0, 0, W, H);
  const picking = ui.picking;
  const title = picking === 'upgrade' ? 'Choose a card to upgrade'
    : picking === 'remove' ? 'Choose a card to remove'
    : `Your Deck — ${G.deck.length} cards`;
  text(ctx, title, 640, 44, { size: 28, align: 'center', weight: 800, color: '#ffe9c9' });
  const sorted = G.deck.map((card, i) => ({ card, i }))
    .sort((a, b) => CARDS[a.card.id].cost - CARDS[b.card.id].cost || a.card.id.localeCompare(b.card.id));
  const cols = 8;
  const scale = G.deck.length > 24 ? 0.62 : 0.72;
  const cw = CARD_W * scale + 14;
  const ch = CARD_H * scale + 16;
  sorted.forEach(({ card, i }, k) => {
    const col = k % cols;
    const row = Math.floor(k / cols);
    const x = 640 + (col - (cols - 1) / 2) * cw;
    const y = 84 + ch / 2 + row * ch;
    if (y > H - 40) return;
    const canPick = picking === 'upgrade' ? !card.up : picking === 'remove';
    const hover = canPick && ui.mouse.x > x - cw / 2 && ui.mouse.x < x + cw / 2 && ui.mouse.y > y - ch / 2 && ui.mouse.y < y + ch / 2;
    drawCard(ctx, card, x, y - (hover ? 8 : 0), { scale, dim: picking && !canPick, glow: hover });
    if (canPick) ui.hits.push({ id: 'deckPick', x: x - cw / 2, y: y - ch / 2, w: cw, h: ch, data: i });
  });
  button(ctx, ui, 'closeDeck', 560, H - 62, 160, 46, picking ? 'Cancel' : 'Close', { color: '#3a3f52', size: 17 });
}

export function drawHelp(ctx, G, ui) {
  ctx.fillStyle = 'rgba(6,6,16,0.85)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 70, 700, 580);
  text(ctx, 'How to Climb', 640, 116, { size: 32, align: 'center', weight: 800, color: '#ffe9c9' });
  const lines = [
    ['The climb', 'Three acts up the Ashen Spire. Each act is a branching map of rooms ending in a boss. Beat the Pyrelord at the crown to win; fall, and the run ends.'],
    ['Combat', 'You draw 5 cards a turn and have 3 Energy. Click a card, then click its target (or click again for cards that need none). Keys 1-9 select, Enter ends your turn.'],
    ['Intents', 'The bubble over each foe shows exactly what it will do next: sword for damage, shield for Block, heart for Might, and status icons for Poison, Exposed and Weak. Plan around it.'],
    ['Block & status', 'Block soaks damage and fades each turn. Poison ticks through Block. Exposed takes +50% damage; Weak deals -25%. Might adds damage to every hit.'],
    ['Building', 'After fights, draft 1 of 3 cards or skip — a lean deck beats a fat one. Elites and bosses drop Relics. Rest to heal or upgrade; shops sell cards, relics, potions and card removal.'],
    ['Potions', 'Three belt slots, top right. Click one in combat, then its target if it needs one. They cost no Energy.'],
  ];
  let y = 162;
  for (const [head, body] of lines) {
    text(ctx, head, 340, y, { size: 18, weight: 800, color: '#ffb86a' });
    const used = wrapText(ctx, body, 470, y, 470, 21, { size: 15, color: '#e8dfc9' });
    y += Math.max(30, used * 21 + 14);
  }
  button(ctx, ui, 'closeHelp', 560, 580, 160, 46, 'Close', { size: 17 });
  void G;
}

export function drawEnd(ctx, G, ui, won) {
  ctx.fillStyle = won ? 'rgba(20,12,4,0.55)' : 'rgba(6,6,16,0.72)';
  ctx.fillRect(0, 0, W, H);
  if (won) drawGlyph(ctx, 'phoenix', 640, 150, 110, 40);
  text(ctx, won ? 'THE SPIRE IS YOURS' : 'THE EMBERS GO DARK', 640, won ? 248 : 190, {
    size: 52, align: 'center', weight: 800, color: won ? '#ffd166' : '#ff8a7a',
  });
  text(ctx, won ? 'Pyrelord Vaath is ash. Dawn breaks over a quieter spire.'
    : `You fell in Act ${G.act} — ${ACT_NAMES[G.act]}. The spire keeps your name.`,
    640, won ? 292 : 234, { size: 18, align: 'center', color: '#e8dfc9' });
  const s = G.stats;
  const rows = [
    ['Floors climbed', s.floors], ['Fights won', s.fights], ['Elites slain', s.elites],
    ['Bosses slain', s.bosses], ['Cards drafted', s.cardsTaken], ['Relics gathered', G.relics.length],
    ['Gold earned', s.goldEarned], ['Turns fought', s.turns], ['Final deck', `${G.deck.length} cards`],
  ];
  rows.forEach(([label, value], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 400 + col * 240;
    const y = (won ? 356 : 300) + row * 64;
    text(ctx, `${value}`, x, y, { size: 28, align: 'center', weight: 800, color: '#ffe9c9' });
    text(ctx, label, x, y + 28, { size: 14, align: 'center', color: '#9fb2cc' });
  });
  text(ctx, `Score  ${G.score()}`, 640, (won ? 356 : 300) + 216, { size: 30, align: 'center', weight: 800, color: '#ffd166' });
  button(ctx, ui, 'again', 520, (won ? 356 : 300) + 258, 240, 58, 'Climb Again', { size: 21 });
}

// ---- floating combat text and particles ----
export function drawFx(ctx, ui, now) {
  ui.floaters = ui.floaters.filter((f) => now - f.born < 1150);
  for (const f of ui.floaters) {
    const t = (now - f.born) / 1150;
    ctx.globalAlpha = 1 - t * t;
    text(ctx, f.text, f.x, f.y - t * 56, { size: f.big ? 30 : 21, align: 'center', weight: 800, color: f.color });
    ctx.globalAlpha = 1;
  }
  ui.particles = ui.particles.filter((p) => now - p.born < p.life);
  for (const p of ui.particles) {
    const t = (now - p.born) / p.life;
    const x = p.x + p.vx * t * 0.6;
    const y = p.y + p.vy * t * 0.6 + 130 * t * t;
    ctx.globalAlpha = (1 - t) * 0.9;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(x, y, p.size * (1 - t * 0.6), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export function drawBanner(ctx, G, now) {
  if (!G.banner || now > G.banner.until) return;
  const remain = G.banner.until - now;
  const alpha = Math.min(1, remain / 500, (2600 - remain) / 300 + 0.2);
  ctx.globalAlpha = Math.max(0, alpha);
  text(ctx, G.banner.text, 640, 168, { size: 40, align: 'center', weight: 800, color: '#ffe9c9' });
  if (G.banner.sub) text(ctx, G.banner.sub, 640, 206, { size: 17, align: 'center', color: '#ffd9a0' });
  ctx.globalAlpha = 1;
}

// ---- dispatcher ----
export function draw(ctx, G, ui, now) {
  ui.hits.length = 0;
  ui.tooltip = null;
  drawBackground(ctx, G, now);
  if (G.screen === 'title') {
    drawTitle(ctx, G, ui, now);
  } else {
    if (G.screen === 'map') drawMap(ctx, G, ui, now);
    else if (G.screen === 'combat') drawCombat(ctx, G, ui, now);
    else if (G.screen === 'reward') drawReward(ctx, G, ui, now);
    else if (G.screen === 'shop') drawShop(ctx, G, ui, now);
    else if (G.screen === 'rest') drawRest(ctx, G, ui, now);
    else if (G.screen === 'event') drawEvent(ctx, G, ui, now);
    else if (G.screen === 'over') { if (G.combat) drawCombat(ctx, G, ui, now); drawEnd(ctx, G, ui, false); }
    else if (G.screen === 'victory') drawEnd(ctx, G, ui, true);
    drawTopBar(ctx, G, ui);
    // Mute toggle, bottom-left above the draw pile on non-combat screens.
    button(ctx, ui, 'mute', 16, 64, 44, 36, ui.muted ? '✕♪' : '♪', { color: '#2e4a6b', size: 17 });
  }
  if (G.deckOpen || ui.picking) drawDeckOverlay(ctx, G, ui);
  if (G.helpOpen) drawHelp(ctx, G, ui);
  drawBanner(ctx, G, now);
  drawFx(ctx, ui, now);
  if (ui.tooltip) {
    const { title, body, x, y } = ui.tooltip;
    ctx.font = '600 13px Georgia, serif';
    const wdt = Math.min(300, Math.max(ctx.measureText(title).width, 190) + 24);
    const bx = Math.max(8, Math.min(W - wdt - 8, x - wdt / 2));
    panel(ctx, bx, y, wdt, 64);
    text(ctx, title, bx + 12, y + 18, { size: 15, weight: 800, color: '#ffe9c9' });
    wrapText(ctx, body, bx + 12, y + 40, wdt - 24, 17, { size: 13, color: '#cfd6e4' });
  }
}
