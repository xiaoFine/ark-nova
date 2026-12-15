#!/usr/bin/env node
// ============================================================================
// Ark Nova v3.3.0 — Pure Static & Asset Integrity Verifier (Zero Gameplay)
// ============================================================================
// Checks:
//   1. JS syntax (`node --check`) & ES Module import/export resolution
//   2. 3 active modes (real_world base, real_world marine, wizarding):
//      90 main-deck cards (54:27:9 = 60:30:10), 9 final cards, zero duplicate
//      IDs (incl. mprj_base_sea vs mprj_152), Marine Option B tag density
//   3. Wizarding canon whitelist (wiz_601..wiz_654, zero fabricated beasts)
//   4. Enabled card photoUrl existence & JPEG SOF dimensions
//   5. Enabled animal cutout PNG alpha & animals_cutout/manifest.json (126)
//   6. Living Portraits gate (0 on real_world, 81 1280x214 WebPs on wizarding,
//      artwork.js guard + sponsor support, style.css compact GPU pause)
//   7. Versioning & DOM integrity (index.html ?v=3.3.0 + IDs, js/version.js,
//      CHANGELOG.md)
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

let passCount = 0;
let failCount = 0;
const failures = [];

function ok(section, msg) {
  passCount++;
  console.log(`  [PASS] ${section}: ${msg}`);
}

function fail(section, msg) {
  failCount++;
  const line = `[FAIL] ${section}: ${msg}`;
  failures.push(line);
  console.error(`  ${line}`);
}

function check(section, cond, passMsg, failMsg) {
  if (cond) ok(section, passMsg);
  else fail(section, failMsg || passMsg);
}

// ----------------------------------------------------------------------------
// Binary image header parsers (zero external dependencies)
// ----------------------------------------------------------------------------
function parseJpeg(buf) {
  if (!buf || buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i < buf.length) {
    while (i < buf.length && buf[i] !== 0xff) i++;
    while (i < buf.length && buf[i] === 0xff) i++;
    if (i >= buf.length) break;
    const marker = buf[i++];
    if (marker === 0xd9 || marker === 0xda) break; // EOI / SOS
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01 || marker === 0x00) continue;
    if (i + 2 > buf.length) break;
    const segLen = buf.readUInt16BE(i);
    if (segLen < 2 || i + segLen > buf.length) break;
    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      if (i + 7 > buf.length) return null;
      return {
        width: buf.readUInt16BE(i + 5),
        height: buf.readUInt16BE(i + 3)
      };
    }
    i += segLen;
  }
  return null;
}

function parsePng(buf) {
  const sig = '89504e470d0a1a0a';
  if (!buf || buf.length < 24 || buf.subarray(0, 8).toString('hex') !== sig) return null;
  let off = 8;
  let width = 0;
  let height = 0;
  let colorType = -1;
  let hasTRNS = false;
  let sawIHDR = false;
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    if (off + 12 + len > buf.length) break;
    if (type === 'IHDR' && len >= 13) {
      width = buf.readUInt32BE(off + 8);
      height = buf.readUInt32BE(off + 12);
      colorType = buf[off + 17];
      sawIHDR = true;
    } else if (type === 'tRNS') {
      hasTRNS = true;
    } else if (type === 'IEND') {
      break;
    }
    off += 12 + len;
  }
  if (!sawIHDR) return null;
  const hasAlpha = colorType === 6 || colorType === 4 || (colorType === 3 && hasTRNS);
  return { width, height, colorType, hasAlpha };
}

function parseWebp(buf) {
  if (!buf || buf.length < 30) return null;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X' && buf.length >= 30) {
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { width, height, chunk };
  }
  if (chunk === 'VP8 ' && buf.length >= 30) {
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return { width, height, chunk };
  }
  if (chunk === 'VP8L' && buf.length >= 25) {
    const bits = buf.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { width, height, chunk };
  }
  return null;
}

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function resolveLocalAsset(relUrl) {
  const clean = String(relUrl || '').split('?')[0].split('#')[0];
  return path.resolve(ROOT, clean);
}

