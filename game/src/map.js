// Seeded randomness and the branching tower map for Cinder Sigil.
// One seed drives the whole run (map, encounters, drafts, shop), so a run
// is reproducible from the seed shown on the title screen and in the HUD,
// and screenshots of a seed always show the same tower.

export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// mulberry32: small, fast, good enough for shuffles and drafts.
export function makeRng(seedText) {
  let a = hashSeed(seedText) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(rng, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export const FLOORS = 15;
export const NODE_TYPES = {
  combat: { label: 'Combat', glyph: '⚔', hue: 16 },
  elite: { label: 'Elite', glyph: '♜', hue: 350 },
  event: { label: 'Event', glyph: '?', hue: 265 },
  rest: { label: 'Rest', glyph: '☾', hue: 160 },
  shop: { label: 'Shop', glyph: '⬣', hue: 46 },
  treasure: { label: 'Treasure', glyph: '✦', hue: 52 },
  boss: { label: 'Vesper', glyph: '♨', hue: 8 },
};

// Build the tower: 15 floors, 3-4 rooms on most floors, each room linking
// up to 1-2 rooms on the next floor so the climb is a route-planning
// choice (safe rests vs rich elites), ending in the single boss room.
export function generateMap(rng) {
  const floors = [];
  for (let floor = 1; floor <= FLOORS; floor++) {
    if (floor === FLOORS) {
      floors.push([{ id: `f${floor}-0`, floor, col: 1.5, type: 'boss', links: [] }]);
      continue;
    }
    const width = floor === 1 ? 3 : 3 + (rng() < 0.45 ? 1 : 0);
    const nodes = [];
    for (let col = 0; col < width; col++) {
      nodes.push({
        id: `f${floor}-${col}`, floor, col: col + (4 - width) / 2,
        type: roomTypeFor(floor, rng), links: [],
      });
    }
    floors.push(nodes);
  }
  // Fixed beats so every run has a shape: treasure mid-tower, a rest
  // before the boss, and no elite on the very first floors.
  floors[6][0].type = 'treasure';
  floors[12].forEach((n) => { if (n.type === 'elite') n.type = 'combat'; });
  floors[13].forEach((n) => { n.type = 'rest'; });
  // Guarantee a late shop so saved gold always has somewhere to go.
  if (!floors[10].some((n) => n.type === 'shop') && !floors[11].some((n) => n.type === 'shop')) {
    floors[11][floors[11].length - 1].type = 'shop';
  }
  // Link each room upward to the nearest rooms on the next floor, then
  // guarantee every room above has at least one way in.
  for (let f = 0; f < FLOORS - 1; f++) {
    const here = floors[f];
    const above = floors[f + 1];
    for (const node of here) {
      const sorted = [...above].sort(
        (a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.links.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.links.push(sorted[1].id);
      node.links = [...new Set(node.links)];
    }
    for (const target of above) {
      if (!here.some((n) => n.links.includes(target.id))) {
        const nearest = [...here].sort(
          (a, b) => Math.abs(a.col - target.col) - Math.abs(b.col - target.col))[0];
        nearest.links.push(target.id);
      }
    }
  }
  return floors;
}

function roomTypeFor(floor, rng) {
  if (floor === 1) return 'combat';
  const roll = rng();
  if (floor >= 5 && roll < 0.14) return 'elite';
  if (roll < 0.30) return 'event';
  if (roll < 0.42) return 'rest';
  if (roll < 0.54) return 'shop';
  if (roll < 0.60 && floor >= 4) return 'treasure';
  return 'combat';
}

export function nodeById(floors, id) {
  for (const floor of floors) {
    const found = floor.find((n) => n.id === id);
    if (found) return found;
  }
  return null;
}

// Rooms the player may enter next: floor 1 at the start, then the links
// of the room they are standing in.
export function reachableNodes(floors, currentId) {
  if (!currentId) return floors[0];
  const current = nodeById(floors, currentId);
  if (!current) return [];
  return current.links.map((id) => nodeById(floors, id)).filter(Boolean);
}

// The road ahead for the combat HUD strip: one representative room per
// remaining floor (the reachable one when known), ending at the boss.
export function routeAhead(floors, currentId) {
  const current = currentId ? nodeById(floors, currentId) : null;
  const startFloor = current ? current.floor : 1;
  const route = [];
  for (let f = startFloor; f <= FLOORS; f++) {
    const nodes = floors[f - 1];
    route.push(nodes[Math.floor(nodes.length / 2)]);
  }
  return route;
}
