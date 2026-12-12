// DOM rendering for Cinder Sigil. renderApp(state, actions) paints the
// current screen as HTML and wires every [data-act] element to the action
// table main.js supplies, so this file owns how the game looks and main.js
// owns what clicks mean. Enemy bodies are original inline SVG silhouettes
// drawn per shape; cards are styled DOM so their text stays crisp.

import { CARD_BY_ID, RARITY_COLORS, cardName, cardText, effectiveCost } from './cards.js';
import { incomingDamage, intentIcon, intentLabel } from './enemies.js';
import { RELIC_BY_ID, POTION_BY_ID } from './relics.js';
import { NODE_TYPES, routeAhead } from './map.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export function renderApp(root, state, actions) {
  let html = '';
  switch (state.screen) {
    case 'title': html = titleScreen(state); break;
    case 'map': html = hud(state) + mapScreen(state); break;
    case 'combat': html = hud(state) + combatScreen(state); break;
    case 'reward': html = hud(state) + rewardScreen(state); break;
    case 'rest': html = hud(state) + restScreen(state); break;
    case 'shop': html = hud(state) + shopScreen(state); break;
    case 'event': html = hud(state) + eventScreen(state); break;
    case 'treasure': html = hud(state) + treasureScreen(state); break;
    case 'win': html = endScreen(state, true); break;
    case 'lose': html = endScreen(state, false); break;
    default: html = titleScreen(state);
  }
  if (state.showHelp) html += helpOverlay();
  if (state.showDeck) html += deckOverlay(state);
  root.innerHTML = html;
  root.querySelectorAll('[data-act]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const fn = actions[el.dataset.act];
      if (fn) fn(el.dataset, el);
    });
  });
}