// ----------------------------------------------------------------------------
// Canon 54-creature HP/FB whitelist (wiz_601 .. wiz_654) — zero fabrication
// ----------------------------------------------------------------------------
const WIZARDING_CANON_WHITELIST = {
  wiz_601: { name: '嗅嗅', en: 'Niffler', danger: 'XXX', source: 'Fantastic Beasts / Goblet of Fire' },
  wiz_602: { name: '护树罗锅', en: 'Bowtruckle', danger: 'XX', source: 'Fantastic Beasts / Order of the Phoenix' },
  wiz_603: { name: '蒲绒绒', en: 'Puffskein', danger: 'XX', source: 'Fantastic Beasts' },
  wiz_604: { name: '月痴兽', en: 'Mooncalf', danger: 'XX', source: 'Fantastic Beasts' },
  wiz_605: { name: '鹰头马身有翼兽', en: 'Hippogriff', danger: 'XXX', source: 'Prisoner of Azkaban / Fantastic Beasts' },
  wiz_606: { name: '夜骐', en: 'Thestral', danger: 'XXXX', source: 'Order of the Phoenix' },
  wiz_607: { name: '独角兽', en: 'Unicorn', danger: 'XXXX', source: 'Philosopher\'s Stone / Fantastic Beasts' },
  wiz_608: { name: '凤凰福克斯', en: 'Phoenix', danger: 'XXXX', source: 'Chamber of Secrets / Fantastic Beasts' },
  wiz_609: { name: '雷鸟', en: 'Thunderbird', danger: 'XXXX', source: 'Fantastic Beasts and Where to Find Them (2016)' },
  wiz_610: { name: '隐形兽', en: 'Demiguise', danger: 'XXXX', source: 'Fantastic Beasts' },
  wiz_611: { name: '鸟蛇', en: 'Occamy', danger: 'XXXX', source: 'Fantastic Beasts' },
  wiz_612: { name: '毒角兽', en: 'Erumpent', danger: 'XXXX', source: 'Fantastic Beasts / Deathly Hallows' },
  wiz_613: { name: '蜷翼魔', en: 'Swooping Evil', danger: 'XXXX', source: 'Fantastic Beasts and Where to Find Them (2016)' },
  wiz_614: { name: '驺吾', en: 'Zouwu', danger: 'XXXXX', source: 'Crimes of Grindelwald' },
  wiz_615: { name: '匈牙利树蜂', en: 'Hungarian Horntail', danger: 'XXXXX', source: 'Goblet of Fire / Fantastic Beasts' },
  wiz_616: { name: '中国火球龙', en: 'Chinese Fireball', danger: 'XXXXX', source: 'Goblet of Fire / Fantastic Beasts' },
  wiz_617: { name: '挪威脊背龙', en: 'Norwegian Ridgeback', danger: 'XXXXX', source: 'Philosopher\'s Stone / Fantastic Beasts' },
  wiz_618: { name: '格林迪洛', en: 'Grindylow', danger: 'XX', source: 'Prisoner of Azkaban / Goblet of Fire' },
  wiz_619: { name: '马形水怪', en: 'Kelpie', danger: 'XXXX', source: 'Fantastic Beasts / Crimes of Grindelwald' },
  wiz_620: { name: '河童', en: 'Kappa', danger: 'XXXX', source: 'Prisoner of Azkaban / Fantastic Beasts' },
  wiz_621: { name: '囊毒豹', en: 'Nundu', danger: 'XXXXX', source: 'Fantastic Beasts' },
  wiz_622: { name: '矮猪蒲绒绒', en: 'Pygmy Puff', danger: 'XX', source: 'Half-Blood Prince' },
  wiz_623: { name: '巨螺兽', en: 'Graphorn', danger: 'XXXX', source: 'Fantastic Beasts' },
  wiz_624: { name: '禁林马人族群', en: 'Centaur Herd', danger: 'XXXX', source: 'Philosopher\'s Stone / Fantastic Beasts' },
  wiz_625: { name: '猫豹', en: 'Wampus Cat', danger: 'XXXXX', source: 'Fantastic Beasts / Ilvermorny' },
  wiz_626: { name: '长角水蛇', en: 'Horned Serpent', danger: 'XXXXX', source: 'Fantastic Beasts / Ilvermorny' },
  wiz_627: { name: '恶婆鸟', en: 'Fwooper', danger: 'XXX', source: 'Fantastic Beasts' },
  wiz_628: { name: '球遁鸟', en: 'Diricawl', danger: 'XX', source: 'Fantastic Beasts' },
  wiz_629: { name: '猫狸子', en: 'Kneazle', danger: 'XXX', source: 'Fantastic Beasts / Prisoner of Azkaban' },
  wiz_630: { name: '燕尾狗', en: 'Crup', danger: 'XXX', source: 'Fantastic Beasts' },
  wiz_631: { name: '普克奇', en: 'Pukwudgie', danger: 'XXX', source: 'Ilvermorny / Fantastic Beasts' },
  wiz_632: { name: '霍达格', en: 'Hodag', danger: 'XXXX', source: 'Fantastic Beasts (2017 ed.)' },
  wiz_633: { name: '秘鲁毒牙龙', en: 'Peruvian Vipertooth', danger: 'XXXXX', source: 'Fantastic Beasts' },
  wiz_634: { name: '绝音鸟', en: 'Jobberknoll', danger: 'XX', source: 'Fantastic Beasts' },
  wiz_635: { name: '斯芬克斯', en: 'Sphinx', danger: 'XXXX', source: 'Goblet of Fire / Fantastic Beasts' },
  wiz_636: { name: '阿布拉克萨斯翼马', en: 'Abraxan Winged Horse', danger: 'XXXX', source: 'Goblet of Fire / Fantastic Beasts' },
  wiz_637: { name: '骏鹰', en: 'Griffin', danger: 'XXXX', source: 'Fantastic Beasts' },
  wiz_638: { name: '提波', en: 'Tebo', danger: 'XXXX', source: 'Fantastic Beasts' },
  wiz_639: { name: '麒麟', en: 'Qilin', danger: 'XXXX', source: 'Secrets of Dumbledore' },
  wiz_640: { name: '喜马拉雅雪人', en: 'Yeti', danger: 'XXXX', source: 'Chamber of Secrets / Fantastic Beasts' },
  wiz_641: { name: '火螃蟹', en: 'Fire Crab', danger: 'XXX', source: 'Fantastic Beasts' },
  wiz_642: { name: '斯纳利加斯特', en: 'Snallygaster', danger: 'XXXX', source: 'Fantastic Beasts (2017 ed.)' },
  wiz_643: { name: '威尔士绿龙', en: 'Common Welsh Green', danger: 'XXXXX', source: 'Goblet of Fire / Fantastic Beasts' },
  wiz_644: { name: '瑞典短鼻龙', en: 'Swedish Short-Snout', danger: 'XXXXX', source: 'Goblet of Fire / Fantastic Beasts' },
  wiz_645: { name: '罗马尼亚长角龙', en: 'Romanian Longhorn', danger: 'XXXXX', source: 'Fantastic Beasts' },
  wiz_646: { name: '瑞姆金牛', en: "Re'em", danger: 'XXXX', source: 'Fantastic Beasts' },
  wiz_647: { name: '卜鸟', en: 'Augurey', danger: 'XX', source: 'Fantastic Beasts' },
  wiz_648: { name: '魔貂', en: 'Jarvey', danger: 'XXX', source: 'Fantastic Beasts' },
  wiz_649: { name: '火蜥蜴', en: 'Salamander', danger: 'XXX', source: 'Chamber of Secrets / Fantastic Beasts' },
  wiz_650: { name: '火灰蛇', en: 'Ashwinder', danger: 'XXX', source: 'Half-Blood Prince / Fantastic Beasts' },
  wiz_651: { name: '拉莫拉鱼', en: 'Ramora', danger: 'XX', source: 'Fantastic Beasts' },
  wiz_652: { name: '五足怪', en: 'Quintaped', danger: 'XXXXX', source: 'Fantastic Beasts' },
  wiz_653: { name: '玛塔戈', en: 'Matagot', danger: 'XXXX', source: 'Crimes of Grindelwald' },
  wiz_654: { name: '莫特拉鼠', en: 'Murtlap', danger: 'XXX', source: 'Order of the Phoenix / Fantastic Beasts' }
};

