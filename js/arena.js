// Battle mode UI: rival select, the split-screen arena and the result screen. Rules live in battle.js.
let bLang = 'any', A = null; // A = the running battle

const unlocked = i => i === 0 || (S.wins[RIVALS[i - 1].id] || 0) > 0;

function showSelect() {
  stopBattle(); view('select');
  $('b-lang').replaceChildren(...['any', ...LANGS].map(l => {
    const b = btn(l === 'any' ? 'All languages' : l, () => { bLang = l; showSelect(); }, l === bLang ? 'on' : '');
    b.setAttribute('aria-pressed', l === bLang);
    return b;
  }));
  $('rivals').replaceChildren(...RIVALS.map((r, i) => {
    const card = document.createElement('article'), open = unlocked(i);
    card.className = 'card' + (open ? '' : ' locked'); card.style.setProperty('--c', r.color);
    card.innerHTML = `<div class="ava big">${r.img}</div><h3></h3><p class="lvl"></p><p></p><p class="keys"></p>`;
    const [h, lv, bio, w] = card.querySelectorAll('h3, p');
    h.textContent = r.name; lv.textContent = `LVL ${r.lvl} · ${LEVELS[r.lvl]}`;
    bio.textContent = open ? r.bio : `Locked: beat ${RIVALS[i - 1].name} first.`;
    w.textContent = `Wins against ${r.name}: ${+S.wins[r.id] || 0}`;
    const b = btn(open ? 'Fight ' + r.name : 'Locked', () => startBattle(r), 'pri');
    b.disabled = !open;
    card.append(b);
    if (open) b.before(dossier(r.dossier));
    return card;
  }));
}

function startBattle(r) {
  stopBattle();
  const mk = () => { const c = scenarioChain(SCENARIOS, bLang, r.lvl); return c.length ? c : buildDeck(SNIPPETS, bLang, r.lvl); };
  A = { r, t: 0, count: 3, state: 'count', last: performance.now(), drawn: {},
        me: newSide(mk()), cpu: newSide(mk()), bot: newBot(r) };
  $('scn-title').textContent = A.me.snip.scn ? `⛓ ${A.me.snip.scn}` : '';
  $('me-out').textContent = '';
  view('battle'); document.documentElement.dataset.lvl = r.lvl;
  $('me-ava').innerHTML = YOU_IMG; $('cpu-ava').innerHTML = r.img;
  $('cpu').style.setProperty('--c', r.color);
  $('cpu-name').textContent = r.name;
  $('me-why').textContent = 'Type the yellow character. Enter at line ends' + (isTouch() ? '.' : ', Tab for indentation.');
  $('cpu-why').textContent = `${r.name}: ${r.start}`;
  $('ov').hidden = false; $('ov').className = 'overlay';
  $('cut-me').innerHTML = YOU_IMG; $('cut-cpu').innerHTML = r.img; $('cut-cpu').style.setProperty('--c', r.color);
  $('ov-cut').hidden = false; $('ov-jp').textContent = 'バトル開始'; // "battle start"
  $('ov-sub').textContent = `vs ${r.name} · ${bLang === 'any' ? 'All languages' : bLang}`;
  $('ov-recap').replaceChildren(); $('ov-btns').replaceChildren();
  $('v-battle').scrollIntoView(); // the rival list may have been scrolled far down
  $('ki').value = ''; $('ki').focus({ preventScroll: true });
  requestAnimationFrame(frame);
}
function stopBattle() { A = null; }

function frame(now) {
  if (!A || A.state === 'over') return;
  const real = Math.max(0, (now - A.last) / 1000), dt = Math.min(0.1, real); A.last = now; // clamp: a hidden tab does not burn heat, time never runs backwards
  if (A.state === 'count') {
    A.count -= real; // not clamped: 3 seconds stay 3 seconds on a slow browser
    $('ov-title').textContent = A.count > 0 ? Math.ceil(A.count) : 'GO';
    if (A.count <= 0) { A.state = 'run'; $('ov').hidden = true; $('ki').focus({ preventScroll: true }); }
  } else {
    A.t += dt;
    step(A.me, dt, A.t); step(A.cpu, dt, A.t);
    for (const e of botStep(A.bot, A.cpu, A.me, dt)) fx('cpu', e);
    if (A.me.heat >= 100) return end(false);
    if (A.cpu.heat >= 100) return end(true);
  }
  draw();
  requestAnimationFrame(frame);
}

const FX = { spike:['HEAT SPIKE', 'ヒート'], jitter:['GLITCH', 'グリッチ'], freeze:['INPUT LOCK', 'ロック'], rootkit:['ROOTKIT!', 'ルートキット'] };
// show an attack on the side it lands on; your finished snippets also explain themselves
function fx(from, e) {
  if (!FX[e]) return;
  const b = document.createElement('b'), jp = document.createElement('small');
  b.textContent = FX[e][0]; jp.textContent = FX[e][1]; b.append(jp);
  $((from === 'me' ? 'cpu' : 'me') + '-fx').replaceChildren(b);
  setTimeout(() => b.remove(), 1000);
  if (from === 'me' && e !== 'rootkit') {
    const last = A.me.done.at(-1);
    $('me-why').textContent = '✔ ' + last.why + (last.flag ? '  🚩 ' + last.flag : '');
    if (last.out) { // show the script's output, so a battle reads like a real session
      const o = $('me-out'), head = last.code.split('\n')[0] + (last.code.includes('\n') ? ' …' : '');
      o.textContent += '$ ' + head + '\n' + last.out + '\n\n';
      o.scrollTop = o.scrollHeight;
    }
  }
}

