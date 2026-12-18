// ai.js — Keeper Vess's brain: it values the board, looks for lethal,
// trades up, removes threats with spells and only then goes for the hero.

import { attack, attackTargets, canAfford, findCreature, legalTargets, playCard, readyAttackers } from './engine.js';

function creatureValue(c) {
  let v = c.atk * 1.15 + c.hp + c.cost * 0.4;
  if (c.keywords.includes('guard')) v += 1.2;
  if (c.keywords.includes('swift')) v += 0.8;
  if (c.keywords.includes('drain')) v += 0.9;
  if (c.wardUp) v += 1.4;
  return v;
}

function boardValue(state, side) {
  return state.sides[side].board.reduce((sum, c) => sum + creatureValue(c), 0);
}

// How good is the position for the Keeper right now?
export function evaluate(state) {
  const k = state.sides.keeper, p = state.sides.player;
  if (state.winner === 'keeper') return 10000;
  if (state.winner === 'player') return -10000;
  return (k.hp - p.hp) * 1.6 + boardValue(state, 'keeper') - boardValue(state, 'player')
    + (k.hand.length - p.hand.length) * 0.7;
}

function bestSpellTarget(state, card) {
  const p = state.sides.player, k = state.sides.keeper;
  if (card.cardId === 'ember-bolt') {
    if (p.hp <= card.amount) return { type: 'hero', side: 'player' }; // lethal
    const killable = p.board.filter((c) => c.hp <= card.amount && !c.wardUp)
      .sort((a, b) => creatureValue(b) - creatureValue(a))[0];
    if (killable && creatureValue(killable) >= 5) return { type: 'creature', side: 'player', uid: killable.uid };
    if (p.board.length === 0 && p.hp <= 12) return { type: 'hero', side: 'player' };
    return null; // hold the bolt
  }
  if (card.cardId === 'unmaking') {
    const prey = p.board.filter((c) => c.hp <= 4).sort((a, b) => creatureValue(b) - creatureValue(a))[0];
    return prey && creatureValue(prey) >= 6 ? { type: 'creature', side: 'player', uid: prey.uid } : null;
  }
  if (card.cardId === 'kindled-rally') {
    const ready = k.board.filter((c) => c.ready && !c.attacked).sort((a, b) => b.atk - a.atk)[0];
    const any = [...k.board].sort((a, b) => creatureValue(b) - creatureValue(a))[0];
    const pick = ready || any;
    return pick ? { type: 'creature', side: 'keeper', uid: pick.uid } : null;
  }
  if (card.cardId === 'second-dawn') return k.hp <= k.maxHp - 6 ? { type: 'none' } : null;
  if (card.cardId === 'banner-tempest') {
    const kills = p.board.filter((c) => c.hp <= card.amount && !c.wardUp).length;
    const hurt = p.board.length;
    return (kills >= 2 || (kills >= 1 && hurt >= 3)) ? { type: 'none' } : null;
  }
  if (card.cardId === 'deep-insight') return k.hand.length <= 6 ? { type: 'none' } : null;
  const targets = legalTargets(state, 'keeper', card);
  return targets[0] || null;
}

function spellWorthPlaying(state, card) {
  if (card.target === 'none') return bestSpellTarget(state, card) !== null;
  return bestSpellTarget(state, card) !== null;
}

// Plan the Keeper's whole turn as a list of steps the UI plays back with pauses,
// so the player can read each decision as it lands.
export function planKeeperTurn(state, limit = 99) {
  const steps = [];
  const k = state.sides.keeper;
  const difficulty = state.difficulty;
  let guard = 0;

  // 1) Play cards: biggest creatures first, spells when they earn their ember.
  while (guard++ < 12 && !state.winner && steps.length < limit) {
    const playable = k.hand.filter((c) => canAfford(state, 'keeper', c)
      && (c.kind !== 'creature' || k.board.length < 5)
      && (c.kind !== 'spell' || spellWorthPlaying(state, c)));
    if (!playable.length) break;
    playable.sort((a, b) => (b.cost - a.cost) || (creatureValue(b) - creatureValue(a)));
    // On Squire the Keeper sometimes keeps a card back, like a cautious duellist.
    const card = difficulty === 'squire' && playable.length > 1 && state.rng() < 0.3
      ? playable[playable.length - 1] : playable[0];
    const target = card.kind === 'spell' && card.target !== 'none' ? bestSpellTarget(state, card) : null;
    if (card.kind === 'spell' && card.target !== 'none' && !target) break;
    const before = evaluate(state);
    const result = playCard(state, 'keeper', card.uid, target);
    if (!result.ok) break;
    steps.push({ type: 'play', card: result.card, events: result.events, swing: evaluate(state) - before });
  }

  // 2) Attack: lethal first, then favourable trades, then the hero.
  guard = 0;
  while (guard++ < 8 && !state.winner && steps.length < limit) {
    const attackers = readyAttackers(state, 'keeper').sort((a, b) => b.atk - a.atk);
    if (!attackers.length) break;
    const totalAtk = attackers.reduce((s, c) => s + c.atk, 0);
    const targets = attackTargets(state, 'keeper');
    const heroOpen = targets.some((t) => t.type === 'hero');
    let acted = false;
    for (const attacker of attackers) {
      let choice = null;
      if (heroOpen && totalAtk >= state.sides.player.hp) {
        choice = { type: 'hero', side: 'player' }; // lethal
      } else {
        // Favourable trade: kill a creature worth more than the attacker risks.
        const trades = targets.filter((t) => t.type === 'creature')
          .map((t) => ({ t, def: findCreature(state, 'player', t.uid) }))
          .filter(({ def }) => def && !def.wardUp && attacker.atk >= def.hp
            && (def.atk < attacker.hp || creatureValue(def) > creatureValue(attacker) + 1.5))
          .sort((a, b) => creatureValue(b.def) - creatureValue(a.def));
        if (trades.length && difficulty !== 'squire') choice = trades[0].t;
        else if (heroOpen) choice = { type: 'hero', side: 'player' };
        else if (targets.length) {
          // Must chew through a Guard: send the attacker that trades best.
          const guards = targets.map((t) => ({ t, def: findCreature(state, 'player', t.uid) }))
            .sort((a, b) => (b.def.hp - a.def.hp));
          choice = guards[guards.length - 1].t;
        }
      }
      if (!choice) continue;
      const result = attack(state, 'keeper', attacker.uid, choice);
      if (result.ok) { steps.push({ type: 'attack', attacker, target: choice, events: result.events }); acted = true; break; }
    }
    if (!acted) break;
  }
  return steps;
}
