// Learn mode: missions with a lesson, a terminal and answer checking.
const SEQ = LANGS.flatMap(l => M.filter(m => m.lang === l && !m.track).sort((a, b) => a.lvl - b.lvl)); // learning order (projects excluded)
// Cross-cutting tracks (not grouped by language): each shows its missions flat, with a flag counter.
const TRACKS = {
  tools:    { icon:'tools',    label:'Tools',    head:'TOOLS · pentest arsenal', strip:/^$/ },
  ops:      { icon:'flag',     label:'Ops',      head:'PROJECTS',      strip:/^Project: / },
  operator: { icon:'operator', label:'Operator', head:'OPERATOR · deep technical', strip:/^$/ },
  privesc:  { icon:'privesc',  label:'Escalate', head:'ESCALATE · Linux privesc', strip:/^$/ },
  machine:  { icon:'machine',  label:'Machine',  head:'VULNBOX-01 · recon to root', strip:/^$/ },
  payloads: { icon:'payloads', label:'Payloads', head:'PAYLOADS · web exploitation', strip:/^$/ },
  winesc:   { icon:'winesc',   label:'WinEsc',   head:'WINESC · Windows privesc', strip:/^$/ },
  pivot:    { icon:'pivot',    label:'Pivot',    head:'PIVOT · tunnels & lateral', strip:/^$/ },
  cloud:    { icon:'cloud',    label:'Cloud',    head:'CLOUD · AWS / Azure / GCP / K8s', strip:/^$/ },
  ad:       { icon:'ad',       label:'Active Dir', head:'ACTIVE DIRECTORY · domain attacks', strip:/^$/ },
  svc:      { icon:'svc',      label:'Services',  head:'SERVICES · network service attacks', strip:/^$/ },
};
for (const k in TRACKS) TRACKS[k].missions = M.filter(m => m.track === k);
const PROMPT = { Bash:'hacker@kali:~$', PowerShell:'PS C:\\Users\\analyst>', Python:'>>>' };
const TABS = [...LANGS, ...Object.keys(TRACKS)]; // language tabs, then the cross-cutting tracks
let lang = 'Bash', cur = null, fails = 0, busy = false;

const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.28.0/full/';
let py = null; // Promise of the lab's _run function, or null if Pyodide failed to load
function loadPy() {
  if (py) return py;
  $('pystat').textContent = 'Loading real Python (about 10 MB, first time only)…';
  py = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = PYODIDE + 'pyodide.js'; s.onload = res; s.onerror = rej;
    document.head.append(s);
  })
    .then(() => loadPyodide({ indexURL: PYODIDE }))
    .then(p => {
      p.runPython(LAB_PY);
      $('pystat').textContent = 'Real Python ready: your code runs in your browser against a simulated lab.';
      return p.globals.get('_run');
    })
    .catch(() => { py = null; /* retry next time */ $('pystat').textContent = '⚠ Python could not load (offline?): answers are checked by pattern instead.'; return null; });
  return py;
}

