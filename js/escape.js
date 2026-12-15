// Escape-room mode (solo): a timed room is a set of scripting objectives, each hiding a flag.
// Capture every flag before the lockdown timer hits zero and the door opens. Reuses the Pyodide
// lab (loadPy, LAB_PY) and the existing missions by id, so rooms add no new puzzle content.
const ROOMS = [
  { id:'rack', name:'SERVER RACK 3F', secs:300,
    intro:"The rack bay sealed behind you when the alarm tripped. NOVA is on comms: \"The door logic reads three flags from your scripts. Recon the box, triage the logs, prove the weak passwords — fast.\"",
    ids:['op1', 'op2', 'op3'] },
  { id:'breach', name:'INCIDENT ROOM', secs:360,
    intro:"A live breach. NOVA: \"Containment needs three artefacts: an open-port list, the malware's hash, and the IP to block. Scan, fingerprint, decide. The attacker is still inside, so move.\"",
    ids:['y5', 'y16', 'y18'] },
  { id:'vault', name:'CRYPTO VAULT', secs:420,
    intro:"The vault core — the Operator's domain. NOVA: \"Three locks, and each one feeds the next. Crack open the stolen token to see what it grants, replay it against the admin API, then escalate to root. Decode, authenticate, own it.\"",
    ids:['oper_jwt', 'oper_api', 'oper_privesc'] },
  { id:'soc', name:'SOC WAR ROOM', secs:360,
    intro:"The blue team's floor, mid-incident. NOVA: \"Three answers open the door: who the attacker is and where from, who hammered the web server hardest, and which alerts actually matter. Parse the auth log, rank the access log, triage the alert feed — fast.\"",
    ids:['y15', 'y7', 'y13'] },
  { id:'recon', name:'RECON RUN', secs:360,
    intro:"A black-box target and a shrinking window. NOVA: \"Map it, fingerprint it, decode it. Knock on the ports to find what's open, grab the web banner for its version, then unpack the binary record it leaks. Three facts, three flags.\"",
    ids:['y4', 'y8', 'oper_struct'] },
  { id:'lock', name:'CRYPTO LOCKDOWN', secs:420,
    intro:"The deepest vault, all crypto. NOVA: \"Every lock is a different primitive. Crack the weak password hash, decode the stashed credentials, then prove the signed request is authentic. Hashing, encoding, keyed MACs — one each.\"",
    ids:['y2', 'y3', 'oper_hmac'] },
  { id:'nightshift', name:'NIGHT SHIFT', secs:360,
    intro:"The SOC after hours, one analyst — you. NOVA: \"Three questions before the door unlocks: pull the failed logins out of the auth log, name the noisiest client in the access log, then fold the scan into a clean host model. Parse, rank, structure.\"",
    ids:['y6', 'y12', 'y17'] },
  { id:'heist', name:'DATA HEIST', secs:400,
    intro:"A smash-and-grab on a staging box. NOVA: \"Move fast: knock the ports to see what's live, dedupe the mess into a clean target list, then fingerprint the sample you pulled. Recon, tidy, identify — three flags and you're gone.\"",
    ids:['y4', 'y10', 'y16'] },
];
const roomUnlocked = () => true; // all rooms available from the start

let E = null; // the running room, or null
let epy = false; // escape-mode busy flag for the Pyodide call

function showEscape() {
  stopEscape(); stopBattle(); view('escape');
  loadPy(); // start the ~10 MB Python download now, so the room is ready when you enter it
  $('esc-room').hidden = true; $('esc-select').hidden = false; $('esc-ov').hidden = true;
  $('esc-rooms').replaceChildren(...ROOMS.map((room, i) => {
    const card = document.createElement('article'), open = roomUnlocked(i);
    card.className = 'card room' + (open ? '' : ' locked');
    const done = !!(S.escaped && S.escaped[room.id]);
    card.innerHTML = `<h3></h3><p class="lvl"></p><p class="rbrief"></p><p class="keys"></p>`;
    const [h, meta, brief, foot] = card.querySelectorAll('h3, p');
    h.textContent = room.name;
    meta.textContent = `${room.ids.length} flags · ${Math.floor(room.secs / 60)} min lockdown`;
    brief.textContent = open ? room.intro : `Locked: escape ${ROOMS[i - 1].name} first.`;
    foot.textContent = done ? '✔ escaped' : (open ? 'sealed' : '');
    const b = btn(open ? (done ? 'Re-enter' : 'Enter room') : 'Locked', () => startRoom(room), 'pri');
    b.disabled = !open; card.append(b);
    return card;
  }));
}

