// Boot and state machine for Cinder Sigil. This file owns the run: which
// screen is showing, what entering a room does, rewards, the shop, rests,
// events and treasure, keyboard input, and the deterministic ?shot=
// showcase states used for screenshots. Combat rules live in combat.js,
// painting in render.js, content in cards/enemies/relics.js.

import { STARTER_DECK, cardInstance, draftChoices, needsTarget } from './cards.js';
import { encounterFor } from './enemies.js';
import { EVENTS, MAX_POTIONS, POTIONS, unownedRelics } from './relics.js';
import { generateMap, makeRng, nodeById, pick, reachableNodes, shuffle } from './map.js';
import {
  combatWon, endTurn, gainGold, hasRelic, logLine, playCard, startCombat, usePotion,
} from './combat.js';
import { renderApp } from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);

const state = {
  screen: 'title',
  seed: params.get('seed') || `tower-${Math.floor(Math.random() * 90000 + 10000)}`,
  rng: null, map: [], run: null, combat: null,
  reward: null, shop: null, shopMode: null, event: null, treasure: null,
  restMode: null, reachableIds: [], showHelp: false, showDeck: false,
  muted: false,
};

function render() {
  if (state.screen === 'map') {
    state.reachableIds = reachableNodes(state.map, state.run.currentId).map((n) => n.id);
  }
  renderApp(root, state, actions);
}

function newRun(seed) {
  state.seed = seed;
  state.rng = makeRng(seed);
  state.map = generateMap(state.rng);
  state.run = {
    hp: 75, maxHp: 75, gold: 60, floor: 1, currentId: null, visited: [],
    deck: STARTER_DECK.map((id) => cardInstance(id)),
    relics: [], potions: ['ward-tonic'], featherUsed: false,
    startedAt: Date.now(),
    stats: { kills: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, potionsUsed: 0 },
  };
  state.combat = null;
  state.screen = 'map';
}

function randomRelic() {
  const options = unownedRelics(state.run.relics);
  return options.length ? pick(state.rng, options).id : null;
}

function grantRelic(id) {
  if (!id || state.run.relics.includes(id)) return;
  state.run.relics.push(id);
  if (id === 'iron-ribs') { state.run.maxHp += 10; state.run.hp += 10; }
}

function randomPotion() {
  return pick(state.rng, POTIONS).id;
}

function enterNode(node) {
  const run = state.run;
  run.currentId = node.id;
  run.floor = node.floor;
  if (!run.visited.includes(node.id)) run.visited.push(node.id);
  state.restMode = null;
  state.shopMode = null;
  sfx.click();
  switch (node.type) {
    case 'combat':
    case 'elite':
    case 'boss':
      startCombat(state, encounterFor(node.floor, node.type, state.rng), node.type);
      state.screen = 'combat';
      break;
    case 'rest':
      state.screen = 'rest';
      break;
    case 'shop':
      state.shop = makeShop();
      state.screen = 'shop';
      break;
    case 'event':
      state.event = pick(state.rng, EVENTS);
      state.screen = 'event';
      break;
    case 'treasure':
      state.treasure = { gold: 55 + Math.floor(state.rng() * 45), relicId: randomRelic() };
      state.screen = 'treasure';
      break;
    default:
      state.screen = 'map';
  }
  render();
}

function makeShop() {
  const cardIds = draftChoices(state.rng, 4);
  const relicOptions = shuffle(state.rng, unownedRelics(state.run.relics)).slice(0, 2);
  return {
    cards: cardIds.map((id) => ({ id, price: 45 + Math.floor(state.rng() * 55), sold: false })),
    relics: relicOptions.map((r) => ({ id: r.id, price: 130 + Math.floor(state.rng() * 70), sold: false })),
    potion: { id: randomPotion(), price: 38, sold: false },
    removePrice: 60, removed: false,
  };
}

