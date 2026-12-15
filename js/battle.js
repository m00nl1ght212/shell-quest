// Battle rules. Pure functions, no DOM, so tests/battle.test.js can run them in Node.
// Each side's machine has HEAT (0-100). It rises every second, faster each stage;
// correct keys cool it a little (more with a combo), finished snippets cool it a lot
// and launch an exploit at the rival. At 100 heat the machine shuts down: that side loses.
const RULES = {
  heatStart: 5,        // heat at the start of a round
  heatBase: 0.8,       // heat per second in stage 1
  heatRamp: 0.35,      // extra heat per second for every later stage
  stageSecs: 20,       // a new stage every 20 seconds
  coolKey: 0.25,       // cooling per correct key, up to x2 with a full combo
  comboMax: 40,
  coolSnippet: 8,      // cooling for finishing a snippet
  coolFlag: 5,         // extra cooling for capturing a flag the finished snippet revealed
  chargeSnippet: 34,   // ROOTKIT charge per snippet (3 snippets = full)
  spike: 6,            // exploit: +heat to the rival
  jitterSecs: 3,       // exploit: rival's screen glitches (bots type 40% slower)
  freezeSecs: 1.2,     // exploit: rival's input is locked
  rootHeat: 22,        // ROOTKIT special: +heat and a longer freeze
  rootFreeze: 2,
};
const ATTACKS = ['spike', 'jitter', 'freeze'];

const heatRate = t => RULES.heatBase + RULES.heatRamp * Math.floor(t / RULES.stageSecs);

function shuffle(a, rng = Math.random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function buildDeck(snippets, lang, lvl, rng) {
  return shuffle(snippets.filter(s => s.lvl <= lvl && (lang === 'any' || s.lang === lang)), rng);
}

function newSide(deck) {
  const s = { heat: RULES.heatStart, charge: 0, combo: 0, bestCombo: 0, pos: 0, frozen: 0, jitter: 0, keys: 0, misses: 0, done: [], flags: [], deck, snip: null };
  nextSnippet(s);
  return s;
}
function nextSnippet(s) { s.snip = s.deck[s.done.length % s.deck.length]; s.pos = 0; skipIndent(s); }
// indentation is typed for you: only the code itself counts
function skipIndent(s) { if (s.snip.typeIndent) return; const c = s.snip.code; if (s.pos === 0 || c[s.pos - 1] === '\n') while (c[s.pos] === ' ') s.pos++; }

function step(s, dt, t) {
  s.frozen = Math.max(0, s.frozen - dt);
  s.jitter = Math.max(0, s.jitter - dt);
  s.heat = Math.min(100, s.heat + heatRate(t) * dt);
}

// Returns 'frozen' | 'miss' | 'ok' | the attack name when a snippet is finished.
function press(s, ch, foe) {
  if (s.frozen > 0) return 'frozen';
  if (ch !== s.snip.code[s.pos]) { s.combo = 0; s.misses++; return 'miss'; }
  s.keys++; s.pos++;
  s.combo++; s.bestCombo = Math.max(s.bestCombo, s.combo);
  s.heat = Math.max(0, s.heat - RULES.coolKey * (1 + Math.min(s.combo, RULES.comboMax) / RULES.comboMax));
  skipIndent(s);
  if (s.pos < s.snip.code.length) return 'ok';
  const attack = ATTACKS[s.done.length % ATTACKS.length];
  s.heat = Math.max(0, s.heat - RULES.coolSnippet);
  s.charge = Math.min(100, s.charge + RULES.chargeSnippet);
  s.done.push(s.snip);
  // the snippet's simulated output hid a flag: capturing it cools you a little more (CTF loot)
  if (s.snip.flag && !s.flags.includes(s.snip.flag)) { s.flags.push(s.snip.flag); s.heat = Math.max(0, s.heat - RULES.coolFlag); }
  hit(foe, attack);
  nextSnippet(s);
  return attack;
}
// Tab types the rest of the line's indentation; it counts as one key, so it cools like one.
function pressTab(s, foe) {
  const c = s.snip.code;
  if (s.frozen > 0 || c[s.pos] !== ' ' || !/(^|\n) *$/.test(c.slice(0, s.pos))) return null;
  while (c[s.pos + 1] === ' ') s.pos++;
  return press(s, ' ', foe);
}
function hit(foe, attack) {
  if (attack === 'spike') foe.heat = Math.min(100, foe.heat + RULES.spike);
  else if (attack === 'jitter') foe.jitter = RULES.jitterSecs;
  else foe.frozen = Math.max(foe.frozen, RULES.freezeSecs);
}
function rootkit(s, foe) {
  if (s.charge < 100) return false;
  s.charge = 0;
  foe.heat = Math.min(100, foe.heat + RULES.rootHeat);
  foe.frozen = Math.max(foe.frozen, RULES.rootFreeze);
  return true;
}

// CPU rival: types at r.cps with r.err mistakes, sometimes hesitates at line breaks.
const newBot = (r, rng = Math.random) => ({ r, rng, acc: 0, wait: 0 });
function botStep(bot, s, foe, dt) {
  const events = [];
  if (s.frozen > 0) return events;
  if (bot.wait > 0) { bot.wait -= dt; return events; }
  if (s.charge >= 100 && bot.rng() < dt) { rootkit(s, foe); events.push('rootkit'); }
  bot.acc += dt * bot.r.cps * (s.jitter > 0 ? 0.6 : 1);
  while (bot.acc >= 1) {
    bot.acc -= 1;
    const want = s.snip.code[s.pos];
    if (bot.rng() < bot.r.err) { press(s, '\0', foe); bot.wait = 0.35; bot.acc = 0; events.push('miss'); break; }
    events.push(press(s, want, foe));
    if (want === '\n' && bot.rng() < bot.r.pause) { bot.wait = 0.4 + bot.rng(); bot.acc = 0; break; }
  }
  return events;
}

// Ordered scenarios: a battle plays a coherent attack chain (recon -> access -> root)
// instead of a random draw, and each step carries a simulated output you see on finishing it.
function pickScenario(scenarios, lang, lvl, rng = Math.random) {
  const pool = scenarios.filter(s => s.lvl <= lvl && (lang === 'any' || s.lang === lang));
  return pool.length ? pool[Math.floor(rng() * pool.length)] : null;
}
function scenarioDeck(scn) {
  return scn.steps.map(st => ({ lang: scn.lang, lvl: scn.lvl, code: st.code, why: st.why, out: st.out, flag: st.flag, typeIndent: true }));
}

// A battle chains SEVERAL different scenarios back to back (shuffled), so you flow through
// distinct attack chains instead of looping the same one. Each step is tagged with its chain.
function scenarioChain(scenarios, lang, lvl, rng = Math.random) {
  const pool = scenarios.filter(s => s.lvl <= lvl && (lang === 'any' || s.lang === lang));
  const order = shuffle(pool, rng);
  const deck = [];
  for (const scn of order) scn.steps.forEach((st, i) =>
    deck.push({ lang: scn.lang, lvl: scn.lvl, code: st.code, why: st.why, out: st.out, flag: st.flag, typeIndent: true, scn: scn.name, i, n: scn.steps.length }));
  return deck;
}
