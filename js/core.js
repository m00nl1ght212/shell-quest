// Shared state and helpers for learn.js and arena.js.
const LEVELS = ['', 'Novice', 'Intermediate', 'Advanced', 'Expert', 'Elite'];
const LANGS = ['Bash', 'PowerShell', 'Python'];
const RANKS = [[0,'Script Kiddie'],[250,'Netrunner'],[700,'Ghost'],[1300,'ICE Breaker'],[2000,'Legend'],[3500,'Zero-Day Myth']];
const KEY = 'shellquest';

let S; try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { S = {}; }
S = { xp:0, done:{}, hints:{}, wins:{}, flags:{}, escaped:{}, breached:{}, ...S };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

const $ = id => document.getElementById(id);
// on touch screens focusing opens the keyboard over the text you still have to read: let the player tap instead
const isTouch = () => matchMedia('(pointer:coarse)').matches;
const focusInput = el => { if (!isTouch()) el.focus({ preventScroll: true }); };
// Python editors: Tab indents to the next 4-space stop (Shift+Tab still leaves the box);
// phone keyboards have no Tab, so there a new line keeps the indentation and adds a level after ":"
function pyIndent(el, isPy = () => true) {
  const insert = n => { if (n) document.execCommand('insertText', false, ' '.repeat(n)); }; // unlike setting .value, keeps Ctrl+Z working
  const before = () => el.value.slice(0, el.selectionStart).split('\n');
  el.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || !isPy()) return;
    e.preventDefault(); insert(4 - before().at(-1).length % 4);
  });
  el.addEventListener('input', e => {
    if ((e.inputType !== 'insertLineBreak' && e.data !== '\n') || !isTouch() || !isPy()) return;
    const prev = before().at(-2) || '';
    insert(prev.match(/^ */)[0].length + (/:\s*$/.test(prev) ? 4 : 0));
  });
}
const btn = (text, fn, cls = '') => { const b = document.createElement('button'); b.textContent = text; b.onclick = fn; b.className = cls; return b; };

// a collapsible character file: { Label: text, ... }
function dossier(info, title = 'Dossier') {
  const d = document.createElement('details'), s = document.createElement('summary'), dl = document.createElement('dl');
  d.className = 'dossier'; s.textContent = title;
  for (const [k, v] of Object.entries(info)) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; dl.append(dt, dd); }
  d.append(s, dl);
  return d;
}
const pick = a => a[Math.floor(Math.random() * a.length)];

// Inline line-art icons (stroke = currentColor, so they take the surrounding text colour).
const ICONS = {
  tools:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/></svg>',
  flag:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></svg>',
  operator: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="1"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/></svg>',
  privesc:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M12 8v6M9.5 10.5 12 8l2.5 2.5"/></svg>',
  machine:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="7" rx="1"/><rect x="3" y="13" width="18" height="7" rx="1"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>',
  payloads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 8-4 4 4 4"/><path d="m15 8 4 4-4 4"/></svg>',
  winesc:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M11 4v16"/></svg>',
  pivot:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="12" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="m7 11 10-4M7 13l10 4"/></svg>',
  cloud:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 0 0 .5-8.97 6 6 0 0 0-11.64-1.6A4 4 0 0 0 6.5 19z"/></svg>',
  ad:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="m10.85 12.15 6.15-6.15M15 6h3v3"/></svg>',
  svc:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1"/><rect x="3" y="11" width="18" height="5" rx="1"/><rect x="3" y="18" width="18" height="2.5" rx="1"/><path d="M6.5 6.5h.01M6.5 13.5h.01"/></svg>',
};
const svgIcon = (name, cls = 'ic') => `<span class="${cls}">${ICONS[name] || ''}</span>`;
function stats() {
  const rank = RANKS.filter(r => S.xp >= r[0]).pop()[1];
  const wins = Object.values(S.wins).reduce((a, b) => a + b, 0);
  $('stats').textContent = `XP ${S.xp} · ${rank} · ${Object.keys(S.done).length}/${M.length} missions · ${wins} battles won`;
}
function view(v) { // 'home' | 'learn' | 'select' | 'battle' | 'escape' | 'breach'
  for (const id of ['home', 'learn', 'select', 'battle', 'escape', 'breach']) $('v-' + id).hidden = id !== v;
  const active = { home:'mode-home', learn:'mode-learn', select:'mode-battle', battle:'mode-battle', escape:'mode-escape', breach:'mode-breach' }[v];
  for (const id of ['mode-home', 'mode-learn', 'mode-battle', 'mode-escape', 'mode-breach']) {
    $(id).className = id === active ? 'on' : '';
    $(id).setAttribute('aria-pressed', id === active);
  }
}