// ---------------------------------------------------------------- HUD ----
function hud(state) {
  const run = state.run;
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}"
      style="--hue:${r.hue}">${r.glyph}</span>`;
  }).join('');
  const potions = run.potions.map((id, i) => {
    const p = POTION_BY_ID[id];
    const usable = state.screen === 'combat';
    return `<button class="potion ${usable ? '' : 'dim'}" data-act="potion" data-i="${i}"
      title="${esc(p.name)} — ${esc(p.text)}${usable ? ' (click to use)' : ''}"
      style="--hue:${p.hue}">${p.glyph}</button>`;
  }).join('');
  return `<header class="hud">
    <div class="hud-brand">CINDER SIGIL</div>
    <div class="hud-hp" title="Health">
      <span class="hp-heart">♥</span>
      <div class="hp-bar"><div class="hp-fill" style="width:${hpPct}%"></div>
      <span class="hp-text">${run.hp} / ${run.maxHp} HP</span></div>
    </div>
    <div class="hud-stat" title="Gold">⬣ ${run.gold}</div>
    <div class="hud-stat" title="Floor">Floor ${Math.max(1, run.floor)} / 15</div>
    <button class="hud-btn" data-act="deck" title="View your deck">Deck ${run.deck.length}</button>
    <div class="hud-relics">${relics || '<span class="hud-none">no relics yet</span>'}</div>
    <div class="hud-potions">${potions}</div>
    <div class="hud-seed" title="Run seed">seed ${esc(state.seed)}</div>
    <button class="hud-btn" data-act="mute" title="Toggle sound">${state.muted ? 'Muted' : 'Sound'}</button>
    <button class="hud-btn" data-act="help" title="How to play (H)">Help</button>
  </header>`;
}

function routeStrip(state) {
  const route = routeAhead(state.map, state.run.currentId);
  const cells = route.map((node, i) => {
    const t = NODE_TYPES[node.type];
    const here = i === 0;
    return `${i ? '<span class="route-link"></span>' : ''}
      <span class="route-node ${here ? 'here' : ''} ${node.type === 'boss' ? 'boss' : ''}"
        title="Floor ${node.floor}: ${t.label}" style="--hue:${t.hue}">
        <b>${t.glyph}</b><small>${node.floor}</small></span>`;
  }).join('');
  return `<div class="route-strip" title="The road to Vesper">
    <span class="route-label">ROAD TO VESPER</span>${cells}</div>`;
}

// -------------------------------------------------------------- Cards ----
export function cardHtml(inst, opts = {}) {
  const def = CARD_BY_ID[inst.id];
  const cost = effectiveCost(inst);
  const playable = opts.playable !== false;
  return `<div class="card type-${def.type} ${opts.selected ? 'selected' : ''}
      ${playable ? '' : 'unplayable'} ${opts.small ? 'small' : ''}"
    ${opts.act ? `data-act="${opts.act}" data-i="${opts.index}"` : ''}
    style="--hue:${def.hue};--rarity:${RARITY_COLORS[def.rarity]}"
    title="${esc(cardName(inst))} — ${esc(cardText(inst))}">
    <div class="card-cost" title="Energy cost">${cost}</div>
    ${opts.key ? `<div class="card-key">${opts.key}</div>` : ''}
    <div class="card-name">${esc(cardName(inst))}</div>
    <div class="card-art"><span>${def.glyph}</span></div>
    <div class="card-type">${def.type} · ${def.rarity}</div>
    <div class="card-text">${esc(cardText(inst))}</div>
  </div>`;
}

function statusChips(status, isPlayer = false) {
  const chips = [];
  if (status.burn) chips.push(`<span class="chip burn" title="Burn: ticks at turn start">♨ Burn ${status.burn}</span>`);
  if (status.sigil) chips.push(`<span class="chip sigil" title="Sigil: your attacks deal +1 per mark">◎ Sigil ${status.sigil}</span>`);
  if (status.vuln) chips.push(`<span class="chip vuln" title="Vulnerable: takes 50% more damage">Vuln ${status.vuln}</span>`);
  if (status.weak) chips.push(`<span class="chip weak" title="Weak: deals 25% less damage">Weak ${status.weak}</span>`);
  if (status.str) chips.push(`<span class="chip str" title="Strength: +damage on attacks">Str +${status.str}</span>`);
  void isPlayer;
  return chips.join('');
}

// ------------------------------------------------------------- Combat ----
function enemySvg(enemy) {
  const h = enemy.hue;
  const body = `hsl(${h} 65% 42%)`;
  const dark = `hsl(${h} 70% 24%)`;
  const glow = `hsl(${h} 95% 68%)`;
  const shapes = {
    moth: `<ellipse cx="30" cy="52" rx="26" ry="15" fill="${dark}" transform="rotate(-24 30 52)"/>
      <ellipse cx="90" cy="52" rx="26" ry="15" fill="${dark}" transform="rotate(24 90 52)"/>
      <ellipse cx="60" cy="62" rx="13" ry="24" fill="${body}"/>
      <path d="M52 40 Q40 22 30 18 M68 40 Q80 22 90 18" stroke="${glow}" stroke-width="3" fill="none"/>`,
    imp: `<path d="M60 18 Q84 44 78 76 Q72 100 60 104 Q48 100 42 76 Q36 44 60 18Z" fill="${body}"/>
      <path d="M44 34 L28 16 L50 26 M76 34 L92 16 L70 26" fill="${dark}"/>`,
    hound: `<ellipse cx="60" cy="70" rx="34" ry="20" fill="${body}"/>
      <circle cx="92" cy="52" r="16" fill="${body}"/>
      <path d="M84 40 L78 20 L94 34 M98 40 L104 22 L106 40" fill="${dark}"/>
      <path d="M28 62 Q8 50 12 32" stroke="${dark}" stroke-width="7" fill="none"/>
      <path d="M44 88 L42 106 M78 88 L80 106" stroke="${dark}" stroke-width="8"/>`,
    wraith: `<path d="M60 14 Q88 30 84 66 L76 52 L66 70 L56 52 L46 70 L38 52 Q32 30 60 14Z" fill="${body}" opacity="0.92"/>
      <circle cx="60" cy="44" r="13" fill="${dark}"/><circle cx="60" cy="44" r="6" fill="${glow}"/>`,
    golem: `<path d="M38 30 Q60 12 82 30 L88 84 Q60 96 32 84Z" fill="${body}"/>
      <rect x="30" y="82" width="60" height="10" rx="4" fill="${dark}"/>
      <circle cx="60" cy="102" r="8" fill="${glow}"/>
      <path d="M34 44 L16 74 M86 44 L104 74" stroke="${dark}" stroke-width="11" stroke-linecap="round"/>`,
    heron: `<path d="M34 88 Q30 50 58 40 L96 26 L62 52 Q70 78 58 96Z" fill="${body}"/>
      <path d="M40 70 L10 44 L46 52 M44 82 L16 66 L48 64" fill="${dark}"/>
      <path d="M52 96 L50 112 M64 94 L68 112" stroke="${dark}" stroke-width="4"/>`,
    serpent: `<path d="M14 96 Q44 70 40 52 Q36 32 62 30 Q92 28 88 52 Q86 68 104 60" stroke="${body}" stroke-width="17" fill="none" stroke-linecap="round"/>
      <circle cx="104" cy="58" r="12" fill="${body}"/><path d="M114 58 L128 54 M114 62 L126 66" stroke="${glow}" stroke-width="3"/>`,
    mite: `<ellipse cx="60" cy="66" rx="30" ry="24" fill="${body}"/>
      <path d="M36 56 L14 40 M34 72 L10 72 M38 86 L18 102 M84 56 L106 40 M86 72 L110 72 M82 86 L102 102" stroke="${dark}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="60" cy="50" r="12" fill="${dark}"/>`,
    knight: `<path d="M42 24 L78 24 L84 96 L36 96Z" fill="${body}"/>
      <path d="M42 24 Q60 6 78 24 L74 40 L46 40Z" fill="${dark}"/>
      <rect x="50" y="30" width="20" height="5" fill="${glow}"/>
      <path d="M88 96 L100 22" stroke="${glow}" stroke-width="5"/><path d="M100 22 L94 8 L108 16Z" fill="${glow}"/>`,
    saint: `<path d="M40 16 L80 16 L64 58 L80 102 L40 102 L56 58Z" fill="${body}"/>
      <rect x="34" y="10" width="52" height="8" rx="3" fill="${dark}"/>
      <rect x="34" y="100" width="52" height="8" rx="3" fill="${dark}"/>
      <path d="M52 84 L68 84 L60 66Z" fill="${glow}"/>`,
    spider: `<ellipse cx="60" cy="64" rx="24" ry="20" fill="${body}"/>
      <circle cx="60" cy="42" r="12" fill="${dark}"/>
      <path d="M40 52 L12 30 M38 66 L8 62 M42 80 L16 102 M80 52 L108 30 M82 66 L112 62 M78 80 L104 102" stroke="${dark}" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="34" cy="24" r="6" fill="${glow}"/><circle cx="88" cy="20" r="5" fill="${glow}"/>`,
    choir: `<path d="M26 100 Q18 52 34 34 Q50 52 44 100Z" fill="${dark}"/>
      <path d="M52 104 Q44 44 62 22 Q80 44 74 104Z" fill="${body}"/>
      <path d="M82 100 Q76 52 90 36 Q104 54 98 100Z" fill="${dark}"/>`,
    magistrate: `<path d="M38 108 L46 44 L74 44 L82 108Z" fill="${body}"/>
      <circle cx="60" cy="32" r="16" fill="${dark}"/>
      <path d="M40 22 L60 4 L80 22 L72 26 L60 14 L48 26Z" fill="${glow}"/>
      <path d="M86 108 L92 40" stroke="${dark}" stroke-width="6"/><circle cx="93" cy="34" r="8" fill="${glow}"/>`,
    bride: `<path d="M60 12 Q86 44 92 108 L28 108 Q34 44 60 12Z" fill="${body}" opacity="0.94"/>
      <circle cx="60" cy="34" r="12" fill="${dark}"/>
      <path d="M44 22 Q60 6 76 22" stroke="${glow}" stroke-width="4" fill="none"/>`,
    atlas: `<ellipse cx="60" cy="74" rx="34" ry="30" fill="${body}"/>
      <circle cx="60" cy="44" r="15" fill="${dark}"/>
      <path d="M34 58 L14 22 M86 58 L106 22" stroke="${body}" stroke-width="13" stroke-linecap="round"/>
      <ellipse cx="60" cy="16" rx="46" ry="11" fill="${dark}"/>`,
    vesper: `<path d="M28 66 Q4 52 8 18 Q26 38 36 48 Q30 24 46 8 Q48 30 58 40 Q64 16 82 4 Q80 28 88 42 Q100 26 112 24 Q108 52 94 68 Q98 96 78 110 Q60 120 42 110 Q24 96 28 66Z" fill="${dark}"/>
      <path d="M60 22 Q88 52 82 86 Q78 108 60 110 Q42 108 38 86 Q32 52 60 22Z" fill="${body}"/>
      <path d="M60 52 Q76 70 71 90 Q68 102 60 102 Q52 102 49 90 Q44 70 60 52Z" fill="${glow}"/>
      <circle cx="60" cy="86" r="7" fill="#fff3d0"/>`,
  };
  const art = shapes[enemy.shape] || shapes.imp;
  const eyes = enemy.shape === 'wraith' ? '' :
    `<circle cx="52" cy="52" r="4" fill="#fff7e0"/><circle cx="68" cy="52" r="4" fill="#fff7e0"/>`;
  return `<svg viewBox="0 0 120 118" class="enemy-svg" aria-label="${esc(enemy.name)}">
    ${art}${eyes}</svg>`;
}