const NEW_WIZARDING_CARD_IDS = new Set([
  'wiz_649', 'wiz_650', 'wiz_651', 'wiz_652', 'wiz_653', 'wiz_654',
  'wsp_317', 'wsp_318', 'wsp_319', 'wsp_320', 'wsp_321', 'wsp_322',
  'wsp_323', 'wsp_324', 'wsp_325', 'wsp_326', 'wsp_327',
  'wprj_719'
]);

const VALID_ANIM_STYLES = new Set(['gold', 'fire', 'magma', 'moon', 'emerald', 'arcane']);

// ============================================================================
// 1. JS Syntax & ES Module Import/Export Resolution
// ============================================================================
async function verifyModules() {
  const S = 'ESM';
  console.log('\n[1/7] Checking JS syntax & ES Module import/export resolution...');
  const jsDir = path.join(ROOT, 'js');
  const jsFiles = fs.readdirSync(jsDir).filter(f => f.endsWith('.js')).sort();
  check(S, jsFiles.includes('version.js'), 'js/version.js present', 'js/version.js missing');

  // Run node --check on every js/*.js file
  for (const file of jsFiles) {
    const abs = path.join(jsDir, file);
    try {
      execFileSync('node', ['--check', abs], { stdio: 'pipe' });
      ok(S, `node --check js/${file}`);
    } catch (err) {
      fail(S, `node --check failed on js/${file}: ${err.stderr?.toString() || err.message}`);
    }
  }

  // Dynamically import Node-safe modules (skip main.js / mapRenderer.js which bind DOM/canvas at top-level or on load)
  const domModules = new Set(['main.js', 'mapRenderer.js']);
  const loadedModules = new Map();
  for (const file of jsFiles) {
    if (domModules.has(file)) continue;
    const abs = path.join(jsDir, file);
    try {
      const mod = await import(pathToFileURL(abs).href);
      loadedModules.set(file, mod);
      ok(S, `dynamic import js/${file}`);
    } catch (err) {
      fail(S, `dynamic import failed for js/${file}: ${err.message}`);
    }
  }

  // Verify static import & re-export bindings across ALL js/*.js files
  const importRe = /^[ \t]*(?:import|export)\s+(\{[^;]*?\}|\*(?:\s+as\s+\w+)?|[A-Za-z_$][\w$]*(?:\s*,\s*\{[^;]*?\})?)\s+from\s+['"](\.[^'"]+)['"]\s*;/gm;
  for (const file of jsFiles) {
    const abs = path.join(jsDir, file);
    const cleaned = stripComments(fs.readFileSync(abs, 'utf8'));
    let match;
    while ((match = importRe.exec(cleaned)) !== null) {
      const clause = match[1].trim();
      const spec = match[2].trim();
      const targetAbs = path.resolve(jsDir, spec);
      const targetRel = path.basename(targetAbs);
      if (!fs.existsSync(targetAbs)) {
        fail(S, `js/${file} imports missing module "${spec}"`);
        continue;
      }
      const targetMod = loadedModules.get(targetRel);
      const namedBlock = clause.match(/\{([\s\S]*?)\}/);
      if (namedBlock && targetMod) {
        const parts = namedBlock[1].split(',').map(s => s.trim()).filter(Boolean);
        for (const part of parts) {
          const origName = part.split(/\s+as\s+/i)[0].trim();
          if (!Object.prototype.hasOwnProperty.call(targetMod, origName)) {
            fail(S, `js/${file} imports "${origName}" from "${spec}", but it is not exported`);
          }
        }
      } else if (namedBlock && !targetMod) {
        // Fallback export check for DOM-only target module (e.g. mapRenderer.js)
        const targetSrc = stripComments(fs.readFileSync(targetAbs, 'utf8'));
        const parts = namedBlock[1].split(',').map(s => s.trim()).filter(Boolean);
        for (const part of parts) {
          const origName = part.split(/\s+as\s+/i)[0].trim();
          const exportPattern = new RegExp(
            `\\bexport\\s+(?:class|function|const|let|var)\\s+${origName}\\b|\\bexport\\s*\\{[^}]*\\b${origName}\\b`
          );
          if (!exportPattern.test(targetSrc)) {
            fail(S, `js/${file} imports "${origName}" from "${spec}", export not found`);
          }
        }
      }
    }
  }

  return loadedModules;
}

