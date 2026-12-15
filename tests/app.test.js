const test = require('node:test'), assert = require('node:assert');
// The browser loads these as classic scripts sharing one global scope: a name declared twice breaks the whole app.
test('all app scripts load together without name clashes', () => {
  const files = ['missions', 'lab', 'snippets', 'characters', 'battle', 'core', 'learn', 'arena', 'escape'].map(f => `js/${f}.js`);
  const g = require('./load')(files, ['SEQ', 'RIVALS', 'ROOMS', 'showSelect', 'startBattle', 'initLearn', 'showEscape']);
  assert.equal(typeof g.startBattle, 'function');
  assert.equal(typeof g.showEscape, 'function');
  assert.ok(g.ROOMS.length >= 2);
  assert.equal(g.SEQ.length, 54);
});