function tabBtn(l) {
  const T = TRACKS[l];
  const first = () => T ? (T.missions.find(m => !S.done[m.id]) || T.missions[0]) : (SEQ.find(m => m.lang === l && !S.done[m.id]) || SEQ.find(m => m.lang === l));
  const b = btn(T ? T.label : l, () => { lang = l; tabs(); openMission(first()); }, l === lang ? 'on' : '');
  if (T) b.innerHTML = svgIcon(T.icon) + `<span>${T.label}</span>`; // keep onclick; swap text for icon + label
  b.setAttribute('aria-pressed', l === lang);
  return b;
}
function catHead(text) { const h = document.createElement('p'); h.className = 'cat-head'; h.textContent = text; return h; }
// Side menu grouped by platform (languages first), instead of one flat Tracks list.
const TAB_GROUPS = [
  ['Basics', LANGS],
  ['Web', ['payloads', 'tools']],
  ['Linux', ['privesc', 'pivot']],
  ['Windows & AD', ['winesc', 'ad']],
  ['Cloud', ['cloud']],
  ['Services', ['svc']],
  ['Practice', ['machine', 'ops', 'operator']],
];
function tabs() {
  const out = [];
  for (const [name, keys] of TAB_GROUPS) { out.push(catHead(name)); for (const k of keys) out.push(tabBtn(k)); }
  $('tabs').replaceChildren(...out);
}
// Within a track, missions are grouped by subtopic. Any mission not listed falls into "More".
const TRACK_SUBGROUPS = {
  tools: [
    ['OSINT & passive recon', ['t29', 't30', 't31', 't32']],
    ['Recon & enumeration', ['t1', 't5', 't7', 't8', 't9', 't11', 't14', 't15', 't22', 't24', 't28']],
    ['Content discovery', ['t2', 't10', 't21', 't26', 't27']],
    ['Exploitation', ['t4', 't6', 't13', 't16', 't25']],
    ['Credentials & cracking', ['t3', 't12', 't17', 't18', 't19', 't20', 't23', 't33', 't34', 't35']],
  ],
  privesc: [
    ['Enumerate', ['privesc1', 'privesc2', 'privesc3', 'privesc4', 'privesc5', 'privesc6', 'privesc_capsh', 'privesc_sudo_env', 'privesc_baronsamedit']],
    ['Automated tools', ['privtool1', 'privtool2', 'privtool3', 'privtool4', 'privtool5']],
    ['Misconfig to root', ['privesc7', 'privesc_gtfo_awk', 'privesc_nfs', 'privesc_passwd', 'privesc_tarwild', 'privesc_pathhijack', 'privesc_systemd', 'privesc_pylib', 'privesc_screen']],
    ['Capabilities & groups', ['privesc_ldpreload', 'privesc_capexploit', 'privesc_capsys', 'privesc_docker', 'privesc_lxd', 'privesc_pkexec']],
  ],
  payloads: [
    ['Injection', ['pl_sqli', 'pl_nosqli', 'pl_cmdinj', 'pl_blindcmd', 'pl_ssti', 'pl_ssti_rce', 'pl_log4shell', 'pl_xxe', 'pl_xpath', 'pl_ldapinj']],
    ['Files & access', ['pl_lfi', 'pl_filter', 'pl_upload', 'pl_idor', 'pl_ssrf']],
    ['Client-side & logic', ['pl_xss', 'pl_jwt', 'pl_graphql', 'pl_proto', 'pl_cors', 'pl_csrf', 'pl_crlf', 'pl_openredirect', 'pl_hostheader', 'pl_massassign', 'pl_oauth', 'pl_cache']],
    ['Deserialization', ['pl_deserial', 'pl_pickle']],
    ['Shells', ['pl_listener', 'pl_revbash']],
  ],
  winesc: [
    ['Enumerate', ['we_priv', 'we_systeminfo', 'we_winpeas', 'we_powerup', 'we_seatbelt']],
    ['Misconfig & creds', ['we_sc', 'we_accesschk', 'we_schtasks', 'we_alwaysinstall', 'we_cmdkey', 'we_runas', 'we_laps']],
    ['To SYSTEM', ['we_printspoofer', 'we_fodhelper', 'we_mimikatz']],
  ],
  pivot: [
    ['SSH tunnels', ['pv_local', 'pv_socks', 'pv_remote', 'pv_proxychains', 'pv_sshuttle']],
    ['Tunneling tools', ['pv_chisel_server', 'pv_chisel_client', 'pv_socat', 'pv_ligolo']],
    ['Windows pivots', ['pv_plink', 'pv_rdp', 'pv_netsh']],
  ],
  cloud: [
    ['AWS', ['cl_aws_whoami', 'cl_s3', 'cl_imds', 'cl_iam', 'cl_assume', 'cl_ec2_userdata', 'cl_aws_lambda', 'cl_aws_ssm']],
    ['Azure', ['cl_az_whoami', 'cl_az_imds', 'cl_az_keyvault', 'cl_az_devicecode']],
    ['GCP', ['cl_gcp_whoami', 'cl_gcp_token', 'cl_gcp_buckets', 'cl_gcp_iam']],
    ['Audit & IaC', ['cl_scout', 'cl_cloudfox', 'cl_terraform']],
    ['Containers & K8s', ['cl_k8s', 'cl_sa_token', 'cl_container_escape']],
  ],
  ad: [
    ['Roasting', ['ad_kerberoast', 'ad_asrep', 'ad_rubeus', 'ad_targetkerb']],
    ['Tickets', ['ad_gettgt', 'ad_ptt', 'ad_golden']],
    ['Credentials & relay', ['ad_pth', 'ad_dcsync', 'ad_ntlmrelay', 'ad_coerce', 'ad_dpapi', 'ad_gmsa', 'ad_passcert']],
    ['ACL & delegation abuse', ['ad_genericall', 'ad_rbcd', 'ad_unconstrained', 'ad_shadowcred', 'ad_gpoabuse']],
    ['Trusts, CVEs & ADCS', ['ad_trusts', 'ad_zerologon', 'ad_nopac', 'ad_certipy', 'ad_esc8']],
  ],
  svc: [
    ['Windows services', ['svc_rpc', 'svc_mssql', 'svc_winrm_check', 'svc_ipmi']],
    ['Databases & cache', ['svc_redis', 'svc_mongodb']],
    ['File & mail', ['svc_ftp', 'svc_rsync', 'svc_smtp']],
    ['Management', ['svc_snmp']],
  ],
  machine: [
    ['Recon', ['mach1', 'mach2']],
    ['Foothold', ['mach3', 'mach4']],
    ['PrivEsc', ['mach5']],
    ['Root', ['mach6']],
  ],
  operator: [
    ['Crypto', ['oper_jwt', 'oper_hmac']],
    ['Protocols & data', ['oper_struct', 'oper_api']],
    ['Escalation', ['oper_privesc']],
  ],
};
function subHead(text) { const h = document.createElement('p'); h.className = 'sub-head'; h.textContent = text; return h; }
// narrow screens show either the mission or the mission menu, never both (see .picking in the CSS)
function picking(on) {
  $('v-learn').classList.toggle('picking', on);
  $('menu').setAttribute('aria-expanded', on);
  menuLabel();
}
function menuLabel() { $('menu').textContent = $('v-learn').classList.contains('picking') ? '✕ Back to the mission' : `☰ Missions · ${TRACKS[lang]?.label || lang}`; }
function list() {
  menuLabel();
  const items = [];
  const T = TRACKS[lang];
  if (T) {
    const got = T.missions.filter(m => S.flags[m.flag]).length;
    const h = document.createElement('h3'); h.innerHTML = `${T.head} · ` + svgIcon('flag', 'ic-sm') + ` ${got}/${T.missions.length} flags`; items.push(h);
    const mk = m => btn((S.done[m.id] ? '✔ ' : '○ ') + m.title.replace(T.strip, ''), () => { openMission(m); showPanel(); }, m === cur ? 'on' : '');
    const sub = TRACK_SUBGROUPS[lang];
    if (sub) {
      const shown = new Set();
      for (const [name, ids] of sub) {
        const ms = ids.map(id => T.missions.find(m => m.id === id)).filter(Boolean);
        if (!ms.length) continue;
        items.push(subHead(name));
        for (const m of ms) { items.push(mk(m)); shown.add(m.id); }
      }
      const rest = T.missions.filter(m => !shown.has(m.id));
      if (rest.length) { items.push(subHead('More')); rest.forEach(m => items.push(mk(m))); }
    } else {
      for (const m of T.missions) items.push(mk(m));
    }
    $('list').replaceChildren(...items);
    return;
  }
  for (let l = 1; l < LEVELS.length; l++) {
    const h = document.createElement('h3'); h.textContent = `LVL ${l} · ${LEVELS[l]}`; items.push(h);
    for (const m of SEQ.filter(m => m.lang === lang && m.lvl === l))
      items.push(btn((S.done[m.id] ? '✔ ' : '○ ') + m.title, () => { openMission(m); showPanel(); }, m === cur ? 'on' : ''));
  }
  $('list').replaceChildren(...items);
}
function openMission(m) {
  cur = m; fails = 0;
  $('m-lvl').textContent = m.track ? `${TRACKS[m.track].head.split(' · ')[0]} · ${m.lang}` : `LVL ${m.lvl} · ${LEVELS[m.lvl]} · ${m.lang}`;
  $('m-title').textContent = m.title;
  $('m-story').textContent = m.story; $('m-say').textContent = '';
  document.documentElement.dataset.lvl = m.lvl; // the city's sky darkens as levels rise
  $('m-task').textContent = 'Task: ' + m.task;
  [$('l-text').textContent, $('l-ex').textContent] = LESSON[m.id];
  $('lesson').open = true;
  $('prompt').textContent = PROMPT[m.lang];
  $('keys').textContent = m.lang === 'Python' ? 'Enter = new line · Ctrl+Enter = run · ' + (isTouch() ? 'indentation is automatic' : 'Tab = indent · Shift+Tab = leave the box') : 'Enter = run';
  $('pystat').hidden = m.lang !== 'Python';
  if (m.lang === 'Python') loadPy();
  $('out').textContent = '';
  $('cmd').value = '';
  $('learn').textContent = S.done[m.id] ? m.learn : '';
  $('show').hidden = true;
  $('next').hidden = !S.done[m.id];
  list(); focusInput($('cmd'));
}
// bring the mission into view when it opened off screen (on phones it sits below the whole list)
function showPanel() {
  picking(false);
  const p = $('m-title').closest('.panel'), y = p.getBoundingClientRect().top;
  if (y < 0 || y > innerHeight / 2) p.scrollIntoView();
}
function print(t) { const o = $('out'); o.textContent += t + '\n'; o.scrollTop = o.scrollHeight; }

