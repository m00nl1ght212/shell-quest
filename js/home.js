// Home menu: a centered stack of chamfered
// buttons. The top level is just the three modes — Learn, Battle, Escape — and each one
// has its own structure once you enter it (Learn its track sidebar, Battle its rivals,
// Escape its rooms).
// Inline line-art icons (stroke = currentColor, so they inherit the accent colour).
const ICON = {
  learn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3"/><path d="M13 15h4"/></svg>',
  battle:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" x2="9" y1="14" y2="18"/><line x1="7" x2="4" y1="17" y2="20"/></svg>',
  escape:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  breach:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="3.5"/></svg>',
};
const HOME = [
  { mode:'learn',  name:'Learn',  desc:'Missions & tracks: shells, tools, privesc, machines.' },
  { mode:'battle', name:'Battle', desc:'Split-screen typing duels against rival runners.' },
  { mode:'escape', name:'Escape', desc:'Timed escape rooms you clear by scripting.' },
  { mode:'breach', name:'Breach', desc:'Root a machine step by step: type real commands, read output, decide.' },
];

function homeProgress(s) {
  if (s.mode === 'learn')  return `${Object.keys(S.done).length}/${M.length} missions`;
  if (s.mode === 'battle') { const w = Object.values(S.wins).reduce((a, b) => a + b, 0); return `${w} won · ${RIVALS.length} rivals`; }
  if (s.mode === 'breach') return `${Object.keys(S.breached || {}).length}/${BREACH.length} targets`;
  return `${Object.keys(S.escaped || {}).length}/${ROOMS.length} rooms`;
}

function homeItem(s) {
  const b = document.createElement('button');
  b.className = 'home-item';
  b.innerHTML = `<span class="home-ic"></span><span class="home-txt"><b></b><small></small></span><span class="home-meta"><em></em><i class="home-go">&rsaquo;</i></span>`;
  b.querySelector('.home-ic').innerHTML = ICON[s.mode];
  b.querySelector('b').textContent = s.name;
  b.querySelector('small').textContent = s.desc;
  b.querySelector('em').textContent = homeProgress(s);
  b.onclick = () => s.mode === 'learn' ? showLearn() : s.mode === 'battle' ? showSelect() : s.mode === 'breach' ? showBreach() : showEscape();
  return b;
}

function showHome() {
  stopBattle(); stopEscape(); stopBreach(); view('home');
  const menu = document.createElement('div'); menu.className = 'home-menu';
  menu.append(...HOME.map(homeItem));
  $('home-cards').replaceChildren(menu);
}
function initHome() { $('mode-home').onclick = showHome; }