// ============================================================================
// 2. Deck Ratios, Final Cards, Unique IDs & Marine Option B Density
// ============================================================================
function verifyDecksAndBalance(loadedModules) {
  const S = 'DECK';
  console.log('\n[2/7] Checking 3 active modes, ratios, unique IDs & Marine Option B density...');
  const packsMod = loadedModules.get('packs.js');
  const dataMod = loadedModules.get('data.js');
  if (!packsMod || typeof packsMod.buildActivePack !== 'function') {
    fail(S, 'packs.js buildActivePack not available');
    return null;
  }

  const basePack = packsMod.buildActivePack({ themeId: 'real_world', marineExpansion: false });
  const marinePack = packsMod.buildActivePack({ themeId: 'real_world', marineExpansion: true });
  const wizPack = packsMod.buildActivePack({ themeId: 'wizarding', marineExpansion: false });

  const modes = [
    { label: 'real_world (marine=false)', pack: basePack, expectedBaseProjects: 4 },
    { label: 'real_world (marine=true)', pack: marinePack, expectedBaseProjects: 5 },
    { label: 'wizarding', pack: wizPack, expectedBaseProjects: 4 }
  ];

  for (const { label, pack, expectedBaseProjects } of modes) {
    const a = pack.animals?.length ?? 0;
    const s = pack.sponsors?.length ?? 0;
    const p = pack.deckProjects?.length ?? 0;
    const total = a + s + p;
    check(S, a === 54 && s === 27 && p === 9 && total === 90,
      `${label}: main deck = ${total} (${a}A : ${s}S : ${p}P = 60:30:10)`,
      `${label}: expected 54A:27S:9P=90, got ${a}A:${s}S:${p}P=${total}`);
    check(S, (pack.baseProjects?.length ?? 0) === expectedBaseProjects,
      `${label}: baseProjects = ${pack.baseProjects?.length}`,
      `${label}: expected baseProjects=${expectedBaseProjects}, got ${pack.baseProjects?.length}`);
    check(S, (pack.finalCards?.length ?? 0) === 9,
      `${label}: finalCards = ${pack.finalCards?.length}`,
      `${label}: expected finalCards=9, got ${pack.finalCards?.length}`);

    // Zero duplicate IDs across animals + sponsors + baseProjects + deckProjects + finalCards
    const allItems = [
      ...(pack.animals || []),
      ...(pack.sponsors || []),
      ...(pack.baseProjects || []),
      ...(pack.deckProjects || []),
      ...(pack.finalCards || [])
    ];
    const seen = new Set();
    const dups = [];
    for (const item of allItems) {
      if (seen.has(item.id)) dups.push(item.id);
      seen.add(item.id);
    }
    check(S, dups.length === 0,
      `${label}: zero duplicate IDs across ${allItems.length} items`,
      `${label}: duplicate IDs found: ${dups.join(', ')}`);
  }

  // Specific check: mprj_base_sea vs mprj_152
  const marineBaseIds = new Set((marinePack.baseProjects || []).map(p => p.id));
  const marineDeckIds = new Set((marinePack.deckProjects || []).map(p => p.id));
  check(S, marineBaseIds.has('mprj_base_sea') && !marineBaseIds.has('mprj_152') && marineDeckIds.has('mprj_152'),
    'marine baseProjects uses mprj_base_sea while deckProjects keeps mprj_152 (no conflict)',
    `marine project ID mismatch: base has mprj_base_sea=${marineBaseIds.has('mprj_base_sea')}, base has mprj_152=${marineBaseIds.has('mprj_152')}, deck has mprj_152=${marineDeckIds.has('mprj_152')}`);

  // Marine Option B tag density vs Option A (unrotated 90 + 32 = 122)
  const marineMain = [...(marinePack.animals || []), ...(marinePack.sponsors || []), ...(marinePack.deckProjects || [])];
  const hasTag = (card, tag) =>
    card.category === tag ||
    (Array.isArray(card.extraTags) && card.extraTags.includes(tag)) ||
    (Array.isArray(card.tags) && card.tags.includes(tag));

  const seaCount = marineMain.filter(c => hasTag(c, 'sea')).length;
  const reefCount = marineMain.filter(c => Boolean(c.reef) || hasTag(c, 'reef')).length;
  const waveCount = marineMain.filter(c => Boolean(c.wave)).length;

  const optionATotal = 90 + (packsMod.MARINE_ANIMALS?.length || 18) + (packsMod.MARINE_SPONSORS?.length || 10) + (packsMod.MARINE_PROJECTS?.length || 4);
  check(S, seaCount >= 21 && (seaCount / marineMain.length) > (seaCount / optionATotal),
    `Marine Option B sea density = ${seaCount}/${marineMain.length} (${((seaCount / marineMain.length) * 100).toFixed(1)}%) > Option A (${((seaCount / optionATotal) * 100).toFixed(1)}%)`,
    `Marine sea density check failed: ${seaCount}/${marineMain.length}`);
  check(S, reefCount >= 8 && (reefCount / marineMain.length) > (reefCount / optionATotal),
    `Marine Option B reef density = ${reefCount}/${marineMain.length} (${((reefCount / marineMain.length) * 100).toFixed(1)}%) > Option A (${((reefCount / optionATotal) * 100).toFixed(1)}%)`,
    `Marine reef density check failed: ${reefCount}/${marineMain.length}`);
  check(S, waveCount >= 11 && (waveCount / marineMain.length) > (waveCount / optionATotal),
    `Marine Option B wave density = ${waveCount}/${marineMain.length} (${((waveCount / marineMain.length) * 100).toFixed(1)}%) > Option A (${((waveCount / optionATotal) * 100).toFixed(1)}%)`,
    `Marine wave density check failed: ${waveCount}/${marineMain.length}`);

  // Base project satisfiability in marine=true (all 5 continents >= 5, >= 5 categories >= 4)
  const contCounts = {};
  const catCounts = {};
  for (const animal of marinePack.animals || []) {
    if (animal.continent) contCounts[animal.continent] = (contCounts[animal.continent] || 0) + 1;
    if (animal.category) catCounts[animal.category] = (catCounts[animal.category] || 0) + 1;
  }
  const requiredConts = ['africa', 'europe', 'asia', 'americas', 'australia'];
  const allContsOk = requiredConts.every(c => (contCounts[c] || 0) >= 9);
  const eligibleCats = Object.entries(catCounts).filter(([, cnt]) => cnt >= 4);
  check(S, allContsOk,
    `Marine animals cover all 5 continents >= 9 (${JSON.stringify(contCounts)})`,
    `Marine continent imbalance: ${JSON.stringify(contCounts)}`);
  check(S, eligibleCats.length >= 5,
    `Marine animals support >= 5 categories with >= 4 animals (${eligibleCats.length} categories)`,
    `Marine categories insufficient: ${JSON.stringify(catCounts)}`);

  // Verify sponsor passive engine hooks exist in engine.js if engine.js loaded
  const engineSrc = fs.readFileSync(path.join(ROOT, 'js/engine.js'), 'utf8');
  check(S, engineSrc.includes('small_animal_boost') && engineSrc.includes('bear_boost'),
    'js/engine.js implements small_animal_boost & bear_boost passives',
    'js/engine.js missing small_animal_boost or bear_boost');

  // Quick sanity check on data.js base exports
  if (dataMod) {
    check(S, (dataMod.ANIMAL_CARDS?.length ?? 0) === 54,
      `data.js ANIMAL_CARDS = ${dataMod.ANIMAL_CARDS?.length}`,
      `data.js expected 54 ANIMAL_CARDS, got ${dataMod.ANIMAL_CARDS?.length}`);
  }

  return { basePack, marinePack, wizPack };
}

