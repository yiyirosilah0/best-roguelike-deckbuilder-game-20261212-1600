// Emberfall content: cards, foes, relics, potions and events. Everything here
// is data; the engine in state.js interprets the fx bags, and render.js draws
// each card's little procedural art window from its glyph and hue.
//
// Card fx keys: dmg, hits, block, draw, energy, poison, vuln, weak, str,
// heal, self (hp loss), exhaust, power (a lasting effect id), execute
// (double damage under half health). `up` overrides fields when upgraded.

export const CARDS = {
  // ---- starter deck ----
  ember_slash: { name: 'Ember Slash', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', glyph: 'slash', hue: 24, fx: { dmg: 6 }, up: { dmg: 9 } },
  ashen_guard: { name: 'Ashen Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self', glyph: 'shield', hue: 210, fx: { block: 5 }, up: { block: 8 } },
  kindle: { name: 'Kindle', cost: 0, type: 'skill', rarity: 'starter', target: 'self', glyph: 'flame', hue: 38, fx: { energy: 1, draw: 1, exhaust: true }, up: { energy: 1, draw: 2, exhaust: true } },

  // ---- common ----
  cinder_jab: { name: 'Cinder Jab', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', glyph: 'jab', hue: 18, fx: { dmg: 4 }, up: { dmg: 6 } },
  twin_sparks: { name: 'Twin Sparks', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', glyph: 'sparks', hue: 42, fx: { dmg: 3, hits: 2 }, up: { dmg: 4, hits: 2 } },
  heavy_maul: { name: 'Heavy Maul', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', glyph: 'maul', hue: 12, fx: { dmg: 12 }, up: { dmg: 16 } },
  sweeping_ash: { name: 'Sweeping Ash', cost: 1, type: 'attack', rarity: 'common', target: 'all', glyph: 'wave', hue: 28, fx: { dmg: 5 }, up: { dmg: 7 } },
  venom_edge: { name: 'Venom Edge', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', glyph: 'venom', hue: 120, fx: { dmg: 5, poison: 3 }, up: { dmg: 7, poison: 4 } },
  exposed_cut: { name: 'Exposed Cut', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', glyph: 'cut', hue: 350, fx: { dmg: 7, vuln: 1 }, up: { dmg: 9, vuln: 2 } },
  sapping_blow: { name: 'Sapping Blow', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', glyph: 'sap', hue: 265, fx: { dmg: 6, weak: 1 }, up: { dmg: 8, weak: 2 } },
  guard_break: { name: 'Guard Break', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', glyph: 'break', hue: 200, fx: { dmg: 8, block: 4 }, up: { dmg: 11, block: 6 } },
  reckless_flare: { name: 'Reckless Flare', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', glyph: 'flare', hue: 8, fx: { dmg: 11, self: 2 }, up: { dmg: 14, self: 2 } },
  pommel: { name: 'Pommel Strike', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', glyph: 'pommel', hue: 32, fx: { dmg: 7, draw: 1 }, up: { dmg: 9, draw: 2 } },
  stone_skin: { name: 'Stone Skin', cost: 1, type: 'skill', rarity: 'common', target: 'self', glyph: 'stone', hue: 220, fx: { block: 8 }, up: { block: 11 } },
  second_wind: { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'common', target: 'self', glyph: 'wind', hue: 175, fx: { block: 5, draw: 1 }, up: { block: 8, draw: 1 } },
  trip_wire: { name: 'Trip Wire', cost: 0, type: 'skill', rarity: 'common', target: 'enemy', glyph: 'wire', hue: 280, fx: { weak: 2 }, up: { weak: 3 } },
  ash_veil: { name: 'Ash Veil', cost: 1, type: 'skill', rarity: 'common', target: 'self', glyph: 'veil', hue: 240, fx: { block: 6, weakAll: 1 }, up: { block: 9, weakAll: 1 } },
  deep_breath: { name: 'Deep Breath', cost: 0, type: 'skill', rarity: 'common', target: 'self', glyph: 'breath', hue: 160, fx: { draw: 2, exhaust: true }, up: { draw: 2 } },
  brace: { name: 'Brace', cost: 2, type: 'skill', rarity: 'common', target: 'self', glyph: 'brace', hue: 215, fx: { block: 14 }, up: { block: 18 } },
  second_sight: { name: 'Second Sight', cost: 1, type: 'skill', rarity: 'common', target: 'self', glyph: 'eye', hue: 190, fx: { draw: 2 }, up: { draw: 3 } },

  // ---- uncommon ----
  firestorm: { name: 'Firestorm', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', glyph: 'storm', hue: 16, fx: { dmg: 9, poison: 2 }, up: { dmg: 12, poison: 2 } },
  executioner: { name: 'Executioner', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', glyph: 'axe', hue: 355, fx: { dmg: 10, execute: true }, up: { dmg: 14, execute: true } },
  venom_cloud: { name: 'Venom Cloud', cost: 1, type: 'skill', rarity: 'uncommon', target: 'all', glyph: 'cloud', hue: 110, fx: { poison: 4 }, up: { poison: 6 } },
  iron_stance: { name: 'Iron Stance', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', glyph: 'stance', hue: 205, fx: { power: 'plated', amount: 3 }, up: { power: 'plated', amount: 4 } },
  ember_heart: { name: 'Ember Heart', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', glyph: 'heart', hue: 20, fx: { power: 'might', amount: 2 }, up: { power: 'might', amount: 3 } },
  cinderplate: { name: 'Cinderplate', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', glyph: 'plate', hue: 30, fx: { power: 'thorns', amount: 3 }, up: { power: 'thorns', amount: 5 } },
  battle_trance: { name: 'Battle Trance', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', glyph: 'trance', hue: 300, fx: { draw: 3, exhaust: true }, up: { draw: 4, exhaust: true } },
  rally: { name: 'Rally', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', glyph: 'banner', hue: 45, fx: { energy: 2, exhaust: true }, up: { energy: 3, exhaust: true } },
  blood_price: { name: 'Blood Price', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', glyph: 'blood', hue: 345, fx: { self: 3, draw: 3 }, up: { self: 2, draw: 3 } },
  flurry: { name: 'Flurry of Embers', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', glyph: 'flurry', hue: 36, fx: { dmg: 4, hits: 3 }, up: { dmg: 5, hits: 3 } },
  venom_fangs: { name: 'Venom Fangs', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', glyph: 'fangs', hue: 130, fx: { dmg: 4, poison: 5 }, up: { dmg: 6, poison: 7 } },
  shattering_blow: { name: 'Shattering Blow', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', glyph: 'shatter', hue: 340, fx: { dmg: 14, vuln: 2 }, up: { dmg: 18, vuln: 3 } },
  soul_harvest: { name: 'Soul Harvest', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', glyph: 'sickle', hue: 150, fx: { dmg: 9, heal: 3 }, up: { dmg: 12, heal: 5 } },

  // ---- rare ----
  dragonfall: { name: 'Dragonfall', cost: 3, type: 'attack', rarity: 'rare', target: 'all', glyph: 'dragon', hue: 10, fx: { dmg: 20 }, up: { dmg: 26 } },
  inferno: { name: 'Inferno', cost: 2, type: 'attack', rarity: 'rare', target: 'all', glyph: 'inferno', hue: 14, fx: { dmg: 14, poison: 3 }, up: { dmg: 18, poison: 4 } },
  starfall: { name: 'Starfall', cost: 2, type: 'attack', rarity: 'rare', target: 'all', glyph: 'star', hue: 50, fx: { dmg: 7, hits: 2 }, up: { dmg: 9, hits: 2 } },
  phoenix_heart: { name: 'Phoenix Heart', cost: 2, type: 'power', rarity: 'rare', target: 'self', glyph: 'phoenix', hue: 40, fx: { power: 'regen', amount: 4 }, up: { power: 'regen', amount: 6 } },
  colossus: { name: 'Colossus', cost: 2, type: 'power', rarity: 'rare', target: 'self', glyph: 'colossus', hue: 26, fx: { power: 'might', amount: 4 }, up: { power: 'might', amount: 6 } },
  toxic_bloom: { name: 'Toxic Bloom', cost: 2, type: 'power', rarity: 'rare', target: 'self', glyph: 'bloom', hue: 100, fx: { power: 'toxic', amount: 2 }, up: { power: 'toxic', amount: 3 } },
  time_sand: { name: 'Time Sand', cost: 1, type: 'skill', rarity: 'rare', target: 'self', glyph: 'hourglass', hue: 55, fx: { energy: 2, draw: 2, exhaust: true }, up: { cost: 0, energy: 2, draw: 2, exhaust: true } },
  aegis: { name: 'Aegis of Dawn', cost: 2, type: 'skill', rarity: 'rare', target: 'self', glyph: 'aegis', hue: 48, fx: { block: 22, draw: 1 }, up: { block: 28, draw: 1 } },
};

export function cardDef(id) { return CARDS[id]; }

// The effective numbers for a card instance {id, up}.
export function cardFx(card) {
  const def = CARDS[card.id];
  return card.up && def.up ? { ...def.fx, ...def.up } : def.fx;
}
export function cardCost(card) {
  const def = CARDS[card.id];
  return card.up && def.up && def.up.cost !== undefined ? def.up.cost : def.cost;
}

const STATUS_WORDS = { poison: 'Poison', vuln: 'Exposed', weak: 'Weak' };

// Human-readable rules text, built from the same fx the engine resolves.
export function cardText(card) {
  const def = CARDS[card.id];
  const fx = cardFx(card);
  const parts = [];
  if (fx.dmg) {
    let t = `Deal ${fx.dmg} damage`;
    if (fx.hits > 1) t += ` ${fx.hits} times`;
    if (def.target === 'all') t += ' to ALL enemies';
    if (fx.execute) t += '. Double against enemies below half health';
    parts.push(t + '.');
  }
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  if (fx.poison) parts.push(`Apply ${fx.poison} ${STATUS_WORDS.poison}${def.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (fx.vuln) parts.push(`Apply ${fx.vuln} ${STATUS_WORDS.vuln}.`);
  if (fx.weak) parts.push(`Apply ${fx.weak} ${STATUS_WORDS.weak}.`);
  if (fx.weakAll) parts.push(`Apply ${fx.weakAll} ${STATUS_WORDS.weak} to ALL enemies.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} Energy.`);
  if (fx.draw) parts.push(`Draw ${fx.draw} card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.heal) parts.push(`Heal ${fx.heal} HP.`);
  if (fx.self) parts.push(`Lose ${fx.self} HP.`);
  if (fx.power) {
    const names = {
      might: `Gain ${fx.amount} Might.`,
      plated: `At the end of your turn, gain ${fx.amount} Block.`,
      thorns: `Attackers take ${fx.amount} damage.`,
      regen: `At the start of your turn, heal ${fx.amount} HP.`,
      toxic: `Your Poison applies ${fx.amount} more.`,
    };
    parts.push(names[fx.power]);
  }
  if (fx.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export const STARTER_DECK = [
  'ember_slash', 'ember_slash', 'ember_slash', 'ember_slash', 'ember_slash',
  'ashen_guard', 'ashen_guard', 'ashen_guard', 'ashen_guard',
  'kindle',
];

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

// ---- foes ----
// moves: weighted intents. kind attack/block/buff/debuff/mixed. The engine
// telegraphs the chosen move above the foe's head before the player acts.
export const FOES = {
  ash_imp: { name: 'Ash Imp', hp: [28, 34], art: 'imp', hue: 18, moves: [
    { kind: 'attack', dmg: 6, w: 3 }, { kind: 'attack', dmg: 4, hits: 2, w: 2 }, { kind: 'debuff', weak: 1, w: 1 } ] },
  cinder_hound: { name: 'Cinder Hound', hp: [32, 38], art: 'hound', hue: 28, moves: [
    { kind: 'attack', dmg: 7, w: 3 }, { kind: 'buff', str: 2, w: 1 }, { kind: 'attack', dmg: 5, hits: 2, w: 2 } ] },
  soot_sprite: { name: 'Soot Sprite', hp: [24, 30], art: 'sprite', hue: 265, moves: [
    { kind: 'debuff', weak: 2, w: 2 }, { kind: 'attack', dmg: 5, w: 2 }, { kind: 'debuff', vuln: 1, w: 1 } ] },
  rubble_golem: { name: 'Rubble Golem', hp: [46, 54], art: 'golem', hue: 220, moves: [
    { kind: 'attack', dmg: 9, w: 3 }, { kind: 'block', block: 12, w: 2 }, { kind: 'mixed', dmg: 6, block: 6, w: 2 } ] },
  ember_moth: { name: 'Ember Moth', hp: [26, 32], art: 'moth', hue: 42, moves: [
    { kind: 'buff', str: 2, w: 2 }, { kind: 'attack', dmg: 6, w: 3 }, { kind: 'attack', dmg: 3, hits: 3, w: 1 } ] },
  slag_brute: { name: 'Slag Brute', hp: [56, 66], art: 'brute', hue: 12, moves: [
    { kind: 'attack', dmg: 11, w: 3 }, { kind: 'attack', dmg: 6, hits: 2, w: 2 }, { kind: 'debuff', vuln: 2, w: 1 } ] },
  venom_widow: { name: 'Venom Widow', hp: [48, 56], art: 'widow', hue: 120, moves: [
    { kind: 'mixed', dmg: 6, poison: 3, w: 3 }, { kind: 'attack', dmg: 9, w: 2 }, { kind: 'debuff', weak: 2, w: 1 } ] },
  ash_wraith: { name: 'Ash Wraith', hp: [48, 58], art: 'wraith', hue: 250, moves: [
    { kind: 'mixed', dmg: 7, weak: 1, w: 2 }, { kind: 'debuff', vuln: 2, w: 2 }, { kind: 'attack', dmg: 10, w: 2 } ] },
  furnace_knight: { name: 'Furnace Knight', hp: [64, 74], art: 'knight', hue: 8, moves: [
    { kind: 'mixed', dmg: 9, block: 8, w: 3 }, { kind: 'attack', dmg: 12, w: 2 }, { kind: 'buff', str: 3, w: 1 } ] },
  obsidian_titan: { name: 'Obsidian Titan', hp: [86, 100], art: 'titan', hue: 275, moves: [
    { kind: 'attack', dmg: 14, w: 3 }, { kind: 'block', block: 18, w: 2 }, { kind: 'mixed', dmg: 9, vuln: 1, w: 2 } ] },
  pyre_cultist: { name: 'Pyre Cultist', hp: [60, 70], art: 'cultist', hue: 345, moves: [
    { kind: 'buff', str: 3, w: 2 }, { kind: 'attack', dmg: 8, hits: 2, w: 2 }, { kind: 'mixed', dmg: 7, weak: 2, w: 2 } ] },
  storm_roc: { name: 'Storm Roc', hp: [70, 82], art: 'roc', hue: 195, moves: [
    { kind: 'attack', dmg: 5, hits: 3, w: 3 }, { kind: 'attack', dmg: 13, w: 2 }, { kind: 'debuff', vuln: 2, w: 1 } ] },
  void_ember: { name: 'Void Ember', hp: [76, 88], art: 'void', hue: 300, moves: [
    { kind: 'mixed', dmg: 11, poison: 2, w: 2 }, { kind: 'attack', dmg: 15, w: 2 }, { kind: 'buff', str: 2, block: 10, w: 1 } ] },
  kiln_ogre: { name: 'Kiln Ogre', hp: [80, 90], art: 'ogre', hue: 22, elite: true, moves: [
    { kind: 'attack', dmg: 12, w: 3 }, { kind: 'mixed', dmg: 8, weak: 2, w: 2 }, { kind: 'buff', str: 3, w: 1 } ] },
  slag_colossus: { name: 'Slag Colossus', hp: [110, 124], art: 'colossus', hue: 16, elite: true, moves: [
    { kind: 'attack', dmg: 16, w: 2 }, { kind: 'mixed', dmg: 10, block: 12, w: 2 }, { kind: 'attack', dmg: 7, hits: 2, w: 2 } ] },
  cinder_wyrm: { name: 'Cinder Wyrm', hp: [134, 150], art: 'wyrm', hue: 6, elite: true, moves: [
    { kind: 'attack', dmg: 8, hits: 3, w: 2 }, { kind: 'mixed', dmg: 13, vuln: 2, w: 2 }, { kind: 'buff', str: 3, w: 1 } ] },
  warden_cinders: { name: 'Warden of Cinders', hp: [118, 118], art: 'warden', hue: 24, boss: true, moves: [
    { kind: 'attack', dmg: 12, w: 3 }, { kind: 'mixed', dmg: 8, block: 10, w: 2 },
    { kind: 'debuff', weak: 2, vuln: 1, w: 1 }, { kind: 'buff', str: 2, w: 1 } ] },
  slag_mother: { name: 'The Slag Mother', hp: [172, 172], art: 'mother', hue: 14, boss: true, moves: [
    { kind: 'attack', dmg: 14, w: 3 }, { kind: 'mixed', dmg: 9, poison: 3, w: 2 },
    { kind: 'attack', dmg: 7, hits: 2, w: 2 }, { kind: 'buff', str: 3, block: 12, w: 1 } ] },
  pyrelord: { name: 'Pyrelord Vaath', hp: [232, 232], art: 'pyrelord', hue: 4, boss: true, moves: [
    { kind: 'attack', dmg: 16, w: 3 }, { kind: 'attack', dmg: 8, hits: 3, w: 2 },
    { kind: 'mixed', dmg: 12, vuln: 2, w: 2 }, { kind: 'buff', str: 3, block: 14, w: 1 },
    { kind: 'debuff', weak: 2, w: 1 } ] },
};

// Encounter groups per act: [foeIds, weight].
export const ENCOUNTERS = {
  1: [
    [['ash_imp'], 3], [['cinder_hound'], 3], [['soot_sprite', 'ash_imp'], 2],
    [['ember_moth'], 2], [['rubble_golem'], 2], [['ash_imp', 'ash_imp'], 2],
    [['cinder_hound', 'soot_sprite'], 1],
  ],
  2: [
    [['slag_brute'], 3], [['venom_widow'], 2], [['ash_wraith', 'soot_sprite'], 2],
    [['furnace_knight'], 2], [['ember_moth', 'ember_moth'], 2], [['slag_brute', 'ash_imp'], 1],
    [['venom_widow', 'ash_wraith'], 1],
  ],
  3: [
    [['obsidian_titan'], 2], [['pyre_cultist', 'ash_wraith'], 2], [['storm_roc'], 2],
    [['void_ember'], 2], [['furnace_knight', 'pyre_cultist'], 1], [['storm_roc', 'ember_moth'], 1],
  ],
};
export const ELITES = { 1: 'kiln_ogre', 2: 'slag_colossus', 3: 'cinder_wyrm' };
export const BOSSES = { 1: 'warden_cinders', 2: 'slag_mother', 3: 'pyrelord' };
export const ACT_NAMES = { 1: 'The Cinder Steps', 2: 'The Slag Galleries', 3: 'The Pyre Crown' };

// ---- relics: lasting passives, shown as a row of icons over the battlefield ----
export const RELICS = {
  ember_charm: { name: 'Ember Charm', glyph: 'flame', hue: 30, desc: 'Start each combat with 6 Block.' },
  whetstone: { name: 'Whetstone', glyph: 'stone', hue: 210, desc: 'Start each combat with 1 Might.' },
  iron_locket: { name: 'Iron Locket', glyph: 'heart', hue: 350, desc: 'Gain 12 Max HP.' },
  travelers_cloak: { name: "Traveler's Cloak", glyph: 'veil', hue: 160, desc: 'Heal 4 HP after each fight.' },
  sunshard: { name: 'Sunshard', glyph: 'star', hue: 48, desc: 'Gain 1 Energy on the first turn of combat.' },
  venom_vial: { name: 'Venom Vial', glyph: 'venom', hue: 120, desc: 'Apply 3 Poison to ALL enemies at combat start.' },
  thorn_brooch: { name: 'Thorn Brooch', glyph: 'wire', hue: 100, desc: 'Attackers take 2 damage.' },
  coin_purse: { name: 'Coin Purse', glyph: 'coin', hue: 45, desc: 'Gain 25% more Gold.' },
  card_case: { name: 'Card Case', glyph: 'eye', hue: 190, desc: 'Draw 1 extra card on the first turn of combat.' },
  phoenix_feather: { name: 'Phoenix Feather', glyph: 'phoenix', hue: 36, desc: 'Revive once at 30% HP instead of dying.' },
  stone_heart: { name: 'Stone Heart', glyph: 'brace', hue: 220, desc: 'Half your Block carries to the next turn.' },
  ash_mirror: { name: 'Ash Mirror', glyph: 'veil', hue: 275, desc: 'Apply 1 Exposed to ALL enemies at combat start.' },
  war_drum: { name: 'War Drum', glyph: 'banner', hue: 12, desc: 'Gain 2 Might against Elites and Bosses.' },
  lucky_ember: { name: 'Lucky Ember', glyph: 'sparks', hue: 40, desc: 'Foes drop potions far more often.' },
};
export const RELIC_POOL = Object.keys(RELICS);

// ---- potions: one-use draughts, three belt slots ----
export const POTIONS = {
  fire: { name: 'Fire Draught', glyph: 'flame', hue: 16, target: 'enemy', desc: 'Deal 14 damage to an enemy.' },
  stone: { name: 'Stone Draught', glyph: 'shield', hue: 215, target: 'self', desc: 'Gain 14 Block.' },
  might: { name: 'Might Draught', glyph: 'heart', hue: 20, target: 'self', desc: 'Gain 2 Might this combat.' },
  surge: { name: 'Surge Draught', glyph: 'star', hue: 48, target: 'self', desc: 'Gain 2 Energy.' },
  mending: { name: 'Mending Draught', glyph: 'breath', hue: 150, target: 'self', desc: 'Heal 16 HP.' },
  venom: { name: 'Venom Draught', glyph: 'venom', hue: 120, target: 'enemy', desc: 'Apply 9 Poison to an enemy.' },
};
export const POTION_POOL = Object.keys(POTIONS);

// ---- events: quiet rooms with a choice and a consequence ----
export const EVENTS = [
  { id: 'shrine', title: 'Shrine of Low Embers',
    body: 'A bowl of banked coals still glows in a cracked shrine. The old wardens left offerings here before the long climb.',
    choices: [
      { label: 'Warm your hands', detail: 'Heal 18 HP', fx: { heal: 18 } },
      { label: 'Take the ember heart', detail: 'Gain 6 Max HP', fx: { maxHp: 6 } },
      { label: 'Leave it be', detail: 'Nothing happens', fx: {} },
    ] },
  { id: 'gambler', title: 'The Ash Gambler',
    body: 'A soot-faced gambler rattles two bone dice in a tin cup. "Double or ash, climber. The spire loves a wager."',
    choices: [
      { label: 'Wager 50 Gold', detail: '50% to win 110 Gold', fx: { gamble: 50 }, needGold: 50 },
      { label: 'Wager 100 Gold', detail: '50% to win 230 Gold', fx: { gamble: 100 }, needGold: 100 },
      { label: 'Walk away', detail: 'Keep your purse shut', fx: {} },
    ] },
  { id: 'forge', title: 'Abandoned Forge',
    body: 'The bellows still breathe on their own. One card could be reforged here, if you know which edge matters.',
    choices: [
      { label: 'Reforge a card', detail: 'Upgrade a random card', fx: { upgradeRandom: true } },
      { label: 'Melt a card down', detail: 'Remove a random starter card', fx: { removeStarter: true } },
      { label: 'Leave the forge cold', detail: 'Nothing happens', fx: {} },
    ] },
  { id: 'knight', title: 'The Wounded Knight',
    body: 'A knight of the lower steps sits against the wall, helm off, sword across his knees. "Coin for the road down, and take this trinket. It never saved me."',
    choices: [
      { label: 'Give 60 Gold', detail: 'Gain a random Relic', fx: { buyRelic: 60 }, needGold: 60 },
      { label: 'Share your rations', detail: 'Lose 6 HP, gain 45 Gold', fx: { self: 6, gold: 45 } },
      { label: 'Climb on', detail: 'Nothing happens', fx: {} },
    ] },
  { id: 'pool', title: 'Pool of Liquid Starlight',
    body: 'A basin of slow, bright liquid mirrors a sky that is not above you. Something powerful sleeps at the bottom.',
    choices: [
      { label: 'Reach in', detail: 'Lose 9 HP, gain a Rare card', fx: { self: 9, rareCard: true } },
      { label: 'Drink deep', detail: 'Heal 12 HP, gain a Potion', fx: { heal: 12, potion: true } },
      { label: 'Back away', detail: 'Nothing happens', fx: {} },
    ] },
];
