const test = require('node:test'), assert = require('node:assert');
const B = require('./load')(['js/snippets.js', 'js/characters.js', 'js/battle.js'],
  ['SNIPPETS', 'RIVALS', 'RULES', 'newSide', 'press', 'pressTab', 'step', 'rootkit', 'newBot', 'botStep', 'buildDeck', 'heatRate', 'SCENARIOS', 'pickScenario', 'scenarioDeck', 'scenarioChain']);

const snip = code => ({ code, why: '' });
const side = (...codes) => B.newSide(codes.map(snip));

test('correct key advances and cools, wrong key breaks the combo', () => {
  const me = side('ls'), foe = side('x');
  const h = me.heat;
  assert.equal(B.press(me, 'l', foe), 'ok');
  assert.equal(me.pos, 1); assert.ok(me.heat < h); assert.equal(me.combo, 1);
  assert.equal(B.press(me, 'x', foe), 'miss');
  assert.equal(me.pos, 1); assert.equal(me.combo, 0);
});

test('finishing a snippet cools, charges and attacks the rival', () => {
  const me = side('ab', 'cd'), foe = side('x');
  B.press(me, 'a', foe);
  assert.equal(B.press(me, 'b', foe), 'spike');
  assert.equal(foe.heat, B.RULES.heatStart + B.RULES.spike);
  assert.equal(me.charge, B.RULES.chargeSnippet);
  assert.equal(me.snip.code, 'cd');
});

test('indentation is skipped automatically', () => {
  const me = side('if x:\n    y'), foe = side('x');
  for (const ch of 'if x:\n') B.press(me, ch, foe);
  assert.equal(me.snip.code[me.pos], 'y');
});

test('Tab fills in the whole indentation as one key, and only there', () => {
  const me = B.newSide([{ code: 'a b:\n    c', typeIndent: true }]), foe = side('x');
  B.press(me, 'a', foe);
  B.pressTab(me, foe);
  assert.equal(me.pos, 1, 'a space inside a line is not indentation');
  for (const ch of ' b:\n') B.press(me, ch, foe);
  me.frozen = 1; B.pressTab(me, foe);
  assert.equal(me.snip.code[me.pos], ' ', 'a locked side cannot indent');
  me.frozen = 0; B.press(me, ' ', foe);
  const keys = me.keys; B.pressTab(me, foe);
  assert.equal(me.snip.code[me.pos], 'c');
  assert.equal(me.keys, keys + 1);
  assert.equal(me.misses, 0);
});

test('frozen sides cannot type; rootkit needs a full charge', () => {
  const me = side('ab'), foe = side('x');
  assert.equal(B.rootkit(me, foe), false);
  me.charge = 100;
  assert.equal(B.rootkit(me, foe), true);
  assert.ok(foe.frozen > 0);
  assert.equal(B.press(foe, 'x', me), 'frozen');
  B.step(foe, 5, 0);
  assert.equal(B.press(foe, 'x', me), 'spike');
});

test('heat rises faster each stage', () => {
  assert.ok(B.heatRate(B.RULES.stageSecs) > B.heatRate(0));
});

test('every snippet has code, a level, a language and an explanation, with no trailing spaces', () => {
  for (const s of B.SNIPPETS) {
    assert.ok(s.code && s.why && s.lvl >= 1 && s.lvl <= 5 && ['Bash', 'PowerShell', 'Python'].includes(s.lang), s.code);
    assert.ok(!/ \n| $/.test(s.code), 'trailing space: ' + s.code);
  }
  for (const lang of ['Bash', 'PowerShell', 'Python']) assert.ok(B.buildDeck(B.SNIPPETS, lang, 1, Math.random).length >= 3, lang);
});

test('finishing a flagged snippet captures its flag and cools you extra', () => {
  const flagged = B.SNIPPETS.find(s => s.flag);
  const s = B.newSide([flagged]), foe = B.newSide([flagged]);
  s.heat = 60;
  for (const ch of flagged.code) B.press(s, ch, foe);   // indentation is auto-skipped; type the rest
  assert.deepEqual(s.flags, [flagged.flag], 'flag captured');
  assert.ok(s.heat < 60 - B.RULES.coolSnippet, 'flag gives cooling beyond the snippet');
  assert.ok(/^FLAG\{[a-z0-9_]+\}$/.test(flagged.flag), 'flag format');
});