// ============================================================================
// 3. Wizarding Canon Whitelist (wiz_601 .. wiz_654)
// ============================================================================
function verifyWizardingCanon(wizPack) {
  const S = 'CANON';
  console.log('\n[3/7] Checking Wizarding canon creature whitelist (wiz_601..wiz_654)...');
  const animals = wizPack.animals || [];
  const actualIds = new Set(animals.map(a => a.id));
  const expectedIds = new Set(Object.keys(WIZARDING_CANON_WHITELIST));

  const extra = [...actualIds].filter(id => !expectedIds.has(id));
  const missing = [...expectedIds].filter(id => !actualIds.has(id));
  check(S, extra.length === 0 && missing.length === 0,
    `Wizarding animals match exact 54-creature canon whitelist (wiz_601..wiz_654)`,
    `Whitelist mismatch — extra: [${extra.join(', ')}], missing: [${missing.join(', ')}]`);

  let badSpecies = 0;
  for (const card of animals) {
    const wl = WIZARDING_CANON_WHITELIST[card.id];
    if (!wl) continue;
    const latinRaw = String(card.latin || '').trim();
    const speciesPart = latinRaw.split('·')[0].trim().toLowerCase();
    const dangerOk = card.dangerRating === wl.danger && latinRaw.includes(wl.danger);
    const enOk = speciesPart === wl.en.toLowerCase();
    const nameOk = card.name === wl.name;
    if (!latinRaw || !enOk || !dangerOk || !nameOk) {
      badSpecies++;
      fail(S, `${card.id} (${card.name}) failed canon check: expected "${wl.name}" / "${wl.en} · ${wl.danger}" [${wl.source}], got "${card.name}" / "${card.latin}" (dangerRating=${card.dangerRating})`);
    }
  }
  if (badSpecies === 0) {
    ok(S, `All ${animals.length} Wizarding creatures verified against HP/FB canon names & ratings`);
  }
}

