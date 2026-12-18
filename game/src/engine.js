// engine.js — the duel rules: state, turns, ember, playing cards, combat,
// keywords, fatigue and endings. Pure logic; rendering and input live elsewhere.

import { cardById, PLAYER_DECK, KEEPER_DECK } from './cards.js';

export const MAX_BOARD = 5;
export const MAX_HAND = 8;
export const other = (side) => (side === 'player' ? 'keeper' : 'player');

// Small deterministic RNG so screenshot states and tests are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

let nextUid = 1;
export function instantiate(cardId) {
  const def = cardById(cardId);
  return {
    uid: nextUid++, cardId, name: def.name, banner: def.banner, kind: def.kind,
    cost: def.cost, atk: def.atk || 0, hp: def.hp || 0, maxHp: def.hp || 0,
    keywords: [...(def.keywords || [])], text: def.text, art: def.art,
    target: def.target, amount: def.amount || 0, onPlay: def.onPlay || null,
    ready: false, attacked: false, wardUp: (def.keywords || []).includes('ward'),
  };
}

function shuffled(ids, rng) {
  const deck = ids.map(instantiate);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function newDuel({ seed = Date.now() % 100000, difficulty = 'keeper' } = {}) {
  const rng = makeRng(seed);
  const keeperHp = difficulty === 'squire' ? 26 : difficulty === 'warlord' ? 34 : 30;
  const state = {
    rng, difficulty, turn: 1, active: 'player', phase: 'title', winner: null,
    log: [], stats: { played: 0, slain: 0, damage: 0, turns: 1 },
    sides: {
      player: { name: 'You · Bannerbearer', hp: 30, maxHp: 30, ember: 1, maxEmber: 1, fatigue: 0,
                deck: shuffled(PLAYER_DECK, rng), hand: [], board: [], graveyard: 0 },
      keeper: { name: 'Keeper Vess', hp: keeperHp, maxHp: keeperHp, ember: 1, maxEmber: 1, fatigue: 0,
                deck: shuffled(KEEPER_DECK, rng), hand: [], board: [], graveyard: 0 },
    },
  };
  for (let i = 0; i < 4; i++) drawCard(state, 'player', true);
  for (let i = 0; i < 4; i++) drawCard(state, 'keeper', true);
  // The Keeper, going second, holds one extra ember crystal as compensation.
  state.sides.keeper.ember = 2;
  return state;
}

export function logLine(state, text, tone = '') {
  state.log.push({ text, tone });
  if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
}

export function drawCard(state, side, silent = false) {
  const s = state.sides[side];
  if (s.deck.length === 0) {
    s.fatigue += 1;
    damageHero(state, side, s.fatigue, 'fatigue');
    if (!silent) logLine(state, `${s.name} has no cards left — fatigue ${s.fatigue}!`, 'bad');
    return null;
  }
  const card = s.deck.pop();
  if (s.hand.length >= MAX_HAND) {
    if (!silent) logLine(state, `${s.name}'s hand is full; ${card.name} burns away.`, 'bad');
    return null;
  }
  s.hand.push(card);
  return card;
}

export function damageHero(state, side, amount, source = '') {
  const s = state.sides[side];
  s.hp -= amount;
  if (side === 'keeper' && source !== 'fatigue') state.stats.damage += amount;
  if (s.hp <= 0 && !state.winner) {
    state.winner = other(side);
    state.phase = 'over';
  }
  return amount;
}

export function healHero(state, side, amount) {
  const s = state.sides[side];
  const healed = Math.min(amount, s.maxHp - s.hp);
  s.hp += healed;
  return healed;
}

// Damage a creature, honouring Ward; returns true if it died (caller sweeps).
export function damageCreature(state, ownerSide, creature, amount) {
  if (amount <= 0) return false;
  if (creature.wardUp) { creature.wardUp = false; return false; }
  creature.hp -= amount;
  return creature.hp <= 0;
}

export function sweepDead(state) {
  const fallen = [];
  for (const side of ['player', 'keeper']) {
    const s = state.sides[side];
    for (const c of [...s.board]) {
      if (c.hp <= 0) {
        s.board = s.board.filter((x) => x !== c);
        s.graveyard += 1;
        fallen.push({ side, creature: c });
        if (side === 'keeper') state.stats.slain += 1;
      }
    }
  }
  return fallen;
}

export function canAfford(state, side, card) { return state.sides[side].ember >= card.cost; }

export function legalTargets(state, side, card) {
  const foe = other(side);
  if (card.kind !== 'spell') return [];
  if (card.target === 'any') {
    return [
      { type: 'hero', side: foe }, { type: 'hero', side },
      ...state.sides[foe].board.map((c) => ({ type: 'creature', side: foe, uid: c.uid })),
      ...state.sides[side].board.map((c) => ({ type: 'creature', side, uid: c.uid })),
    ];
  }
  if (card.target === 'friendly') return state.sides[side].board.map((c) => ({ type: 'creature', side, uid: c.uid }));
  if (card.target === 'creature') {
    return [...state.sides[foe].board, ...state.sides[side].board]
      .filter((c) => c.hp <= 4)
      .map((c) => ({ type: 'creature', side: state.sides[foe].board.includes(c) ? foe : side, uid: c.uid }));
  }
  return [];
}

export function findCreature(state, side, uid) {
  return state.sides[side].board.find((c) => c.uid === uid) || null;
}

// Play a card from hand. target is {type:'hero'|'creature', side, uid?} for spells.
// Returns a list of event strings for the log/animation layer.
export function playCard(state, side, uid, target = null) {
  const s = state.sides[side];
  const foe = other(side);
  const idx = s.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return { ok: false, why: 'not in hand' };
  const card = s.hand[idx];
  if (!canAfford(state, side, card)) return { ok: false, why: 'not enough ember' };
  if (card.kind === 'creature' && s.board.length >= MAX_BOARD) return { ok: false, why: 'board is full' };
  if (card.kind === 'spell' && card.target !== 'none' && !target) return { ok: false, why: 'needs a target' };

  s.hand.splice(idx, 1);
  s.ember -= card.cost;
  if (side === 'player') state.stats.played += 1;
  const events = [];

  if (card.kind === 'creature') {
    card.ready = card.keywords.includes('swift');
    card.attacked = false;
    s.board.push(card);
    events.push(`${s.name} summons ${card.name} (${card.atk}/${card.hp}).`);
    if (card.onPlay?.spark) { damageHero(state, foe, card.onPlay.spark); events.push(`${card.name} sparks the enemy hero for ${card.onPlay.spark}.`); }
    if (card.onPlay?.mend) events.push(`${card.name} mends ${healHero(state, side, card.onPlay.mend)} health.`);
    if (card.onPlay?.draw) { drawCard(state, side); events.push(`${card.name} draws a card.`); }
  } else {
    events.push(`${s.name} casts ${card.name}.`);
    if (card.id === 'ember-bolt' || card.cardId === 'ember-bolt') {
      if (target.type === 'hero') { damageHero(state, target.side, card.amount); events.push(`Ember Bolt hits ${state.sides[target.side].name} for ${card.amount}.`); }
      else { const c = findCreature(state, target.side, target.uid); if (c) { damageCreature(state, target.side, c, card.amount); events.push(`Ember Bolt hits ${c.name} for ${card.amount}.`); } }
    } else if (card.cardId === 'kindled-rally') {
      const c = findCreature(state, target.side, target.uid);
      if (c) { c.atk += card.amount; c.hp += card.amount; c.maxHp += card.amount; events.push(`${c.name} rallies to ${c.atk}/${c.hp}.`); }
    } else if (card.cardId === 'second-dawn') {
      events.push(`Second Dawn restores ${healHero(state, side, card.amount)} health.`);
    } else if (card.cardId === 'deep-insight') {
      for (let i = 0; i < card.amount; i++) drawCard(state, side);
      events.push('Deep Insight draws 2 cards.');
    } else if (card.cardId === 'banner-tempest') {
      for (const c of [...state.sides[foe].board]) damageCreature(state, foe, c, card.amount);
      events.push(`Banner Tempest scorches every enemy creature for ${card.amount}.`);
    } else if (card.cardId === 'unmaking') {
      const c = findCreature(state, target.side, target.uid);
      if (c) { c.hp = 0; c.wardUp = false; events.push(`The Unmaking erases ${c.name}.`); }
    }
  }
  const fallen = sweepDead(state);
  for (const f of fallen) events.push(`${f.creature.name} falls.`);
  return { ok: true, card, events, fallen };
}

export function attackTargets(state, side) {
  const foe = other(side);
  const guards = state.sides[foe].board.filter((c) => c.keywords.includes('guard'));
  if (guards.length) return guards.map((c) => ({ type: 'creature', side: foe, uid: c.uid }));
  return [
    { type: 'hero', side: foe },
    ...state.sides[foe].board.map((c) => ({ type: 'creature', side: foe, uid: c.uid })),
  ];
}

export function readyAttackers(state, side) {
  return state.sides[side].board.filter((c) => c.ready && !c.attacked && c.atk > 0);
}

// Resolve one attack; both creatures deal their attack to each other.
export function attack(state, side, attackerUid, target) {
  const foe = other(side);
  const attacker = findCreature(state, side, attackerUid);
  if (!attacker || !attacker.ready || attacker.attacked) return { ok: false, why: 'cannot attack' };
  const legal = attackTargets(state, side).some((t) => t.type === target.type && t.side === target.side && t.uid === target.uid);
  if (!legal) return { ok: false, why: 'a Guard blocks that path' };
  attacker.attacked = true;
  const events = [];
  let dealt = 0;
  if (target.type === 'hero') {
    dealt = damageHero(state, foe, attacker.atk);
    events.push(`${attacker.name} strikes ${state.sides[foe].name} for ${attacker.atk}!`);
  } else {
    const defender = findCreature(state, foe, target.uid);
    if (!defender) return { ok: false, why: 'target gone' };
    dealt = attacker.atk;
    damageCreature(state, foe, defender, attacker.atk);
    damageCreature(state, side, attacker, defender.atk);
    events.push(`${attacker.name} clashes with ${defender.name} (${attacker.atk} vs ${defender.atk}).`);
  }
  if (attacker.keywords.includes('drain') && dealt > 0) {
    const healed = healHero(state, side, dealt);
    if (healed > 0) events.push(`${attacker.name} drains ${healed} health back.`);
  }
  const fallen = sweepDead(state);
  for (const f of fallen) events.push(`${f.creature.name} falls.`);
  return { ok: true, attacker, events, fallen };
}

export function startTurn(state, side) {
  const s = state.sides[side];
  state.active = side;
  if (side === 'player') { state.turn += 1; state.stats.turns = state.turn; }
  s.maxEmber = Math.min(10, s.maxEmber + (state.turn === 1 && side === 'player' ? 0 : 1));
  if (side === 'keeper' && state.turn === 1) s.maxEmber = 1;
  s.ember = s.maxEmber + (side === 'keeper' && state.turn === 1 ? 1 : 0);
  for (const c of s.board) { c.ready = true; c.attacked = false; }
  drawCard(state, side);
}

export function scoreFor(state) {
  const p = state.sides.player;
  const won = state.winner === 'player';
  return (won ? 600 + Math.max(0, p.hp) * 12 + Math.max(0, 14 - state.turn) * 25 : 0)
    + state.stats.slain * 35 + state.stats.damage * 10 + state.stats.played * 5;
}