async function run() {
  const code = $('cmd').value.trim();
  if (!code || busy) return;
  print(PROMPT[cur.lang] + ' ' + code);
  let ok, ran = false;
  const runPy = cur.lang === 'Python' && await withBusy(loadPy());
  if (runPy) {
    // shortcut: runs on the main thread, so an infinite loop freezes the tab. Upgrade: move Pyodide into a Web Worker with a timeout.
    const r = runPy(code), [out, err] = r.toJs(); r.destroy();
    if (out) print(out.replace(/\n$/, ''));
    if (err) print('[!] ' + err);
    ok = !err && cur.check(out);
    ran = !err;
  } else {
    ok = cur.test(code);
    if (ok) print(cur.out);
  }
  if (ok) {
    if (cur.flag) print('\n[🚩] FLAG CAPTURED: ' + cur.flag);
    print('\n[+] Mission complete!\n\nReference solution (compare it with yours):\n' + cur.ans);
    if (!S.done[cur.id]) {
      S.done[cur.id] = 1;
      S.xp += Math.max(5, 25 * cur.lvl - ({ 1:10, 2:40 }[S.hints[cur.id]] || 0));
      if (cur.flag) S.flags[cur.flag] = 1;
      save();
    }
    $('m-say').textContent = pick(NOVA_SAYS.win);
    $('learn').textContent = cur.learn;
    $('next').hidden = false; $('show').hidden = true;
    stats(); list(); $('next').focus();
  } else {
    fails++;
    print((ran ? '[-] Your code ran, but that is not the output the mission needs.' : '[-] Not quite.') + ' Try again' + (fails >= 3 ? ', or reveal the answer.' : '.'));
    $('show').hidden = fails < 3;
    $('m-say').textContent = pick(NOVA_SAYS.fail);
  }
}
async function withBusy(p) { busy = true; $('run').disabled = true; try { return await p; } finally { busy = false; $('run').disabled = false; } }
function penalize(level) { if (!S.done[cur.id]) { S.hints[cur.id] = Math.max(S.hints[cur.id] || 0, level); save(); } }

