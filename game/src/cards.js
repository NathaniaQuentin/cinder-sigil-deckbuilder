// Card catalogue for Cinder Sigil: every playable card, its cost, rarity,
// rules text and effect numbers. combat.js interprets the `fx` numbers, so
// balancing a card never means touching the turn engine. `up` overrides the
// base numbers for the upgraded (+) version of the same card.
//
// Effect keys understood by the engine:
//   dmg / hits   damage per hit and how many hits (targeted unless aoe)
//   aoe          hit every living enemy instead of one target
//   block        gain Block (absorbs damage until your next turn)
//   blockDmg     deal damage equal to your current Block, times this factor
//   burn         apply Burn stacks (ticks at enemy turn start, then decays)
//   sigil        apply Sigil marks (your attacks deal +1 per mark)
//   detonate     consume all Burn on target, dealing this much per stack
//   vuln / weak  Vulnerable (+50% damage taken) / Weak (-25% damage dealt)
//   str          gain Strength (permanent +damage on attacks this combat)
//   draw         draw cards, energy: gain Energy this turn
//   heal         restore HP, gold: gain gold, exhaust: card leaves the combat
//   selfDmg      lose HP (through Block), stripBlock: remove enemy Block
//   power        a lasting rule for this combat, named by `powerId`

export const RARITY_COLORS = {
  starter: '#9db4c8', common: '#cfe3ef', uncommon: '#57d7c4', rare: '#ffb84d',
};

const C = (id, name, cost, type, rarity, glyph, hue, text, fx, up, upText) =>
  ({ id, name, cost, type, rarity, glyph, hue, text, fx, up: up || {}, upText: upText || text });

