# Shell Quest

**Play it: https://m00nl1ght212.github.io/shell-quest/**

A cyberpunk web game for learning **Bash, PowerShell and Python for ethical hacking**, styled as a terminal/HUD cyberattack ops console (monospace, dark teal-black glass panels, a live ops-console HUD backdrop — holographic globe, floating status panels, radar scope and travelling data packets, echoing the screens behind the characters; no web fonts, fully offline).
Plain HTML, CSS and JavaScript: no build step, no backend, no dependencies. It installs as an app and works offline once loaded.

## Modes

- **Learn**: 54 missions in five levels (Novice → Expert → Elite). Elite goes past the basics: sed, awk, while-read loops, functions, find -exec, try/catch, Group-Object, custom objects, remoting, exceptions, regex groups, file hashing, classes and a brute-force detector, with the foundational lessons rewritten in more technical depth (file descriptors and redirection, regex flavours, the object pipeline, bytes vs str). A **Tools** thread teaches the real programs an ethical hacker types — nmap, gobuster, John the Ripper — and the battle deck adds curl, netcat, tcpdump, Resolve-DnsName and more. Each one has a lesson with an example, a task, hints and a reference solution. Bash and PowerShell answers are checked against patterns. Python answers **really run** in your browser ([Pyodide](https://pyodide.org)) against a simulated lab: fake network, fake logs.
- **Operator (deep technical)**: a tab of advanced missions that go under the hood — decoding a JWT, parsing a packed binary record with `struct`, verifying an HMAC signature (constant-time), forging a bearer-token request against a protected API, and triaging SUID binaries against GTFOBins. Each runs in the real-Python lab and hides a `FLAG{…}`.
- **Ops (Projects)**: a tab with longer, multi-line scripts of the kind a pentester actually writes — a port-scan report, a log-triage tool with verdicts, a weak-password auditor. Each project hides a `FLAG{…}` in its output that you capture by making the script run correctly; the tab tracks how many of the flags you have collected.
- **Escape (solo)**: timed escape rooms. Each room seals you in with three scripting objectives (reused from the Projects set); solve each one in the in-browser Python to capture its `FLAG{…}`, and clear every flag before the lockdown timer hits zero to open the door. No rival — just you, real scripts and the clock. Escaping a room unlocks the next and earns XP. Three rooms: *Server Rack 3F* (recon, log triage, weak passwords), *Incident Room* (port scan, malware hash, block list) and *Crypto Vault* — a CTF chain where each lock feeds the next: decode the stolen token → replay it against the admin API → escalate to root.
- **Battle**: a split-screen typing duel against a CPU rival. Your machine's heat rises every second, typing real commands cools it, and finishing a snippet fires an exploit at your rival (heat spike, screen glitch, input lock). Some scripts hide a `FLAG{…}` in their output: finishing one captures it, cools you extra and fills your loot counter, so you are hunting flags while you type. Three snippets charge a ROOTKIT (Ctrl+Enter). Beat a rival to unlock the next: GLITCH → RAZOR → MIRRORSHADE → NULL → VANTA → OVERSEER (the lab's own supervisor AI and hardest boss, drawing on operator-tier tool chains). The Elite and operator snippets add multi-line real tool invocations (authenticated API calls, openssl, tshark, struct parsing, HMAC signing). Every finished snippet tells you what the command does.

Everything is simulated: no real network traffic, nothing touches your system. Practise real techniques only on systems you own or are authorized to test.

## Run it

The quickest way: one script runs every test, starts a local server and opens the game.

```Bash
./probar.sh              # tests + local server + opens the game (Ctrl+C to stop)
./probar.sh --sin-abrir  # tests only; exits with 1 if something fails (for CI)
PUERTO=9000 ./probar.sh  # use another port
```

It needs `Python3`. If `node` is installed it runs the unit tests, and if Chrome or Chromium is installed it runs a smoke test (`tests/e2e.html`) that plays a mission and a whole battle in a headless browser. You can also open `tests/e2e.html` from the local server to run that test by hand.

Or start the server yourself:

Service workers and the install prompt need http, so serve the folder:

```Bash
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly also works, but without offline support.

## Deploy (free, serverless)

It is a static site: upload the folder to any static host.

- **GitHub Pages**: push to a repo, then Settings → Pages → deploy from branch `main`, folder `/`.
- **Netlify / Cloudflare Pages**: drag-and-drop the folder, or connect the repo with no build command.

## Tests

```Bash
node --test tests/*.test.js
```

- `tests/battle.test.js`: battle rules, plus a balance simulation that plays hundreds of rounds (a learner should beat GLITCH, a fast typist should have a real fight with NULL, rounds should last 1–4 minutes).
- `tests/missions.test.js`: every mission's reference answer passes its check. If `Python3` is installed, every Python answer is run against the simulated lab.

## Structure

```
index.html            page shell (learn, rival select, arena)
css/style.css         anime-cyberpunk theme (manga panels, halftone, neon city)
js/missions.js        learn missions, lessons, levels, answer checks
js/lab.js             the simulated lab for Python missions (runs in Pyodide)
js/snippets.js        battle snippets with explanations
js/characters.js      NOVA, the rivals and their SVG portrait sources + painted-portrait wiring; bot speed and accuracy
img/portraits/        the eight painted character portraits (<id>.webp preferred, <id>.png accepted, else the inline SVG). Drop in your own as nova/you/glitch/razor/mirror/null/vanta/overseer
img/portraits/originals/  full-size PNG originals the .webp portraits were made from (not loaded by the game)
js/battle.js          battle rules (pure functions, unit-tested)
js/core.js            shared state (localStorage), helpers
js/learn.js           learn mode UI
js/arena.js           battle mode UI
js/escape.js          escape-room mode (solo, timed; reuses the Pyodide lab)
js/main.js            startup, service worker registration
sw.js                 offline cache
manifest.webmanifest  install as an app
```

## Tweaking

- Difficulty: `RULES` in `js/battle.js` and each rival's `cps` (characters per second), `err` and `pause` in `js/characters.js`. Re-run `node --test tests/` to check the balance.
- New battle snippets: add to `js/snippets.js` (no trailing spaces; indent with spaces).
- New missions: add an object to `M` in `js/missions.js`, plus its `LESSON` and `LVL` entries (and a `CHECK` for Python).

## License

[MIT](LICENSE). The character portraits in `img/portraits/` were generated with ChatGPT.
