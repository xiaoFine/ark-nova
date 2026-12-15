import assert from 'node:assert/strict';
import {
  ANIMAL_CARDS,
  SPONSOR_CARDS,
  DECK_CONSERVATION_PROJECTS
} from '../js/data.js';
import {
  MARINE_ANIMALS,
  MARINE_SPONSORS,
  MARINE_PROJECTS,
  MARINE_ROTATION_OUT_IDS,
  WIZARDING_BEASTS,
  WIZARDING_SPONSORS,
  buildActivePack
} from '../js/packs.js';

// Deterministic Mulberry32 PRNG for reproducible Monte Carlo results
function createRng(seed = 20261215) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Exact BigInt binomial coefficient for N <= 150
function combBig(n, k) {
  if (k < 0 || k > n) return 0n;
  if (k === 0 || k === n) return 1n;
  const kk = Math.min(k, n - k);
  let res = 1n;
  for (let i = 1n; i <= BigInt(kk); i++) {
    res = (res * (BigInt(n) - i + 1n)) / i;
  }
  return res;
}

function hypergeomPMF(N, K, n, k) {
  if (k < 0 || k > K || k > n || n - k > N - K) return 0;
  const num = combBig(K, k) * combBig(N - K, n - k);
  const den = combBig(N, n);
  const scale = 1_000_000_000_000n;
  return Number((num * scale) / den) / 1_000_000_000_000;
}

function hypergeomAtLeast(N, K, n, minK) {
  let sum = 0;
  const maxK = Math.min(K, n);
  for (let k = minK; k <= maxK; k++) {
    sum += hypergeomPMF(N, K, n, k);
  }
  return Math.min(1, sum);
}

function hasCardTag(card, tag) {
  if (card.category === tag) return true;
  if (card.continent === tag) return true;
  if (Array.isArray(card.extraTags) && card.extraTags.includes(tag)) return true;
  if (Array.isArray(card.tags) && card.tags.includes(tag)) return true;
  if (tag === 'water' && (card.water || 0) > 0) return true;
  if (tag === 'rock' && (card.rock || 0) > 0) return true;
  if (tag === 'reef' && card.reef) return true;
  return false;
}