function drawSide(id, s) {
  const heat = Math.round(s.heat);
  $(id + '-heat').style.width = s.heat + '%';
  $(id + '-heat').style.background = `hsl(${150 - s.heat * 1.5} 90% 55%)`;
  $(id + '-heat-t').textContent = `HEAT ${heat}%`;
  $(id + '-charge').style.width = s.charge + '%';
  $(id + '-chg').classList.toggle('full', s.charge >= 100);
  $(id + '-combo').textContent = s.combo > 4 ? `combo ×${s.combo}` : '';
  $(id).classList.toggle('jit', s.jitter > 0);
  $(id).classList.toggle('frz', s.frozen > 0);
  $(id).classList.toggle('hot', s.heat > 80);
  const total = s.deck.filter(x => x.flag).length;
  $(id + '-loot').innerHTML = total ? svgIcon('flag', 'ic-sm') + ` FLAGS ${s.flags.length}/${total}` + (s.flags.length === total ? ' · ALL CAPTURED' : '') : '';
  $(id + '-loot').classList.toggle('all', total > 0 && s.flags.length === total);
  const key = s.done.length + ':' + s.pos;
  if (A.drawn[id] === key) return;
  A.drawn[id] = key;
  const c = s.snip.code, ch = c[s.pos];
  const span = (cls, t) => { const e = document.createElement('span'); e.className = cls; e.textContent = t; return e; };
  $(id + '-code').replaceChildren(span('ok', c.slice(0, s.pos)), span('car', ch === '\n' ? '⏎\n' : ch), span('rest', c.slice(s.pos + 1)));
}
function draw() {
  drawSide('me', A.me); drawSide('cpu', A.cpu);
  const t = Math.floor(A.t);
  $('clock').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  $('stage').textContent = `Stage ${1 + Math.floor(A.t / RULES.stageSecs)}`;
  const sn = A.me.snip; if (sn.scn) $('scn-title').textContent = `⛓ ${sn.scn} · step ${sn.i + 1}/${sn.n}`;
  $('root').disabled = A.me.charge < 100 || A.state !== 'run';
}

function type(ch) {
  if (!A || A.state !== 'run') return;
  ch = { '‘':"'", '’':"'", '“':'"', '”':'"' }[ch] || ch; // phone keyboards send smart quotes
  fx('me', press(A.me, ch, A.cpu));
  if (ch === '\n' && isTouch()) pressTab(A.me, A.cpu); // phone keyboards have no Tab
}
function fireRootkit() { if (A && A.state === 'run' && rootkit(A.me, A.cpu)) fx('me', 'rootkit'); }

function end(won) {
  A.state = 'over'; draw();
  const r = A.r, me = A.me, acc = me.keys ? Math.round(100 * me.keys / (me.keys + me.misses)) : 0;
  $('ov').hidden = false; $('ov').className = 'overlay ' + (won ? 'win' : 'lose');
  $('ov-title').textContent = won ? 'ACCESS GRANTED' : 'THERMAL SHUTDOWN';
  $('ov-cut').hidden = true; $('ov-jp').textContent = won ? '勝利' : '敗北'; // victory / defeat
  const totalFlags = me.deck.filter(x => x.flag).length;
  let sub = `${r.name}: ${won ? r.lose : r.win} · ${$('clock').textContent} · ${me.done.length} snippets · ${me.flags.length}/${totalFlags} 🚩 · ${acc}% accuracy · best combo ${me.bestCombo}`;
  if (won) {
    const first = !S.wins[r.id], xp = 50 * r.lvl, next = RIVALS[RIVALS.indexOf(r) + 1];
    S.xp += xp; S.wins[r.id] = (S.wins[r.id] || 0) + 1; save(); stats();
    sub += ` · +${xp} XP` + (first && next ? ` · ${next.name} unlocked!` : '');
  }
  $('ov-sub').textContent = sub;
  // recap: what you typed and what it does
  const seen = new Set();
  $('ov-recap').replaceChildren(...me.done.filter(s => !seen.has(s) && seen.add(s)).map(s => {
    const li = document.createElement('li'), code = document.createElement('code');
    code.textContent = s.code.split('\n')[0] + (s.code.includes('\n') ? ' …' : '');
    li.append(code, ' — ' + s.why);
    return li;
  }));
  $('ov-btns').replaceChildren(btn('Rematch', () => startBattle(r), 'pri'), btn('Choose rival', showSelect), btn('Learn mode', () => { stopBattle(); showLearn(); }));
  $('ov-btns').firstChild.focus();
}

function initArena() {
  const ki = $('ki');
  ki.addEventListener('input', () => { for (const ch of ki.value) type(ch); ki.value = ''; });
  ki.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); (e.ctrlKey || e.metaKey) ? fireRootkit() : type('\n'); }
    else if (e.key === 'Tab') { e.preventDefault(); if (A && A.state === 'run') pressTab(A.me, A.cpu); } // also keeps focus in the arena
  });
  $('v-battle').addEventListener('pointerup', e => { if (!e.target.closest('button')) ki.focus({ preventScroll: true }); });
  $('root').onclick = () => { fireRootkit(); ki.focus({ preventScroll: true }); };
  $('quit').onclick = showSelect;
}