// ============================================================================
// 4. Card photoUrl Existence & JPEG Dimensions
// ============================================================================
function verifyCardPhotos(packs) {
  const S = 'PHOTO';
  console.log('\n[4/7] Checking all enabled card photoUrl existence & JPEG dimensions...');

  // Collect union of enabled cards across real_world (base + marine) and wizarding
  const realCards = new Map();
  for (const p of [packs.basePack, packs.marinePack]) {
    for (const list of [p.animals, p.sponsors, p.baseProjects, p.deckProjects]) {
      for (const c of list || []) realCards.set(c.id, c);
    }
  }

  const wizCards = new Map();
  for (const list of [packs.wizPack.animals, packs.wizPack.sponsors, packs.wizPack.baseProjects, packs.wizPack.deckProjects]) {
    for (const c of list || []) wizCards.set(c.id, c);
  }

  let realErrors = 0;
  for (const card of realCards.values()) {
    if (!card.photoUrl) {
      realErrors++;
      fail(S, `real_world card ${card.id} missing photoUrl`);
      continue;
    }
    const abs = resolveLocalAsset(card.photoUrl);
    if (!fs.existsSync(abs)) {
      realErrors++;
      fail(S, `real_world card ${card.id} photo missing on disk: ${card.photoUrl}`);
      continue;
    }
    const dim = parseJpeg(fs.readFileSync(abs));
    if (!dim || dim.width !== 328 || dim.height !== 181) {
      realErrors++;
      fail(S, `real_world card ${card.id} (${card.photoUrl}) expected 328x181 JPEG, got ${dim ? `${dim.width}x${dim.height}` : 'INVALID JPEG'}`);
    }
  }
  if (realErrors === 0) {
    ok(S, `All ${realCards.size} enabled real_world/marine cards have valid 328x181 JPEGs`);
  }

  let wizErrors = 0;
  let wizNewChecked = 0;
  for (const card of wizCards.values()) {
    if (!card.photoUrl) {
      wizErrors++;
      fail(S, `wizarding card ${card.id} missing photoUrl`);
      continue;
    }
    const abs = resolveLocalAsset(card.photoUrl);
    if (!fs.existsSync(abs)) {
      wizErrors++;
      fail(S, `wizarding card ${card.id} photo missing on disk: ${card.photoUrl}`);
      continue;
    }
    const dim = parseJpeg(fs.readFileSync(abs));
    if (!dim) {
      wizErrors++;
      fail(S, `wizarding card ${card.id} (${card.photoUrl}) is not a valid JPEG`);
      continue;
    }
    if (NEW_WIZARDING_CARD_IDS.has(card.id)) {
      wizNewChecked++;
      if (dim.width !== 480 || dim.height !== 320) {
        wizErrors++;
        fail(S, `new wizarding card ${card.id} (${card.photoUrl}) expected 480x320 JPEG, got ${dim.width}x${dim.height}`);
      }
    } else {
      const validLegacy = (dim.width === 480 && dim.height === 320) || (dim.width === 328 && dim.height === 181);
      if (!validLegacy) {
        wizErrors++;
        fail(S, `legacy wizarding card ${card.id} (${card.photoUrl}) expected 480x320 or 328x181 JPEG, got ${dim.width}x${dim.height}`);
      }
    }
  }
  if (wizErrors === 0) {
    ok(S, `All ${wizCards.size} enabled wizarding cards have valid JPEGs (including ${wizNewChecked}/18 new 480x320 cards)`);
  }
}

