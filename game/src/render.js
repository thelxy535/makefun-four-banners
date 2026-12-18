// render.js — draws the whole table from duel state: heroes with life totals,
// both hands, both boards, ember pips, the scoreboard and the duel log.

import { BANNERS, KEYWORD_LABEL } from './cards.js';
import { cardArt, cardBack, heroEmblem } from './art.js';

const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function cardHtml(card, classes, extra = '') {
  const b = BANNERS[card.banner];
  const kw = card.keywords?.length
    ? `<span class="kw">${card.keywords.map((k) => KEYWORD_LABEL[k]).join(' · ')}</span><br>` : '';
  const stats = card.kind === 'creature'
    ? `<div class="stat-badge atk-badge" title="Attack">⚔${card.atk}</div>
       <div class="stat-badge hp-badge ${card.hp < card.maxHp ? 'hurt' : ''}" title="Health">♥${card.hp}</div>` : '';
  const ward = card.wardUp ? '<div class="ward-ring" title="Ward: ignores the first damage"></div>' : '';
  return `<div class="card ${classes}" data-uid="${card.uid}" ${extra}
      style="--colour:${b.colour};--deep:${b.deep};--pale:${b.pale}" role="button" tabindex="-1"
      aria-label="${esc(card.name)}, cost ${card.cost}${card.kind === 'creature' ? `, ${card.atk} attack, ${card.hp} health` : ''}">
    <div class="cost-gem" title="Ember cost"><span>${card.cost}</span></div>${ward}
    <div class="inner">
      <div class="art">${cardArt(card)}<div class="banner-tag">${b.glyph} ${b.label.toUpperCase()}</div>
        <div class="name-ribbon">${esc(card.name)}</div></div>
      <div class="rules">${kw}${esc(card.text)}</div>
    </div>${stats}</div>`;
}

function emberPips(side) {
  let pips = '';
  for (let i = 0; i < side.maxEmber; i++) pips += `<span class="ember-pip ${i < side.ember ? '' : 'spent'}"></span>`;
  return `<div class="ember-row" title="Ember: spend it to play cards">🔥 ${pips} <b>${side.ember}/${side.maxEmber}</b></div>`;
}

function heroHtml(state, sideName, ui) {
  const s = state.sides[sideName];
  const isActive = state.active === sideName && state.phase === 'play';
  const targetable = ui.targets.some((t) => t.type === 'hero' && t.side === sideName);
  const pct = Math.max(0, Math.min(100, (s.hp / s.maxHp) * 100));
  return `<div class="hero ${isActive ? 'active-turn' : ''} ${targetable ? 'targetable' : ''}"
      data-hero="${sideName}" role="button" aria-label="${esc(s.name)}, ${s.hp} health">
    <div class="emblem">${heroEmblem(sideName)}</div>
    <div>
      <div class="hero-name">${esc(s.name)}</div>
      <div class="hero-sub">${sideName === 'player' ? 'Bearer of the four banners' : 'Gatekeeper of Emberfall'}${isActive ? ' · taking a turn' : ''}</div>
      <div class="life-total"><span class="life-heart">♥</span><span class="life-num">${s.hp}</span><span class="life-max">/ ${s.maxHp} health</span></div>
      <div class="life-bar"><div class="life-fill" style="width:${pct}%"></div></div>
      ${emberPips(s)}
    </div></div>`;
}

function deckHtml(side, label) {
  return `<div class="deck-pile"><div class="pile">${cardBack()}</div>${label}<br><b>${side.deck.length}</b> cards</div>`;
}

function boardHtml(state, sideName, ui) {
  const s = state.sides[sideName];
  if (!s.board.length) {
    return `<div class="board-empty">${sideName === 'player' ? 'Your creatures will stand here — play a card from your hand' : 'The Keeper’s side of the table is empty… for now'}</div>`;
  }
  return s.board.map((c) => {
    const classes = ['board-card'];
    if (sideName === 'player' && state.active === 'player' && state.phase === 'play' && !ui.busy) {
      if (c.ready && !c.attacked && c.atk > 0 && !ui.selectedAttacker && !ui.pendingSpell) classes.push('ready');
      if (c.attacked) classes.push('exhausted');
    }
    if (ui.selectedAttacker === c.uid) classes.push('attacker-selected');
    if (ui.targets.some((t) => t.type === 'creature' && t.uid === c.uid)) classes.push('targetable');
    if (ui.focusUid === c.uid) classes.push('focused');
    const sleep = sideName === 'player' && !c.ready && !c.attacked && state.phase === 'play'
      ? '<div class="sleep-tag">💤 arriving</div>' : '';
    const html = cardHtml(c, classes.join(' '), `data-board="${sideName}"`);
    return sleep ? `${html.slice(0, -6)}${sleep}</div>` : html;
  }).join('');
}