function keeperSvg() {
  return `<svg viewBox="0 0 120 118" class="keeper-svg" aria-label="The Lantern Keeper">
    <circle cx="98" cy="44" r="24" fill="rgba(255,184,77,.22)"/>
    <path d="M52 14 Q82 30 86 108 L24 108 Q28 34 52 14Z" fill="#2e5a78"/>
    <path d="M52 14 Q82 30 86 108 L54 108Z" fill="#21455e"/>
    <path d="M30 108 Q34 62 52 48 Q70 62 80 108Z" fill="#17344a"/>
    <circle cx="52" cy="36" r="15" fill="#f2c99a"/>
    <path d="M35 34 Q38 14 54 12 Q72 14 70 36 Q62 24 52 24 Q42 24 35 34Z" fill="#122a3a"/>
    <circle cx="46" cy="37" r="2.4" fill="#20303c"/><circle cx="59" cy="37" r="2.4" fill="#20303c"/>
    <path d="M47 46 Q52 49 58 46" stroke="#a86a42" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M74 62 L92 50" stroke="#2e5a78" stroke-width="10" stroke-linecap="round"/>
    <path d="M98 26 L98 32" stroke="#ffb84d" stroke-width="3"/>
    <rect x="87" y="32" width="22" height="28" rx="5" fill="#3a2c14" stroke="#ffb84d" stroke-width="2.5"/>
    <path d="M98 40 Q105 48 101 55 Q98 58 95 55 Q91 48 98 40Z" fill="#ffd97a"/>
    <path d="M40 74 L64 74" stroke="#ffb84d" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

function floatersFor(state, target) {
  return state.combat.floaters
    .filter((f) => f.target === target)
    .map((f) => `<span class="floater ${f.kind}">${esc(f.text)}</span>`).join('');
}

function combatScreen(state) {
  const c = state.combat;
  const run = state.run;
  const selected = c.selected >= 0 ? c.hand[c.selected] : null;
  const enemies = c.enemies.map((enemy, i) => {
    const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
    const dead = enemy.hp <= 0;
    const targetable = selected && !dead;
    return `<div class="enemy ${dead ? 'dead' : ''} ${targetable ? 'targetable' : ''}
        ${enemy.tier === 'boss' ? 'boss' : ''} ${enemy.tier === 'elite' ? 'elite' : ''}"
      ${dead ? '' : `data-act="enemy" data-i="${i}"`} style="--hue:${enemy.hue}">
      ${dead ? '<div class="intent gone">ash</div>' :
        `<div class="intent intent-${enemy.intent.k}" title="Next enemy turn">
           <span class="intent-icon">${intentIcon(enemy.intent)}</span>
           ${esc(intentLabel(enemy.intent, enemy.status.str))}</div>`}
      <div class="enemy-body">${enemySvg(enemy)}${floatersFor(state, enemy.name)}</div>
      <div class="enemy-name">${esc(enemy.name)}${enemy.phase === 2 ? ' · Phase 2' : ''}</div>
      <div class="enemy-hp"><div class="enemy-hp-fill" style="width:${hpPct}%"></div>
        <span>${Math.max(0, enemy.hp)} / ${enemy.maxHp}${enemy.block ? ` · ⬢ ${enemy.block}` : ''}</span></div>
      <div class="chips">${statusChips(enemy.status)}</div>
    </div>`;
  }).join('');

  const hand = c.hand.map((inst, i) => cardHtml(inst, {
    act: 'card', index: i, key: i + 1, selected: c.selected === i,
    playable: effectiveCost(inst) <= c.energy,
  })).join('');

  const powers = Object.keys(c.powers).length
    ? `<div class="powers">${Object.entries(c.powers).map(([id, n]) =>
        `<span class="chip power" title="Active power">${id}${n > 1 ? ` ×${n}` : ''}</span>`).join('')}</div>`
    : '';

  return `<main class="combat">
    ${routeStrip(state)}
    <section class="arena">
      <div class="player-panel">
        <div class="keeper">${keeperSvg()}${floatersFor(state, 'player')}</div>
        <div class="player-name">Lantern Keeper</div>
        <div class="player-stats">
          <span class="pstat hp">♥ ${run.hp}/${run.maxHp}</span>
          <span class="pstat block" title="Block absorbs damage until your next turn">⬢ Block ${c.playerBlock}</span>
        </div>
        <div class="chips">${statusChips(c.playerStatus, true)}</div>
        ${powers}
        <div class="energy" title="Energy: spend it on cards, refills each turn">
          <span class="energy-label">ENERGY</span>
          <span class="energy-num">${c.energy}<small>/${c.maxEnergy}</small></span>
          <span class="energy-pips">${Array.from({ length: c.maxEnergy }, (_, i) =>
            `<i class="${i < c.energy ? 'on' : ''}"></i>`).join('')}</span>
        </div>
        <div class="piles">
          <span title="Draw pile (your deck in combat)">Deck <b>${c.drawPile.length}</b></span>
          <span title="Discard pile">Discard <b>${c.discard.length}</b></span>
          <span title="Exhausted cards leave this combat">Exhaust <b>${c.exhaustPile.length}</b></span>
        </div>
      </div>
      <div class="enemies">${enemies}</div>
      <aside class="combat-side">
        <div class="turn-label">Turn ${c.turn} · Floor ${run.floor}</div>
        ${(() => {
          const incoming = incomingDamage(c.enemies);
          const through = Math.max(0, incoming - c.playerBlock);
          return `<div class="incoming ${through ? '' : 'safe'}">Incoming intent damage: ${incoming}
            ${c.playerBlock ? `· Block ${c.playerBlock} absorbs ${Math.min(incoming, c.playerBlock)}` : ''}
            ${through ? `· <b>${through} gets through</b>` : '· fully blocked'}</div>`;
        })()}
        <div class="combat-log">${c.log.map((l) => `<p>${esc(l)}</p>`).join('')}</div>
        <div class="combat-hint">${selected
          ? 'Now click a glowing enemy to strike — or click the card again to cancel.'
          : 'Click a card (or press 1–7), then click its target. E ends the turn.'}</div>
        <button class="end-turn" data-act="endTurn">End Turn ⏎</button>
      </aside>
    </section>
    <section class="hand">${hand || '<div class="hand-empty">No cards in hand — end the turn to draw.</div>'}</section>
  </main>`;
}

// ---------------------------------------------------------------- Map ----
function mapScreen(state) {
  const run = state.run;
  const reachable = new Set(state.reachableIds || []);
  // The tower reads left to right: 15 floor columns, rooms spread
  // vertically, Vesper waiting at the far right end of every road.
  const W = 880; const H = 560;
  const pos = (node) => ({
    x: 46 + (node.floor - 1) * ((W - 92) / 14),
    y: 84 + node.col * ((H - 168) / 3),
  });
  let lines = '';
  for (const floor of state.map) {
    for (const node of floor) {
      const a = pos(node);
      for (const linkId of node.links) {
        const target = state.map.flat().find((n) => n.id === linkId);
        if (!target) continue;
        const b = pos(target);
        const travelled = run.visited.includes(node.id) && run.visited.includes(linkId);
        lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
          class="map-line ${travelled ? 'travelled' : ''}"/>`;
      }
    }
  }
  let nodes = '';
  for (const floor of state.map) {
    for (const node of floor) {
      const p = pos(node);
      const t = NODE_TYPES[node.type];
      const isHere = run.currentId === node.id;
      const canGo = reachable.has(node.id);
      const visited = run.visited.includes(node.id);
      nodes += `<g class="map-node ${canGo ? 'can-go' : ''} ${isHere ? 'here' : ''}
          ${visited ? 'visited' : ''} ${node.type === 'boss' ? 'boss' : ''}"
        ${canGo ? `data-act="node" data-id="${node.id}"` : ''} style="--hue:${t.hue}">
        <circle cx="${p.x}" cy="${p.y}" r="${node.type === 'boss' ? 30 : 21}"/>
        <text x="${p.x}" y="${p.y + 7}" class="map-glyph">${t.glyph}</text>
        ${canGo || isHere || node.type === 'boss'
          ? `<text x="${p.x}" y="${p.y + (node.type === 'boss' ? 50 : 39)}" class="map-label">${t.label}</text>` : ''}
        ${isHere ? `<text x="${p.x}" y="${p.y - 32}" class="map-you">YOU</text>` : ''}
      </g>`;
    }
  }
  const legend = Object.values(NODE_TYPES).map((t) =>
    `<span class="legend-item" style="--hue:${t.hue}"><b>${t.glyph}</b> ${t.label}</span>`).join('');
  return `<main class="map-screen">
    <section class="map-panel">
      <h2>The Burning Observatory — choose your next room</h2>
      <svg viewBox="0 0 ${W} ${H}" class="map-svg">${lines}${nodes}
        ${Array.from({ length: 15 }, (_, i) =>
          `<text x="${46 + i * ((W - 92) / 14)}" y="${H - 14}" class="map-floor">${i + 1}</text>`).join('')}
        <text x="${W / 2}" y="30" class="map-axis">FLOOR 1 ——— the climb ———→ FLOOR 15 · VESPER</text>
      </svg>
    </section>
    <aside class="map-side">
      <h3>Floor ${Math.max(1, run.floor)} of 15</h3>
      <p>Glowing rooms are reachable. Every road ends at <b>Vesper, the Last
      Flame</b> on floor 15 — defeating her ends the run in victory.</p>
      <div class="legend">${legend}</div>
      <p class="map-tip">Elites guard relics. Rests heal or upgrade a card.
      Shops sell cards, relics and card removal. Events are gambles with
      the price written on them.</p>
      <div class="run-summary">
        <span>♥ ${run.hp}/${run.maxHp}</span><span>⬣ ${run.gold} gold</span>
        <span>Deck ${run.deck.length}</span><span>Relics ${run.relics.length}</span>
        <span>Potions ${run.potions.length}</span><span>Kills ${run.stats.kills}</span>
      </div>
      <button class="big-btn" data-act="deck">View deck (${run.deck.length} cards)</button>
    </aside>
  </main>`;
}