// ============================================================================
// 5. Animal Cutout PNG & manifest.json (126 entries)
// ============================================================================
function verifyCutouts(packs) {
  const S = 'CUTOUT';
  console.log('\n[5/7] Checking animal cutouts (PNG alpha) & manifest.json...');

  const manifestPath = path.join(ROOT, 'assets/animals_cutout/manifest.json');
  if (!fs.existsSync(manifestPath)) {
    fail(S, 'assets/animals_cutout/manifest.json does not exist');
    return;
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (err) {
    fail(S, `manifest.json invalid JSON: ${err.message}`);
    return;
  }

  const manifestKeys = Object.keys(manifest.animals || {});
  check(S, manifest.count === 126 && manifestKeys.length === 126,
    `manifest.count === Object.keys(manifest.animals).length === 126`,
    `manifest mismatch: manifest.count=${manifest.count}, animals keys=${manifestKeys.length}`);

  const allAnimals = new Map();
  for (const p of [packs.basePack, packs.marinePack, packs.wizPack]) {
    for (const a of p.animals || []) {
      const cid = a.cutoutId || a.id;
      allAnimals.set(cid, a);
    }
  }

  let cutoutErrors = 0;
  for (const cid of allAnimals.keys()) {
    const pngRel = `assets/animals_cutout/${cid}.png`;
    const pngAbs = path.join(ROOT, pngRel);
    if (!fs.existsSync(pngAbs)) {
      cutoutErrors++;
      fail(S, `Missing cutout PNG: ${pngRel}`);
      continue;
    }
    const png = parsePng(fs.readFileSync(pngAbs));
    if (!png || !png.hasAlpha || png.width <= 0 || png.height <= 0) {
      cutoutErrors++;
      fail(S, `Cutout ${pngRel} is not a valid PNG with alpha channel (parsed=${JSON.stringify(png)})`);
      continue;
    }
    const entry = manifest.animals?.[cid];
    if (!entry) {
      cutoutErrors++;
      fail(S, `Cutout ${cid} missing from manifest.animals`);
      continue;
    }
    const entryFile = entry.file || entry.path;
    if (!entryFile || path.resolve(ROOT, entryFile) !== pngAbs) {
      cutoutErrors++;
      fail(S, `manifest.animals[${cid}] file/path "${entryFile}" does not resolve to ${pngRel}`);
    }
    if (entry.width !== png.width || entry.height !== png.height) {
      cutoutErrors++;
      fail(S, `manifest.animals[${cid}] dimensions (${entry.width}x${entry.height}) != PNG (${png.width}x${png.height})`);
    }
  }
  if (cutoutErrors === 0) {
    ok(S, `All ${allAnimals.size} enabled animals have valid RGBA/alpha cutout PNGs & matching manifest.json entries`);
  }
}

// ============================================================================
// 6. Living Portraits Gate (R3)
// ============================================================================
function verifyLivingPortraits(packs) {
  const S = 'LIVING';
  console.log('\n[6/7] Checking Living Portraits gate (R3)...');

  // 1. Zero living-art fields on real_world (base & marine)
  let realLeaks = 0;
  for (const [modeLabel, p] of [['real_world base', packs.basePack], ['real_world marine', packs.marinePack]]) {
    const all = [...(p.animals || []), ...(p.sponsors || []), ...(p.baseProjects || []), ...(p.deckProjects || []), ...(p.finalCards || [])];
    for (const c of all) {
      if (c.animSpriteUrl !== undefined || c.animFrames !== undefined || c.animStyle !== undefined) {
        realLeaks++;
        fail(S, `${modeLabel} card ${c.id} has forbidden living-art field(s)`);
      }
    }
  }
  if (realLeaks === 0) {
    ok(S, 'real_world (base & marine) has ZERO animSpriteUrl/animFrames/animStyle fields');
  }

  // 2. 100% coverage on wizarding 54 animals + 27 sponsors (81 cards)
  const wizTargets = [...(packs.wizPack.animals || []), ...(packs.wizPack.sponsors || [])];
  check(S, wizTargets.length === 81,
    `wizarding living-art targets = ${wizTargets.length} (54 beasts + 27 sponsors)`,
    `expected 81 wizarding living-art targets, got ${wizTargets.length}`);

  let animErrors = 0;
  for (const c of wizTargets) {
    const expectedRel = `./assets/cards_wizarding_anim/${c.id}.webp`;
    if (c.animSpriteUrl !== expectedRel) {
      animErrors++;
      fail(S, `${c.id} animSpriteUrl expected "${expectedRel}", got "${c.animSpriteUrl}"`);
      continue;
    }
    if (c.animFrames !== 4) {
      animErrors++;
      fail(S, `${c.id} animFrames expected 4, got ${c.animFrames}`);
    }
    if (!c.animStyle || !VALID_ANIM_STYLES.has(c.animStyle)) {
      animErrors++;
      fail(S, `${c.id} invalid animStyle: "${c.animStyle}"`);
    }
    const absWebp = resolveLocalAsset(c.animSpriteUrl);
    if (!fs.existsSync(absWebp)) {
      animErrors++;
      fail(S, `${c.id} WebP missing on disk: ${c.animSpriteUrl}`);
      continue;
    }
    const webp = parseWebp(fs.readFileSync(absWebp));
    if (!webp || webp.width !== 1280 || webp.height !== 214) {
      animErrors++;
      fail(S, `${c.id} WebP (${c.animSpriteUrl}) expected 1280x214, got ${webp ? `${webp.width}x${webp.height}` : 'INVALID WEBP'}`);
    }
  }
  if (animErrors === 0) {
    ok(S, `All ${wizTargets.length} wizarding beasts & sponsors have valid 1280x214 4-frame WebPs`);
  }

  // 3. js/artwork.js guards & sponsor support
  const artworkSrc = fs.readFileSync(path.join(ROOT, 'js/artwork.js'), 'utf8');
  const hasWizGuard = /isWizarding/.test(artworkSrc) && /!\s*isWizarding/.test(artworkSrc);
  const hasOverlayHelper = /function\s+renderLivingArtOverlay\b/.test(artworkSrc) && /livingArtHTML\s*=\s*renderLivingArtOverlay\s*\(\s*card\s*,\s*isWizarding\s*\)/.test(artworkSrc);
  const sponsorBlockMatch = artworkSrc.match(/if\s*\(\s*card\.type\s*===\s*'sponsor'\s*\)\s*\{([\s\S]*?)\n\s*\/\/\s*3\./);
  const sponsorHasLiving = sponsorBlockMatch
    ? (
        (/renderLivingArtOverlay/.test(sponsorBlockMatch[1]) || /living-sprite-stage/.test(sponsorBlockMatch[1])) ||
        (hasOverlayHelper && /\$\{\s*livingArtHTML\s*\}/.test(sponsorBlockMatch[1]) && /\$\{\s*livingFrameCls\s*\}/.test(sponsorBlockMatch[1]))
      )
    : false;
  check(S, hasWizGuard,
    'js/artwork.js enforces !isWizarding guard for living portraits',
    'js/artwork.js missing !isWizarding guard');
  check(S, sponsorHasLiving,
    'js/artwork.js renders living portraits on sponsor cards',
    'js/artwork.js sponsor branch missing living-art overlay');

  // 4. css/style.css compact GPU pause & hand-container selector
  const cssSrc = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  const compactHideStage = /\.ark-card\.is-compact:not\(:hover\):not\(\.is-selected\)\s+\.living-sprite-stage\s*\{[^}]*(?:opacity\s*:\s*0|display\s*:\s*none)[^}]*\}/s.test(cssSrc);
  const compactPauseAura = /\.ark-card\.is-compact:not\(:hover\):not\(\.is-selected\)\s+\.living-magic-aura\s*\{[^}]*animation-play-state\s*:\s*paused/s.test(cssSrc);
  const hasHandContainer = /#hand-container\s+\.ark-card\s+\.living-sprite-stage/.test(cssSrc);
  const hasNewStyles = /\.living-style-emerald\b/.test(cssSrc) && /\.living-style-arcane\b/.test(cssSrc);

  check(S, compactHideStage,
    'css/style.css hides .living-sprite-stage on compact idle cards',
    'css/style.css missing compact idle .living-sprite-stage hide rule');
  check(S, compactPauseAura,
    'css/style.css pauses .living-magic-aura on compact idle cards',
    'css/style.css missing .ark-card.is-compact:not(:hover):not(.is-selected) .living-magic-aura { animation-play-state: paused }');
  check(S, hasHandContainer,
    'css/style.css includes #hand-container in living-art activation selector',
    'css/style.css missing #hand-container living-art selector');
  check(S, hasNewStyles,
    'css/style.css defines .living-style-emerald and .living-style-arcane',
    'css/style.css missing .living-style-emerald or .living-style-arcane');
}

