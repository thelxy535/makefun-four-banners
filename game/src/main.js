// main.js — Four Banners: Emberfall Duel. Wires the table together: title and
// help screens, mouse + keyboard play, the Keeper's animated turn, endings,
// and deterministic screenshot states (?shot=title|table|win|loss).

import { BANNERS, cardById } from './cards.js';
import {
  attack, attackTargets, instantiate, legalTargets, logLine, newDuel,
  playCard, scoreFor, startTurn,
} from './engine.js';
import { planKeeperTurn } from './ai.js';
import { cardHtml, elementFor, floatOver, renderTable } from './render.js';
import { isMuted, setMuted, sfx, startMusic } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let difficulty = 'keeper';
let state = newDuel({ seed: 20261218, difficulty });
const ui = {
  banner: 'Your move', hint: '', busy: false, targets: [],
  selectedAttacker: null, pendingSpell: null, focusUid: null, score: 0,
  spellHasTargets: (card) => legalTargets(state, 'player', card).length > 0,
};

function refresh() {
  ui.score = scoreFor(state);
  if (!ui.busy && state.phase === 'play') {
    ui.banner = ui.pendingSpell ? 'Choose a target for your spell'
      : ui.selectedAttacker ? 'Choose who to strike'
      : state.active === 'player' ? `Turn ${state.turn} — your move` : 'Keeper Vess is thinking…';
    ui.hint = ui.pendingSpell ? 'Click a glowing target, or press Esc to take the spell back.'
      : ui.selectedAttacker ? 'Click a glowing enemy. Guards must be dealt with first. Esc cancels.'
      : 'Click a glowing card to play it. Click a green-ringed creature, then its target. Space ends your turn.';
  }
  renderTable(state, ui);
}

function announce(events, tone = '') {
  for (const e of events) logLine(state, e, tone);
}

function clearSelection() {
  ui.selectedAttacker = null;
  ui.pendingSpell = null;
  ui.targets = [];
}

function heroHp() { return { player: state.sides.player.hp, keeper: state.sides.keeper.hp }; }
function showHpChanges(before) {
  for (const side of ['player', 'keeper']) {
    const delta = state.sides[side].hp - before[side];
    if (delta < 0) floatOver(elementFor(state, { type: 'hero', side }), `-${-delta}`);
    if (delta > 0) floatOver(elementFor(state, { type: 'hero', side }), `+${delta}`, 'heal');
  }
}

async function checkEnding() {
  if (!state.winner || state.phase !== 'over') return false;
  clearSelection();
  ui.busy = true;
  ui.banner = state.winner === 'player' ? '🏆 The banners are yours!' : 'The Keeper keeps the gate…';
  refresh();
  await wait(900);
  showEndScreen();
  return true;
}

async function doPlayCard(uid, target = null) {
  const before = heroHp();
  const result = playCard(state, 'player', uid, target);
  if (!result.ok) { sfx.denied(); ui.hint = `That card cannot be played: ${result.why}.`; refresh(); return false; }
  clearSelection();
  announce(result.events, 'good');
  if (result.card.kind === 'spell') sfx.spell(); else sfx.play();
  if (result.fallen.length) sfx.death();
  refresh();
  showHpChanges(before);
  await checkEnding();
  return true;
}

async function doAttack(attackerUid, target) {
  const before = heroHp();
  const attackerEl = document.querySelector(`.board-card[data-uid="${attackerUid}"]`);
  if (attackerEl) { attackerEl.style.setProperty('--lunge', '-38px'); attackerEl.classList.add('lunging'); sfx.attack(); await wait(300); }
  const result = attack(state, 'player', attackerUid, target);
  if (!result.ok) { sfx.denied(); ui.hint = `That attack is not allowed: ${result.why}.`; clearSelection(); refresh(); return false; }
  clearSelection();
  announce(result.events, 'good');
  sfx.hit();
  if (result.fallen.length) sfx.death();
  refresh();
  showHpChanges(before);
  const targetEl = elementFor(state, target);
  if (targetEl && target.type === 'creature') floatOver(targetEl, `-${result.attacker.atk}`);
  await checkEnding();
  return true;
}

