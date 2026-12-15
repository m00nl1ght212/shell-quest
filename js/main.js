// Startup: wire the mode buttons, open the home menu, enable offline use.
initLearn(); initArena(); initEscape(); initBreach(); initHome();
$('mode-learn').onclick = () => { stopBattle(); stopEscape(); stopBreach(); showLearn(); };
$('mode-battle').onclick = () => { stopEscape(); stopBreach(); showSelect(); };
$('mode-escape').onclick = () => { stopBattle(); stopBreach(); showEscape(); };
$('mode-breach').onclick = () => { stopBattle(); stopEscape(); showBreach(); };
stats(); showHome();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