// Combat ended in victory: pay gold, maybe a potion, an elite relic, then
// the card draft. The boss ends the run instead.
function combatVictory() {
  const run = state.run;
  const kind = state.combat.kind;
  sfx.victory();
  if (kind === 'boss') {
    state.screen = 'win';
    render();
    return;
  }
  const baseGold = kind === 'elite' ? 65 : 22 + Math.floor(state.rng() * 18);
  const gold = gainGold(state, baseGold);
  let sub = `The stair is clear. You gather ⬣ ${gold} gold from the ash.`;
  if (kind === 'elite') {
    const relicId = randomRelic();
    if (relicId) {
      grantRelic(relicId);
      sub += ' The elite guarded a relic — it is yours now (see the top bar).';
    }
  }
  if (state.rng() < 0.35 && run.potions.length < MAX_POTIONS) {
    run.potions.push(randomPotion());
    sub += ' A potion survived the fight, added to your belt.';
  }
  const choices = draftChoices(state.rng, hasRelic(state, 'star-compass') ? 4 : 3);
  state.reward = {
    title: kind === 'elite' ? 'Elite sealed — choose a card' : 'Victory — choose a card',
    sub, choices,
  };
  state.screen = 'reward';
  render();
}

function checkCombatEnd() {
  if (state.run.hp <= 0) {
    state.screen = 'lose';
    sfx.defeat();
    render();
    return true;
  }
  if (state.screen === 'combat' && combatWon(state)) {
    combatVictory();
    return true;
  }
  return false;
}

function backToMap() {
  state.screen = 'map';
  state.restMode = null;
  state.shopMode = null;
  render();
}

const actions = {
  start() {
    sfx.click();
    const fresh = state.screen === 'win' || state.screen === 'lose';
    newRun(fresh ? `tower-${Math.floor(Math.random() * 90000 + 10000)}` : state.seed);
    render();
  },
  help() { state.showHelp = true; render(); },
  closeHelp() { state.showHelp = false; render(); },
  deck() { state.showDeck = true; render(); },
  closeDeck() { state.showDeck = false; render(); },
  mute() {
    state.muted = !state.muted;
    setMuted(state.muted);
    render();
  },
  node(data) {
    const node = nodeById(state.map, data.id);
    if (node && state.reachableIds.includes(node.id)) enterNode(node);
  },
  card(data) {
    const i = Number(data.i);
    const inst = state.combat.hand[i];
    if (!inst) return;
    if (needsTarget(inst)) {
      state.combat.selected = state.combat.selected === i ? -1 : i;
      sfx.click();
      render();
    } else if (playCard(state, i)) {
      if (!checkCombatEnd()) render();
    } else {
      logLine(state, 'Not enough Energy for that card.');
      render();
    }
  },
  enemy(data) {
    const c = state.combat;
    if (c.selected < 0) return;
    if (playCard(state, c.selected, Number(data.i))) {
      if (!checkCombatEnd()) render();
    }
  },
  endTurn() {
    if (state.screen !== 'combat') return;
    const result = endTurn(state);
    if (result !== 'lose' && result !== 'won') sfx.turnStart();
    if (result === 'lose' || !checkCombatEnd()) render();
  },
  potion(data) {
    if (state.screen !== 'combat') return;
    if (usePotion(state, Number(data.i)) && !checkCombatEnd()) render();
  },
  draft(data) {
    const id = state.reward.choices[Number(data.i)];
    if (id) state.run.deck.push(cardInstance(id));
    sfx.gold();
    backToMap();
  },
  skipDraft() { backToMap(); },
  restHeal() {
    const run = state.run;
    const amount = Math.round(run.maxHp * 0.3) + (hasRelic(state, 'ashen-boots') ? 12 : 0);
    run.hp = Math.min(run.maxHp, run.hp + amount);
    sfx.heal();
    backToMap();
  },
  restUpgrade() { state.restMode = 'upgrade'; render(); },
  restBack() { state.restMode = null; render(); },
  upgradeCard(data) {
    const inst = state.run.deck[Number(data.i)];
    if (inst && !inst.up) inst.up = true;
    sfx.power();
    backToMap();
  },
  buyCard(data) {
    const item = state.shop.cards[Number(data.i)];
    if (!item || item.sold || state.run.gold < item.price) return;
    state.run.gold -= item.price;
    item.sold = true;
    state.run.deck.push(cardInstance(item.id));
    sfx.gold();
    render();
  },
  buyRelic(data) {
    const item = state.shop.relics[Number(data.i)];
    if (!item || item.sold || state.run.gold < item.price) return;
    state.run.gold -= item.price;
    item.sold = true;
    grantRelic(item.id);
    sfx.power();
    render();
  },
  buyPotion() {
    const item = state.shop.potion;
    if (item.sold || state.run.gold < item.price || state.run.potions.length >= MAX_POTIONS) return;
    state.run.gold -= item.price;
    item.sold = true;
    state.run.potions.push(item.id);
    sfx.gold();
    render();
  },
  shopRemove() { state.shopMode = 'remove'; render(); },
  removeCard(data) {
    const i = Number(data.i);
    if (state.shop.removed || state.run.gold < state.shop.removePrice) return;
    state.run.gold -= state.shop.removePrice;
    state.shop.removed = true;
    state.run.deck.splice(i, 1);
    state.shopMode = null;
    sfx.click();
    render();
  },
  leaveRoom() { backToMap(); },
  eventChoice(data) {
    const choice = state.event.choices[Number(data.i)];
    if (!choice) return;
    applyEventFx(choice.fx);
    if (state.run.hp <= 0) {
      state.screen = 'lose';
      sfx.defeat();
      render();
      return;
    }
    backToMap();
  },
  claimTreasure() {
    gainGold(state, state.treasure.gold);
    grantRelic(state.treasure.relicId);
    sfx.gold();
    backToMap();
  },
};