async function endPlayerTurn() {
  if (state.phase !== 'play' || state.active !== 'player' || ui.busy) return;
  clearSelection();
  ui.busy = true;
  logLine(state, '— Keeper Vess takes a turn —', 'turn');
  startTurn(state, 'keeper');
  sfx.turn();
  ui.banner = 'Keeper Vess is thinking…';
  ui.hint = 'Watch the Keeper: it trades up, holds removal, and hunts for lethal.';
  refresh();
  await wait(650);
  let steps = 0;
  while (!state.winner && steps++ < 14) {
    const before = heroHp();
    const [step] = planKeeperTurn(state, 1);
    if (!step) break;
    announce(step.events, 'bad');
    if (step.type === 'play') { if (step.card.kind === 'spell') sfx.spell(); else sfx.play(); }
    if (step.type === 'attack') { sfx.attack(); setTimeout(() => sfx.hit(), 180); }
    refresh();
    showHpChanges(before);
    if (step.type === 'attack') {
      const el = document.querySelector(`.board-card[data-uid="${step.attacker.uid}"]`);
      if (el) { el.style.setProperty('--lunge', '38px'); el.classList.add('lunging'); }
      const targetEl = elementFor(state, step.target);
      if (targetEl && step.target.type === 'creature') floatOver(targetEl, `-${step.attacker.atk}`);
    }
    await wait(820);
  }
  if (await checkEnding()) return;
  startTurn(state, 'player');
  logLine(state, `— Turn ${state.turn}: your move —`, 'turn');
  ui.busy = false;
  sfx.draw();
  refresh();
}

function startDuel(seed = (Date.now() % 900000) + 7) {
  state = newDuel({ seed, difficulty });
  state.phase = 'play';
  clearSelection();
  ui.busy = false;
  logLine(state, 'The four banners are raised. First to bring the enemy hero to 0 health wins.', 'turn');
  logLine(state, 'You hold 1 ember. It grows by one each turn — spend it on creatures and spells.');
  $('overlay').className = '';
  $('overlay').innerHTML = '';
  refresh();
}

// ---------- overlays ----------
function bannerChips() {
  return Object.values(BANNERS).map((b) =>
    `<span class="banner-chip" style="background:${b.colour}">${b.glyph} ${b.label}</span>`).join('');
}
function titleFan() {
  const picks = ['pyre-phoenix', 'storm-kraken', 'elder-golem', 'gale-owl', 'ember-drake'];
  return picks.map((id, i) => {
    const card = instantiate(id);
    const rot = (i - 2) * 7;
    return cardHtml(card, '', `style="--colour:${BANNERS[card.banner].colour};--deep:${BANNERS[card.banner].deep};--pale:${BANNERS[card.banner].pale};transform:rotate(${rot}deg) translateY(${Math.abs(i - 2) * 9}px);z-index:${i}"`);
  }).join('');
}

function showTitle() {
  state.phase = 'title';
  refresh();
  $('overlay').className = 'shown';
  $('overlay').innerHTML = `<div class="panel">
    <h2>FOUR BANNERS</h2><h3>EMBERFALL DUEL</h3>
    <div class="banner-strip">${bannerChips()}</div>
    <p class="tagline">A card duel against <b>Keeper Vess</b>, gatekeeper of Emberfall.
      Raise creatures of Flame, Tide, Grove and Gale, spend your growing ember wisely,
      break through her Guards — and bring her <b>30 health</b> to nothing before she does the same to you.</p>
    <div class="title-fan">${titleFan()}</div>
    <div class="difficulty" role="group" aria-label="Difficulty">
      ${[['squire', '🌱 Squire · 26♥'], ['keeper', '⚔ Keeper · 30♥'], ['warlord', '🔥 Warlord · 34♥']]
        .map(([d, label]) => `<button type="button" data-diff="${d}" class="${difficulty === d ? 'chosen' : ''}">${label}</button>`).join('')}
    </div>
    <button class="big-btn" id="play-btn" type="button">▶ Begin the duel</button>
    <button class="ghost-btn" id="title-help-btn" type="button">How to play</button>
    <p class="tagline" style="font-size:15px">Mouse or keyboard: <b>1–8</b> play from hand · <b>←→ + Enter</b> choose · <b>Space</b> end turn</p>
  </div>`;
  $('play-btn').onclick = () => { startMusic(); sfx.turn(); startDuel(); };
  $('title-help-btn').onclick = () => showHelp(true);
  for (const btn of document.querySelectorAll('[data-diff]')) {
    btn.onclick = () => { difficulty = btn.dataset.diff; sfx.select(); showTitle(); };
  }
}

