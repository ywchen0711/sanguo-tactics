// node tools/ai_cast.mjs - writes art/cast.json: for every officer (the 500 of js/data/generals.js and the four hidden
// heroes), the appearance tags the AI painter uses (C:\LongmenTactics\tools\ai_cast.py). The look follows what the game
// already draws: the portrait's skin, hair, beard and headgear (js/ui/sprites.js, the same seeded picks), the unit
// class and its kit (js/core/officer.js), the famous weapon they hold (js/data/treasures.js) and their house colour.
// Age comes from the years of birth and death; a hand table adds the well-known looks of the famous. A leading '!'
// on the face marks someone who must not be painted pretty (older, bearded, burly, rough or a villain).
// Everyone gets a portrait (the game shows one for every officer); chibi only for the ~80 who matter most.
import fs from 'fs';
import { GENERALS_RAW } from '../js/data/generals.js';
import { ITEMS, HIDDEN } from '../js/data/treasures.js';
import { SCENARIOS } from '../js/data/scenarios.js';
import { PREFER } from '../js/data/allegiance.js';
import { PY, COMPOUND } from '../js/data/pinyin.js';
import { pickLine, startLevel } from '../js/core/officer.js';

// the portrait's looks table and its seeded picks, read from js/ui/sprites.js (not exported, and that file draws on canvases)
const SPR = fs.readFileSync(new URL('../js/ui/sprites.js', import.meta.url), 'utf8');
const FEMALE = new Set(SPR.match(/const FEMALE = new Set\('([^']*)'/)[1].split(' '));
const LOOKS = Function('return ' + SPR.match(/const LOOKS = (\{[\s\S]*?\n\});/)[1])();
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const rnd = (seed) => { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; }; };
function portraitLook(name, lv) {
  const r = rnd(hash(name)), L = LOOKS[name] || {}, fem = FEMALE.has(name);
  const face = L.face || ['#f6cfa4', '#eebf92', '#e2b084', '#f8d8b4'][Math.floor(r() * 4)];
  const hair = L.hair || (lv > 30 && r() < 0.3 ? '#a8a8a8' : ['#4a2e1c', '#3a2416', '#2a1a10', '#5a3a22'][Math.floor(r() * 4)]);
  const beard = fem ? 'none' : L.beard || ['none', 'short', 'goatee', 'long', 'bush', 'goatee', 'none'][Math.floor(r() * 7)];
  return { face, hair, beard, bc: L.bc || hair, hat: L.hat, patch: L.patch, fem };
}

// the nearest of a few plain colour words to a hex colour
const NAMED = { black: '1e1a18', 'dark brown': '4a3020', brown: '7a4a28', red: 'c83a2a', 'dark red': '7a2020', orange: 'd87a30', yellow: 'e8c830',
  white: 'f0f0f0', grey: 'a8a8a8', 'dark grey': '5a5a66', blue: '2a5ad8', 'light blue': '8ab0d8', navy: '2a2e4a', teal: '2aa8a8', green: '3aa85a',
  'dark green': '3a5a30', olive: '8a8a50', purple: '7a5ad8', lavender: 'c88ad8', pink: 'd89ab8', gold: 'd8b02a', beige: 'c8b090', maroon: '6a2a4a' };
const rgb = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
function colour(h) {
  const c = rgb(h); let best = '', d = 1e9;
  for (const [n, v] of Object.entries(NAMED)) { const o = rgb(v), e = (c[0] - o[0]) ** 2 + (c[1] - o[1]) ** 2 + (c[2] - o[2]) ** 2; if (e < d) { d = e; best = n; } }
  return best;
}
function skin(h) { const [r, g, b] = rgb(h), l = (r + g + b) / 3; return r - b > 120 && l < 160 ? 'red skin' : l > 205 ? 'pale skin' : l > 180 ? '' : l > 150 ? 'tan skin' : 'dark skin'; }

// houses and their colours (every scenario), and who leads one
const HOUSE = {}, LORDS = new Set();
for (const S of SCENARIOS) for (const [id, , lord, col] of S.factions) { if (!HOUSE[id]) HOUSE[id] = col; LORDS.add(lord); }
const PREF = {};
for (const [fid, names] of Object.entries(PREFER)) for (const n of names.split(/\s+/)) PREF[n] = fid.replace('kin:sima', 'cao');