function analyzeDeck(label, animals, sponsors, deckProjects) {
  const mainDeck = [...animals, ...sponsors, ...deckProjects];
  const N = mainDeck.length;

  const seaCards = mainDeck.filter(c => hasCardTag(c, 'sea')).length;
  const reefCards = mainDeck.filter(c => c.reef || hasCardTag(c, 'reef')).length;
  const waveCards = mainDeck.filter(c => Boolean(c.wave)).length;
  const waterCards = mainDeck.filter(c => hasCardTag(c, 'water')).length;
  const seaSlotAnimals = animals.filter(c => (c.seaSlots || 0) > 0).length;

  // Exact hypergeometric at n = 50 (typical 2P cards seen) and n = 45 (reef resonance window)
  const vis50 = 50 / N;
  const expSea50 = (50 * seaCards) / N;
  const expReef50 = (50 * reefCards) / N;
  const expWave50 = (50 * waveCards) / N;
  const pReefGe2_45 = hypergeomAtLeast(N, reefCards, 45, 2);
  const pReefGe2_50 = hypergeomAtLeast(N, reefCards, 50, 2);
  const pReefGe3_50 = hypergeomAtLeast(N, reefCards, 50, 3);
  const pSeaGe4_50 = hypergeomAtLeast(N, seaCards, 50, 4);
  const pWaveGe3_50 = hypergeomAtLeast(N, waveCards, 50, 3);

  // 10,000-run Monte Carlo 2P draw simulation: 6 (P1) + 6 (P2) + 40 (flow) = 52 cards seen
  const RUNS = 10000;
  const rng = createRng(20261215);
  let sumSea52 = 0;
  let sumReef52 = 0;
  let sumWave52 = 0;
  let sumWater52 = 0;
  let cntReefGe2_45 = 0;
  let cntReefGe2_52 = 0;
  let cntReefGe3_52 = 0;
  let cntSeaGe4_52 = 0;
  let cntWaveGe3_52 = 0;
  let totalOpeningHands = 0;
  let handsWithLowAnimal = 0;
  let handsWithEarlySponsor = 0;

  for (let r = 0; r < RUNS; r++) {
    const shuffled = shuffleWithRng(mainDeck, rng);
    const p1Hand = shuffled.slice(0, 6);
    const p2Hand = shuffled.slice(6, 12);
    const seen45 = shuffled.slice(0, 45);
    const seen52 = shuffled.slice(0, 52);

    let sea = 0;
    let reef = 0;
    let wave = 0;
    let water = 0;
    for (const c of seen52) {
      if (hasCardTag(c, 'sea')) sea++;
      if (c.reef || hasCardTag(c, 'reef')) reef++;
      if (c.wave) wave++;
      if (hasCardTag(c, 'water')) water++;
    }
    let reef45 = 0;
    for (const c of seen45) {
      if (c.reef || hasCardTag(c, 'reef')) reef45++;
    }

    sumSea52 += sea;
    sumReef52 += reef;
    sumWave52 += wave;
    sumWater52 += water;
    if (reef45 >= 2) cntReefGe2_45++;
    if (reef >= 2) cntReefGe2_52++;
    if (reef >= 3) cntReefGe3_52++;
    if (sea >= 4) cntSeaGe4_52++;
    if (wave >= 3) cntWaveGe3_52++;

    for (const hand of [p1Hand, p2Hand]) {
      totalOpeningHands++;
      const hasLowAni = hand.some(
        c =>
          c.type === 'animal' &&
          c.cost <= 12 &&
          !c.reqPartner &&
          !c.reqAnimLvl2 &&
          (!c.prereqTags || c.prereqTags.length === 0)
      );
      const hasEarlySpo = hand.some(
        c =>
          c.type === 'sponsor' &&
          c.level <= 3 &&
          (!c.prereqTags || c.prereqTags.length === 0)
      );
      if (hasLowAni) handsWithLowAnimal++;
      if (hasEarlySpo) handsWithEarlySponsor++;
    }
  }

  return {
    label,
    total: N,
    animals: animals.length,
    sponsors: sponsors.length,
    deckProjects: deckProjects.length,
    ratios: {
      animalPct: (animals.length / N) * 100,
      sponsorPct: (sponsors.length / N) * 100,
      projectPct: (deckProjects.length / N) * 100
    },
    counts: {
      seaCards,
      reefCards,
      waveCards,
      waterCards,
      seaSlotAnimals
    },
    densities: {
      seaPct: (seaCards / N) * 100,
      reefPct: (reefCards / N) * 100,
      wavePct: (waveCards / N) * 100,
      waterPct: (waterCards / N) * 100,
      seaSlotAnimalPct: (seaSlotAnimals / animals.length) * 100
    },
    hypergeom: {
      visibility50Pct: vis50 * 100,
      expSea50,
      expReef50,
      expWave50,
      pReefGe2_45Pct: pReefGe2_45 * 100,
      pReefGe2_50Pct: pReefGe2_50 * 100,
      pReefGe3_50Pct: pReefGe3_50 * 100,
      pSeaGe4_50Pct: pSeaGe4_50 * 100,
      pWaveGe3_50Pct: pWaveGe3_50 * 100
    },
    monteCarlo: {
      runs: RUNS,
      meanSea52: sumSea52 / RUNS,
      meanReef52: sumReef52 / RUNS,
      meanWave52: sumWave52 / RUNS,
      meanWater52: sumWater52 / RUNS,
      pReefGe2_45Pct: (cntReefGe2_45 / RUNS) * 100,
      pReefGe2_52Pct: (cntReefGe2_52 / RUNS) * 100,
      pReefGe3_52Pct: (cntReefGe3_52 / RUNS) * 100,
      pSeaGe4_52Pct: (cntSeaGe4_52 / RUNS) * 100,
      pWaveGe3_52Pct: (cntWaveGe3_52 / RUNS) * 100,
      openingLowAnimalPct: (handsWithLowAnimal / totalOpeningHands) * 100,
      openingEarlySponsorPct: (handsWithEarlySponsor / totalOpeningHands) * 100
    }
  };
}