function showHelp(fromTitle = false) {
  $('overlay').className = 'shown';
  $('overlay').innerHTML = `<div class="panel">
    <h2 style="font-size:42px">HOW TO PLAY</h2>
    <p class="tagline">Reduce Keeper Vess to <b>0 health</b>. If yours reaches 0 first, the gate stays shut.</p>
    <div class="help-grid">
      <div>🔥 <b>Ember</b> — your mana. It refills and grows by 1 each turn (max 10). The gem on a card is its cost.</div>
      <div>🃏 <b>Play cards</b> — click a glowing card in your hand (or press its number). Creatures stand on your side of the table.</div>
      <div>⚔ <b>Attack</b> — click a green-ringed creature, then a glowing target. Creatures fight back with their own attack.</div>
      <div>🛡 <b>Guard</b> — enemies must attack Guards before anything else. <b>⚡ Swift</b> attacks the turn it arrives; others arrive 💤.</div>
      <div>♥ <b>Drain</b> heals your hero for the damage dealt. <b>✦ Ward</b> ignores the first damage a creature takes.</div>
      <div>✨ <b>Spells</b> — bolts, rallies, healing, insight and the Banner Tempest. Click the spell, then its glowing target.</div>
      <div>🧠 <b>The Keeper</b> trades up, saves removal for your best creature, and goes for lethal when she sees it.</div>
      <div>⌨ <b>Keys</b> — 1–8 hand, ←→ + Enter to choose, Space end turn, Esc cancel, H help, M mute, N new duel.</div>
    </div>
    <button class="big-btn" id="help-close" type="button">${fromTitle ? 'Back' : 'Back to the duel'}</button>
  </div>`;
  $('help-close').onclick = () => { if (fromTitle && state.phase === 'title') showTitle(); else { $('overlay').className = ''; $('overlay').innerHTML = ''; } };
}

function showEndScreen() {
  const won = state.winner === 'player';
  const p = state.sides.player, k = state.sides.keeper;
  if (won) { sfx.win(); confetti(); } else sfx.loss();
  $('overlay').className = 'shown';
  $('overlay').innerHTML = `<div class="panel ${won ? '' : 'loss'}">
    <h2>${won ? '🏆 VICTORY' : '🌑 DEFEAT'}</h2>
    <h3>${won ? 'THE GATE OF EMBERFALL OPENS' : 'THE KEEPER KEEPS HER GATE'}</h3>
    <p class="tagline">${won
      ? `Keeper Vess bows beneath the four banners. You stand at <b>${p.hp} health</b> after ${state.turn} turns — a duel worth singing about.`
      : `Your banners fall at turn ${state.turn}, the Keeper still standing at <b>${k.hp} health</b>. Shuffle, breathe, and challenge her again.`}</p>
    <div class="end-stats">
      <div class="stat"><div class="num">${scoreFor(state)}</div><div class="lab">Score</div></div>
      <div class="stat"><div class="num">${state.turn}</div><div class="lab">Turns</div></div>
      <div class="stat"><div class="num">${state.stats.slain}</div><div class="lab">Creatures slain</div></div>
      <div class="stat"><div class="num">${state.stats.damage}</div><div class="lab">Hero damage</div></div>
      <div class="stat"><div class="num">${state.stats.played}</div><div class="lab">Cards played</div></div>
    </div>
    <button class="big-btn" id="again-btn" type="button">↻ Duel again</button>
    <button class="ghost-btn" id="title-btn" type="button">Title screen</button>
  </div>`;
  $('again-btn').onclick = () => { startMusic(); startDuel(); };
  $('title-btn').onclick = () => { state = newDuel({ seed: 20261218, difficulty }); ui.busy = false; showTitle(); };
}

function confetti() {
  const colours = ['#e4572e', '#1f7a9e', '#3e8e4f', '#7b5cc9', '#ffd24c'];
  for (let i = 0; i < 90; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = `${Math.random() * 100}vw`;
    c.style.background = colours[i % colours.length];
    c.style.animationDuration = `${2.4 + Math.random() * 2.2}s`;
    c.style.animationDelay = `${Math.random() * 0.9}s`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 6000);
  }
}