// the famous weapons, by their first holder
const WEAPON_OF = { qinglong: 'guandao', shemao: 'serpent spear', huaji: 'halberd', shuanggu: 'twin swords', yitian: 'sword', qinggang: 'sword', guding: 'saber',
  qixing: 'dagger', shuangji: 'twin halberds', tieji: 'spear' };
const FAMOUS_W = {};
for (const [key, , , slot, , holders] of ITEMS) if (slot === 'w' && WEAPON_OF[key]) for (const h of holders) { const n = Array.isArray(h) ? h[0] : h; FAMOUS_W[n] = FAMOUS_W[n] || WEAPON_OF[key]; }

// peoples beyond the Han: the southern tribes, the northern nomads, the Qiang
const NANMAN = new Set('孟獲 祝融 孟優 孟節 帶來洞主 兀突骨 木鹿大王 朵思大王 金環三結 董荼那 阿會喃 忙牙長 沙摩柯'.split(' '));
const NOMAD = new Set('軻比能 蹋頓 劉豹 徹里吉 越吉 俄何燒戈'.split(' '));
const VILLAIN = new Set('董卓 李傕 郭汜 李儒 樊稠 華雄 牛輔 胡軫 黃皓 孫綝 孫皓 孫峻 袁術 楊松 賈充 張燕 鍾會 呂布'.split(' '));
const UGLY = new Set('龐統 張松 黃月英 許攸 蔣幹 張飛 典韋 許褚 董卓 周倉 兀突骨 孟獲 楊松 黃皓 李儒 潘鳳 邢道榮 劉禪 胡車兒'.split(' '));

