// Relics and potions for Cinder Sigil. Relics are passive rules the keeper
// collects on the climb; combat.js and main.js check them by id at the
// moment they matter (combat start, kill, gold gain, rest). Potions are
// one-use buttons in combat. Both are shown in the HUD so a screenshot
// reads the run's build at a glance.

export const RELICS = [
  { id: 'brass-key', name: 'Brass Key', glyph: '⚷', hue: 46,
    text: 'Start each combat with 6 Block.' },
  { id: 'second-wick', name: 'Second Wick', glyph: '♨', hue: 24,
    text: 'Your first attack each combat deals +4 damage.' },
  { id: 'deep-pockets', name: 'Deep Pockets', glyph: '⬣', hue: 50,
    text: 'Gain 30% more gold from every source.' },
  { id: 'ember-heart', name: 'Ember Heart', glyph: '♥', hue: 350,
    text: 'Heal 3 HP whenever an enemy dies.' },
  { id: 'wide-lens', name: 'Wide Lens', glyph: '◎', hue: 200,
    text: 'Draw 1 extra card on the first turn of combat.' },
  { id: 'ashen-boots', name: 'Ashen Boots', glyph: '♟', hue: 160,
    text: 'Rest sites heal 12 extra HP.' },
  { id: 'sigil-stamp', name: 'Sigil Stamp', glyph: '⌗', hue: 280,
    text: 'Cards that apply Sigil apply 1 more.' },
  { id: 'oil-flask', name: 'Oil Flask', glyph: '≈', hue: 55,
    text: 'Cards that apply Burn apply 1 more.' },
  { id: 'iron-ribs', name: 'Iron Ribs', glyph: '▦', hue: 215,
    text: 'Gain 10 max HP. Block cards give +1 Block.' },
  { id: 'star-compass', name: 'Star Compass', glyph: '✧', hue: 240,
    text: 'Card rewards offer a 4th choice.' },
  { id: 'cracked-bell', name: 'Cracked Bell', glyph: '♩', hue: 42,
    text: 'Start each combat with 1 Strength.' },
  { id: 'phoenix-feather', name: 'Phoenix Feather', glyph: '♆', hue: 14,
    text: 'The first time you would die, revive at 20 HP instead.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function unownedRelics(ownedIds) {
  return RELICS.filter((r) => !ownedIds.includes(r.id));
}

export const POTIONS = [
  { id: 'ember-draught', name: 'Ember Draught', glyph: '♨', hue: 16,
    text: 'Deal 12 damage to a random enemy. Apply 3 Burn.' },
  { id: 'ward-tonic', name: 'Ward Tonic', glyph: '⬢', hue: 205,
    text: 'Gain 12 Block.' },
  { id: 'swift-elixir', name: 'Swift Elixir', glyph: '≋', hue: 165,
    text: 'Gain 2 Energy. Draw 2 cards.' },
  { id: 'mending-oil', name: 'Mending Oil', glyph: '✚', hue: 140,
    text: 'Heal 14 HP.' },
  { id: 'sigil-ink', name: 'Sigil Ink', glyph: '◎', hue: 285,
    text: 'Apply 4 Sigil and 2 Vulnerable to ALL enemies.' },
];

export const POTION_BY_ID = Object.fromEntries(POTIONS.map((p) => [p.id, p]));

// The keeper's belt holds three potions; rewards and shops respect it.
export const MAX_POTIONS = 3;

// Random events met between floors. Each choice is a small gamble with a
// visible price; main.js applies the `fx` numbers to the run.
export const EVENTS = [
  { id: 'cold-hearth', title: 'The Cold Hearth',
    body: 'A keeper\'s hearth, long cold. Something glints in the ash: a coin purse, or a nest of cinders still breathing.',
    choices: [
      { label: 'Dig through the ash', hint: 'Gain 45 gold, lose 6 HP', fx: { gold: 45, hp: -6 } },
      { label: 'Warm your hands on the memory', hint: 'Heal 10 HP', fx: { hp: 10 } },
      { label: 'Leave it cold', hint: 'Nothing happens', fx: {} },
    ] },
  { id: 'chart-room', title: 'The Chart Room',
    body: 'Star charts cover the walls, annotated in a hand you almost recognise. One page is loose.',
    choices: [
      { label: 'Study the loose page', hint: 'Upgrade a random card', fx: { upgradeRandom: 1 } },
      { label: 'Tear out a page for kindling', hint: 'Remove a random card, gain 20 gold', fx: { removeRandom: 1, gold: 20 } },
      { label: 'Close the door gently', hint: 'Nothing happens', fx: {} },
    ] },
  { id: 'weeping-statue', title: 'The Weeping Statue',
    body: 'A statue of the first keeper weeps lamp oil. The bowl at its feet is full and faintly warm.',
    choices: [
      { label: 'Drink from the bowl', hint: 'Gain a random potion, lose 4 HP', fx: { potion: 1, hp: -4 } },
      { label: 'Fill your lantern', hint: 'Gain 8 max HP', fx: { maxHp: 8 } },
      { label: 'Bow and move on', hint: 'Nothing happens', fx: {} },
    ] },
  { id: 'moth-market', title: 'The Moth Market',
    body: 'Soot moths have arranged a stall of stolen bright things. They accept gold, or memories of warmth.',
    choices: [
      { label: 'Buy a bright thing (60 gold)', hint: 'Gain a random relic', fx: { gold: -60, relic: 1 }, needGold: 60 },
      { label: 'Trade a memory', hint: 'Lose 8 max HP, gain a random relic', fx: { maxHp: -8, relic: 1 } },
      { label: 'Admire and leave', hint: 'Nothing happens', fx: {} },
    ] },
  { id: 'stairwell-choir', title: 'The Stairwell Choir',
    body: 'Voices harmonise somewhere above, singing the tower\'s old fire drill. The harmony steadies your hands.',
    choices: [
      { label: 'Sing along', hint: 'Upgrade 2 random cards', fx: { upgradeRandom: 2 } },
      { label: 'Listen in silence', hint: 'Heal 14 HP', fx: { hp: 14 } },
      { label: 'Hum a different tune', hint: 'Gain 35 gold', fx: { gold: 35 } },
    ] },
  { id: 'sealed-door', title: 'The Sealed Door',
    body: 'A door sealed with wax and a sigil you know. Behind it: scratching, or treasure settling.',
    choices: [
      { label: 'Break the seal', hint: 'Gain 70 gold and a potion, lose 9 HP', fx: { gold: 70, potion: 1, hp: -9 } },
      { label: 'Re-draw the sigil stronger', hint: 'Gain 6 max HP, heal 6', fx: { maxHp: 6, hp: 6 } },
      { label: 'Walk past', hint: 'Nothing happens', fx: {} },
    ] },
];