test('scenarios are well-formed ordered chains the deck builder can use', () => {
  for (const scn of B.SCENARIOS) {
    assert.ok(scn.name && scn.lvl >= 1 && scn.lvl <= 5 && ['Bash', 'PowerShell', 'Python'].includes(scn.lang), scn.name);
    assert.ok(scn.steps.length >= 3, 'too short: ' + scn.name);
    for (const st of scn.steps) {
      assert.ok(st.code && st.why && st.out, 'step missing fields in ' + scn.name);
      assert.ok(!/ \n| $/.test(st.code), 'trailing space: ' + st.code);
      if (st.flag) assert.ok(/^FLAG\{[a-z0-9_]+\}$/.test(st.flag), 'flag format: ' + st.flag);
    }
    assert.ok(scn.steps.some(st => st.flag), 'a scenario should have at least one flag: ' + scn.name);
  }
  // every level-1 scenario must be pickable for "any", and its deck typeable with flags
  const s1 = B.pickScenario(B.SCENARIOS, 'any', 1, () => 0);
  assert.ok(s1 && s1.lvl <= 1, 'a level-1 scenario must exist for any-language battles');
  const deck = B.scenarioDeck(s1);
  assert.ok(deck.length === s1.steps.length && deck[0].code && deck.some(d => d.flag));
  assert.equal(B.pickScenario(B.SCENARIOS, 'Bash', 0), null, 'no scenario below level 1');
  // a battle chains several distinct scenarios so you do not loop one chain
  const chain = B.scenarioChain(B.SCENARIOS, 'any', 5, Math.random);
  const names = new Set(chain.map(s => s.scn));
  assert.ok(names.size >= 3, 'a chained deck should span several different scenarios');
  assert.ok(chain.every(s => s.typeIndent && s.scn && s.n >= 1), 'every chained step carries its chain name and typeIndent');
});

// ---- balance: simulate whole rounds with a seeded random generator ----
function rng(seed) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; }
function match(player, rival, seed) {
  const r = rng(seed), deck = () => B.buildDeck(B.SNIPPETS, 'any', rival.lvl, r);
  const me = B.newSide(deck()), cpu = B.newSide(deck());
  const pb = B.newBot(player, r), cb = B.newBot(rival, r);
  for (let t = 0, dt = 0.05; t < 600; t += dt) {
    B.step(me, dt, t); B.step(cpu, dt, t);
    B.botStep(pb, me, cpu, dt); B.botStep(cb, cpu, me, dt);
    if (me.heat >= 100) return { won: false, t };
    if (cpu.heat >= 100) return { won: true, t };
  }
  return { won: false, t: 600 };
}
function winRate(player, rival, n = 200) {
  const rs = Array.from({ length: n }, (_, i) => match(player, rival, i + 1));
  const ts = rs.map(r => r.t).sort((a, b) => a - b);
  return { rate: rs.filter(r => r.won).length / n, median: ts[n >> 1] };
}
const learner = { cps: 3.0, err: .06, pause: .3 };   // ~36 words per minute on code
const fast = { cps: 5.5, err: .02, pause: .05 };     // ~65 wpm, rarely wrong
const [glitch, , , nul, vanta, overseer] = B.RIVALS;

test('balance: a learner usually beats GLITCH and rarely beats NULL', () => {
  const g = winRate(learner, glitch), n = winRate(learner, nul);
  console.log('learner vs GLITCH', g, '| learner vs NULL', n);
  assert.ok(g.rate > 0.6, 'GLITCH too hard');
  assert.ok(n.rate < 0.2, 'NULL too easy');
});
test('balance: a fast typist has a real fight with NULL; rounds last 1-4 minutes', () => {
  const f = winRate(fast, nul);
  console.log('fast vs NULL', f);
  assert.ok(f.rate > 0.3 && f.rate < 0.95, 'NULL win rate off');
  assert.ok(f.median > 60 && f.median < 240, 'round length off');
});
test('balance: OVERSEER is the hardest rival', () => {
  const o = winRate(fast, overseer), v = winRate(fast, vanta);
  console.log('fast vs OVERSEER', o);
  assert.ok(o.rate <= v.rate + 0.05, 'OVERSEER should be at least as hard as VANTA');
  assert.ok(o.rate > 0.05, 'OVERSEER unbeatable');
});
test('balance: VANTA is harder than NULL but a fast typist can still win', () => {
  const v = winRate(fast, vanta), n = winRate(fast, nul);
  console.log('fast vs VANTA', v);
  assert.ok(v.rate < n.rate, 'VANTA should be harder than NULL');
  assert.ok(v.rate > 0.1, 'VANTA unbeatable');
  assert.ok(v.median > 60 && v.median < 240, 'round length off');
});