// --------------------------------------------------------- Other rooms ----
function rewardScreen(state) {
  const r = state.reward;
  const cards = r.choices.map((id, i) =>
    cardHtml({ id, up: false }, { act: 'draft', index: i })).join('');
  return `<main class="room reward">
    <h2>${r.title}</h2>
    <p class="room-sub">${esc(r.sub)}</p>
    <div class="draft-row">${cards}</div>
    <button class="big-btn ghost" data-act="skipDraft">Skip — take no card</button>
    ${deckSummary(state)}
  </main>`;
}

function deckSummary(state) {
  const counts = {};
  for (const inst of state.run.deck) {
    const def = CARD_BY_ID[inst.id];
    counts[def.type] = (counts[def.type] || 0) + 1;
  }
  return `<div class="deck-summary">Your deck: ${state.run.deck.length} cards
    (${counts.attack || 0} attacks · ${counts.skill || 0} skills · ${counts.power || 0} powers)
    — a lean deck draws its best cards more often.</div>`;
}

function restScreen(state) {
  const run = state.run;
  if (state.restMode === 'upgrade') {
    const cards = run.deck.map((inst, i) => inst.up
      ? cardHtml(inst, { small: true, playable: false })
      : cardHtml(inst, { small: true, act: 'upgradeCard', index: i })).join('');
    return `<main class="room"><h2>Forge a card stronger</h2>
      <p class="room-sub">Click a card to upgrade it permanently (+ version).</p>
      <div class="card-grid">${cards}</div>
      <button class="big-btn ghost" data-act="restBack">Back</button></main>`;
  }
  const healAmt = Math.round(run.maxHp * 0.3) + (run.relics.includes('ashen-boots') ? 12 : 0);
  return `<main class="room center">
    <div class="room-art">☾</div>
    <h2>A quiet landing</h2>
    <p class="room-sub">The stairwell widens around a cold brazier. Rest, or
    use the coals to forge one card stronger. You are at ${run.hp}/${run.maxHp} HP.</p>
    <div class="choice-row">
      <button class="choice-card" data-act="restHeal"><b>Rest</b>
        <span>Heal ${healAmt} HP</span></button>
      <button class="choice-card" data-act="restUpgrade"><b>Forge</b>
        <span>Upgrade a card in your deck</span></button>
    </div></main>`;
}