// ---------- input ----------
function activateHandCard(card) {
  if (state.phase !== 'play' || state.active !== 'player' || ui.busy) return;
  startMusic();
  if (ui.pendingSpell === card.uid) { clearSelection(); refresh(); return; }
  if (card.cost > state.sides.player.ember) { sfx.denied(); ui.hint = `${card.name} costs ${card.cost} ember — you hold ${state.sides.player.ember}.`; refresh(); return; }
  if (card.kind === 'creature') {
    if (state.sides.player.board.length >= 5) { sfx.denied(); ui.hint = 'Your side of the table is full (5 creatures).'; refresh(); return; }
    doPlayCard(card.uid);
  } else if (card.target === 'none') {
    doPlayCard(card.uid);
  } else {
    const targets = legalTargets(state, 'player', card);
    if (!targets.length) { sfx.denied(); ui.hint = `${card.name} has no legal target right now.`; refresh(); return; }
    clearSelection();
    ui.pendingSpell = card.uid;
    ui.targets = targets;
    sfx.select();
    refresh();
  }
}

function activateTarget(target) {
  if (ui.pendingSpell) { doPlayCard(ui.pendingSpell, target); return true; }
  if (ui.selectedAttacker) { doAttack(ui.selectedAttacker, target); return true; }
  return false;
}

$('table').addEventListener('click', (ev) => {
  startMusic();
  if (state.phase !== 'play' || ui.busy || state.active !== 'player') return;
  const heroEl = ev.target.closest('[data-hero]');
  if (heroEl) {
    const t = ui.targets.find((x) => x.type === 'hero' && x.side === heroEl.dataset.hero);
    if (t && activateTarget(t)) return;
  }
  const cardEl = ev.target.closest('.card');
  if (!cardEl) { clearSelection(); refresh(); return; }
  const uid = Number(cardEl.dataset.uid);
  const handCard = state.sides.player.hand.find((c) => c.uid === uid);
  if (handCard) { activateHandCard(handCard); return; }
  const target = ui.targets.find((x) => x.type === 'creature' && x.uid === uid);
  if (target && activateTarget(target)) return;
  const mine = state.sides.player.board.find((c) => c.uid === uid);
  if (mine) {
    if (ui.selectedAttacker === uid) { clearSelection(); refresh(); return; }
    if (mine.ready && !mine.attacked && mine.atk > 0) {
      clearSelection();
      ui.selectedAttacker = uid;
      ui.targets = attackTargets(state, 'player');
      sfx.select();
      refresh();
    } else {
      sfx.denied();
      ui.hint = mine.attacked ? `${mine.name} has already attacked this turn.` : `${mine.name} is still arriving — it can attack next turn (Swift creatures attack at once).`;
      refresh();
    }
  }
});

function focusables() {
  if (ui.targets.length) {
    return ui.targets.map((t) => t.type === 'hero' ? `hero:${t.side}` : t.uid);
  }
  const hand = state.sides.player.hand.filter((c) => c.cost <= state.sides.player.ember).map((c) => c.uid);
  const board = state.sides.player.board.filter((c) => c.ready && !c.attacked).map((c) => c.uid);
  return [...board, ...hand];
}

document.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'm') { setMuted(!isMuted()); updateSoundBtn(); return; }
  if (key === 'h') { showHelp(state.phase === 'title'); return; }
  if (state.phase === 'title' && (key === 'enter' || key === ' ')) { ev.preventDefault(); startMusic(); startDuel(); return; }
  if (state.phase !== 'play') return;
  if (key === 'n') { startDuel(); return; }
  if (ui.busy || state.active !== 'player') return;
  if (key === 'escape') { clearSelection(); ui.focusUid = null; refresh(); return; }
  if (key === ' ') { ev.preventDefault(); endPlayerTurn(); return; }
  if (/^[1-8]$/.test(key)) {
    const card = state.sides.player.hand[Number(key) - 1];
    if (card) activateHandCard(card);
    return;
  }
  if (key === 'arrowleft' || key === 'arrowright' || key === 'tab') {
    ev.preventDefault();
    const list = focusables();
    if (!list.length) return;
    let idx = list.indexOf(ui.focusUid);
    idx = key === 'arrowleft' ? (idx <= 0 ? list.length - 1 : idx - 1) : (idx + 1) % list.length;
    ui.focusUid = list[idx];
    sfx.select();
    refresh();
    return;
  }
  if (key === 'enter' && ui.focusUid !== null) {
    const f = ui.focusUid;
    ui.focusUid = null;
    if (typeof f === 'string' && f.startsWith('hero:')) {
      const t = ui.targets.find((x) => x.type === 'hero' && x.side === f.slice(5));
      if (t) activateTarget(t);
      return;
    }
    const handCard = state.sides.player.hand.find((c) => c.uid === f);
    if (handCard) { activateHandCard(handCard); return; }
    const target = ui.targets.find((x) => x.type === 'creature' && x.uid === f);
    if (target) { activateTarget(target); return; }
    const mine = state.sides.player.board.find((c) => c.uid === f);
    if (mine && mine.ready && !mine.attacked) {
      clearSelection();
      ui.selectedAttacker = f;
      ui.targets = attackTargets(state, 'player');
      refresh();
    }
  }
});