function applyEventFx(fx) {
  const run = state.run;
  if (fx.gold) {
    if (fx.gold > 0) gainGold(state, fx.gold);
    else run.gold = Math.max(0, run.gold + fx.gold);
  }
  if (fx.maxHp) {
    run.maxHp = Math.max(10, run.maxHp + fx.maxHp);
    if (fx.maxHp > 0) run.hp += fx.maxHp;
    run.hp = Math.min(run.hp, run.maxHp);
  }
  if (fx.hp) run.hp = Math.min(run.maxHp, run.hp + fx.hp);
  if (fx.potion && run.potions.length < MAX_POTIONS) run.potions.push(randomPotion());
  if (fx.relic) grantRelic(randomRelic());
  for (let i = 0; i < (fx.upgradeRandom || 0); i++) {
    const plain = run.deck.filter((c) => !c.up);
    if (plain.length) pick(state.rng, plain).up = true;
  }
  for (let i = 0; i < (fx.removeRandom || 0); i++) {
    if (run.deck.length > 5) run.deck.splice(Math.floor(state.rng() * run.deck.length), 1);
  }
}

document.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'escape') {
    state.showHelp = false;
    state.showDeck = false;
    if (state.combat) state.combat.selected = -1;
    render();
    return;
  }
  if (state.showHelp || state.showDeck) return;
  if (key === 'h') actions.help();
  else if (key === 'm') actions.mute();
  else if (state.screen === 'combat') {
    if (key === 'e' || key === 'enter') actions.endTurn();
    else if (/^[1-9]$/.test(key)) actions.card({ i: String(Number(key) - 1) });
  } else if (state.screen === 'title' && (key === 'enter' || key === ' ')) {
    actions.start();
  }
});

// ------------------------------------------------- Screenshot showcases ----
// ?shot=cover|map|reward|boss builds a deterministic mid-run state through
// the game's own systems, so screenshots are real renders of real states.
function showcaseRun(floor) {
  newRun(state.seed);
  const run = state.run;
  run.deck.push(
    cardInstance('cinder-lash'), cardInstance('ward-circle'),
    cardInstance('pyre-detonation'), cardInstance('second-breath', true),
    cardInstance('sigil-attice'), cardInstance('bell-toll'),
    cardInstance('oil-slick'), cardInstance('stillness'),
  );
  run.deck[1].up = true;
  run.deck[8].up = true;
  ['brass-key', 'oil-flask', 'ember-heart', 'wide-lens', 'star-compass']
    .forEach((id) => grantRelic(id));
  run.potions = ['ember-draught', 'swift-elixir', 'mending-oil'];
  run.gold = 187;
  run.hp = 54;
  run.stats = { kills: 11, cardsPlayed: 64, damageDealt: 412, damageTaken: 58, potionsUsed: 2 };
  // Walk a visited path up to the requested floor.
  let node = state.map[0][1] || state.map[0][0];
  run.visited.push(node.id);
  while (node.floor < floor) {
    const nextId = node.links[0];
    node = nodeById(state.map, nextId);
    run.visited.push(node.id);
  }
  run.currentId = node.id;
  run.floor = node.floor;
  return node;
}

