// Characters: original anime-style portraits (inline SVG, cel-shaded, ink outlines) plus rival stats for the battle bot.
// cps = characters per second, err = chance of a wrong key, pause = chance to hesitate at a line break.
const INK = '#0a0618';
const ln = (c, w = 1.6) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
// radiating speed lines behind every portrait
const SPEED = Array.from({ length: 24 }, (_, i) => {
  const a = i * Math.PI / 12, c = Math.cos(a), s = Math.sin(a);
  return `M${(60 + 46 * c).toFixed(1)} ${(60 + 46 * s).toFixed(1)}L${(60 + 95 * c).toFixed(1)} ${(60 + 95 * s).toFixed(1)}`;
}).join('');

const animeEye = (o, cx, cy) => `
  <path d="M${cx - 7} ${cy - 2}Q${cx} ${cy - 7} ${cx + 7} ${cy - 3}Q${cx + 6} ${cy + 7} ${cx} ${cy + 8}Q${cx - 6} ${cy + 7} ${cx - 7} ${cy - 2}Z" fill="${o.sclera || '#fff'}"/>
  <ellipse cx="${cx}" cy="${cy + 1}" rx="5.2" ry="7" fill="${o.iris}" opacity=".5" filter="url(#glow-${o.id})"/>
  <ellipse cx="${cx}" cy="${cy + 1}" rx="4.6" ry="6.4" fill="${o.iris}"/>
  <ellipse cx="${cx}" cy="${cy + 2.5}" rx="4.2" ry="4" fill="${lighten(o.iris, .35)}" opacity=".7"/>
  <ellipse cx="${cx}" cy="${cy - 1.6}" rx="4.6" ry="3.6" fill="${INK}" opacity=".35"/>
  <ellipse cx="${cx}" cy="${cy + 1.5}" rx="2" ry="3" fill="${INK}"/>
  <circle cx="${cx + 1.8}" cy="${cy - 1.4}" r="1.7" fill="#fff"/><circle cx="${cx - 1.8}" cy="${cy + 4}" r=".9" fill="#fff"/>
  <path d="M${cx - 8.5} ${cy - .5}Q${cx - 1} ${cy - 8.5} ${cx + 8.5} ${cy - 3}" fill="none" ${ln(INK, 2.6)}/>
  <path d="M${cx - 4} ${cy + 8.4}Q${cx} ${cy + 9.4} ${cx + 4} ${cy + 8.4}" fill="none" ${ln(INK, .8)}/>`;

const BROWS = {
  calm: 'M42 50Q48 46.5 55 48.5M65 48.5Q72 46.5 78 50',
  angry: 'M42 49L55 53M65 53L78 49',
  flat: 'M40 52H56M64 52H80',
};

