// cards.js — the Four Banners card pool: banners, creatures, spells and deck recipes.
// Every name, creature and effect here is original to this game.

export const BANNERS = {
  flame: { label: 'Flame', glyph: '▲', colour: '#e4572e', deep: '#7c2410', pale: '#ffd9a8', motto: 'Burn bright, strike first' },
  tide:  { label: 'Tide',  glyph: '≈', colour: '#1f7a9e', deep: '#0d3d57', pale: '#bfe9f5', motto: 'Patient water wears stone' },
  grove: { label: 'Grove', glyph: '❧', colour: '#3e8e4f', deep: '#17402a', pale: '#d3f0c2', motto: 'Roots hold, branches shelter' },
  gale:  { label: 'Gale',  glyph: '◎', colour: '#7b5cc9', deep: '#38225e', pale: '#e2d4ff', motto: 'Nowhere the wind cannot go' },
};

// kind: 'creature' | 'spell'. Keywords: guard (must be attacked first), swift (attacks at once),
// drain (heals its hero for the damage it deals), ward (ignores the first damage it takes).
// onPlay: a small arrival effect — spark (damage the enemy hero), mend (heal own hero),
// draw (draw cards), rallyAll (buff the whole friendly board).
export const CARD_POOL = [
  { id: 'cinder-fox',      name: 'Cinder Fox',      banner: 'flame', kind: 'creature', cost: 1, atk: 2, hp: 1, art: 'fox',     keywords: ['swift'],          text: 'Swift. First spark of the duel.' },
  { id: 'ash-wolf',        name: 'Ash Wolf',        banner: 'flame', kind: 'creature', cost: 2, atk: 3, hp: 2, art: 'wolf',    keywords: [],                 text: 'It hunts by the smell of smoke.' },
  { id: 'ember-drake',     name: 'Ember Drake',     banner: 'flame', kind: 'creature', cost: 4, atk: 4, hp: 4, art: 'dragon',  keywords: [], onPlay: { spark: 2 }, text: 'Arrival: deal 2 to the enemy hero.' },
  { id: 'pyre-phoenix',    name: 'Pyre Phoenix',    banner: 'flame', kind: 'creature', cost: 6, atk: 6, hp: 5, art: 'phoenix', keywords: ['swift'],          text: 'Swift. Death is only a rehearsal.' },
  { id: 'tide-turtle',     name: 'Tide Turtle',     banner: 'tide',  kind: 'creature', cost: 2, atk: 1, hp: 5, art: 'turtle',  keywords: ['guard'],          text: 'Guard. A harbour that walks.' },
  { id: 'reef-serpent',    name: 'Reef Serpent',    banner: 'tide',  kind: 'creature', cost: 3, atk: 3, hp: 4, art: 'serpent', keywords: ['drain'],          text: 'Drain. The sea gives back.' },
  { id: 'storm-kraken',    name: 'Storm Kraken',    banner: 'tide',  kind: 'creature', cost: 7, atk: 7, hp: 8, art: 'kraken',  keywords: ['guard'],          text: 'Guard. Eight arguments at once.' },
  { id: 'pearl-sprite',    name: 'Pearl Sprite',    banner: 'tide',  kind: 'creature', cost: 1, atk: 1, hp: 2, art: 'sprite',  keywords: [], onPlay: { draw: 1 }, text: 'Arrival: draw a card.' },
  { id: 'moss-bear',       name: 'Moss Bear',       banner: 'grove', kind: 'creature', cost: 3, atk: 3, hp: 5, art: 'bear',    keywords: [],                 text: 'Slow, soft, immovable.' },
  { id: 'thorn-stag',      name: 'Thorn Stag',      banner: 'grove', kind: 'creature', cost: 4, atk: 5, hp: 4, art: 'stag',    keywords: [],                 text: 'Its antlers remember every winter.' },
  { id: 'elder-golem',     name: 'Elder Golem',     banner: 'grove', kind: 'creature', cost: 6, atk: 5, hp: 9, art: 'golem',   keywords: ['guard', 'ward'],  text: 'Guard. Ward. Ancient stone.' },
  { id: 'fern-moth',       name: 'Fern Moth',       banner: 'grove', kind: 'creature', cost: 2, atk: 2, hp: 3, art: 'moth',    keywords: ['drain'],          text: 'Drain. It drinks the moonlight.' },
  { id: 'gale-owl',        name: 'Gale Owl',        banner: 'gale',  kind: 'creature', cost: 2, atk: 2, hp: 2, art: 'owl',     keywords: ['swift'], onPlay: { draw: 1 }, text: 'Swift. Arrival: draw a card.' },
  { id: 'sky-lancer',      name: 'Sky Lancer',      banner: 'gale',  kind: 'creature', cost: 3, atk: 4, hp: 3, art: 'lancer',  keywords: ['swift'],          text: 'Swift. The dive is the message.' },
  { id: 'cloud-boar',      name: 'Cloud Boar',      banner: 'gale',  kind: 'creature', cost: 5, atk: 6, hp: 5, art: 'boar',    keywords: [],                 text: 'Thunder, wearing a snout.' },
  { id: 'veil-warden',     name: 'Veil Warden',     banner: 'gale',  kind: 'creature', cost: 4, atk: 3, hp: 6, art: 'warden',  keywords: ['guard', 'ward'],  text: 'Guard. Ward. None pass.' },
  { id: 'ember-bolt',      name: 'Ember Bolt',      banner: 'flame', kind: 'spell', cost: 2, art: 'bolt',    target: 'any',       amount: 3, text: 'Deal 3 damage to any target.' },
  { id: 'kindled-rally',   name: 'Kindled Rally',   banner: 'flame', kind: 'spell', cost: 3, art: 'rally',   target: 'friendly',  amount: 2, text: 'Give a friendly creature +2/+2.' },
  { id: 'second-dawn',     name: 'Second Dawn',     banner: 'grove', kind: 'spell', cost: 2, art: 'dawn',    target: 'none',      amount: 7, text: 'Restore 7 health to your hero.' },
  { id: 'deep-insight',    name: 'Deep Insight',    banner: 'tide',  kind: 'spell', cost: 1, art: 'insight', target: 'none',      amount: 2, text: 'Draw 2 cards.' },
  { id: 'banner-tempest',  name: 'Banner Tempest',  banner: 'gale',  kind: 'spell', cost: 5, art: 'tempest', target: 'none',      amount: 2, text: 'Deal 2 damage to every enemy creature.' },
  { id: 'unmaking',        name: 'The Unmaking',    banner: 'gale',  kind: 'spell', cost: 4, art: 'unmaking', target: 'creature', amount: 0, text: 'Destroy a creature with 4 or less health.' },
];