export const CARDS = [
  // ---- Starter deck -------------------------------------------------------
  C('ember-strike', 'Ember Strike', 1, 'attack', 'starter', '✦', 18,
    'Deal 6 damage.', { dmg: 6 }, { dmg: 9 }, 'Deal 9 damage.'),
  C('ash-guard', 'Ash Guard', 1, 'skill', 'starter', '⬢', 210,
    'Gain 5 Block.', { block: 5 }, { block: 8 }, 'Gain 8 Block.'),
  C('lantern-flare', 'Lantern Flare', 1, 'attack', 'starter', '☀', 42,
    'Deal 4 damage. Apply 2 Burn.', { dmg: 4, burn: 2 },
    { dmg: 6, burn: 3 }, 'Deal 6 damage. Apply 3 Burn.'),

  // ---- Attacks ------------------------------------------------------------
  C('cinder-lash', 'Cinder Lash', 1, 'attack', 'common', '〰', 8,
    'Deal 5 damage twice.', { dmg: 5, hits: 2 }, { dmg: 7 }, 'Deal 7 damage twice.'),
  C('sigil-brand', 'Sigil Brand', 1, 'attack', 'common', '◎', 280,
    'Deal 4 damage. Apply 2 Sigil.', { dmg: 4, sigil: 2 },
    { dmg: 6, sigil: 3 }, 'Deal 6 damage. Apply 3 Sigil.'),
  C('glass-shard', 'Glass Shard', 0, 'attack', 'common', '◆', 190,
    'Deal 4 damage. Exhaust.', { dmg: 4, exhaust: 1 }, { dmg: 7 }, 'Deal 7 damage. Exhaust.'),
  C('sweeping-arc', 'Sweeping Arc', 2, 'attack', 'common', '◠', 30,
    'Deal 9 damage to ALL enemies.', { dmg: 9, aoe: 1 },
    { dmg: 13 }, 'Deal 13 damage to ALL enemies.'),
  C('bell-toll', 'Bell Toll', 2, 'attack', 'uncommon', '♩', 48,
    'Deal 14 damage. Apply 1 Weak.', { dmg: 14, weak: 1 },
    { dmg: 19 }, 'Deal 19 damage. Apply 1 Weak.'),
  C('starfall-needle', 'Starfall Needle', 1, 'attack', 'uncommon', '✧', 230,
    'Deal 3 damage 3 times.', { dmg: 3, hits: 3 }, { dmg: 4 }, 'Deal 4 damage 3 times.'),
  C('pyre-detonation', 'Pyre Detonation', 2, 'attack', 'uncommon', '✸', 4,
    'Consume ALL Burn on target: deal 4 damage per stack.',
    { detonate: 4 }, { detonate: 6 }, 'Consume ALL Burn on target: deal 6 damage per stack.'),
  C('rampart-slam', 'Rampart Slam', 2, 'attack', 'uncommon', '▦', 200,
    'Deal damage equal to your Block.', { blockDmg: 1 },
    { blockDmg: 1.5 }, 'Deal damage equal to 150% of your Block.'),
  C('oathbound-edge', 'Oathbound Edge', 1, 'attack', 'uncommon', '†', 320,
    'Deal 8 damage. If target has Sigil, draw 1 card.',
    { dmg: 8, sigilDraw: 1 }, { dmg: 11 }, 'Deal 11 damage. If target has Sigil, draw 1 card.'),
  C('comet-verdict', 'Comet Verdict', 3, 'attack', 'rare', '☄', 260,
    'Deal 26 damage. Apply 2 Vulnerable.', { dmg: 26, vuln: 2 },
    { dmg: 34, vuln: 3 }, 'Deal 34 damage. Apply 3 Vulnerable.'),
  C('hundred-sparks', 'Hundred Sparks', 2, 'attack', 'rare', '⁂', 36,
    'Deal 2 damage to ALL enemies 4 times. Apply 1 Burn to ALL.',
    { dmg: 2, hits: 4, aoe: 1, burnAll: 1 },
    { dmg: 3 }, 'Deal 3 damage to ALL enemies 4 times. Apply 1 Burn to ALL.'),
  C('keeper-final-word', "Keeper's Final Word", 3, 'attack', 'rare', '♜', 350,
    'Deal 18 damage. Gain 1 Energy. Exhaust.',
    { dmg: 18, energy: 1, exhaust: 1 }, { dmg: 24 }, 'Deal 24 damage. Gain 1 Energy. Exhaust.'),

  // ---- Skills -------------------------------------------------------------
  C('soot-veil', 'Soot Veil', 1, 'skill', 'common', '☁', 220,
    'Gain 7 Block. Apply 1 Weak to target.', { block: 7, weak: 1, targeted: 1 },
    { block: 10 }, 'Gain 10 Block. Apply 1 Weak to target.'),
  C('kindle', 'Kindle', 0, 'skill', 'common', '♨', 24,
    'Gain 1 Energy. Exhaust.', { energy: 1, exhaust: 1 },
    { energy: 2 }, 'Gain 2 Energy. Exhaust.'),
  C('second-breath', 'Second Breath', 1, 'skill', 'common', '≋', 160,
    'Draw 2 cards.', { draw: 2 }, { draw: 3 }, 'Draw 3 cards.'),
  C('ward-circle', 'Ward Circle', 2, 'skill', 'common', '◯', 195,
    'Gain 13 Block.', { block: 13 }, { block: 18 }, 'Gain 18 Block.'),
  C('oil-slick', 'Oil Slick', 1, 'skill', 'common', '≈', 55,
    'Apply 4 Burn to target.', { burn: 4, targeted: 1 },
    { burn: 6 }, 'Apply 6 Burn to target.'),
  C('trace-the-runes', 'Trace the Runes', 1, 'skill', 'uncommon', 'ᚱ', 275,
    'Apply 3 Sigil to target. Draw 1 card.', { sigil: 3, draw: 1, targeted: 1 },
    { sigil: 4, draw: 2 }, 'Apply 4 Sigil to target. Draw 2 cards.'),
  C('iron-lantern', 'Iron Lantern', 2, 'skill', 'uncommon', '▣', 205,
    'Gain 9 Block. Gain 1 Strength.', { block: 9, str: 1 },
    { block: 12, str: 2 }, 'Gain 12 Block. Gain 2 Strength.'),
  C('unmask', 'Unmask', 1, 'skill', 'uncommon', '◐', 300,
    'Remove target Block. Apply 2 Vulnerable.',
    { stripBlock: 1, vuln: 2, targeted: 1 },
    { cost: 0, vuln: 3 }, 'Remove target Block. Apply 3 Vulnerable.'),
  C('blood-for-light', 'Blood for Light', 0, 'skill', 'uncommon', '♥', 345,
    'Lose 3 HP. Gain 2 Energy. Draw 1 card.',
    { selfDmg: 3, energy: 2, draw: 1 },
    { selfDmg: 2, draw: 2 }, 'Lose 2 HP. Gain 2 Energy. Draw 2 cards.'),
  C('ashen-mend', 'Ashen Mend', 2, 'skill', 'uncommon', '✚', 140,
    'Heal 7 HP. Exhaust.', { heal: 7, exhaust: 1 },
    { heal: 11 }, 'Heal 11 HP. Exhaust.'),
  C('gilded-offering', 'Gilded Offering', 1, 'skill', 'rare', '⬣', 46,
    'Gain 25 gold. Draw 2 cards. Exhaust.', { gold: 25, draw: 2, exhaust: 1 },
    { gold: 40, draw: 3 }, 'Gain 40 gold. Draw 3 cards. Exhaust.'),
  C('stillness', 'Stillness', 2, 'skill', 'rare', '☾', 240,
    'Gain 16 Block. Draw 2 cards.', { block: 16, draw: 2 },
    { block: 22, draw: 3 }, 'Gain 22 Block. Draw 3 cards.'),

  C('ashfall', 'Ashfall', 1, 'attack', 'common', '☔', 220,
    'Deal 5 damage to ALL enemies. Apply 1 Weak to ALL.',
    { dmg: 5, aoe: 1, weak: 1 }, { dmg: 8 }, 'Deal 8 damage to ALL enemies. Apply 1 Weak to ALL.'),
  C('quick-sigil', 'Quick Sigil', 0, 'skill', 'common', '◎', 290,
    'Apply 2 Sigil to target. Exhaust.', { sigil: 2, targeted: 1, exhaust: 1 },
    { sigil: 4 }, 'Apply 4 Sigil to target. Exhaust.'),
  C('tower-shield', 'Tower Shield', 2, 'skill', 'uncommon', '▣', 205,
    'Gain 11 Block. Draw 1 card.', { block: 11, draw: 1 },
    { block: 15, draw: 2 }, 'Gain 15 Block. Draw 2 cards.'),

  // ---- Powers -------------------------------------------------------------
  C('smouldering-heart', 'Smouldering Heart', 2, 'power', 'uncommon', '♡', 12,
    'Power: at the start of your turn, apply 2 Burn to a random enemy.',
    { power: 1, powerId: 'smoulder' }, { cost: 1 }),
  C('sigil-attice', 'Sigil Lattice', 2, 'power', 'uncommon', '⌗', 285,
    'Power: whenever you apply Sigil, gain 3 Block.',
    { power: 1, powerId: 'lattice' }, { cost: 1 }),
  C('tower-breath', 'Tower Breath', 1, 'power', 'rare', '♆', 175,
    'Power: gain 1 extra Energy every turn.',
    { power: 1, powerId: 'breath' }, { cost: 0 }),
  C('ember-covenant', 'Ember Covenant', 3, 'power', 'rare', '⚜', 28,
    'Power: your Burn ticks deal double damage.',
    { power: 1, powerId: 'covenant' }, { cost: 2 }),
  C('watchers-stance', "Watcher's Stance", 2, 'power', 'rare', '♟', 215,
    'Power: at the start of your turn, gain 6 Block.',
    { power: 1, powerId: 'stance' }, { cost: 1 }),
  C('feast-of-ash', 'Feast of Ash', 2, 'power', 'uncommon', '♨', 330,
    'Power: whenever an enemy dies, heal 4 HP and draw 1 card.',
    { power: 1, powerId: 'feast' }, { cost: 1 }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// The ten cards every run starts with: strikes, guards and one flare so the
// Burn plan is visible from the first fight.
export const STARTER_DECK = [
  'ember-strike', 'ember-strike', 'ember-strike', 'ember-strike',
  'ash-guard', 'ash-guard', 'ash-guard', 'ash-guard',
  'lantern-flare', 'sigil-brand',
];

export function cardInstance(id, upgraded = false) {
  return { id, up: !!upgraded, uid: Math.random().toString(36).slice(2, 9) };
}

// Effective numbers for a card instance: base fx merged with upgrade values.
export function effectiveFx(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up ? { ...def.fx, ...def.up } : { ...def.fx };
}

export function effectiveCost(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up && def.up.cost !== undefined ? def.up.cost : def.cost;
}

export function cardName(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up ? `${def.name}+` : def.name;
}

export function cardText(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up ? def.upText : def.text;
}

// Cards that need the player to pick an enemy after selecting the card.
export function needsTarget(inst) {
  const fx = effectiveFx(inst);
  if (fx.aoe) return false;
  return !!(fx.dmg || fx.detonate || fx.blockDmg || fx.targeted);
}

// Draft pool by rarity weight: commons dominate, rares are a treat.
export function draftChoices(rng, count = 3, ownedIds = []) {
  const pool = CARDS.filter((c) => c.rarity !== 'starter');
  const weight = { common: 55, uncommon: 33, rare: 12 };
  const picked = [];
  let guard = 0;
  while (picked.length < count && guard++ < 200) {
    let roll = rng() * 100;
    let rarity = 'common';
    for (const r of ['common', 'uncommon', 'rare']) {
      if (roll < weight[r]) { rarity = r; break; }
      roll -= weight[r];
    }
    const options = pool.filter((c) => c.rarity === rarity && !picked.includes(c.id));
    if (!options.length) continue;
    picked.push(options[Math.floor(rng() * options.length)].id);
  }
  void ownedIds;
  return picked;
}
