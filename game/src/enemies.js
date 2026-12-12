// Enemy roster for Cinder Sigil: cinder spirits that haunt the burning
// observatory. Each enemy cycles through an intent pattern; the intent for
// the coming enemy turn is always shown above it, so every turn is a plan,
// never a surprise. `shape` picks the original inline-SVG body render.js
// draws; `hue` tints it. No borrowed names, art or characters.
//
// Intent kinds: atk (damage, optional hits), def (gain Block), buff
// (Strength), debuff (Weak/Vulnerable on the player), burn (the spirit
// stokes itself: gains Strength and Block), summon (calls a helper).

const E = (id, name, hp, shape, hue, tier, pattern, flavor) =>
  ({ id, name, hp, shape, hue, tier, pattern, flavor });

const atk = (a, hits = 1) => ({ k: 'atk', a, hits });
const def = (a) => ({ k: 'def', a });
const buff = (a) => ({ k: 'buff', a });
const debuff = (what, a) => ({ k: 'debuff', what, a });
const stoke = () => ({ k: 'stoke' });
const summon = (who) => ({ k: 'summon', who });

export const ENEMIES = [
  // ---- Ordinary spirits (floors 1-9) --------------------------------------
  E('soot-moth', 'Soot Moth', 26, 'moth', 265, 1,
    [atk(6), atk(8), debuff('weak', 1)],
    'Wings of ash, drawn to any lit window.'),
  E('cinder-imp', 'Cinder Imp', 30, 'imp', 16, 1,
    [atk(7), atk(4, 2), buff(2)],
    'It giggles every time something catches fire.'),
  E('ash-hound', 'Ash Hound', 38, 'hound', 24, 1,
    [atk(9), atk(9), atk(5, 2)],
    'It hunts by the smell of warm paper.'),
  E('lens-wraith', 'Lens Wraith', 34, 'wraith', 200, 1,
    [debuff('vuln', 1), atk(11), def(8)],
    'A smudge on the great lens that learned to look back.'),
  E('bell-golem', 'Bell Golem', 52, 'golem', 45, 2,
    [def(12), atk(13), atk(8, 2)],
    'Cast from the tower bell that rang the night of the fire.'),
  E('paper-heron', 'Paper Heron', 36, 'heron', 150, 2,
    [atk(6, 3), atk(12), debuff('weak', 2)],
    'Folded from star charts; every crease is a beak.'),
  E('oil-serpent', 'Oil Serpent', 46, 'serpent', 90, 2,
    [stoke(), atk(14), atk(7, 2)],
    'It swims the lamp-oil channels under the floors.'),
  E('star-eater-mite', 'Star-Eater Mite', 24, 'mite', 300, 2,
    [atk(5, 2), buff(3), atk(10)],
    'Small, patient, and always chewing on something bright.'),
  E('chimney-knight', 'Chimney Knight', 58, 'knight', 215, 3,
    [atk(12), def(14), atk(16), debuff('vuln', 2)],
    'Soot-black armour, a lance of frozen smoke.'),
  E('hourglass-saint', 'Hourglass Saint', 64, 'saint', 50, 3,
    [debuff('weak', 1), atk(15), stoke(), atk(9, 2)],
    'It counts your remaining minutes out loud.'),
  E('orrery-spider', 'Orrery Spider', 54, 'spider', 255, 3,
    [atk(8, 2), summon('soot-moth'), atk(14)],
    'It rebuilt the orrery into a web of brass planets.'),
  E('furnace-choir', 'Furnace Choir', 72, 'choir', 8, 3,
    [atk(10), atk(10), buff(2), atk(7, 3)],
    'Three throats, one hymn, all of it smoke.'),

  // ---- Elites --------------------------------------------------------------
  E('magistrate-of-embers', 'Magistrate of Embers', 92, 'magistrate', 28, 'elite',
    [atk(16), debuff('vuln', 2), atk(9, 2), def(16), atk(20)],
    'It sentences lanterns to burn forever.'),
  E('the-unlit-bride', 'The Unlit Bride', 84, 'bride', 190, 'elite',
    [debuff('weak', 2), atk(18), summon('cinder-imp'), atk(11, 2)],
    'She waits at the top of the stairs for a light that never came.'),
  E('atlas-of-ashes', 'Atlas of Ashes', 110, 'atlas', 35, 'elite',
    [def(20), atk(19), stoke(), atk(12, 2), atk(24)],
    'A giant holding up a ceiling that already fell.'),

  // ---- Final boss ----------------------------------------------------------
  E('vesper-the-last-flame', 'Vesper, the Last Flame', 198, 'vesper', 14, 'boss',
    [atk(18), debuff('vuln', 2), atk(11, 2), def(22), atk(24), summon('cinder-imp')],
    'The observatory fire itself, wearing the keeper it consumed.'),
];