// the well-known looks of the famous: extra tags, put after the body and before the clothes
const HAND = {
  董卓: { body: 'fat, obese', extra: 'thick black beard', face: 'evil smile' }, 呂布: { extra: 'pheasant tail feathers, golden armor, red cape', face: 'arrogant, fierce eyes' },
  貂蟬: { extra: 'long black hair, hair ornament, pink hanfu dress, dancer', face: 'gentle smile, closed mouth', clothes: false },
  曹操: { extra: 'thin mustache', face: 'smirk, shrewd eyes' }, 夏侯惇: { face: 'fierce eyes, frown' }, 典韋: { body: 'muscular, burly, giant', face: 'angry, fierce eyes' },
  許褚: { body: 'muscular, chubby, giant', extra: 'bare chest', face: 'open mouth, grin', clothes: false },
  郭嘉: { body: 'thin, pale skin', face: 'smirk, half-closed eyes' }, 荀彧: { face: 'gentle eyes, calm' }, 司馬懿: { face: 'narrowed eyes, sly smile' },
  曹植: { face: 'melancholy, gentle eyes' }, 曹沖: { face: 'curious, big eyes' }, 甄姬: { extra: 'long black hair, hair ornament, white hanfu dress', clothes: false },
  劉備: { extra: 'long earlobes', face: 'kind eyes, gentle smile' }, 關羽: { extra: 'very long black beard, green robe, lamellar armor', face: 'narrowed eyes, dignified', clothes: false },
  張飛: { body: 'muscular, burly', extra: 'wild black beard, thick eyebrows', face: 'wide eyes, angry, open mouth' },
  諸葛亮: { extra: 'white crane robe, holding feather fan', face: 'calm, gentle eyes', clothes: false, weapon: false },
  趙雲: { extra: 'white armor, silver helmet, white cape', face: 'determined, steady gaze' }, 馬超: { extra: 'silver armor, lion helmet', face: 'fierce eyes, proud' },
  黃忠: { body: 'muscular', face: 'fierce eyes, grin' }, 魏延: { body: 'muscular', extra: 'red face, sideburns', face: 'scowl' }, 龐統: { body: 'short, chubby', extra: 'unkempt hair, flat nose', face: 'half-closed eyes, smirk' },
  劉禪: { body: 'chubby', face: 'blank stare, open mouth' }, 姜維: { face: 'determined, sharp eyes' }, 周倉: { body: 'muscular', extra: 'dark skin, curly beard', face: 'grin' },
  孫堅: { face: 'fierce eyes, grin' }, 孫策: { extra: 'red armor', face: 'confident grin' }, 孫權: { extra: 'green eyes, red beard', face: 'steady gaze' },
  周瑜: { face: 'confident smile, sharp eyes' }, 甘寧: { extra: 'bells, pirate, feather', face: 'wild grin' }, 太史慈: { body: 'muscular', face: 'determined' },
  黃蓋: { body: 'muscular', face: 'stern eyes' }, 陸遜: { face: 'calm, gentle eyes' }, 呂蒙: { face: 'serious' }, 魯肅: { body: 'chubby', face: 'kind smile' },
  大喬: { extra: 'long black hair, hair ornament, light blue hanfu dress', face: 'gentle smile, closed mouth', clothes: false },
  小喬: { extra: 'black hair, hair bun, hair ornament, pink hanfu dress, holding fan', face: 'smile, closed mouth', clothes: false },
  孫尚香: { extra: 'brown hair, high ponytail, red armor', face: 'confident, closed mouth' }, 黃月英: { extra: 'brown hair, freckles, plain face, goggles', face: 'thinking, closed mouth' },
  祝融: { extra: 'black hair, tribal clothes, bikini armor, throwing knives', face: 'fierce smile, closed mouth', clothes: false }, 孟獲: { body: 'muscular, burly, giant' },
  兀突骨: { body: 'giant, muscular', extra: 'scaly skin, rattan armor', face: 'snarl' }, 木鹿大王: { extra: 'riding elephant' },
  張角: { extra: 'yellow taoist robe, yellow turban', face: 'crazed eyes' }, 于吉: { face: 'serene, closed eyes' }, 左慈: { face: 'mischievous smile' }, 華佗: { extra: 'physician, medicine bag', face: 'kind eyes' },
  袁紹: { extra: 'golden armor', face: 'arrogant, proud' }, 袁術: { body: 'chubby', extra: 'ornate robe', face: 'arrogant, smug' }, 顏良: { body: 'muscular, burly' }, 文醜: { body: 'muscular, burly', extra: 'ugly' },
  張遼: { face: 'serious, sharp eyes' }, 徐晃: { body: 'muscular', extra: 'large axe' }, 賈詡: { body: 'thin', face: 'narrowed eyes, sly smile' }, 李儒: { body: 'thin', face: 'sly smile' },
  王允: { face: 'stern eyes' }, 蔡文姬: { extra: 'long black hair, hair ornament, lavender hanfu dress, holding guqin', face: 'sad, closed mouth', clothes: false },
  吳國太: { extra: 'grey hair, hair bun, purple robe', face: 'stern, closed mouth', clothes: false }, 張松: { body: 'short, thin', extra: 'buck teeth', face: 'smug' },
  鄧艾: { face: 'determined' }, 鍾會: { face: 'arrogant, smirk' }, 羊祜: { face: 'kind eyes' }, 曹丕: { face: 'cold eyes' }, 夏侯淵: { face: 'grin' }, 曹仁: { body: 'muscular' },
  Jeff: { extra: 'black hair, white robe, golden armor, ancient sword', face: 'confident smile, sharp eyes', clothes: false, weapon: false },
  Josh: { body: 'muscular', extra: 'black hair, red armor, red sword', face: 'grin, fierce eyes', clothes: false, weapon: false },
  Jasper: { extra: 'black hair, long hair tied back, blue robe, light armor, ancient sword', face: 'calm, sharp eyes', clothes: false, weapon: false },
  Erin: { extra: 'black hair, long hair, hair ornament, white hanfu dress, ancient sword', face: 'gentle smile, closed mouth', clothes: false, weapon: false },
};

// the emperors: whatever soldiers they lead, they are painted in the dragon robe
for (const n of '劉禪 曹叡 曹芳 曹髦 曹奐 孫亮 孫休 孫皓 司馬炎'.split(' ')) HAND[n] = { ...HAND[n], extra: 'yellow dragon robe, imperial crown', clothes: false, weapon: false };

const HAT = { helm: 'iron helmet', silver: 'silver helmet', lion: 'lion helmet', crown: 'golden hair crown', scarf: 'white headscarf', green: 'green headscarf',
  red: 'red headscarf', yellow: 'yellow turban', yellowknot: 'topknot, hairpin', band: 'red headband', wrap: 'brown head wrap', pheasant: 'golden helmet', feather: 'feather headdress' };
const LINE_HAT = { strat: 'scarf', taoist: 'yellowknot', brawl: 'band', bandit: 'wrap', lord: 'crown' };
const WPN = { sword: 'sword', spear: 'spear', bow: 'bow', fan: 'feather fan', staff: 'wooden staff', fist: 'gauntlets', axe: 'axe' };
const LINE_WPN = { inf: 'sword', cav: 'spear', arch: 'bow', hbow: 'bow', strat: 'fan', taoist: 'staff', brawl: 'fist', bandit: 'axe', lord: 'sword' };
const BEARD = { short: 'short beard', goatee: 'goatee', long: 'long beard', bush: 'thick full beard' };