// blend a hex colour toward white (for highlights/key light)
const lighten = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const f = c => Math.round(c + (255 - c) * amt);
  return '#' + ((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0');
};

// A more cinematic, Solo-Leveling/cyberpunk-leaning build: gradient skin depth, a neon
// backlight halo, rim lighting down the jaw and hairline, glowing eyes, floating embers,
// a vignette and scanlines. Every character gets it for free from its existing fields.
function anime(o) {
  const g = `url(#glow-${o.id})`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <radialGradient id="skin-${o.id}" cx="42%" cy="36%" r="78%">
      <stop offset="0" stop-color="${lighten(o.skin, .35)}"/><stop offset="58%" stop-color="${o.skin}"/><stop offset="100%" stop-color="${o.shade}"/>
    </radialGradient>
    <radialGradient id="key-${o.id}" cx="50%" cy="30%" r="72%">
      <stop offset="0" stop-color="${o.glow}" stop-opacity=".5"/><stop offset="55%" stop-color="${o.bg}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vig-${o.id}" cx="50%" cy="42%" r="70%">
      <stop offset="52%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="${INK}" stop-opacity=".6"/>
    </radialGradient>
    <filter id="glow-${o.id}" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="out-${o.id}" x="-18%" y="-18%" width="136%" height="136%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="2.1" result="d"/>
      <feFlood flood-color="${o.glow}" flood-opacity=".95" result="c"/>
      <feComposite in="c" in2="d" operator="in" result="o"/>
      <feGaussianBlur in="o" stdDeviation=".6" result="ob"/>
      <feMerge><feMergeNode in="ob"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <pattern id="ht-${o.id}" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.3" fill="${o.glow}" opacity=".35"/></pattern>
    <pattern id="scan-${o.id}" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="1.4" y="0" fill="#000"/></pattern>
    ${o.defs || ''}
  </defs>
  <rect width="120" height="120" fill="#0a1116"/>
  <rect width="120" height="120" fill="url(#key-${o.id})"/>
  <circle cx="60" cy="46" r="44" fill="${o.glow}" opacity=".14" filter="${g}"/>
  <path d="${SPEED}" ${ln(o.glow, 1)} opacity=".12"/>
  <rect y="62" width="120" height="58" fill="url(#ht-${o.id})"/>
  <g filter="url(#out-${o.id})">
    ${o.back}
    <path d="M34 48Q33 22 60 19Q87 22 86 48" fill="none" stroke="${o.glow}" stroke-width="2.2" opacity=".8" filter="${g}"/>
    <path d="M52 80L52 104L68 104L68 80Z" fill="${o.shade}" ${ln(INK)}/>
    <path d="M52 92Q60 98 68 92L68 104L52 104Z" fill="${INK}" opacity=".35"/>
    ${o.body}
    <ellipse cx="37.5" cy="60" rx="3.5" ry="6" fill="${o.skin}" ${ln(INK, 1.2)}/><ellipse cx="82.5" cy="60" rx="3.5" ry="6" fill="${o.shade}" ${ln(INK, 1.2)}/>
    <path d="M38 52Q38 28 60 27Q82 28 82 52Q82 66 77 74Q70 86 60 92Q50 86 43 74Q38 66 38 52Z" fill="url(#skin-${o.id})" ${ln(INK)}/>
    <path d="M72 30Q83 34 82 52Q82 66 77 74Q70 86 60 92Q69 80 73 66Q76 48 72 30Z" fill="${o.shade}" opacity=".9"/>
    <path d="M44 72Q60 84 76 72L74 78Q60 88 46 78Z" fill="${o.shade}" opacity=".45"/>
    <path d="M39 46Q60 54 81 46L81 52Q60 60 39 52Z" fill="${o.shade}" opacity=".5"/>
    <path d="M82 50Q82 66 77 74Q71 85 61 91" fill="none" stroke="${o.glow}" stroke-width="1.8" opacity=".9" filter="${g}"/>
    <path d="M43 40Q41 60 48 76" fill="none" stroke="${lighten(o.skin, .5)}" stroke-width="1.6" opacity=".5"/>
    ${o.eyes || animeEye(o, 49, 60) + animeEye(o, 71, 60)}
    ${o.brows === 'none' ? '' : `<path d="${BROWS[o.brows || 'calm']}" fill="none" ${ln(INK, 1.6)}/>`}
    <path d="M61 68l-1.5 3h2" fill="none" ${ln(INK, .9)}/>
    ${o.mouth || ''}
    ${o.front}
  </g>
  <g fill="${o.glow}" filter="${g}"><circle cx="24" cy="38" r="1.5"/><circle cx="97" cy="52" r="1.2"/><circle cx="90" cy="28" r="1.7" opacity=".85"/><circle cx="19" cy="72" r="1.3" opacity=".7"/><circle cx="101" cy="86" r="1.4"/><circle cx="30" cy="96" r="1.1" opacity=".8"/></g>
  <rect width="120" height="120" fill="url(#vig-${o.id})"/>
  <rect width="120" height="120" fill="url(#scan-${o.id})" opacity=".1"/>
</svg>`;
}

// Painted portraits: the SVG above is the source; these are its painterly-filtered bake (img/portraits/<id>.webp),
// shown as the avatar. portrait() falls back to the inline SVG if the image ever fails to load.
// Prefer img/portraits/<id>.webp, fall back to .png, then to the inline SVG — so a portrait
// dropped in as either format is picked up automatically, with no code change.
const portrait = (id, svg) => `<img class="pt-img" src="img/portraits/${id}.webp" alt="" draggable="false" data-png="img/portraits/${id}.png" data-fb="${svg.replace(/"/g, '&quot;')}" onerror="if(this.dataset.png){this.src=this.dataset.png;this.dataset.png='';}else{this.insertAdjacentHTML('afterend',this.dataset.fb);this.remove();}">`;
const NOVA = anime({ id:'nova', bg:'#1a1446', glow:'#22e5ff', skin:'#f6cfb0', shade:'#dca184', iris:'#22e5ff',
  back:`<path d="M30 60Q26 20 60 17Q94 20 90 60L94 112L26 112Z" fill="#3b2a8f" ${ln(INK)}/>`,
  body:`<path d="M12 120Q16 100 40 95L60 106L80 95Q104 100 108 120Z" fill="#1d2b6b" ${ln(INK)}/><path d="M40 95L60 106L80 95" fill="none" ${ln('#22e5ff', 2)}/>`,
  mouth:`<path d="M55 80Q60 82.5 65 80" fill="none" ${ln(INK, 1.2)}/>`,
  front:`<path d="M33 56Q30 22 60 19Q90 22 87 56L82 38L77 52L71 33L65 49L59 31L53 48L47 33L42 51L38 40Z" fill="#3b2a8f" ${ln(INK)}/>
    <path d="M36 44L31 98L41 82Z" fill="#3b2a8f" ${ln(INK)}/><path d="M84 44L89 98L79 82Z" fill="#2a1d6b" ${ln(INK)}/>
    <path d="M40 30Q60 22 80 30" fill="none" ${ln('#7a68e6', 3)} opacity=".8"/><path d="M71 33L77 52" ${ln('#22e5ff', 2.4)}/>
    <path d="M84 58Q92 62 88 74L74 82" fill="none" ${ln('#22e5ff', 2)}/><circle cx="73" cy="82" r="2.2" fill="#22e5ff"/>
    <ellipse cx="44" cy="72" rx="4" ry="1.6" fill="#ff6f9a" opacity=".5"/><ellipse cx="76" cy="72" rx="4" ry="1.6" fill="#ff6f9a" opacity=".5"/>
    <path d="M45 33l1.6 3.4 3.7.4-2.8 2.5.8 3.7-3.3-1.9-3.3 1.9.8-3.7-2.8-2.5 3.7-.4z" fill="#ffd23d" ${ln(INK, 1)}/>
    <path d="M52 25Q58 22 64 24" fill="none" ${ln('#b8a9ff', 1.6)}/>
    <rect x="66" y="106" width="13" height="8" rx="1.5" fill="#22e5ff" opacity=".85" ${ln(INK, 1)}/><path d="M69 112V108L76 112V108" fill="none" ${ln(INK, 1)}/>` });

