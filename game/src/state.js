// Emberfall engine: run state, the branching spire map, turn-based card
// combat, rewards, shop, rest and events. Pure logic — render.js draws what
// this holds, main.js routes clicks and keys into these methods, and visual
// beats (floaters, lunges, shakes) are queued in `fx` for the renderer.

import { makeRng } from './rng.js';
import {
  CARDS, FOES, ENCOUNTERS, ELITES, BOSSES, RELICS, RELIC_POOL,
  POTIONS, POTION_POOL, EVENTS, STARTER_DECK, REWARD_POOL,
  cardFx, cardCost,
} from './data.js';
import { sfx } from './audio.js';

let uidCounter = 1;
export function makeCard(id, up = false) { return { id, up, uid: uidCounter++ }; }

const ROWS = 8; // climbable rows per act, then the boss row

export class Game {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.screen = 'title';
    this.helpOpen = false;
    this.deckOpen = false;
    this.fx = [];        // visual beats for the renderer
    this.banner = null;  // {text, sub, until}
    this.newRun();
  }

  newRun() {
    const rng = this.rng;
    this.act = 1;
    this.maxHp = 82;
    this.hp = 82;
    this.gold = 99;
    this.deck = STARTER_DECK.map((id) => makeCard(id));
    this.relics = [];
    this.potions = [null, null, null];
    this.removeCost = 75;
    this.stats = { fights: 0, elites: 0, bosses: 0, cardsTaken: 0, goldEarned: 0, turns: 0, floors: 0 };
    this.combat = null;
    this.reward = null;
    this.shop = null;
    this.event = null;
    this.pendingNode = null;
    this.buildMap();
    this.pos = null; // node id the player stands on; null = act entrance
    void rng;
  }

  // ---- the spire map: wandering paths up 8 rows to a boss ----
  buildMap() {
    const rng = this.rng;
    const cols = 7;
    const nodes = new Map();
    const key = (r, c) => `${r}:${c}`;
    const paths = rng.int(4, 6);
    for (let p = 0; p < paths; p++) {
      let col = rng.int(0, cols - 1);
      for (let row = 0; row < ROWS; row++) {
        const k = key(row, col);
        if (!nodes.has(k)) {
          nodes.set(k, {
            id: k, row, col, type: 'fight', next: [], done: false,
            jx: rng.range(-0.32, 0.32), jy: rng.range(-0.2, 0.2),
          });
        }
        if (row < ROWS - 1) {
          const step = rng.weighted([[-1, 1], [0, 2], [1, 1]]);
          const nextCol = Math.max(0, Math.min(cols - 1, col + step));
          const nk = key(row + 1, nextCol);
          const node = nodes.get(k);
          if (!node.next.includes(nk)) node.next.push(nk);
          col = nextCol;
        }
      }
    }
    // Every top-row node leads to the boss.
    const boss = { id: 'boss', row: ROWS, col: 3, type: 'boss', next: [], done: false, jx: 0, jy: 0 };
    nodes.set('boss', boss);
    for (const node of nodes.values()) {
      if (node.row === ROWS - 1) node.next = ['boss'];
    }
    // Room types, with the usual guarantees: gentle start, rest before boss.
    let treasurePlaced = false;
    for (const node of nodes.values()) {
      if (node.type === 'boss') continue;
      if (node.row === 0) node.type = 'fight';
      else if (node.row === ROWS - 1) node.type = 'rest';
      else if (node.row === 4 && !treasurePlaced && rng.chance(0.6)) {
        node.type = 'treasure'; treasurePlaced = true;
      } else {
        node.type = rng.weighted([
          ['fight', 46], ['event', 20], ['elite', node.row >= 3 ? 13 : 0],
          ['rest', 12], ['shop', node.row >= 2 ? 9 : 0],
        ]);
      }
    }
    if (!treasurePlaced) {
      const mid = [...nodes.values()].filter((n) => n.row === 4);
      if (mid.length) rng.pick(mid).type = 'treasure';
    }
    this.map = nodes;
  }

  availableNodes() {
    if (this.pos === null) {
      return [...this.map.values()].filter((n) => n.row === 0);
    }
    const here = this.map.get(this.pos);
    return here ? here.next.map((id) => this.map.get(id)).filter(Boolean) : [];
  }

  hasRelic(id) { return this.relics.includes(id); }

  gainRelic(id) {
    if (this.hasRelic(id)) return null;
    this.relics.push(id);
    if (id === 'iron_locket') { this.maxHp += 12; this.hp += 12; }
    return id;
  }

  randomRelic() {
    const pool = RELIC_POOL.filter((id) => !this.hasRelic(id));
    return pool.length ? this.rng.pick(pool) : null;
  }

  gainGold(amount) {
    const total = this.hasRelic('coin_purse') ? Math.round(amount * 1.25) : amount;
    this.gold += total;
    this.stats.goldEarned += total;
    return total;
  }

  heal(amount) {
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    return this.hp - before;
  }

  score() {
    const s = this.stats;
    return s.floors * 10 + s.fights * 25 + s.elites * 100 + s.bosses * 250
      + Math.floor(s.goldEarned / 2) + (this.screen === 'victory' ? this.hp * 5 : 0);
  }
}