// ============================================================================
// 7. Versioning & DOM Integrity Gate (R4)
// ============================================================================
function verifyVersioningAndDom(loadedModules) {
  const S = 'VERSION';
  console.log('\n[7/7] Checking versioning, DOM IDs & CHANGELOG.md...');

  const indexPath = path.join(ROOT, 'index.html');
  const html = fs.readFileSync(indexPath, 'utf8');

  check(S, html.includes('./css/style.css?v=3.3.0'),
    'index.html references ./css/style.css?v=3.3.0',
    'index.html missing ./css/style.css?v=3.3.0');
  check(S, html.includes('./js/main.js?v=3.3.0'),
    'index.html references ./js/main.js?v=3.3.0',
    'index.html missing ./js/main.js?v=3.3.0');

  for (const domId of ['btn-setup-version', 'btn-hud-version', 'btn-changelog', 'changelog-modal']) {
    check(S, new RegExp(`id=["']${domId}["']`).test(html),
      `index.html contains #${domId}`,
      `index.html missing #${domId}`);
  }

  // Verify local ./ script/link/img paths in index.html exist on disk
  const localRefRe = /\b(?:src|href)=["'](\.\/[^"']+)["']/g;
  let refMatch;
  let brokenRefs = 0;
  while ((refMatch = localRefRe.exec(html)) !== null) {
    const abs = resolveLocalAsset(refMatch[1]);
    if (!fs.existsSync(abs)) {
      brokenRefs++;
      fail(S, `index.html broken local reference: ${refMatch[1]}`);
    }
  }
  if (brokenRefs === 0) {
    ok(S, 'All local ./ asset/script/style paths in index.html exist on disk');
  }

  // js/version.js
  const versionMod = loadedModules.get('version.js');
  check(S, versionMod && versionMod.APP_VERSION === 'v3.3.0',
    `js/version.js exports APP_VERSION === "v3.3.0"`,
    `js/version.js missing or APP_VERSION !== "v3.3.0" (got ${versionMod?.APP_VERSION})`);

  // CHANGELOG.md
  const changelogPath = path.join(ROOT, 'CHANGELOG.md');
  if (!fs.existsSync(changelogPath)) {
    fail(S, 'CHANGELOG.md missing');
  } else {
    const changelog = fs.readFileSync(changelogPath, 'utf8');
    check(S, changelog.includes('## [v3.3.0]'),
      'CHANGELOG.md contains ## [v3.3.0]',
      'CHANGELOG.md missing ## [v3.3.0]');
  }
}

// ============================================================================
// Main
// ============================================================================
async function main() {
  console.log('=== Ark Nova v3.3.0 Static & Asset Integrity Verification ===');
  console.log(`Workspace: ${ROOT}`);

  const loadedModules = await verifyModules();
  const packs = verifyDecksAndBalance(loadedModules);
  if (packs) {
    verifyWizardingCanon(packs.wizPack);
    verifyCardPhotos(packs);
    verifyCutouts(packs);
    verifyLivingPortraits(packs);
  }
  verifyVersioningAndDom(loadedModules);

  console.log('\n============================================================');
  console.log(`SUMMARY: ${passCount} passed, ${failCount} failed`);
  if (failures.length > 0) {
    console.error('\nFailed checks:');
    for (const f of failures) console.error(' - ' + f);
    process.exit(1);
  }
  console.log('ALL v3.3.0 STATIC & ASSET INTEGRITY CHECKS PASSED.');
  process.exit(0);
}

main().catch(err => {
  console.error('Fatal verifier error:', err);
  process.exit(1);
});