export function renderTable(state, ui) {
  const foe = state.sides.keeper, me = state.sides.player;
  const foeFan = foe.hand.map((c, i) => {
    const mid = (foe.hand.length - 1) / 2;
    return `<div class="foe-back" style="transform:rotate(${(i - mid) * 5}deg) translateY(${Math.abs(i - mid) * 4}px)" title="A card in the Keeper’s hand">${cardBack()}</div>`;
  }).join('');
  $('foe-row').innerHTML = `${heroHtml(state, 'keeper', ui)}
    <div class="hand" id="foe-hand" aria-label="Keeper's hand, ${foe.hand.length} cards">${foeFan}</div>
    ${deckHtml(foe, 'Keeper’s deck')}`;

  $('foe-board').innerHTML = boardHtml(state, 'keeper', ui);
  $('player-board').innerHTML = boardHtml(state, 'player', ui);

  const myFan = me.hand.map((c, i) => {
    const mid = (me.hand.length - 1) / 2;
    const playable = state.phase === 'play' && state.active === 'player' && !ui.busy
      && c.cost <= me.ember && (c.kind !== 'creature' || me.board.length < 5)
      && (c.kind !== 'spell' || c.target === 'none' || ui.spellHasTargets(c));
    const classes = ['hand-card', playable ? 'playable' : 'unplayable'];
    if (ui.pendingSpell === c.uid) classes.push('selected');
    if (ui.focusUid === c.uid) classes.push('focused');
    const rot = (i - mid) * 4.2, lift = Math.abs(i - mid) * 7;
    return cardHtml(c, classes.join(' '),
      `data-hand="${i}" style="--colour:${BANNERS[c.banner].colour};--deep:${BANNERS[c.banner].deep};--pale:${BANNERS[c.banner].pale};transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}"`)
      .replace('<div class="cost-gem"', `<div class="key-hint">${i + 1}</div><div class="cost-gem"`);
  }).join('');
  $('player-row').innerHTML = `${heroHtml(state, 'player', ui)}
    <div class="hand" id="player-hand" aria-label="Your hand">${myFan || '<div class="board-empty">Your hand is empty</div>'}</div>
    ${deckHtml(me, 'Your deck')}`;

  $('turn-banner').textContent = ui.banner;
  $('scoreboard').innerHTML = `
    <div class="row"><span>♥ You</span><b>${me.hp} health</b></div>
    <div class="row"><span>♥ Keeper Vess</span><b>${foe.hp} health</b></div>
    <div class="row"><span>🔥 Your ember</span><b>${me.ember} / ${me.maxEmber}</b></div>
    <div class="row"><span>🃏 Hands</span><b>you ${me.hand.length} · foe ${foe.hand.length}</b></div>
    <div class="row"><span>⚔ Turn</span><b>${state.turn} · ${state.active === 'player' ? 'yours' : 'Keeper’s'}</b></div>
    <div class="row"><span>🏆 Score so far</span><b>${ui.score}</b></div>`;
  $('hint').textContent = ui.hint;
  $('end-turn').disabled = !(state.phase === 'play' && state.active === 'player' && !ui.busy);
  const logEl = $('log');
  logEl.innerHTML = state.log.map((l) => `<div class="${l.tone}">${esc(l.text)}</div>`).join('');
  logEl.scrollTop = logEl.scrollHeight;
  $('status').textContent = ui.banner;
}

// Floating damage/heal numbers and a burst of sparks over a table element.
export function floatOver(el, text, kind = '') {
  if (!el) return;
  const table = $('table').getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const x = r.left - table.left + r.width / 2, y = r.top - table.top + r.height / 2;
  const num = document.createElement('div');
  num.className = `float-num ${kind}`;
  num.textContent = text;
  num.style.left = `${x}px`; num.style.top = `${y}px`;
  $('fx').appendChild(num);
  setTimeout(() => num.remove(), 1200);
  const colours = kind === 'heal' ? ['#7dff9a', '#d3f0c2'] : kind === 'buff' ? ['#ffd24c', '#ffe9a8'] : ['#ff8a4c', '#ffd24c', '#ff5a3c'];
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('div');
    s.className = 'spark';
    const a = Math.random() * Math.PI * 2, d = 34 + Math.random() * 62;
    s.style.left = `${x}px`; s.style.top = `${y}px`;
    s.style.background = colours[i % colours.length];
    s.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * d - 22}px`);
    $('fx').appendChild(s);
    setTimeout(() => s.remove(), 850);
  }
}

export function elementFor(state, target) {
  if (!target) return null;
  if (target.type === 'hero') return document.querySelector(`[data-hero="${target.side}"]`);
  return document.querySelector(`.board-card[data-uid="${target.uid}"]`);
}