// ---- combat ----
Game.prototype.enterNode = function enterNode(node) {
  this.pendingNode = node;
  this.stats.floors = Math.max(this.stats.floors, (this.act - 1) * (ROWS + 1) + node.row + 1);
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    this.startCombat(node.type);
    this.screen = 'combat';
  } else if (node.type === 'rest') {
    this.screen = 'rest';
    this.restUsed = false;
  } else if (node.type === 'shop') {
    this.openShop();
    this.screen = 'shop';
  } else if (node.type === 'event') {
    this.event = { def: this.rng.pick(EVENTS), result: null };
    this.screen = 'event';
  } else if (node.type === 'treasure') {
    const relic = this.randomRelic();
    const gold = this.gainGold(this.rng.int(35, 60));
    this.reward = { gold, cards: [], relic, potion: null, kind: 'treasure', claimed: {} };
    if (relic) this.gainRelic(relic);
    this.screen = 'reward';
  }
};

Game.prototype.finishNode = function finishNode() {
  if (this.pendingNode) this.pendingNode.done = true;
  const wasBoss = this.pendingNode && this.pendingNode.type === 'boss';
  this.pos = this.pendingNode ? this.pendingNode.id : this.pos;
  this.pendingNode = null;
  this.combat = null;
  this.reward = null;
  this.shop = null;
  this.event = null;
  if (wasBoss) {
    if (this.act >= 3) { this.screen = 'victory'; sfx.victory(); return; }
    this.act += 1;
    this.heal(Math.floor(this.maxHp * 0.35));
    this.buildMap();
    this.pos = null;
    this.showBanner(`Act ${this.act}`, 'The spire grows hotter. New rooms await.');
  }
  this.screen = 'map';
};

Game.prototype.showBanner = function showBanner(text, sub = '') {
  this.banner = { text, sub, until: performance.now() + 2600 };
};

Game.prototype.spawnFoe = function spawnFoe(id) {
  const def = FOES[id];
  const hp = this.rng.int(def.hp[0], def.hp[1]);
  return {
    id, name: def.name, art: def.art, hue: def.hue,
    hp, maxHp: hp, block: 0, str: 0, poison: 0, vuln: 0, weak: 0,
    intent: null, lastMove: null, elite: !!def.elite, boss: !!def.boss,
    born: performance.now(),
  };
};