function shopScreen(state) {
  const s = state.shop;
  const run = state.run;
  const cards = s.cards.map((item, i) => `<div class="shop-item ${item.sold ? 'sold' : ''}">
      ${cardHtml({ id: item.id, up: false }, { small: true, playable: !item.sold })}
      <button class="buy-btn" data-act="buyCard" data-i="${i}"
        ${item.sold || run.gold < item.price ? 'disabled' : ''}>
        ${item.sold ? 'Sold' : `Buy ⬣ ${item.price}`}</button></div>`).join('');
  const relics = s.relics.map((item, i) => {
    const r = RELIC_BY_ID[item.id];
    return `<div class="shop-relic ${item.sold ? 'sold' : ''}" style="--hue:${r.hue}">
      <span class="relic big">${r.glyph}</span>
      <div><b>${esc(r.name)}</b><p>${esc(r.text)}</p></div>
      <button class="buy-btn" data-act="buyRelic" data-i="${i}"
        ${item.sold || run.gold < item.price ? 'disabled' : ''}>
        ${item.sold ? 'Sold' : `⬣ ${item.price}`}</button></div>`;
  }).join('');
  const potion = POTION_BY_ID[s.potion.id];
  return `<main class="room shop">
    <h2>The Moth Market — floor ${run.floor}</h2>
    <p class="room-sub">You have ⬣ ${run.gold} gold. Prices are final; moths do not haggle.</p>
    <div class="shop-cards">${cards}</div>
    <div class="shop-row">${relics}
      <div class="shop-relic ${s.potion.sold ? 'sold' : ''}" style="--hue:${potion.hue}">
        <span class="relic big">${potion.glyph}</span>
        <div><b>${esc(potion.name)}</b><p>${esc(potion.text)}</p></div>
        <button class="buy-btn" data-act="buyPotion"
          ${s.potion.sold || run.gold < s.potion.price ? 'disabled' : ''}>
          ${s.potion.sold ? 'Sold' : `⬣ ${s.potion.price}`}</button></div>
      <div class="shop-relic ${s.removed ? 'sold' : ''}">
        <span class="relic big">✕</span>
        <div><b>Card Removal</b><p>Remove one card from your deck forever.</p></div>
        <button class="buy-btn" data-act="shopRemove"
          ${s.removed || run.gold < s.removePrice ? 'disabled' : ''}>
          ${s.removed ? 'Used' : `⬣ ${s.removePrice}`}</button></div>
    </div>
    ${state.shopMode === 'remove' ? removeGrid(state) : ''}
    <button class="big-btn" data-act="leaveRoom">Leave the market →</button>
  </main>`;
}

