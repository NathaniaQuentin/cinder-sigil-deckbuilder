// The turn engine for Cinder Sigil. Pure state transitions: main.js owns
// screens and input, render.js draws, and everything that decides what a
// card, an intent, a relic or a potion actually does lives here. Damage
// flows through two funnels (damageEnemy / damagePlayer) so Block, Weak,
// Vulnerable, Sigil marks and relic hooks apply identically everywhere.

import { CARD_BY_ID, effectiveCost, effectiveFx } from './cards.js';
import { ENEMY_BY_ID, BOSS_PHASE2, scaledHp } from './enemies.js';
import { shuffle } from './map.js';
import { sfx } from './audio.js';

let floaterSeq = 0;

export function hasRelic(state, id) {
  return state.run.relics.includes(id);
}

function floater(state, target, text, kind = 'dmg') {
  state.combat.floaters.push({ id: ++floaterSeq, target, text, kind });
  if (state.combat.floaters.length > 14) state.combat.floaters.shift();
}

export function logLine(state, text) {
  state.combat.log.push(text);
  if (state.combat.log.length > 6) state.combat.log.shift();
}

export function makeEnemy(state, defId, floor) {
  const def = ENEMY_BY_ID[defId];
  const hp = scaledHp(def, floor);
  return {
    defId, name: def.name, shape: def.shape, hue: def.hue, tier: def.tier,
    hp, maxHp: hp, block: 0, patternIdx: 0, phase: 1,
    status: { burn: 0, sigil: 0, vuln: 0, weak: 0, str: 0 },
    intent: def.pattern[0], flash: 0,
  };
}

export function startCombat(state, enemyIds, kind) {
  const run = state.run;
  state.combat = {
    kind, turn: 1, energy: 3, maxEnergy: 3,
    hand: [], drawPile: shuffle(state.rng, run.deck.map((c) => ({ ...c }))),
    discard: [], exhaustPile: [], powers: {},
    playerBlock: 0, playerStatus: { str: 0, vuln: 0, weak: 0 },
    enemies: enemyIds.map((id) => makeEnemy(state, id, run.floor)),
    selected: -1, floaters: [], log: [], firstAttackDone: false, over: false,
  };
  const c = state.combat;
  if (hasRelic(state, 'brass-key')) c.playerBlock += 6;
  if (hasRelic(state, 'cracked-bell')) c.playerStatus.str += 1;
  drawCards(state, hasRelic(state, 'wide-lens') ? 6 : 5);
  logLine(state, kind === 'boss'
    ? 'Vesper, the Last Flame, unfolds from the keeper\'s shape.'
    : 'Cinder spirits bar the stair. Read their intents.');
  return c;
}

export function drawCards(state, count) {
  const c = state.combat;
  for (let i = 0; i < count; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = shuffle(state.rng, c.discard);
      c.discard = [];
      logLine(state, 'Discard shuffled back into the deck.');
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
    else c.discard.push(c.drawPile.pop());
  }
}

function gainBlock(state, amount) {
  const bonus = hasRelic(state, 'iron-ribs') ? 1 : 0;
  state.combat.playerBlock += amount + bonus;
  floater(state, 'player', `+${amount + bonus} Block`, 'block');
  sfx.block();
}

function healPlayer(state, amount) {
  const run = state.run;
  const healed = Math.min(amount, run.maxHp - run.hp);
  run.hp += healed;
  if (healed > 0) { floater(state, 'player', `+${healed} HP`, 'heal'); sfx.heal(); }
  return healed;
}

export function gainGold(state, amount) {
  const total = hasRelic(state, 'deep-pockets') ? Math.round(amount * 1.3) : amount;
  state.run.gold += total;
  return total;
}