Game.prototype.startCombat = function startCombat(kind) {
  const rng = this.rng;
  let foeIds;
  if (kind === 'boss') foeIds = [BOSSES[this.act]];
  else if (kind === 'elite') foeIds = [ELITES[this.act]];
  else foeIds = rng.weighted(ENCOUNTERS[this.act].map(([ids, w]) => [ids, w]));
  const c = {
    kind,
    foes: foeIds.map((id) => this.spawnFoe(id)),
    drawPile: rng.shuffle(this.deck.map((card) => ({ ...card }))),
    hand: [], discard: [], exhausted: [],
    energy: 0, maxEnergy: 3, turn: 0,
    block: 0, str: 0, poison: 0, vuln: 0, weak: 0,
    powers: { plated: 0, thorns: 0, regen: 0, toxic: 0 },
    phase: 'player', enemyQueue: [], selected: -1, potionArm: -1,
    cardsPlayed: 0,
  };
  this.combat = c;
  if (this.hasRelic('ember_charm')) c.block += 6;
  if (this.hasRelic('whetstone')) c.str += 1;
  if ((kind === 'elite' || kind === 'boss') && this.hasRelic('war_drum')) c.str += 2;
  if (this.hasRelic('venom_vial')) for (const f of c.foes) f.poison += 3;
  if (this.hasRelic('ash_mirror')) for (const f of c.foes) f.vuln += 1;
  for (const foe of c.foes) this.chooseIntent(foe);
  const names = c.foes.map((f) => f.name).join(' & ');
  this.showBanner(kind === 'boss' ? c.foes[0].name : kind === 'elite' ? 'Elite — ' + names : names,
    kind === 'boss' ? 'The way up is through.' : 'Read their intents. Spend your energy well.');
  this.startPlayerTurn(true);
};

Game.prototype.chooseIntent = function chooseIntent(foe) {
  const def = FOES[foe.id];
  let moves = def.moves;
  // Avoid the same move three turns running; foes stay readable, not random.
  if (foe.lastMove && foe.repeat >= 2) moves = moves.filter((m) => m !== foe.lastMove);
  const move = this.rng.weighted(moves.map((m) => [m, m.w]));
  foe.repeat = move === foe.lastMove ? (foe.repeat || 1) + 1 : 1;
  foe.lastMove = move;
  foe.intent = move;
};

Game.prototype.startPlayerTurn = function startPlayerTurn(first = false) {
  const c = this.combat;
  c.turn += 1;
  this.stats.turns += 1;
  c.phase = 'player';
  c.selected = -1;
  c.potionArm = -1;
  // Block from last turn fades, unless the Stone Heart keeps half of it.
  c.block = first ? c.block : (this.hasRelic('stone_heart') ? Math.floor(c.block / 2) : 0);
  if (c.powers.regen) {
    const healed = this.heal(c.powers.regen);
    if (healed) this.fx.push({ type: 'floater', target: 'player', text: `+${healed}`, color: '#7ee787' });
  }
  if (c.poison > 0) {
    this.damagePlayer(c.poison, true);
    c.poison = Math.max(0, c.poison - 1);
    if (this.screen === 'over') return;
  }
  c.energy = c.maxEnergy + (first && this.hasRelic('sunshard') ? 1 : 0);
  const drawCount = 5 + (first && this.hasRelic('card_case') ? 1 : 0);
  this.drawCards(drawCount);
  sfx.turn();
};

Game.prototype.drawCards = function drawCards(n) {
  const c = this.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = this.rng.shuffle(c.discard);
      c.discard = [];
      this.fx.push({ type: 'shuffle' });
    }
    c.hand.push(c.drawPile.pop());
    sfx.draw();
  }
};