function startRoom(room) {
  stopEscape(); view('escape');
  // 'boot' until Python is ready: the lockdown clock does NOT run while the lab loads, so the
  // first-time ~10 MB download never eats your time.
  E = { room, idx: 0, flags: [], left: room.secs, state: 'boot', last: performance.now() };
  $('esc-ava').innerHTML = NOVA_IMG;
  $('esc-select').hidden = true; $('esc-room').hidden = false; $('esc-ov').hidden = true;
  $('v-escape').scrollIntoView();
  $('esc-room-name').innerHTML = svgIcon('flag', 'ic-sm') + ' ESCAPE · ' + room.name;
  openObjective(0);
  $('esc-time-i').style.width = '100%'; $('esc-time-t').textContent = fmtTime(E.left);
  $('esc-run').disabled = true;
  $('esc-pystat').textContent = '⚙ Booting the simulated lab (loading Python, ~10 MB the first time)… the clock starts when it is ready.';
  loadPy().then(p => {
    if (!E || E.state !== 'boot') return;
    if (!p) { $('esc-pystat').textContent = '⚠ Python could not load. Escape rooms need the in-browser Python — check your connection and re-enter the room.'; return; }
    $('esc-pystat').textContent = '✔ Lab online. Lockdown clock running — press Ctrl+Enter to run your script.';
    E.state = 'run'; E.last = performance.now(); E.timer = requestAnimationFrame(tick);
    $('esc-run').disabled = false; focusInput($('esc-cmd'));
  });
}
function stopEscape() { if (E) { cancelAnimationFrame(E.timer); E = null; } }

function obj(i) { return M.find(m => m.id === E.room.ids[i]); }

function openObjective(i) {
  E.idx = i; E.fails = 0;
  const m = obj(i);
  $('esc-title').textContent = m.title.replace(/^Project: /, '');
  $('esc-brief').textContent = m.story;
  $('esc-task').textContent = 'Objective: ' + m.task;
  $('esc-out').textContent = '';
  $('esc-cmd').value = '';
  $('esc-show').hidden = true;
  drawSteps();
  drawLoot();
  focusInput($('esc-cmd'));
}
function drawSteps() {
  $('esc-steps').replaceChildren(...E.room.ids.map((id, i) => {
    const s = document.createElement('span');
    const done = E.flags.includes(M.find(m => m.id === id).flag);
    s.className = 'step' + (done ? ' done' : i === E.idx ? ' now' : '');
    if (done) s.innerHTML = svgIcon('flag', 'ic-sm'); else s.textContent = (i + 1);
    return s;
  }));
}
function drawLoot() {
  const n = E.flags.length, total = E.room.ids.length;
  $('esc-loot').innerHTML = svgIcon('flag', 'ic-sm') + ` ${n}/${total}`;
  $('esc-loot').classList.toggle('all', n === total);
}
function escPrint(t) { const o = $('esc-out'); o.textContent += t + '\n'; o.scrollTop = o.scrollHeight; }

function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
function tick(now) {
  if (!E || E.state !== 'run') return;
  const dt = Math.min(0.25, Math.max(0, (now - E.last) / 1000)); E.last = now;
  E.left -= dt;
  const frac = Math.max(0, E.left / E.room.secs);
  $('esc-time-i').style.width = frac * 100 + '%';
  $('esc-time-i').style.background = `hsl(${frac * 130} 85% 55%)`;
  $('esc-time-t').textContent = fmtTime(E.left);
  $('esc-room').classList.toggle('panic', E.left <= 30);
  if (E.left <= 0) return endRoom(false);
  E.timer = requestAnimationFrame(tick);
}