// One funnel for hurting an enemy: Sigil marks, Vulnerable, Block, the
// boss phase change and on-kill relics/powers all resolve here.
export function damageEnemy(state, enemy, raw, opts = {}) {
  const c = state.combat;
  if (enemy.hp <= 0) return 0;
  let amount = raw;
  if (opts.attack) {
    amount += enemy.status.sigil;
    if (!c.firstAttackDone && hasRelic(state, 'second-wick')) amount += 4;
    c.firstAttackDone = true;
  }
  if (enemy.status.vuln > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, Math.round(amount));
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  enemy.flash = Date.now();
  state.run.stats.damageDealt += dealt;
  floater(state, enemy.name, blocked && !dealt ? 'Blocked' : `-${dealt}`, dealt >= 15 ? 'big' : 'dmg');
  if (dealt >= 15) sfx.heavyHit(); else if (dealt > 0) sfx.hit(); else sfx.block();
  if (enemy.tier === 'boss' && enemy.phase === 1 && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.phase = 2;
    enemy.patternIdx = 0;
    enemy.intent = BOSS_PHASE2[0];
    enemy.status.str += 2;
    logLine(state, 'Vesper sheds the keeper shape — the flame itself fights now!');
    floater(state, enemy.name, 'PHASE 2', 'big');
  }
  if (enemy.hp <= 0) onEnemyDeath(state, enemy);
  return dealt;
}

function onEnemyDeath(state, enemy) {
  state.run.stats.kills++;
  logLine(state, `${enemy.name} dissolves into harmless ash.`);
  if (hasRelic(state, 'ember-heart')) healPlayer(state, 3);
  if (state.combat.powers.feast) {
    healPlayer(state, 4);
    drawCards(state, 1);
  }
}