// Damage from the player to a foe: Might adds, Weak cuts a quarter, Exposed
// adds half. Returns HP actually lost (after Block).
Game.prototype.hitFoe = function hitFoe(foe, base, { pierce = false } = {}) {
  const c = this.combat;
  let dmg = base + c.str;
  if (c.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (foe.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  let lost = dmg;
  if (!pierce && foe.block > 0) {
    const absorbed = Math.min(foe.block, dmg);
    foe.block -= absorbed;
    lost = dmg - absorbed;
    if (absorbed > 0) this.fx.push({ type: 'floater', target: foe, text: `Blocked ${absorbed}`, color: '#9ecbff' });
  }
  foe.hp -= lost;
  this.fx.push({ type: 'hit', target: foe, amount: lost, big: lost >= 14 });
  if (lost > 0) this.fx.push({ type: 'floater', target: foe, text: `-${lost}`, color: lost >= 14 ? '#ffd166' : '#ff8a7a' });
  sfx.hit(lost >= 14);
  return lost;
};

Game.prototype.damagePlayer = function damagePlayer(amount, pierce = false) {
  const c = this.combat;
  let lost = amount;
  if (!pierce && c && c.block > 0) {
    const absorbed = Math.min(c.block, amount);
    c.block -= absorbed;
    lost = amount - absorbed;
    if (absorbed > 0) { this.fx.push({ type: 'floater', target: 'player', text: `Blocked ${absorbed}`, color: '#9ecbff' }); sfx.block(); }
  }
  if (lost > 0) {
    this.hp -= lost;
    this.fx.push({ type: 'hit', target: 'player', amount: lost, big: lost >= 12 });
    this.fx.push({ type: 'floater', target: 'player', text: `-${lost}`, color: '#ff8a7a' });
    sfx.hurt();
  }
  if (this.hp <= 0) {
    if (this.hasRelic('phoenix_feather') && !this.featherUsed) {
      this.featherUsed = true;
      this.hp = Math.floor(this.maxHp * 0.3);
      this.showBanner('The Phoenix Feather burns!', 'You rise from your own ashes.');
      sfx.heal();
    } else {
      this.hp = 0;
      this.screen = 'over';
      sfx.defeat();
    }
  }
  return lost;
};

Game.prototype.livingFoes = function livingFoes() {
  return this.combat.foes.filter((f) => f.hp > 0);
};

Game.prototype.checkCombatEnd = function checkCombatEnd() {
  const c = this.combat;
  if (!c || c.phase === 'won') return false;
  if (this.livingFoes().length > 0) return false;
  c.phase = 'won';
  if (c.kind === 'elite') this.stats.elites += 1;
  else if (c.kind === 'boss') this.stats.bosses += 1;
  else this.stats.fights += 1;
  if (this.hasRelic('travelers_cloak')) this.heal(4);
  // Build the reward: gold, a choice of cards, maybe a potion or relic.
  const goldBase = c.kind === 'boss' ? this.rng.int(90, 120)
    : c.kind === 'elite' ? this.rng.int(55, 80) : this.rng.int(22, 42);
  const gold = this.gainGold(goldBase);
  const potionChance = this.hasRelic('lucky_ember') ? 0.65 : 0.35;
  const potion = this.rng.chance(potionChance) && this.potions.includes(null)
    ? this.rng.pick(POTION_POOL) : null;
  let relic = null;
  if (c.kind === 'elite' || c.kind === 'boss') {
    relic = this.randomRelic();
    if (relic) this.gainRelic(relic);
  }
  this.reward = {
    gold, cards: this.rollCardRewards(c.kind), relic, potion,
    kind: c.kind, claimed: {}, cardPicked: false,
  };
  sfx.coin();
  return true;
};

Game.prototype.rollCardRewards = function rollCardRewards(kind) {
  const picks = [];
  const weights = kind === 'boss' ? [['common', 20], ['uncommon', 45], ['rare', 35]]
    : kind === 'elite' ? [['common', 40], ['uncommon', 42], ['rare', 18]]
    : [['common', 60], ['uncommon', 30], ['rare', 10]];
  while (picks.length < 3) {
    const rarity = this.rng.weighted(weights);
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !picks.includes(id));
    if (pool.length) picks.push(this.rng.pick(pool));
  }
  return picks.map((id) => makeCard(id));
};

Game.prototype.playCard = function playCard(handIndex, targetFoe = null) {
  const c = this.combat;
  if (!c || c.phase !== 'player') return false;
  const card = c.hand[handIndex];
  if (!card) return false;
  const def = CARDS[card.id];
  const cost = cardCost(card);
  if (cost > c.energy) { sfx.error(); return false; }
  if (def.target === 'enemy' && (!targetFoe || targetFoe.hp <= 0)) return false;
  c.energy -= cost;
  c.hand.splice(handIndex, 1);
  c.selected = -1;
  c.cardsPlayed += 1;
  const fx = cardFx(card);
  sfx.play();
  this.fx.push({ type: 'cardPlayed', card });
  const targets = def.target === 'all' ? this.livingFoes()
    : def.target === 'enemy' ? [targetFoe] : [];
  if (fx.self) this.damagePlayer(fx.self, true);
  if (fx.dmg) {
    for (const foe of targets) {
      const hits = fx.hits || 1;
      for (let h = 0; h < hits; h++) {
        if (foe.hp <= 0) break;
        let base = fx.dmg;
        if (fx.execute && foe.hp < foe.maxHp / 2) base *= 2;
        this.hitFoe(foe, base);
      }
    }
  }
  const poisonBonus = c.powers.toxic || 0;
  if (fx.poison) {
    for (const foe of targets) {
      if (foe.hp > 0) { foe.poison += fx.poison + poisonBonus; this.fx.push({ type: 'floater', target: foe, text: `Poison +${fx.poison + poisonBonus}`, color: '#8be26a' }); }
    }
    sfx.poison();
  }
  if (fx.vuln) for (const foe of targets) if (foe.hp > 0) foe.vuln += fx.vuln;
  if (fx.weak) for (const foe of targets) if (foe.hp > 0) foe.weak += fx.weak;
  if (fx.weakAll) for (const foe of this.livingFoes()) foe.weak += fx.weakAll;
  if (fx.block) { c.block += fx.block; sfx.block(); this.fx.push({ type: 'floater', target: 'player', text: `+${fx.block} Block`, color: '#9ecbff' }); }
  if (fx.energy) c.energy += fx.energy;
  if (fx.heal) { const h = this.heal(fx.heal); if (h) this.fx.push({ type: 'floater', target: 'player', text: `+${h}`, color: '#7ee787' }); sfx.heal(); }
  if (fx.power) {
    if (fx.power === 'might') c.str += fx.amount;
    else c.powers[fx.power] += fx.amount;
    sfx.buff();
    this.fx.push({ type: 'floater', target: 'player', text: def.name, color: '#ffd166' });
  }
  if (fx.draw) this.drawCards(fx.draw);
  if (def.type === 'power' || fx.exhaust) c.exhausted.push(card);
  else c.discard.push(card);
  this.checkCombatEnd();
  return true;
};

Game.prototype.usePotion = function usePotion(slot, targetFoe = null) {
  const c = this.combat;
  const id = this.potions[slot];
  if (!id || !c || c.phase !== 'player') return false;
  const def = POTIONS[id];
  if (def.target === 'enemy' && (!targetFoe || targetFoe.hp <= 0)) return false;
  this.potions[slot] = null;
  c.potionArm = -1;
  sfx.potion();
  if (id === 'fire') this.hitFoe(targetFoe, 14);
  else if (id === 'venom') { targetFoe.poison += 9; sfx.poison(); }
  else if (id === 'stone') c.block += 14;
  else if (id === 'might') c.str += 2;
  else if (id === 'surge') c.energy += 2;
  else if (id === 'mending') this.heal(16);
  this.checkCombatEnd();
  return true;
};

// End the player turn: hand is discarded, plated armor settles, then foes
// act one by one. main.js steps the queue on a timer so each intent lands
// with its own lunge and sound instead of all at once.
Game.prototype.endTurn = function endTurn() {
  const c = this.combat;
  if (!c || c.phase !== 'player') return;
  c.discard.push(...c.hand);
  c.hand = [];
  c.selected = -1;
  c.potionArm = -1;
  if (c.powers.plated) c.block += c.powers.plated;
  c.phase = 'enemy';
  c.enemyQueue = this.livingFoes().slice();
};

Game.prototype.stepEnemy = function stepEnemy() {
  const c = this.combat;
  if (!c || c.phase !== 'enemy') return false;
  const foe = c.enemyQueue.shift();
  if (!foe) {
    // Player statuses tick down after the foes have had their say.
    c.vuln = Math.max(0, c.vuln - 1);
    c.weak = Math.max(0, c.weak - 1);
    for (const f of c.foes) f.block = 0;
    this.startPlayerTurn();
    return false;
  }
  if (foe.hp <= 0) return true;
  // Poison bites before the foe can move.
  if (foe.poison > 0) {
    foe.hp -= foe.poison;
    this.fx.push({ type: 'floater', target: foe, text: `-${foe.poison} poison`, color: '#8be26a' });
    foe.poison = Math.max(0, foe.poison - 1);
    sfx.poison();
    if (foe.hp <= 0) { this.checkCombatEnd(); return true; }
  }
  const move = foe.intent;
  this.fx.push({ type: 'lunge', target: foe });
  if (move.dmg) {
    const hits = move.hits || 1;
    for (let h = 0; h < hits; h++) {
      let dmg = move.dmg + foe.str;
      if (foe.weak > 0) dmg = Math.floor(dmg * 0.75);
      if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
      this.damagePlayer(Math.max(0, dmg));
      const thorns = c.powers.thorns + (this.hasRelic('thorn_brooch') ? 2 : 0);
      if (thorns && foe.hp > 0) {
        foe.hp -= thorns;
        this.fx.push({ type: 'floater', target: foe, text: `-${thorns} thorns`, color: '#ffb86a' });
      }
      if (this.screen === 'over') return false;
    }
    if (foe.hp <= 0) { this.checkCombatEnd(); return true; }
  }
  if (move.block) { foe.block += move.block; sfx.block(); }
  if (move.str) { foe.str += move.str; sfx.buff(); this.fx.push({ type: 'floater', target: foe, text: `Might +${move.str}`, color: '#ffd166' }); }
  if (move.weak) { c.weak += move.weak; sfx.debuff(); }
  if (move.vuln) { c.vuln += move.vuln; sfx.debuff(); }
  if (move.poison) { c.poison += move.poison; sfx.poison(); }
  foe.vuln = Math.max(0, foe.vuln - 1);
  foe.weak = Math.max(0, foe.weak - 1);
  this.chooseIntent(foe);
  return true;
};

// ---- rewards, shop, rest, events ----
Game.prototype.takeRewardCard = function takeRewardCard(index) {
  const r = this.reward;
  if (!r || r.cardPicked) return;
  if (index >= 0 && r.cards[index]) {
    this.deck.push(r.cards[index]);
    this.stats.cardsTaken += 1;
    sfx.select();
  }
  r.cardPicked = true;
};

Game.prototype.claimPotion = function claimPotion() {
  const r = this.reward;
  if (!r || !r.potion || r.claimed.potion) return;
  const slot = this.potions.indexOf(null);
  if (slot === -1) { sfx.error(); return; }
  this.potions[slot] = r.potion;
  r.claimed.potion = true;
  sfx.potion();
};

Game.prototype.openShop = function openShop() {
  const rng = this.rng;
  const priceFor = (rarity) => Math.round(({ common: 48, uncommon: 78, rare: 145 }[rarity]) * rng.range(0.9, 1.15));
  const cardIds = [];
  while (cardIds.length < 4) {
    const rarity = rng.weighted([['common', 45], ['uncommon', 38], ['rare', 17]]);
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !cardIds.includes(id));
    if (pool.length) cardIds.push(rng.pick(pool));
  }
  const relicIds = [];
  while (relicIds.length < 2) {
    const id = this.randomRelic();
    if (!id || relicIds.includes(id)) break;
    relicIds.push(id);
  }
  this.shop = {
    cards: cardIds.map((id) => ({ card: makeCard(id), price: priceFor(CARDS[id].rarity), sold: false })),
    relics: relicIds.map((id) => ({ id, price: rng.int(140, 210), sold: false })),
    potions: [0, 1].map(() => ({ id: rng.pick(POTION_POOL), price: rng.int(45, 60), sold: false })),
    removeUsed: false,
  };
};

