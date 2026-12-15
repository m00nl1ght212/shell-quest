const test = require('node:test'), assert = require('node:assert');
const { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const { M, LESSON, LAB_PY } = require('./load')(['js/missions.js', 'js/lab.js'], ['M', 'LESSON', 'LAB_PY']);

test('every mission has a level, a lesson, a hint and an explanation', () => {
  for (const m of M) assert.ok(m.lvl >= 1 && m.lvl <= 5 && LESSON[m.id] && m.hint && m.learn, m.id);
  for (const m of M) assert.ok(!/\bTARGET\b/.test(LESSON[m.id].join(' ')), m.id + ': use a realistic host, not TARGET');
  const hosts = M.filter(m => m.track === 'payloads' && /Target: /.test(m.task)).map(m => [m, m.task.match(/Target: http:\/\/(\S+)/)[1]]);
  for (const [m, h] of hosts) assert.ok(m.ans.includes(h) && m.hint.includes(h), m.id + ': the answer and hint must use the host in the task');
  assert.equal(new Set(hosts.map(x => x[1])).size, hosts.length, 'each payload mission has its own host');
  // a copied command must never reach a real site: fictional companies live under .local, the attacker under .example
  for (const f of ['missions', 'snippets', 'breach']) {
    const real = fs.readFileSync(path.join(__dirname, `../js/${f}.js`), 'utf8').match(/\b(vulncorp|megacorp|globex|initech|acme-corp|contoso|evil|attacker)\\?\.(com|net|org|io)\b/g);
    assert.equal(real, null, f);
  }
  assert.equal(new Set(M.map(m => m.id)).size, M.length, 'duplicate ids');
});

test('every reference answer passes its own pattern check', () => {
  for (const m of M) assert.ok(m.test(m.ans), m.id);
});

test('common alternative answers are accepted, wrong ones rejected', () => {
  const t = (id, s) => M.find(m => m.id === id).test(s);
  assert.ok(t('b1', 'ls -al'));
  assert.ok(t('b4', "grep 'Failed password' /var/log/auth.log | wc -l"));
  assert.ok(t('b10', "cut -d' ' -f1 access.log | sort | uniq -c | sort -rn | head -3"));
  assert.ok(t('p2', 'get-service | where status -eq running'));
  assert.ok(!t('b1', 'ls -l'));
  assert.ok(!t('p1', 'Get-Service'));
  // level 5
  assert.ok(t('b13', 'sed -E "s|password=.*|password=REDACTED|g" app.conf'));
  assert.ok(t('b14', 'while IFS= read -r host; do ping -c1 ${host}; done < hosts.txt'));
  assert.ok(t('b15', 'function fails {\n  grep -c "Failed password for $1" /var/log/auth.log\n}\nfails root'));
  assert.ok(t('b16', "find /var/www -type f -name '*.php' -exec grep -l 'eval(' {} +"));
  assert.ok(t('b17', `awk '$9=="404" {print $7}' access.log | sort | uniq`));
  assert.ok(t('p13', String.raw`try { gc C:\evidence\notes.txt -ea Stop } catch { 'Missing evidence' }`));
  assert.ok(t('p15', "[pscustomobject]@{\n  Host = 'web01'\n  Port = 443\n  Risk = 'High'\n}"));
  assert.ok(!t('b13', "sed 's/password/REDACTED/' app.conf"));
  assert.ok(!t('b14', 'for ip in $(cat hosts.txt); do ping -c 1 $ip; done'));
  assert.ok(!t('p16', 'Invoke-Command -ComputerName WS01 -ScriptBlock { Get-Process svchost }'));
});

// Python missions are judged on real output: run each reference answer in CPython against the same simulated lab.
const hasPython = (() => { try { execFileSync('python3', ['--version']); return true; } catch { return false; } })();
test('Python reference answers produce the output their mission expects', { skip: !hasPython && 'Python3 not installed' }, () => {
  const run = src => JSON.parse(execFileSync('python3', ['-I', '-c', LAB_PY + '\nimport json,sys\nprint(json.dumps(_run(sys.stdin.read())), file=sys.__stdout__)'],
    { input: src, cwd: fs.mkdtempSync(path.join(os.tmpdir(), 'sq-')) }));
  for (const m of M.filter(m => m.lang === 'Python')) {
    const [out, err] = run(m.ans);
    assert.equal(err, '', m.id);
    assert.ok(m.check(out), m.id + ' output: ' + out);
  }
  const [out] = run('for p in range(1, 1025):\n    print(p)');
  assert.ok(!M.find(m => m.id === 'y5').check(out), 'printing every port must not pass the scanner mission');
});