function showLearn() { view('learn'); picking(false); lang = cur.track || cur.lang; tabs(); openMission(cur); }
// Open a section (a language or a track) from the home menu.
function goSection(key) {
  const T = TRACKS[key];
  const first = T ? (T.missions.find(m => !S.done[m.id]) || T.missions[0])
                  : (SEQ.find(m => m.lang === key && !S.done[m.id]) || SEQ.find(m => m.lang === key));
  lang = key; view('learn'); picking(false); tabs(); openMission(first);
}
function initLearn() {
  $('nova-ava').innerHTML = NOVA_IMG;
  $('run').onclick = run;
  $('menu').onclick = () => { picking(!$('v-learn').classList.contains('picking')); $('v-learn').scrollIntoView(); };
  $('hint').onclick = () => { penalize(1); print('[hint] ' + cur.hint); $('m-say').textContent = pick(NOVA_SAYS.hint); };
  $('side').append(dossier(NOVA_DOSSIER, 'NOVA · dossier'));
  $('show').onclick = () => { penalize(2); $('cmd').value = cur.ans; $('cmd').focus(); };
  $('next').onclick = () => {
    if (cur.track) { const T = TRACKS[cur.track].missions, i = T.indexOf(cur); openMission(T.slice(i + 1).find(m => !S.done[m.id]) || T[(i + 1) % T.length]); return showPanel(); }
    const i = SEQ.indexOf(cur), nx = SEQ.slice(i + 1).find(m => !S.done[m.id]) || SEQ[(i + 1) % SEQ.length];
    if (nx.lang !== lang) { lang = nx.lang; tabs(); }
    openMission(nx); showPanel();
  };
  // two-click confirm instead of confirm(), which some embedded browsers block
  $('reset').onclick = e => {
    const b = e.target;
    if (b.dataset.armed) { S = { xp:0, done:{}, hints:{}, wins:{}, flags:{}, escaped:{}, breached:{} }; save(); stats(); openMission(cur); b.textContent = 'Reset progress'; delete b.dataset.armed; }
    else { b.dataset.armed = 1; b.textContent = 'Click again to erase all'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'Reset progress'; }, 3000); }
  };
  $('cmd').addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || (cur.lang !== 'Python' && !e.shiftKey))) { e.preventDefault(); run(); }
  });
  pyIndent($('cmd'), () => cur.lang === 'Python');
  cur = SEQ.find(m => !S.done[m.id]) || SEQ[0];
}