function removeGrid(state) {
  const cards = state.run.deck.map((inst, i) =>
    cardHtml(inst, { small: true, act: 'removeCard', index: i })).join('');
  return `<h3>Click a card to remove it</h3><div class="card-grid">${cards}</div>`;
}

function eventScreen(state) {
  const ev = state.event;
  const choices = ev.choices.map((choice, i) => {
    const locked = choice.needGold && state.run.gold < choice.needGold;
    return `<button class="choice-card wide" data-act="eventChoice" data-i="${i}" ${locked ? 'disabled' : ''}>
      <b>${esc(choice.label)}</b><span>${esc(choice.hint)}${locked ? ' (not enough gold)' : ''}</span></button>`;
  }).join('');
  return `<main class="room center">
    <div class="room-art">?</div>
    <h2>${esc(ev.title)}</h2>
    <p class="room-sub story">${esc(ev.body)}</p>
    <div class="choice-col">${choices}</div>
  </main>`;
}

function treasureScreen(state) {
  const t = state.treasure;
  const relic = t.relicId ? RELIC_BY_ID[t.relicId] : null;
  return `<main class="room center">
    <div class="room-art gold">✦</div>
    <h2>A keeper's cache</h2>
    <p class="room-sub">Behind a loose star chart: ⬣ ${t.gold} gold${relic
      ? ` and the <b>${esc(relic.name)}</b> — ${esc(relic.text)}` : ''}.</p>
    ${relic ? `<span class="relic huge" style="--hue:${relic.hue}">${relic.glyph}</span>` : ''}
    <button class="big-btn" data-act="claimTreasure">Take it all →</button>
  </main>`;
}

