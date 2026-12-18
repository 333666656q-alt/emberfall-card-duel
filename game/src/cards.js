// EMBERFALL card pool: original ember spirits, wards and spells.
// Each card: id, name, kind ('creature' | 'spell'), cost (energy),
// atk/hp for creatures, ability keyword, faction glyph, rarity, text.

export const FACTIONS = {
  ember: { glyph: '▲', name: 'Ember', hue: 18 },
  tide: { glyph: '●', name: 'Tide', hue: 205 },
  thorn: { glyph: '◆', name: 'Thorn', hue: 130 },
  star: { glyph: '✦', name: 'Star', hue: 268 },
};

export const CARDS = [
  // --- Ember creatures: fast and hot ---
  { id: 'cinder-imp', name: 'Cinder Imp', kind: 'creature', faction: 'ember', rarity: 'common',
    cost: 1, atk: 2, hp: 1, ability: 'swift', text: 'Swift. Strikes before the foe.' },
  { id: 'ash-hound', name: 'Ash Hound', kind: 'creature', faction: 'ember', rarity: 'common',
    cost: 2, atk: 3, hp: 2, ability: null, text: 'It fetches what the fire leaves.' },
  { id: 'magma-brute', name: 'Magma Brute', kind: 'creature', faction: 'ember', rarity: 'rare',
    cost: 4, atk: 5, hp: 4, ability: 'pierce', text: 'Pierce. Leftover damage hits the hero.' },
  { id: 'phoenix-warden', name: 'Phoenix Warden', kind: 'creature', faction: 'ember', rarity: 'epic',
    cost: 6, atk: 6, hp: 6, ability: 'swift', text: 'Swift. Born again in every flame.' },
  { id: 'spark-sprite', name: 'Spark Sprite', kind: 'creature', faction: 'ember', rarity: 'common',
    cost: 1, atk: 1, hp: 2, ability: null, text: 'Small spark, long memory.' },
  { id: 'forge-golem', name: 'Forge Golem', kind: 'creature', faction: 'ember', rarity: 'rare',
    cost: 5, atk: 4, hp: 7, ability: 'guard', text: 'Guard. Takes 1 less damage.' },

  // --- Tide creatures: sturdy and patient ---
  { id: 'mist-eel', name: 'Mist Eel', kind: 'creature', faction: 'tide', rarity: 'common',
    cost: 2, atk: 2, hp: 3, ability: null, text: 'You cannot hold the fog.' },
  { id: 'coral-sentinel', name: 'Coral Sentinel', kind: 'creature', faction: 'tide', rarity: 'common',
    cost: 3, atk: 2, hp: 5, ability: 'guard', text: 'Guard. A reef with a grudge.' },
  { id: 'tide-serpent', name: 'Tide Serpent', kind: 'creature', faction: 'tide', rarity: 'rare',
    cost: 5, atk: 6, hp: 5, ability: 'pierce', text: 'Pierce. The wave does not stop.' },
  { id: 'pearl-oracle', name: 'Pearl Oracle', kind: 'creature', faction: 'tide', rarity: 'rare',
    cost: 3, atk: 3, hp: 3, ability: 'draw', text: 'On summon: draw a card.' },
  { id: 'abyss-leviathan', name: 'Abyss Leviathan', kind: 'creature', faction: 'tide', rarity: 'epic',
    cost: 7, atk: 8, hp: 8, ability: null, text: 'The deep keeps its own counsel.' },

  // --- Thorn creatures: growth and thorns ---
  { id: 'bramble-cub', name: 'Bramble Cub', kind: 'creature', faction: 'thorn', rarity: 'common',
    cost: 1, atk: 1, hp: 3, ability: 'guard', text: 'Guard. All thorns, no malice.' },
  { id: 'thorn-archer', name: 'Thorn Archer', kind: 'creature', faction: 'thorn', rarity: 'common',
    cost: 3, atk: 4, hp: 2, ability: 'swift', text: 'Swift. Arrows grown, not made.' },
  { id: 'elder-treant', name: 'Elder Treant', kind: 'creature', faction: 'thorn', rarity: 'rare',
    cost: 6, atk: 5, hp: 9, ability: 'guard', text: 'Guard. Older than the duel itself.' },
  { id: 'venom-bloom', name: 'Venom Bloom', kind: 'creature', faction: 'thorn', rarity: 'rare',
    cost: 4, atk: 4, hp: 4, ability: 'drain', text: 'Drain. Its damage heals your hero.' },
  { id: 'grove-stag', name: 'Grove Stag', kind: 'creature', faction: 'thorn', rarity: 'common',
    cost: 3, atk: 3, hp: 4, ability: null, text: 'Antlers like a young forest.' },

  // --- Star creatures: rare and strange ---
  { id: 'comet-fox', name: 'Comet Fox', kind: 'creature', faction: 'star', rarity: 'rare',
    cost: 4, atk: 5, hp: 3, ability: 'swift', text: 'Swift. Gone before the tail fades.' },
  { id: 'void-sphinx', name: 'Void Sphinx', kind: 'creature', faction: 'star', rarity: 'epic',
    cost: 6, atk: 7, hp: 6, ability: 'drain', text: 'Drain. It answers with hunger.' },
  { id: 'star-moth', name: 'Star Moth', kind: 'creature', faction: 'star', rarity: 'common',
    cost: 2, atk: 2, hp: 2, ability: 'draw', text: 'On summon: draw a card.' },

  // --- Spells ---
  { id: 'ember-bolt', name: 'Ember Bolt', kind: 'spell', faction: 'ember', rarity: 'common',
    cost: 2, spell: 'damage', amount: 3, text: 'Deal 3 damage to any creature or hero.' },
  { id: 'kindling', name: 'Kindling', kind: 'spell', faction: 'ember', rarity: 'common',
    cost: 1, spell: 'buff', amount: 2, text: 'Give a friendly creature +2/+2.' },
  { id: 'tidal-mend', name: 'Tidal Mend', kind: 'spell', faction: 'tide', rarity: 'common',
    cost: 2, spell: 'heal', amount: 5, text: 'Restore 5 health to your hero.' },
  { id: 'deep-insight', name: 'Deep Insight', kind: 'spell', faction: 'tide', rarity: 'rare',
    cost: 2, spell: 'draw', amount: 2, text: 'Draw 2 cards.' },
  { id: 'thorn-volley', name: 'Thorn Volley', kind: 'spell', faction: 'thorn', rarity: 'rare',
    cost: 3, spell: 'damage', amount: 4, text: 'Deal 4 damage to any creature or hero.' },
  { id: 'starfall', name: 'Starfall', kind: 'spell', faction: 'star', rarity: 'epic',
    cost: 5, spell: 'damage', amount: 6, text: 'Deal 6 damage to any creature or hero.' },
  { id: 'second-wind', name: 'Second Wind', kind: 'spell', faction: 'thorn', rarity: 'common',
    cost: 1, spell: 'heal', amount: 3, text: 'Restore 3 health to your hero.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const ABILITY_TEXT = {
  guard: 'Guard — takes 1 less damage in combat.',
  pierce: 'Pierce — leftover damage hits the hero.',
  swift: 'Swift — strikes before other creatures.',
  drain: 'Drain — its damage heals your hero.',
  draw: 'On summon — draw a card.',
};

// A 24-card deck: two copies of twelve picks, tuned per difficulty.
export function buildDeck(rng, difficulty) {
  const picks = [
    'cinder-imp', 'spark-sprite', 'ash-hound', 'mist-eel', 'bramble-cub', 'star-moth',
    'coral-sentinel', 'thorn-archer', 'grove-stag', 'pearl-oracle', 'magma-brute',
    'venom-bloom', 'comet-fox', 'forge-golem', 'tide-serpent', 'ember-bolt',
    'kindling', 'tidal-mend', 'deep-insight', 'thorn-volley',
  ];
  const deck = [];
  for (const id of picks) deck.push(id);
  deck.push('phoenix-warden', 'elder-treant', 'starfall', 'second-wind');
  if (difficulty === 'warlord') deck.push('abyss-leviathan', 'void-sphinx');
  if (difficulty === 'novice') deck.push('spark-sprite', 'bramble-cub');
  // Fisher-Yates with the supplied rng so screenshots can be seeded.
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