async function escRun() {
  if (!E || E.state !== 'run' || epy) return;
  const code = $('esc-cmd').value.trim();
  if (!code || E.flags.includes(obj(E.idx).flag)) return; // already solved: the next lock is about to open
  escPrint('>>> ' + code.replace(/\n/g, '\n... '));
  const m = obj(E.idx);
  epy = true; $('esc-run').disabled = true;
  let runPy; try { runPy = await loadPy(); } finally { epy = false; $('esc-run').disabled = false; }
  if (!E || E.state !== 'run') return; // the clock may have run out while Python loaded
  if (!runPy) { escPrint('[!] Python is not available, so this room cannot be judged.'); return; }
  const r = runPy(code), [out, err] = r.toJs(); r.destroy();
  if (out) escPrint(out.replace(/\n$/, ''));
  if (err) { escPrint('[!] ' + err); E.fails++; $('esc-show').hidden = E.fails < 3; return; }
  if (!m.check(out)) {
    escPrint('[-] That ran, but it is not what the door needs yet.');
    E.fails++; $('esc-show').hidden = E.fails < 3;
    return;
  }
  // objective cleared: capture the flag
  E.flags.push(m.flag);
  if (!S.flags[m.flag]) { S.flags[m.flag] = 1; save(); }
  escPrint('\n[🚩] FLAG CAPTURED: ' + m.flag);
  drawSteps(); drawLoot();
  const next = E.room.ids.findIndex((id, i) => i > E.idx && !E.flags.includes(M.find(m => m.id === id).flag));
  if (E.flags.length === E.room.ids.length) return endRoom(true);
  escPrint('\n[+] Objective complete. Next lock…');
  setTimeout(() => { if (E && E.state === 'run') openObjective(next === -1 ? E.idx : next); }, 700);
}

function endRoom(won) {
  E.state = 'over'; cancelAnimationFrame(E.timer);
  if (won) { S.escaped = S.escaped || {}; const first = !S.escaped[E.room.id]; S.escaped[E.room.id] = 1;
    if (first) { S.xp += 60 * E.room.ids.length; } save(); stats(); }
  $('esc-ov').hidden = false; $('esc-ov').className = 'overlay ' + (won ? 'win' : 'lose');
  $('esc-ov-title').textContent = won ? 'DOOR OPEN' : 'LOCKDOWN';
  $('esc-ov-jp').textContent = won ? '脱出成功' : '時間切れ'; // escaped / time up
  const next = ROOMS[ROOMS.indexOf(E.room) + 1];
  $('esc-ov-sub').textContent = won
    ? `You cleared ${E.room.name} with ${fmtTime(E.left)} left · ${E.flags.length} flags` + (next ? ` · next up: ${next.name}` : ' · every room escaped!')
    : `Time ran out in ${E.room.name}. You captured ${E.flags.length}/${E.room.ids.length} flags.`;
  $('esc-ov-recap').replaceChildren(...E.flags.map(f => { const li = document.createElement('li'); const c = document.createElement('code'); c.textContent = f; li.append(c); return li; }));
  const btns = [btn(won ? 'Rooms' : 'Try again', won ? showEscape : () => startRoom(E.room), 'pri'), btn('Leave', showEscape)];
  $('esc-ov-btns').replaceChildren(...btns);
  $('esc-ov-btns').firstChild.focus();
}

function initEscape() {
  $('esc-run').onclick = escRun;
  $('esc-hint').onclick = () => { escPrint('[hint] ' + obj(E.idx).hint); };
  $('esc-show').onclick = () => { $('esc-cmd').value = obj(E.idx).ans; $('esc-cmd').focus(); };
  $('esc-quit').onclick = showEscape;
  $('esc-cmd').addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); escRun(); }
  });
  pyIndent($('esc-cmd'));
}