$('end-turn').onclick = () => { startMusic(); endPlayerTurn(); };
$('help-btn').onclick = () => showHelp(state.phase === 'title');
$('new-btn').onclick = () => { startMusic(); startDuel(); };
function updateSoundBtn() { $('sound-btn').textContent = isMuted() ? '♪ Sound off' : '♪ Sound on'; }
$('sound-btn').onclick = () => { setMuted(!isMuted()); updateSoundBtn(); if (!isMuted()) startMusic(); };

// ---------- deterministic screenshot states ----------
function stagedCreature(id, { ready = true, attacked = false, hp = null, atk = null } = {}) {
  const c = instantiate(id);
  c.ready = ready; c.attacked = attacked;
  if (hp !== null) c.hp = hp;
  if (atk !== null) { c.atk = atk; }
  return c;
}
function stageTable() {
  state = newDuel({ seed: 424242, difficulty: 'keeper' });
  state.phase = 'play';
  state.turn = 6;
  const p = state.sides.player, k = state.sides.keeper;
  p.hp = 23; k.hp = 18; p.ember = 4; p.maxEmber = 6; k.ember = 0; k.maxEmber = 6;
  p.board = [stagedCreature('thorn-stag'), stagedCreature('tide-turtle', { hp: 3 }), stagedCreature('gale-owl', { attacked: true }), stagedCreature('fern-moth', { ready: false })];
  k.board = [stagedCreature('veil-warden'), stagedCreature('ash-wolf', { hp: 1 }), stagedCreature('reef-serpent')];
  p.hand = ['ember-bolt', 'pyre-phoenix', 'kindled-rally', 'pearl-sprite', 'banner-tempest'].map(instantiate);
  k.hand = ['ember-drake', 'second-dawn', 'cloud-boar', 'deep-insight', 'unmaking'].map(instantiate);
  p.deck = p.deck.slice(0, 14); k.deck = k.deck.slice(0, 13);
  state.stats = { played: 9, slain: 4, damage: 12, turns: 6 };
  logLine(state, '— Turn 6: your move —', 'turn');
  logLine(state, 'Keeper Vess summons Reef Serpent (3/4).', 'bad');
  logLine(state, 'Gale Owl strikes Keeper Vess for 2!', 'good');
  logLine(state, 'Thorn Stag is ready. Her Veil Warden guards the way…');
  ui.selectedAttacker = p.board[0].uid;
  ui.targets = attackTargets(state, 'player');
  ui.banner = 'Turn 6 — Thorn Stag strikes: break the Guard?';
  ui.hint = 'Thorn Stag (5⚔) can shatter the Veil Warden’s Ward — or hold for a bigger turn. Ember Bolt waits in hand.';
  ui.busy = false;
  refresh();
  // Keep the staged banner/hint that refresh() would otherwise replace.
  $('turn-banner').textContent = 'Turn 6 — Thorn Stag strikes: break the Guard?';
  $('hint').textContent = 'Thorn Stag (5⚔) can shatter the Veil Warden’s Ward — or hold for a bigger turn. Ember Bolt waits in hand.';
}
function stageEnd(won) {
  stageTable();
  clearSelection();
  state.phase = 'over';
  state.winner = won ? 'player' : 'keeper';
  if (won) { state.sides.keeper.hp = 0; state.sides.player.hp = 14; state.stats.damage = 30; state.stats.slain = 7; }
  else { state.sides.player.hp = 0; state.sides.keeper.hp = 9; }
  ui.banner = won ? '🏆 The banners are yours!' : 'The Keeper keeps the gate…';
  ui.busy = true;
  refresh();
  showEndScreen();
}

const shot = params.get('shot');
if (shot === 'table') stageTable();
else if (shot === 'win') stageEnd(true);
else if (shot === 'loss') stageEnd(false);
else showTitle();

// Hooks for the interaction test (and curious players in the console).
window.__duel = {
  get state() { return state; },
  get ui() { return ui; },
  startDuel, endPlayerTurn, activateHandCard,
  cardName: (id) => cardById(id)?.name,
};