// Boss phase two: below half HP Vesper sheds the keeper shape and hits
// harder, faster. combat.js swaps to this pattern once.
export const BOSS_PHASE2 = [
  atk(13, 2), buff(3), atk(28), debuff('weak', 2), atk(15, 2), stoke(),
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

// Encounter tables by depth: early floors teach one spirit at a time,
// later floors combine them so intents must be read together.
export function encounterFor(floor, kind, rng) {
  const pick = (ids) => ids[Math.floor(rng() * ids.length)];
  if (kind === 'boss') return ['vesper-the-last-flame'];
  if (kind === 'elite') {
    return [pick(['magistrate-of-embers', 'the-unlit-bride', 'atlas-of-ashes'])];
  }
  if (floor <= 2) return [pick(['soot-moth', 'cinder-imp', 'ash-hound'])];
  if (floor <= 5) {
    return rng() < 0.55
      ? [pick(['ash-hound', 'lens-wraith', 'bell-golem', 'paper-heron'])]
      : [pick(['soot-moth', 'cinder-imp']), pick(['cinder-imp', 'lens-wraith'])];
  }
  if (floor <= 9) {
    return rng() < 0.5
      ? [pick(['bell-golem', 'oil-serpent', 'paper-heron', 'star-eater-mite']),
         pick(['soot-moth', 'star-eater-mite', 'cinder-imp'])]
      : [pick(['chimney-knight', 'hourglass-saint', 'orrery-spider'])];
  }
  return rng() < 0.55
    ? [pick(['chimney-knight', 'furnace-choir', 'hourglass-saint']),
       pick(['star-eater-mite', 'lens-wraith', 'paper-heron'])]
    : [pick(['soot-moth', 'cinder-imp']), pick(['ash-hound', 'oil-serpent']),
       pick(['star-eater-mite', 'soot-moth'])];
}

// HP grows a little with depth so late fights stay tense with a grown deck.
export function scaledHp(def, floor) {
  const tierBonus = def.tier === 'boss' ? 0 : def.tier === 'elite' ? 2 : 1;
  return def.hp + Math.max(0, floor - 1) * tierBonus;
}

// Human-readable intent for the bubble above the enemy.
export function intentLabel(intent, strength = 0) {
  switch (intent.k) {
    case 'atk': {
      const each = intent.a + strength;
      return intent.hits > 1 ? `Attack ${each}×${intent.hits}` : `Attack ${each}`;
    }
    case 'def': return `Defend ${intent.a}`;
    case 'buff': return `Strength +${intent.a}`;
    case 'debuff': return intent.what === 'weak' ? `Weaken ${intent.a}` : `Vulnerable ${intent.a}`;
    case 'stoke': return 'Stoke the fire';
    case 'summon': return 'Summon help';
    default: return 'Watching';
  }
}

// Total damage the shown intents will deal next enemy turn, before Block
// and Weak: the number the player plans their defence around.
export function incomingDamage(enemies) {
  return enemies
    .filter((e) => e.hp > 0 && e.intent.k === 'atk')
    .reduce((sum, e) => {
      let each = e.intent.a + e.status.str;
      if (e.status.weak > 0) each = Math.floor(each * 0.75);
      return sum + each * (e.intent.hits || 1);
    }, 0);
}

export function intentIcon(intent) {
  switch (intent.k) {
    case 'atk': return '⚔';
    case 'def': return '⬢';
    case 'buff': return '↑';
    case 'debuff': return '↓';
    case 'stoke': return '♨';
    case 'summon': return '✚';
    default: return '?';
  }
}