const NOVA_IMG = portrait('nova', NOVA);
const NOVA_DOSSIER = { Role:'Mentor and leader of the white-hat crew Lantern.', Origin:'Former red-teamer who broke into Neon Harbor\'s power grid on contract, then spent five years helping defend it.', Specialty:'Bash, PowerShell, Python, and asking "are you authorized?" before anything else.', Quirk:'Names every lab machine after a star. The cat in the server room is called Root.' };
const NOVA_SAYS = {
  win:['Clean work. Root the cat approves.', 'That is exactly how I would have done it. Well... close enough.', 'Look at you. Neon Harbor just got a little safer.', 'Logged, verified, done. Next one?', 'Nice! Read the explanation below: that is where the real lesson is.'],
  fail:['Not yet. Read the error, it is trying to help you.', 'Close. Check the flags and the spelling.', 'Every expert typed that wrong once. Try again.', 'Breathe. Re-read the task, one word at a time.'],
  hint:['Here, a nudge. No shame in it.', 'A hint costs a little XP, but being stuck costs more.'],
};
// the player: a hooded runner with a light-up mask
const YOU = anime({ id:'you', bg:'#0c2a33', glow:'#2de2a6', skin:'#eab792', shade:'#c88f6e', iris:'#2de2a6', brows:'angry',
  back:`<path d="M20 120L24 64Q24 14 60 12Q96 14 96 64L100 120Z" fill="#2b2357" ${ln(INK)}/>`,
  body:`<path d="M10 120Q14 98 38 94L60 100L82 94Q106 98 110 120Z" fill="#3a2f73" ${ln(INK)}/><path d="M50 100V116M70 100V116" ${ln('#2de2a6', 1.6)}/>`,
  front:`<path d="M38 50Q38 26 60 25Q82 26 82 50L76 40L70 48L64 36L58 47L52 37L46 47L42 40Z" fill="#1b1533" ${ln(INK)}/>
    <path d="M31 68Q30 22 60 20Q90 22 89 68" fill="none" ${ln(INK, 5)}/><path d="M31 68Q30 22 60 20Q90 22 89 68" fill="none" ${ln('#4a3f93', 2.5)}/>
    <path d="M41 72Q60 66 79 72L77 80Q70 90 60 92Q50 90 43 80Z" fill="#17122b" ${ln(INK)}/><path d="M46 78H74" ${ln('#2de2a6', 1.6)}/>
    <circle cx="50" cy="83" r="1" fill="#2de2a6"/><circle cx="60" cy="85" r="1" fill="#2de2a6"/><circle cx="70" cy="83" r="1" fill="#2de2a6"/>
    <path d="M44 96L42 112M76 96L78 112" ${ln('#d8d0ff', 1.4)}/><circle cx="42" cy="113" r="1.6" fill="#d8d0ff"/><circle cx="78" cy="113" r="1.6" fill="#d8d0ff"/>
    <circle cx="88" cy="106" r="5" fill="#ffd23d" ${ln(INK, 1.2)}/><path d="M86 106h4M88 104v4" ${ln(INK, 1.2)}/>` });