export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

// Two 26-card recipes: the player's balanced banner deck and the Keeper's heavier one.
export const PLAYER_DECK = [
  'cinder-fox', 'cinder-fox', 'pearl-sprite', 'deep-insight', 'ash-wolf', 'tide-turtle',
  'gale-owl', 'fern-moth', 'ember-bolt', 'ember-bolt', 'reef-serpent', 'moss-bear',
  'sky-lancer', 'second-dawn', 'ember-drake', 'thorn-stag', 'veil-warden', 'kindled-rally',
  'cloud-boar', 'banner-tempest', 'pyre-phoenix', 'elder-golem', 'storm-kraken',
  'tide-turtle', 'gale-owl', 'unmaking',
];
export const KEEPER_DECK = [
  'ash-wolf', 'ash-wolf', 'cinder-fox', 'tide-turtle', 'tide-turtle', 'fern-moth',
  'ember-bolt', 'moss-bear', 'reef-serpent', 'sky-lancer', 'gale-owl', 'second-dawn',
  'ember-drake', 'thorn-stag', 'veil-warden', 'kindled-rally', 'cloud-boar', 'cloud-boar',
  'banner-tempest', 'pyre-phoenix', 'elder-golem', 'storm-kraken', 'unmaking',
  'pearl-sprite', 'deep-insight', 'ember-bolt',
];

export const KEYWORD_LABEL = { guard: '🛡 Guard', swift: '⚡ Swift', drain: '♥ Drain', ward: '✦ Ward' };