Game.prototype.buyShopCard = function buyShopCard(i) {
  const item = this.shop.cards[i];
  if (!item || item.sold || this.gold < item.price) { sfx.error(); return; }
  this.gold -= item.price;
  item.sold = true;
  this.deck.push(item.card);
  this.stats.cardsTaken += 1;
  sfx.coin();
};
Game.prototype.buyShopRelic = function buyShopRelic(i) {
  const item = this.shop.relics[i];
  if (!item || item.sold || this.gold < item.price) { sfx.error(); return; }
  this.gold -= item.price;
  item.sold = true;
  this.gainRelic(item.id);
  sfx.coin();
};
Game.prototype.buyShopPotion = function buyShopPotion(i) {
  const item = this.shop.potions[i];
  const slot = this.potions.indexOf(null);
  if (!item || item.sold || this.gold < item.price || slot === -1) { sfx.error(); return; }
  this.gold -= item.price;
  item.sold = true;
  this.potions[slot] = item.id;
  sfx.coin();
};
Game.prototype.shopRemoveCard = function shopRemoveCard(deckIndex) {
  if (this.shop.removeUsed || this.gold < this.removeCost) { sfx.error(); return false; }
  if (!this.deck[deckIndex]) return false;
  this.gold -= this.removeCost;
  this.removeCost += 25;
  this.shop.removeUsed = true;
  this.deck.splice(deckIndex, 1);
  sfx.coin();
  return true;
};