// 1. Construct the 3 Marine comparison scenarios
const baselineAnimals = ANIMAL_CARDS.filter(c => c.number <= 464);
const baselineSponsors = SPONSOR_CARDS.filter(c => c.number <= 216);
const baselineProjects = DECK_CONSERVATION_PROJECTS.filter(c => c.number <= 118);

const v320Marine = analyzeDeck(
  'v3.2.0 Baseline (marine=true)',
  [...baselineAnimals, ...MARINE_ANIMALS],
  [...baselineSponsors, ...MARINE_SPONSORS],
  [...baselineProjects, ...MARINE_PROJECTS]
);

const optionADirect = analyzeDeck(
  'Option A: Direct Stacking (90 + 32)',
  [...ANIMAL_CARDS, ...MARINE_ANIMALS],
  [...SPONSOR_CARDS, ...MARINE_SPONSORS],
  [...DECK_CONSERVATION_PROJECTS, ...MARINE_PROJECTS]
);

const realWorldBasePack = buildActivePack({ themeId: 'real_world', marineExpansion: false });
const realWorldMarinePack = buildActivePack({ themeId: 'real_world', marineExpansion: true });
const wizardingPack = buildActivePack({ themeId: 'wizarding', marineExpansion: false });

const optionBRotation = analyzeDeck(
  'Option B: Balanced Rotation (90 - 32 + 32)',
  realWorldMarinePack.animals,
  realWorldMarinePack.sponsors,
  realWorldMarinePack.deckProjects
);

// 2. Structural & Gate Assertions
assert.equal(MARINE_ROTATION_OUT_IDS.size, 32, 'MARINE_ROTATION_OUT_IDS must contain exactly 32 IDs');

for (const [name, pack] of [
  ['real_world_base', realWorldBasePack],
  ['real_world_marine', realWorldMarinePack],
  ['wizarding', wizardingPack]
]) {
  assert.equal(pack.animals.length, 54, `${name} animals must equal 54`);
  assert.equal(pack.sponsors.length, 27, `${name} sponsors must equal 27`);
  assert.equal(pack.deckProjects.length, 9, `${name} deckProjects must equal 9`);
  assert.equal(
    pack.animals.length + pack.sponsors.length + pack.deckProjects.length,
    90,
    `${name} main deck total must equal 90`
  );
  assert.equal(pack.finalCards.length, 9, `${name} finalCards must equal 9`);

  const allCards = [
    ...pack.animals,
    ...pack.sponsors,
    ...pack.baseProjects,
    ...pack.deckProjects,
    ...pack.finalCards
  ];
  const ids = allCards.map(c => c.id);
  const uniqueIds = new Set(ids);
  assert.equal(uniqueIds.size, ids.length, `${name} must have zero duplicate IDs across all pools`);
}

// Verify base project mprj_base_sea isolation
assert.ok(
  realWorldMarinePack.baseProjects.some(p => p.id === 'mprj_base_sea' && p.isBase === true && p.number === 105),
  'realWorldMarinePack.baseProjects must include mprj_base_sea (isBase: true, number: 105)'
);
assert.ok(
  !realWorldMarinePack.baseProjects.some(p => p.id === 'mprj_152'),
  'mprj_152 must NOT appear in baseProjects'
);
assert.ok(
  realWorldMarinePack.deckProjects.some(p => p.id === 'mprj_152'),
  'mprj_152 must appear in deckProjects'
);