// ------------------------------------------------------------ Title/end ----
function titleScreen(state) {
  return `<main class="title-screen">
    <div class="title-tower" aria-hidden="true">
      <div class="tower-window w1"></div><div class="tower-window w2"></div>
      <div class="tower-window w3"></div><div class="tower-window w4"></div>
      <div class="tower-flame"></div>
    </div>
    <h1 class="game-title">CINDER<br>SIGIL</h1>
    <p class="title-tag">A roguelike deckbuilder. Climb the burning observatory,
    seal cinder spirits with sigil cards, and put out Vesper, the Last Flame.</p>
    <div class="title-stats">
      <span>36 cards</span><span>15 floors</span><span>16 spirits</span>
      <span>3 elites + boss</span><span>12 relics</span><span>5 potions</span>
    </div>
    <button class="start-btn" data-act="start">Start Run</button>
    <button class="big-btn ghost" data-act="help">How to Play</button>
    <p class="title-seed">Seed <b>${esc(state.seed)}</b> — same seed, same tower.
    Add ?seed=anything to the address for a different climb. Keyboard + mouse, fully offline.</p>
  </main>`;
}

function endScreen(state, won) {
  const run = state.run;
  const mins = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  const deck = run.deck.map((inst) =>
    `<span class="deck-chip" style="--hue:${CARD_BY_ID[inst.id].hue}">${esc(cardName(inst))}</span>`).join('');
  return `<main class="room center end ${won ? 'won' : 'lost'}">
    <div class="room-art ${won ? 'gold' : ''}">${won ? '☀' : '☾'}</div>
    <h2>${won ? 'Vesper is out. Dawn over the observatory.' : 'The lantern goes dark…'}</h2>
    <p class="room-sub">${won
      ? 'The tower cools. Somewhere below, a new keeper lights the first lamp.'
      : `You fell on floor ${run.floor} of 15. The cinders keep your place warm.`}</p>
    <div class="end-stats">
      <span>Floors climbed <b>${run.floor}/15</b></span>
      <span>Spirits sealed <b>${run.stats.kills}</b></span>
      <span>Cards played <b>${run.stats.cardsPlayed}</b></span>
      <span>Damage dealt <b>${run.stats.damageDealt}</b></span>
      <span>Damage taken <b>${run.stats.damageTaken}</b></span>
      <span>Gold held <b>⬣ ${run.gold}</b></span>
      <span>Relics <b>${run.relics.length}</b></span>
      <span>Time <b>${mins} min</b></span>
      <span>Seed <b>${esc(state.seed)}</b></span>
    </div>
    <h3>Final deck (${run.deck.length})</h3>
    <div class="deck-chips">${deck}</div>
    <button class="start-btn" data-act="start">Play Again</button>
  </main>`;
}