Game.prototype.restHeal = function restHeal() {
  if (this.restUsed) return;
  this.restUsed = true;
  const healed = this.heal(Math.floor(this.maxHp * 0.35));
  this.fx.push({ type: 'floater', target: 'player', text: `+${healed}`, color: '#7ee787' });
  sfx.heal();
};
Game.prototype.restUpgrade = function restUpgrade(deckIndex) {
  if (this.restUsed) return false;
  const card = this.deck[deckIndex];
  if (!card || card.up) { sfx.error(); return false; }
  card.up = true;
  this.restUsed = true;
  sfx.buff();
  return true;
};

Game.prototype.chooseEvent = function chooseEvent(index) {
  const ev = this.event;
  if (!ev || ev.result) return;
  const choice = ev.def.choices[index];
  if (!choice) return;
  if (choice.needGold && this.gold < choice.needGold) { sfx.error(); return; }
  const fx = choice.fx;
  let result = 'You climb on.';
  if (fx.heal) result = `You recover ${this.heal(fx.heal)} HP.`;
  if (fx.maxHp) { this.maxHp += fx.maxHp; this.hp += fx.maxHp; result = `Your Max HP rises to ${this.maxHp}.`; }
  if (fx.gamble) {
    this.gold -= fx.gamble;
    if (this.rng.chance(0.5)) {
      const won = Math.round(fx.gamble * 2.2);
      this.gainGold(won);
      result = `The dice love you. You win ${won} Gold!`;
      sfx.coin();
    } else {
      result = 'Ash. The gambler pockets your coin and grins.';
      sfx.debuff();
    }
  }
  if (fx.upgradeRandom) {
    const pool = this.deck.filter((c) => !c.up);
    if (pool.length) {
      const card = this.rng.pick(pool);
      card.up = true;
      result = `${CARDS[card.id].name} is reforged into ${CARDS[card.id].name}+.`;
    } else result = 'Every card already shines. Nothing to reforge.';
    sfx.buff();
  }
  if (fx.removeStarter) {
    const i = this.deck.findIndex((c) => CARDS[c.id].rarity === 'starter');
    if (i >= 0) { result = `You melt down ${CARDS[this.deck[i].id].name}. Your deck feels lighter.`; this.deck.splice(i, 1); }
    else result = 'No starter cards remain to melt.';
  }
  if (fx.buyRelic) {
    this.gold -= fx.buyRelic;
    const relic = this.randomRelic();
    if (relic) { this.gainRelic(relic); result = `You gain the ${RELICS[relic].name}.`; }
    else result = 'His pack holds only dust. He keeps the coin anyway.';
    sfx.coin();
  }
  if (fx.self && fx.gold) {
    this.hp = Math.max(1, this.hp - fx.self);
    this.gainGold(fx.gold);
    result = `He eats, rests, and presses ${fx.gold} Gold into your hand.`;
    sfx.coin();
  }
  if (fx.rareCard) {
    this.hp = Math.max(1, this.hp - fx.self);
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === 'rare');
    const id = this.rng.pick(pool);
    this.deck.push(makeCard(id));
    this.stats.cardsTaken += 1;
    result = `Your arm comes back burning — and holding ${CARDS[id].name}.`;
    sfx.buff();
  }
  if (fx.potion) {
    const slot = this.potions.indexOf(null);
    if (slot >= 0) { this.potions[slot] = this.rng.pick(POTION_POOL); result += ' You bottle some for the road.'; }
  }
  ev.result = result;
};