export function damagePlayer(state, raw, sourceName) {
  const c = state.combat;
  const run = state.run;
  let amount = Math.max(0, Math.round(raw));
  if (c.playerStatus.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(c.playerBlock, amount);
  c.playerBlock -= blocked;
  const dealt = amount - blocked;
  run.hp -= dealt;
  run.stats.damageTaken += dealt;
  floater(state, 'player', dealt > 0 ? `-${dealt}` : 'Blocked', dealt >= 12 ? 'big' : 'hurt');
  if (dealt > 0) sfx.hurt(); else sfx.block();
  if (sourceName) logLine(state, `${sourceName} hits you for ${dealt}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (run.hp <= 0 && hasRelic(state, 'phoenix-feather') && !run.featherUsed) {
    run.featherUsed = true;
    run.hp = 20;
    logLine(state, 'The Phoenix Feather burns — you stand back up at 20 HP!');
    floater(state, 'player', 'REVIVED', 'heal');
  }
  return dealt;
}

function applyBurn(state, enemy, stacks) {
  const extra = hasRelic(state, 'oil-flask') ? 1 : 0;
  enemy.status.burn += stacks + extra;
  floater(state, enemy.name, `Burn ${enemy.status.burn}`, 'burn');
  sfx.burn();
}

function applySigil(state, enemy, stacks) {
  const extra = hasRelic(state, 'sigil-stamp') ? 1 : 0;
  enemy.status.sigil += stacks + extra;
  floater(state, enemy.name, `Sigil ${enemy.status.sigil}`, 'sigil');
  if (state.combat.powers.lattice) gainBlock(state, 3);
}

export function livingEnemies(state) {
  return state.combat.enemies.filter((e) => e.hp > 0);
}

// Play the hand card at `handIdx` on enemy `targetIdx` (ignored for
// untargeted cards). Returns false without spending anything if illegal.
export function playCard(state, handIdx, targetIdx = -1) {
  const c = state.combat;
  const inst = c.hand[handIdx];
  if (!inst || c.over) return false;
  const def = CARD_BY_ID[inst.id];
  const fx = effectiveFx(inst);
  const cost = effectiveCost(inst);
  if (cost > c.energy) return false;
  const target = c.enemies[targetIdx];
  const needsFoe = !fx.aoe && (fx.dmg || fx.detonate || fx.blockDmg || fx.targeted);
  if (needsFoe && (!target || target.hp <= 0)) return false;

  c.energy -= cost;
  c.hand.splice(handIdx, 1);
  c.selected = -1;
  state.run.stats.cardsPlayed++;
  sfx.cardPlay();
  logLine(state, `You play ${def.name}${inst.up ? '+' : ''}.`);

  const foes = fx.aoe ? livingEnemies(state) : (target ? [target] : []);
  if (fx.selfDmg) damagePlayer(state, fx.selfDmg, def.name);
  if (fx.block) gainBlock(state, fx.block);
  if (fx.str) {
    c.playerStatus.str += fx.str;
    floater(state, 'player', `Strength +${fx.str}`, 'sigil');
  }
  if (fx.heal) healPlayer(state, fx.heal);
  if (fx.gold) floater(state, 'player', `+${gainGold(state, fx.gold)} gold`, 'gold');
  if (fx.power) {
    c.powers[fx.powerId] = (c.powers[fx.powerId] || 0) + 1;
    floater(state, 'player', def.name, 'sigil');
    sfx.power();
  }
  for (const foe of foes) {
    if (fx.stripBlock) foe.block = 0;
    if (fx.burn) applyBurn(state, foe, fx.burn);
    if (fx.sigil) applySigil(state, foe, fx.sigil);
    if (fx.vuln) foe.status.vuln += fx.vuln;
    if (fx.weak) foe.status.weak += fx.weak;
  }
  if (fx.burnAll) for (const foe of livingEnemies(state)) applyBurn(state, foe, fx.burnAll);
  if (fx.detonate && target) {
    const stacks = target.status.burn;
    target.status.burn = 0;
    logLine(state, `Detonation! ${stacks} Burn becomes ${stacks * fx.detonate} damage.`);
    damageEnemy(state, target, stacks * fx.detonate);
  }
  if (fx.blockDmg && target) {
    damageEnemy(state, target, Math.floor(c.playerBlock * fx.blockDmg), { attack: true });
  }
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (const foe of foes) {
      for (let h = 0; h < hits && foe.hp > 0; h++) {
        let dmg = fx.dmg + c.playerStatus.str;
        if (c.playerStatus.weak > 0) dmg = Math.floor(dmg * 0.75);
        damageEnemy(state, foe, dmg, { attack: true });
      }
    }
  }
  if (fx.sigilDraw && target && target.status.sigil > 0) drawCards(state, fx.sigilDraw);
  if (fx.energy) c.energy += fx.energy;
  if (fx.draw) { drawCards(state, fx.draw); sfx.draw(); }

  if (fx.exhaust || fx.power) c.exhaustPile.push(inst);
  else c.discard.push(inst);
  return true;
}

export function usePotion(state, potionIdx) {
  const c = state.combat;
  const potionId = state.run.potions[potionIdx];
  if (!potionId || c.over) return false;
  state.run.potions.splice(potionIdx, 1);
  state.run.stats.potionsUsed++;
  const foes = livingEnemies(state);
  switch (potionId) {
    case 'ember-draught': {
      const foe = foes[Math.floor(state.rng() * foes.length)];
      if (foe) { damageEnemy(state, foe, 12); if (foe.hp > 0) applyBurn(state, foe, 3); }
      break;
    }
    case 'ward-tonic': gainBlock(state, 12); break;
    case 'swift-elixir': c.energy += 2; drawCards(state, 2); break;
    case 'mending-oil': healPlayer(state, 14); break;
    case 'sigil-ink':
      for (const foe of foes) { applySigil(state, foe, 4); foe.status.vuln += 2; }
      break;
    default: break;
  }
  logLine(state, 'Potion used.');
  return true;
}

// Enemy turn: Burn ticks first, then each living spirit performs the
// intent it was showing, then a fresh player turn begins. Returns
// 'lose' if the keeper falls, otherwise null.
export function endTurn(state) {
  const c = state.combat;
  if (c.over) return null;
  c.discard.push(...c.hand);
  c.hand = [];
  c.selected = -1;

  for (const enemy of livingEnemies(state)) {
    if (enemy.status.burn > 0) {
      const tick = enemy.status.burn * (c.powers.covenant ? 2 : 1);
      logLine(state, `${enemy.name} burns for ${tick}.`);
      enemy.status.burn = Math.max(0, enemy.status.burn - 1);
      const before = enemy.block;
      enemy.block = 0;
      damageEnemy(state, enemy, tick);
      if (enemy.hp > 0) enemy.block = before;
    }
  }
  if (!livingEnemies(state).length) return 'won';
  for (const enemy of [...livingEnemies(state)]) {
    // Enemy Block fades as its turn begins; a Defend intent then raises
    // fresh Block that protects it through your next turn.
    enemy.block = 0;
    performIntent(state, enemy);
    if (state.run.hp <= 0) return 'lose';
    advanceIntent(enemy);
  }
  for (const enemy of c.enemies) {
    enemy.status.vuln = Math.max(0, enemy.status.vuln - 1);
    enemy.status.weak = Math.max(0, enemy.status.weak - 1);
  }
  c.playerStatus.vuln = Math.max(0, c.playerStatus.vuln - 1);
  c.playerStatus.weak = Math.max(0, c.playerStatus.weak - 1);

  c.turn++;
  c.playerBlock = 0;
  c.maxEnergy = 3 + (c.powers.breath || 0);
  c.energy = c.maxEnergy;
  if (c.powers.stance) gainBlock(state, 6 * c.powers.stance);
  if (c.powers.smoulder) {
    const foes = livingEnemies(state);
    if (foes.length) applyBurn(state, foes[Math.floor(state.rng() * foes.length)], 2);
  }
  drawCards(state, 5);
  sfx.draw();
  logLine(state, `Turn ${c.turn}. The spirits show their next intents.`);
  return null;
}

function performIntent(state, enemy) {
  const intent = enemy.intent;
  const c = state.combat;
  switch (intent.k) {
    case 'atk': {
      enemy.block = 0;
      for (let h = 0; h < (intent.hits || 1); h++) {
        let dmg = intent.a + enemy.status.str;
        if (enemy.status.weak > 0) dmg = Math.floor(dmg * 0.75);
        damagePlayer(state, dmg, enemy.name);
        if (state.run.hp <= 0) return;
      }
      break;
    }
    case 'def':
      enemy.block += intent.a;
      logLine(state, `${enemy.name} gains ${intent.a} Block.`);
      break;
    case 'buff':
      enemy.status.str += intent.a;
      logLine(state, `${enemy.name} grows stronger (+${intent.a} Strength).`);
      break;
    case 'debuff':
      c.playerStatus[intent.what] += intent.a;
      logLine(state, `${enemy.name} leaves you ${intent.what === 'weak' ? 'Weak' : 'Vulnerable'} ${intent.a}.`);
      break;
    case 'stoke':
      enemy.status.str += 2;
      enemy.block += 8;
      logLine(state, `${enemy.name} stokes its fire (+2 Strength, 8 Block).`);
      break;
    case 'summon': {
      if (livingEnemies(state).length < 3) {
        const helper = makeEnemy(state, intent.who, state.run.floor);
        c.enemies.push(helper);
        logLine(state, `${enemy.name} calls a ${helper.name} to its side!`);
      } else {
        enemy.status.str += 2;
        logLine(state, `${enemy.name} calls out, but the stair is full.`);
      }
      break;
    }
    default: break;
  }
}

function advanceIntent(enemy) {
  const def = ENEMY_BY_ID[enemy.defId];
  const pattern = enemy.tier === 'boss' && enemy.phase === 2 ? BOSS_PHASE2 : def.pattern;
  enemy.patternIdx = (enemy.patternIdx + 1) % pattern.length;
  enemy.intent = pattern[enemy.patternIdx];
}

export function combatWon(state) {
  return state.combat.enemies.every((e) => e.hp <= 0);
}