function shotCover() {
  const node = showcaseRun(8);
  node.type = 'combat';
  startCombat(state, ['bell-golem', 'oil-serpent', 'star-eater-mite'], 'combat');
  const c = state.combat;
  c.turn = 3;
  c.playerBlock = 9;
  c.hand = ['pyre-detonation', 'sigil-brand', 'ward-circle', 'cinder-lash',
    'lantern-flare', 'second-breath'].map((id, i) => cardInstance(id, i === 1 || i === 5));
  c.discard = [cardInstance('ember-strike'), cardInstance('ash-guard'), cardInstance('oil-slick')];
  c.exhaustPile = [cardInstance('glass-shard')];
  c.enemies[0].hp = 38; c.enemies[0].status.burn = 5; c.enemies[0].status.sigil = 2;
  c.enemies[0].intent = { k: 'atk', a: 13, hits: 1 };
  c.enemies[1].hp = 44; c.enemies[1].block = 8; c.enemies[1].status.vuln = 2;
  c.enemies[1].intent = { k: 'atk', a: 7, hits: 2 };
  c.enemies[2].hp = 21; c.enemies[2].status.burn = 3;
  c.enemies[2].intent = { k: 'buff', a: 3 };
  c.log = ['Turn 3. The spirits show their next intents.',
    'Bell Golem is burning (5) and Sigil-marked — detonate it!',
    'Oil Serpent will strike twice for 7. Your Block is 9.'];
  state.screen = 'combat';
}

function shotMap() {
  showcaseRun(7);
  state.screen = 'map';
}

function shotReward() {
  showcaseRun(9);
  state.reward = {
    title: 'Elite sealed — choose a card',
    sub: 'The Magistrate of Embers dissolves. You gather ⬣ 84 gold and a relic; '
      + 'the Star Compass offers a 4th card. Draft for your Burn or Sigil plan — or skip.',
    choices: ['comet-verdict', 'sigil-attice', 'hundred-sparks', 'stillness'],
  };
  state.screen = 'reward';
}

function shotBoss() {
  const node = showcaseRun(15);
  state.run.hp = 41;
  state.run.relics.push('phoenix-feather');
  startCombat(state, ['vesper-the-last-flame'], 'boss');
  const c = state.combat;
  const vesper = c.enemies[0];
  vesper.hp = 96;
  vesper.phase = 2;
  vesper.status = { burn: 6, sigil: 3, vuln: 1, weak: 0, str: 2 };
  vesper.intent = { k: 'atk', a: 13, hits: 2 };
  c.turn = 6;
  c.maxEnergy = 4;
  c.energy = 4;
  c.powers = { breath: 1, covenant: 1 };
  c.playerBlock = 12;
  c.hand = ['comet-verdict', 'pyre-detonation', 'stillness', 'cinder-lash',
    'kindle'].map((id, i) => cardInstance(id, i === 2));
  c.discard = [cardInstance('ember-strike'), cardInstance('ash-guard'),
    cardInstance('sigil-brand'), cardInstance('bell-toll')];
  c.log = ['Vesper sheds the keeper shape — the flame itself fights now!',
    'She will strike twice for 15. Block 12 will not cover it all.',
    'Burn 6 with Ember Covenant ticks for 12 at her turn start.'];
  void node;
  state.screen = 'combat';
}

const shot = params.get('shot');
if (shot === 'cover') shotCover();
else if (shot === 'map') shotMap();
else if (shot === 'reward') shotReward();
else if (shot === 'boss') shotBoss();
render();

export { state, actions, newRun };