function helpOverlay() {
  return `<div class="overlay" data-act="closeHelp">
    <div class="overlay-card" >
      <h2>How to Play — Cinder Sigil</h2>
      <p><b>Goal:</b> climb 15 floors of the burning observatory and defeat
      <b>Vesper, the Last Flame</b>. Death ends the run; the seed decides the tower.</p>
      <p><b>Combat:</b> you have <b>3 Energy</b> and draw 5 cards each turn.
      Click a card (or press <b>1–7</b>), then click the enemy it targets.
      The bubble above each spirit is its <b>intent</b> — exactly what it will
      do when you press <b>End Turn (E)</b>. Block absorbs damage and fades
      at the start of your turn.</p>
      <p><b>Plans that win:</b> stack <b>♨ Burn</b> then detonate it; mark a
      spirit with <b>◎ Sigil</b> so every attack hits harder; build Block
      then slam with it; Weak blunts big intents, Vulnerable melts elites.</p>
      <p><b>The climb:</b> after fights, draft 1 of 3 cards (or skip — lean
      decks win). Elites drop relics, rests heal or upgrade, shops sell
      cards/relics/removal, events are priced gambles. Potions are free to
      use in combat — click them in the top bar.</p>
      <p><b>Keys:</b> 1–7 play cards · E end turn · H help · M mute · Esc cancel/close.</p>
      <button class="big-btn" data-act="closeHelp">Back to the climb</button>
    </div>
  </div>`;
}

function deckOverlay(state) {
  const cards = state.run.deck.map((inst) => cardHtml(inst, { small: true })).join('');
  return `<div class="overlay" data-act="closeDeck">
    <div class="overlay-card wide">
      <h2>Your deck — ${state.run.deck.length} cards</h2>
      ${deckSummary(state)}
      <div class="card-grid">${cards}</div>
      <button class="big-btn" data-act="closeDeck">Close</button>
    </div>
  </div>`;
}