// a pinyin id, unique
const py = (s) => [...s].map((c) => PY[c] || c).join('').replace(/ü/g, 'v').toLowerCase();
const used = new Set();
const idOf = (name) => { let id = /^[A-Za-z]/.test(name) ? name.toLowerCase() : py(name), k = id, i = 2; while (used.has(k)) k = id + i++; used.add(k); return k; };

const officers = GENERALS_RAW.trim().split('\n').map((line) => {
  const [name, born, died, lead, war, int, pol, cha, fac] = line.split(',');
  return { name, born: +born, died: +died, lead: +lead, war: +war, int: +int, pol: +pol, cha: +cha, fac: fac === '-' ? PREF[name] || null : fac };
});
for (const [name, lead, war, int, pol, cha] of HIDDEN) officers.push({ name, born: 180, died: 270, lead, war, int, pol, cha, fac: null, hidden: true });

function entry(o) {
  const H = HAND[o.name] || {}, h = hash(o.name + 'ai') / 4294967296;
  o.line = LORDS.has(o.name) ? 'lord' : pickLine(o);
  const lv = startLevel(o, o.hidden ? 4 : 0), P = portraitLook(o.name, lv), fem = P.fem;
  // the age they are painted at: in their prime years of the game (about 205), but no older than at their death
  const age = Math.max(14, Math.min(o.died, Math.max(o.born + 28, 205)) - o.born);
  const tribe = NANMAN.has(o.name) ? 'nanman' : NOMAD.has(o.name) ? 'nomad' : null;
  const out = [];
  out.push(fem ? (age >= 55 ? '1girl, old woman' : age >= 38 ? '1girl, mature female' : age <= 17 ? '1girl, teenage girl' : '1girl, young woman')
    : (age >= 55 ? '1boy, old man' : age >= 35 ? '1boy, middle-aged man' : age <= 17 ? '1boy, teenage boy' : '1boy, young man'));
  // build: from the hand table, or from how they fight and think
  let body = H.body;
  if (!body && !fem) {
    if (o.line === 'brawl' || o.line === 'bandit' || tribe === 'nanman') body = o.war >= 80 ? 'muscular, burly' : 'muscular';
    else if (o.war >= 88) body = 'muscular';
    else if (o.int >= 80 && o.war < 40) body = h < 0.5 ? 'thin' : '';
    else if (o.war < 50 && o.pol >= 65 && h < 0.35) body = 'chubby';
    else if (o.war < 35 && h > 0.75) body = 'thin';
  }
  if (body) out.push(body);
  const sk = tribe === 'nanman' ? 'dark skin' : tribe === 'nomad' ? 'tan skin' : skin(P.face); if (sk && !/skin/.test(H.extra || '') && !/skin/.test(body || '')) out.push(sk);
  // hair and beard: grey with age
  const grey = age >= 58 || (P.hair === '#e8e8e8' || P.hair === '#f0f0f0');
  const hc = P.hair === '#e8e8e8' || P.hair === '#f0f0f0' ? 'white' : age >= 58 ? 'grey' : colour(P.hair);
  const hat = H.extra && /helmet|turban|headscarf|crown/.test(H.extra) ? null : P.hat || LINE_HAT[o.line] || (fem ? null : ['inf', 'cav', 'hbow', 'siege', 'arch'].includes(o.line) ? 'helm' : null);
  if (!(H.extra && /hair/.test(H.extra))) {
    if (fem) out.push(`${hc} hair, ${age >= 38 ? 'hair bun' : h < 0.5 ? 'long hair' : 'hair bun'}`);
    else out.push(`${hc} hair${['helm', 'silver', 'lion', 'pheasant', 'wrap', 'yellow'].includes(hat) || tribe ? '' : hat === 'yellowknot' ? '' : ', topknot'}`);
  }
  if (!fem && P.beard !== 'none' && !(H.extra && /beard/.test(H.extra))) out.push((grey ? (P.bc === '#e8e8e8' || P.bc === '#f0f0f0' ? 'white ' : 'grey ') : '') + BEARD[P.beard]);
  if (P.patch) out.push('eyepatch');
  // a rough or plain face for some, so they do not all look alike
  if (!fem && !H.body && !H.extra) {
    if (o.war >= 70 && o.int < 50 && h > 0.6) out.push('scar on face');
    else if (h < 0.15) out.push('thick eyebrows');
    else if (h > 0.9) out.push('narrow eyes');
  }
  if (UGLY.has(o.name) && !(H.extra || '').includes('ugly') && !H.body) out.push('ugly');
  if (H.extra) out.push(H.extra);
  // clothes in the house colour, by what they lead
  const col = o.fac && HOUSE[o.fac] ? colour(HOUSE[o.fac]) : ['brown', 'grey', 'beige', 'dark green', 'navy'][Math.floor(h * 5)];
  if (H.clothes !== false && /armor/.test(H.extra || '')) out.push(`${col} hanfu`);
  else if (H.clothes !== false) {
    if (tribe === 'nanman') out.push('tribal clothes, feather headdress, bone necklace');
    else if (tribe === 'nomad') out.push('fur hat, fur-trimmed coat');
    else if (fem) out.push(['brawl', 'cav', 'inf', 'hbow', 'arch', 'bandit'].includes(o.line) ? `${col} hanfu, light armor` : `${col} hanfu dress, hair ornament`);
    else if (o.line === 'strat') out.push(`${col} scholar robe`);
    else if (o.line === 'taoist') out.push(`${o.fac ? col : 'grey'} taoist robe`);
    else if (o.line === 'brawl') out.push(`${col} sleeveless top, bare arms`);
    else if (o.line === 'bandit') out.push(`ragged clothes, ${col} sash`);
    else if (o.line === 'siege') out.push(`${col} work clothes, leather apron`);
    else if (o.line === 'lord') out.push(`${col} hanfu robe, ornate armor`);
    else if (o.line === 'arch' || o.line === 'hbow') out.push(`${col} tunic, leather armor`);
    else out.push(`${col} hanfu, lamellar armor`);
  }
  if (hat && HAT[hat] && !tribe && !(fem && hat === 'band' && false)) out.push(HAT[hat]);
  if (H.weapon !== false) { const w = FAMOUS_W[o.name] || (H.extra && /axe|knives|sword/.test(H.extra) ? '' : WPN[LINE_WPN[o.line]]); if (w) out.push(w); }
  out.push('three kingdoms');
  // the face: their temper, from the numbers, unless the hand table says it
  let face = H.face;
  if (!face) {
    face = VILLAIN.has(o.name) ? 'evil smile' : o.war >= 85 && o.int < 40 ? 'angry, open mouth' : o.war >= 88 ? 'fierce eyes' : o.int >= 88 ? 'shrewd eyes'
      : o.lead >= 85 ? 'steady gaze' : o.cha >= 85 ? 'gentle smile' : o.int < 30 && o.war < 50 ? 'nervous' : o.war >= 75 ? ['serious', 'frown', 'grin'][Math.floor(h * 3)]
      : ['calm', 'serious', 'smile', 'tired eyes', 'stern eyes'][Math.floor(h * 5)];
    if (fem && !/mouth/.test(face)) face += ', closed mouth';
  }
  const plain = age >= 35 || (!fem && P.beard !== 'none') || /burly|chubby|fat|giant|thin|short/.test(body || '') || /scar|ugly|plain|beard/.test(out.join(',')) || UGLY.has(o.name)
    || VILLAIN.has(o.name) || tribe || ['brawl', 'bandit'].includes(o.line);
  return { name: o.name, tags: out.join(', '), face: (plain ? '!' : '') + face, score: fame(o) };
}

// who matters most: the famous in the looks tables, the warlords, then the ablest
function fame(o) {
  return Math.max(o.lead, o.war, o.int) + 0.4 * o.cha + (LOOKS[o.name] ? 40 : HAND[o.name] ? 25 : 0) + (LORDS.has(o.name) ? 8 : 0) + (FEMALE.has(o.name) ? 20 : 0) + (o.hidden ? 60 : 0)
    - (Math.max(o.lead, o.war) < 50 && !LOOKS[o.name] ? 30 : 0); // scholars and courtiers rarely walk the field
}

const list = officers.map((o) => ({ id: idOf(o.name), ...entry(o) }));
const chibi = new Set([...list].sort((a, b) => b.score - a.score).slice(0, 80).map((e) => e.id));
const cast = {};
for (const e of list) cast[e.id] = { name: e.name, tags: e.tags, face: e.face, chibi: chibi.has(e.id) };
fs.mkdirSync(new URL('../art/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../art/cast.json', import.meta.url), JSON.stringify(cast, null, 1));
console.log(list.length, 'officers,', chibi.size, 'with chibi');