// Verify Option B metrics strictly beat Option A
assert.equal(optionBRotation.total, 90);
assert.equal(optionBRotation.animals, 54);
assert.equal(optionBRotation.sponsors, 27);
assert.equal(optionBRotation.deckProjects, 9);
assert.ok(
  optionBRotation.densities.seaPct > optionADirect.densities.seaPct,
  'Option B sea density must strictly exceed Option A'
);
assert.ok(
  optionBRotation.densities.reefPct > optionADirect.densities.reefPct,
  'Option B reef density must strictly exceed Option A'
);
assert.ok(
  optionBRotation.densities.wavePct > optionADirect.densities.wavePct,
  'Option B wave density must strictly exceed Option A'
);
assert.ok(
  optionBRotation.monteCarlo.meanSea52 > optionADirect.monteCarlo.meanSea52 &&
    optionBRotation.monteCarlo.meanReef52 > optionADirect.monteCarlo.meanReef52 &&
    optionBRotation.monteCarlo.meanWave52 > optionADirect.monteCarlo.meanWave52,
  'Option B Monte Carlo expected marine tag draws must strictly exceed Option A'
);

// Verify base project satisfiability in Option B (prj_base_species & prj_base_continents)
const marineContinents = {};
const marineCategories = {};
for (const a of realWorldMarinePack.animals) {
  if (a.continent) marineContinents[a.continent] = (marineContinents[a.continent] || 0) + 1;
  marineCategories[a.category] = (marineCategories[a.category] || 0) + 1;
}
for (const cont of ['africa', 'europe', 'asia', 'americas', 'australia']) {
  assert.ok(
    (marineContinents[cont] || 0) >= 9,
    `Option B continent ${cont} must have >= 9 animals (got ${marineContinents[cont] || 0})`
  );
}
for (const cat of ['predator', 'herbivore', 'bird', 'reptile', 'primate', 'bear', 'petting']) {
  assert.ok(
    (marineCategories[cat] || 0) >= 4,
    `Option B category ${cat} must have >= 4 animals (got ${marineCategories[cat] || 0})`
  );
}

// Verify living-art isolation on real_world / marine and 100% coverage on wizarding
for (const pack of [realWorldBasePack, realWorldMarinePack]) {
  for (const c of [...pack.animals, ...pack.sponsors, ...pack.baseProjects, ...pack.deckProjects]) {
    assert.equal(c.animSpriteUrl, undefined, `${c.id} must not define animSpriteUrl`);
    assert.equal(c.animFrames, undefined, `${c.id} must not define animFrames`);
    assert.equal(c.animStyle, undefined, `${c.id} must not define animStyle`);
  }
}

const VALID_STYLES = new Set(['gold', 'fire', 'magma', 'moon', 'emerald', 'arcane']);
for (const c of [...WIZARDING_BEASTS, ...WIZARDING_SPONSORS]) {
  assert.equal(
    c.animSpriteUrl,
    `./assets/cards_wizarding_anim/${c.id}.webp`,
    `${c.id} animSpriteUrl mismatch`
  );
  assert.equal(c.animFrames, 4, `${c.id} animFrames must be 4`);
  assert.ok(VALID_STYLES.has(c.animStyle), `${c.id} animStyle invalid: ${c.animStyle}`);
}

for (const wid of ['wiz_651', 'wiz_654']) {
  const card = WIZARDING_BEASTS.find(b => b.id === wid);
  assert.ok(card, `${wid} must exist`);
  assert.equal(card.water, 1, `${wid} must have water: 1`);
  assert.ok(!(card.extraTags || []).includes('water'), `${wid} must NOT duplicate 'water' in extraTags`);
}

// 3. Output JSON summary
const report = {
  generatedAt: new Date().toISOString(),
  seed: 20261215,
  monteCarloRuns: 10000,
  scenarios: [v320Marine, optionADirect, optionBRotation],
  distributions: {
    realWorldBaseAnimals: realWorldBasePack.animals.length,
    optionBContinents: marineContinents,
    optionBCategories: marineCategories
  }
};

console.log(JSON.stringify(report, null, 2));