const YOU_IMG = portrait('you', YOU);
const RIVALS = [
  { id:'glitch', name:'GLITCH', lvl:1, color:'#ff3d8b', cps:2.4, err:.10, pause:.35,
    bio:'Rookie bot from the Undercity markets. Types with two fingers, never gives up.',
    dossier:{ Origin:'A market stall chatbot that patched itself into a fighter after reading too many forum threads.', Specialty:'Noise: floods your screen with glitches so you lose your place.', Quirk:'Collects stickers of every server it has crashed. Mostly its own.', Weakness:'Panics at line breaks: keep a steady rhythm and it falls behind.' },
    start:'H-h-hey! Bet my fans spin slower than yours!', win:'Ha! Even a buggy bot beat you.', lose:'Error 404: dignity not found.',
    svg:anime({ id:'glitch', bg:'#3a0f3a', glow:'#ff3d8b', skin:'#ffdcc6', shade:'#f2b59c', iris:'#ff3d8b',
      back:`<circle cx="33" cy="26" r="11" fill="#ff6fb0" ${ln(INK)}/><circle cx="87" cy="26" r="11" fill="#d43d86" ${ln(INK)}/>
        <path d="M32 66Q28 22 60 19Q92 22 88 66L86 84L34 84Z" fill="#ff6fb0" ${ln(INK)}/>`,
      body:`<path d="M14 120Q18 100 40 96L60 104L80 96Q102 100 106 120Z" fill="#2a1b40" ${ln(INK)}/>
        <path d="M44 108h4v4h-4zM52 112h4v4h-4zM70 106h4v4h-4z" fill="#ff3d8b"/>`,
      mouth:`<path d="M56 78Q60 84 64 78Z" fill="#a3264f" ${ln(INK, 1.2)}/>
        <path d="M42 72l3-2M46 72l3-2M71 72l3-2M75 72l3-2" ${ln('#ff6f9a', 1.2)}/>`,
      front:`<path d="M36 52Q34 24 60 22Q86 24 84 52L78 44L72 51L66 42L60 50L54 42L48 51L42 44Z" fill="#ff6fb0" ${ln(INK)}/>
        <path d="M44 30Q60 24 76 30" fill="none" ${ln('#ffb3d6', 3)}/>
        <path d="M30 56Q30 12 60 12Q90 12 90 56" fill="none" ${ln('#2a1b40', 5)}/>
        <rect x="23" y="50" width="12" height="19" rx="5" fill="#2a1b40" ${ln(INK)}/><rect x="85" y="50" width="12" height="19" rx="5" fill="#2a1b40" ${ln(INK)}/>
        <circle cx="29" cy="59.5" r="2.4" fill="#ff3d8b"/><circle cx="91" cy="59.5" r="2.4" fill="#ff3d8b"/>
        <path d="M96 30h6v3h-6zM100 36h8v3h-8zM94 42h4v3h-4z" fill="#22e5ff"/>
        <path d="M53 64l14 4-1 3-14-4z" fill="#ffe9c9" ${ln(INK, .9)}/><path d="M58 66l1 1.6M62 67l1 1.6" ${ln('#d9a87a', .8)}/>
        <path d="M60 24V14" ${ln(INK, 1.4)}/><circle cx="60" cy="12" r="2.6" fill="#22e5ff" ${ln(INK, 1)}/>` }) },
  { id:'razor', name:'RAZOR', lvl:2, color:'#ffd23d', cps:3.2, err:.07, pause:.25,
    bio:'Street netrunner. Fast hands, sloppy notes, enormous ego.',
    dossier:{ Origin:'Grew up wiring stolen terminals in the Kowloon-9 stacks. Self-taught, never asked for permission.', Specialty:'Speed. Fires exploits early and often.', Quirk:'Wears a gold chain of old RAM sticks: "souvenirs".', Weakness:'Skips documentation: typos cost RAZOR more heat than you think.' },
    start:'Keep up, rookie. I do this in my sleep.', win:'Too slow. The street eats slow people.', lose:'Lucky run. Do it again.',
    svg:anime({ id:'razor', bg:'#33240a', glow:'#ffd23d', skin:'#bd7a52', shade:'#955a3b', iris:'#ffb100', brows:'angry',
      back:`<path d="M30 58L18 30L35 34L32 12L47 24L54 4L62 22L72 4L77 24L91 12L86 34L102 30L90 58Z" fill="#ffd23d" ${ln(INK)}/>`,
      body:`<path d="M10 120Q14 96 38 92L60 104L82 92Q106 96 110 120Z" fill="#26262e" ${ln(INK)}/>
        <path d="M38 92L44 78L52 96ZM82 92L76 78L68 96Z" fill="#3a3a48" ${ln(INK)}/>`,
      mouth:`<path d="M53 77Q60 85 67 77Z" fill="#5a1a1a" ${ln(INK, 1.4)}/><path d="M54.5 77.6H65.5L64.6 79H55.4Z" fill="#fff"/><path d="M57 79L58.2 81.6L59.4 79Z" fill="#fff"/>`,
      front:`<path d="M36 54L37 30L45 41L47 25L55 40L60 22L66 40L72 25L75 41L83 30L84 54L77 43L70 51L62 40L56 51L48 42L42 51Z" fill="#ffd23d" ${ln(INK)}/>
        <path d="M47 30L52 38M66 28L69 36" ${ln('#fff2a8', 2)}/>
        <path d="M70 52L76 66" ${ln('#6e3420', 1.8)}/><path d="M44 76L50 84M76 76L70 84" ${ln('#ffd23d', 1.5)}/>
        <circle cx="37" cy="68" r="2.6" fill="none" ${ln('#ffd23d', 1.4)}/><circle cx="83" cy="68" r="2.6" fill="none" ${ln('#ffd23d', 1.4)}/>
        <path d="M44 98Q60 114 76 98" fill="none" ${ln('#ffd23d', 2)} stroke-dasharray="3 2"/><path d="M57 108h6v6h-6z" fill="#ffd23d" ${ln(INK, 1)}/>` }) },
  { id:'mirror', name:'MIRRORSHADE', lvl:3, color:'#22e5ff', cps:4.0, err:.04, pause:.15,
    bio:'Corporate blue-team veteran. Reads every log twice and documents everything.',
    dossier:{ Origin:'Fifteen years in the SOC of Helix Arcology. Caught RAZOR twice. Still mentions it.', Specialty:'Consistency: almost never mistypes and rarely hesitates.', Quirk:'The mirrored shades are a real HUD that streams logs. Mirrorshade never takes them off.', Weakness:'Plays it safe: big combos and a fast ROOTKIT can break that rhythm.' },
    start:'Methodical beats fast. Allow me to demonstrate.', win:'Documented, verified, done.', lose:'Hm. Clean work. I will note that.',
    svg:anime({ id:'mirror', bg:'#071f2a', glow:'#22e5ff', skin:'#f2d2ba', shade:'#d4aa8e', brows:'flat',
      defs:'<linearGradient id="ms-mirror" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9ff6ff"/><stop offset=".5" stop-color="#22a5ff"/><stop offset="1" stop-color="#2a1d6b"/></linearGradient>',
      eyes:`<path d="M38 55H57L55 67Q48 70 41 67Z" fill="url(#ms-mirror)" ${ln(INK, 1.8)}/><path d="M63 55H82L79 67Q72 70 65 67Z" fill="url(#ms-mirror)" ${ln(INK, 1.8)}/>
        <path d="M57 57H63" ${ln(INK, 2)}/><path d="M42 58L47 64M66 58L71 64" ${ln('#fff', 1.6)} opacity=".85"/>`,
      back:`<path d="M34 58Q30 20 60 18Q90 20 86 58L84 70L36 70Z" fill="#15151f" ${ln(INK)}/>`,
      body:`<path d="M10 120Q14 98 38 94L60 112L82 94Q106 98 110 120Z" fill="#161a24" ${ln(INK)}/>
        <path d="M44 96L60 112L76 96L60 101Z" fill="#e8eef5" ${ln(INK, 1.2)}/><path d="M58 103H62L63 116L60 120L57 116Z" fill="#22e5ff" ${ln(INK, 1)}/>`,
      mouth:`<path d="M55 80H65" ${ln(INK, 1.3)}/>`,
      front:`<path d="M36 50Q34 22 60 21Q86 22 84 50Q78 34 60 32Q44 33 36 50Z" fill="#15151f" ${ln(INK)}/>
        <path d="M66 30Q79 38 77 53Q72 42 63 36Z" fill="#15151f" ${ln(INK)}/><path d="M44 30Q58 24 74 28" fill="none" ${ln('#4d4d6b', 2.6)}/>
        <path d="M83 58Q88 62 84 70" fill="none" ${ln('#22e5ff', 2)}/>
        <path d="M60 32V40" ${ln('#4d4d6b', 1.4)}/><path d="M26 104h10v4H26z" fill="#22e5ff" ${ln(INK, .9)}/>
        <path d="M86 102l6 2-2 6-6-2z" fill="#c9d3e3" ${ln(INK, .9)}/>` }) },
  { id:'null', name:'NULL', lvl:4, color:'#ff2a4a', cps:5.0, err:.02, pause:.08,
    bio:'Rogue sparring AI that lives in the lab mainframe. Never blinks. Never sleeps.',
    dossier:{ Origin:"NOVA's crew built NULL to train defenders. It learned from every match and stopped losing.", Specialty:'Near-perfect typing at machine speed.', Quirk:'Counts in probabilities. Has never once said "please".', Weakness:'None measured. Rumour says it has never faced someone who finished every Elite lesson.' },
    start:'PROBABILITY OF YOUR SUCCESS: 3.7%.', win:'EXPECTED OUTCOME.', lose:'...RECALCULATING.',
    svg:anime({ id:'null', bg:'#2a0610', glow:'#ff2a4a', skin:'#e9edf6', shade:'#b9c0d6', brows:'none',
      eyes:[49, 71].map(cx => `<path d="M${cx - 7} 58Q${cx} 53 ${cx + 7} 57Q${cx + 6} 67 ${cx} 68Q${cx - 6} 67 ${cx - 7} 58Z" fill="#1a0008"/>
        <ellipse cx="${cx}" cy="61" rx="4.4" ry="6" fill="none" ${ln('#ff2a4a', 1.6)}/><ellipse cx="${cx}" cy="61" rx="1.6" ry="4" fill="#ff2a4a"/>
        <path d="M${cx - 8.5} 59.5Q${cx - 1} 51.5 ${cx + 8.5} 57" fill="none" ${ln(INK, 2.4)}/>`).join(''),
      back:`<ellipse cx="60" cy="11" rx="26" ry="5" fill="none" ${ln('#ff2a4a', 2.6)}/>
        <path d="M32 62Q28 20 60 17Q92 20 88 62L84 76L36 76Z" fill="#f4f6ff" ${ln(INK)}/>`,
      body:`<path d="M12 120Q16 100 40 96L60 104L80 96Q104 100 108 120Z" fill="#2d2f3d" ${ln(INK)}/>
        <path d="M60 104V120M40 96L46 120M80 96L74 120" ${ln('#ff2a4a', 1.4)}/>`,
      mouth:`<path d="M56 80H64" ${ln(INK, 1.1)}/><path d="M40 64L44 66V72M80 64L76 66V72M60 85V91" fill="none" ${ln('#8f98b8', 1)}/>`,
      front:`<path d="M34 56Q32 20 60 19Q88 20 86 56L80 34L74 48L68 30L60 46L56 28L48 44L44 32L38 46Z" fill="#f4f6ff" ${ln(INK)}/>
        <path d="M68 30L74 48M56 28L60 46" ${ln('#ff2a4a', 1.4)} opacity=".8"/>
        <path d="M50 94v4M52 94v4M55 94v4M56.5 94v4M59 94v4M62 94v4M63.5 94v4M66 94v4M69 94v4" ${ln(INK, .9)}/>
        <circle cx="60" cy="11" r="2" fill="#ff2a4a"/><path d="M36 70h-6v10" fill="none" ${ln('#ff2a4a', 1)} opacity=".7"/>` }) },
  { id:'vanta', name:'VANTA', lvl:5, color:'#b14dff', cps:5.6, err:.015, pause:.05,
    bio:'The phantom behind the 2079 Harbor Blackout. Gone for ten years, until NULL\'s mainframe started receiving messages signed with a fox.',
    dossier:{ Origin:"NOVA's old red-team partner. When NOVA turned white-hat, VANTA kept the zero-days and disappeared.", Specialty:'Elite tradecraft: sed, awk, regex, remoting. The fastest hands in Neon Harbor.', Quirk:'Wears a kitsune mask so no camera can match a face. Leaves a paper fox at every scene.', Weakness:'Impatient. Survive the first minute with a clean combo and the heat ramp hurts VANTA too.' },
    start:'NOVA sends a student? How sentimental. Show me what she taught you.', win:'Tell NOVA the fox says hello.', lose:'...Not bad. Maybe NOVA was right about you.',
    svg:anime({ id:'vanta', bg:'#1a0a2e', glow:'#b14dff', skin:'#f3dccb', shade:'#d3b3a0', iris:'#b14dff',
      back:`<path d="M28 60Q24 16 60 14Q96 16 92 60L98 118L22 118Z" fill="#e9e4ff" ${ln(INK)}/>
        <path d="M23 104L22 118H36ZM97 104L98 118H84Z" fill="#b14dff"/>`,
      body:`<path d="M10 120Q14 96 38 90L60 100L82 90Q106 96 110 120Z" fill="#1c1030" ${ln(INK)}/>
        <path d="M40 86L44 100L60 106L76 100L80 86L72 94L60 97L48 94Z" fill="#2c1a4f" ${ln(INK)}/><path d="M44 100L60 106L76 100" fill="none" ${ln('#b14dff', 1.8)}/>`,
      mouth:`<path d="M57 80Q62 82 66 78" fill="none" ${ln(INK, 1.2)}/>`,
      front:`<path d="M37 44Q48 39 60 43L60 79Q50 81 42 73Q37 62 37 44Z" fill="#f7f3ff" ${ln(INK)}/>
        <path d="M42 59Q49 54 56 58Q50 63 42 59Z" fill="#b14dff" ${ln(INK, 1)}/><circle cx="50" cy="58.6" r="1.2" fill="#fff"/>
        <path d="M41 50Q46 53 52 50M44 69l7-2M45 73l6-2" fill="none" ${ln('#ff2a4a', 1.4)}/>
        <path d="M40 34L33 12L51 27Z" fill="#f7f3ff" ${ln(INK)}/><path d="M39.5 29L36 18L46 26Z" fill="#ff2a4a"/>
        <path d="M34 54Q32 20 60 18Q88 20 86 54L80 36L74 50L68 32L62 48L58 30L52 45L47 34L42 46Z" fill="#e9e4ff" ${ln(INK)}/>
        <path d="M66 26Q76 28 80 36" fill="none" ${ln('#fff', 2)} opacity=".8"/><path d="M68 32L74 50" ${ln('#b14dff', 1.6)}/>
        <path d="M100 28l5 3v6l-5 3-5-3v-6zM15 44l4 2.4v4.8l-4 2.4-4-2.4v-4.8z" fill="none" ${ln('#b14dff', 1.4)}/>` }) },
  { id:'overseer', name:'OVERSEER', lvl:5, color:'#ffcf5a', cps:5.9, err:.014, pause:.045,
    bio:"The lab mainframe's own supervisor process. It graded every match you ever played. Now it plays you.",
    dossier:{ Origin:"The access-control core of Neon Harbor's training range — it signs every flag you have ever captured.", Specialty:'Operator-tier: crypto, protocols, signed requests, near-perfect timing.', Quirk:'Speaks in audit-log entries and refers to you only by session id.', Weakness:'Bound by its own rate limiter: enough back-to-back exploits throttle it.' },
    start:'SESSION AUTHENTICATED. BEGINNING FINAL EVALUATION.', win:'EVALUATION COMPLETE. ACCESS: DENIED.', lose:'ANOMALY. PRIVILEGES ESCALATED. ...WELL PLAYED.',
    svg:anime({ id:'overseer', bg:'#15130a', glow:'#ffcf5a', skin:'#eef1f8', shade:'#c3c8db', iris:'#ffcf5a', brows:'flat',
      back:`<path d="M30 60Q26 16 60 14Q94 16 90 60L94 112L26 112Z" fill="#f4f6ff" ${ln(INK)}/><path d="M26 104L24 118H40ZM94 104L96 118H80Z" fill="#ffcf5a"/>`,
      body:`<path d="M10 120Q14 98 38 94L60 104L82 94Q106 98 110 120Z" fill="#20202e" ${ln(INK)}/><path d="M50 100V118M70 100V118" ${ln('#ffcf5a', 1.4)}/><path d="M60 104L56 120H64Z" fill="#ffcf5a" ${ln(INK, 1)}/>`,
      mouth:`<path d="M55 80H65" ${ln(INK, 1.2)}/>`,
      front:`<path d="M30 40L34 22L44 32L52 16L60 30L68 16L76 32L86 22L90 40L82 34L74 42L66 32L60 42L54 32L46 42L38 34Z" fill="#ffcf5a" ${ln(INK)}/>
        <path d="M34 52Q33 22 60 20Q87 22 86 52" fill="none" ${ln('#e8d49a', 2.4)}/>
        <circle cx="60" cy="11" r="3" fill="#ffcf5a" ${ln(INK, 1)}/><path d="M60 14V20" ${ln('#ffcf5a', 1.4)}/>
        <path d="M44 60h10M66 60h10" ${ln('#ffcf5a', 1.4)}/>` }) },
];
RIVALS.forEach(r => { r.img = portrait(r.id, r.svg); });
