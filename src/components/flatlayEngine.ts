// Flat-lay mockup engine. Builds the inner SVG markup for an outfit board
// (viewBox 0 0 260 290). Ported from the original single-page lookbook.
// No logos or brand marks are drawn anywhere.
import { pieceById } from '../data';
import type { ColorValue, Outfit, Slot } from '../data/types';

const hx = (h: string) => {
  const s = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(s.substr(i, 2), 16));
};
/** Shade a hex color: p < 0 darkens, p > 0 lightens. Non-hex passes through. */
export const sh = (h: string, p: number): string => {
  if (!h || h[0] !== '#') return h;
  const c = hx(h).map((v) => Math.round(p < 0 ? v * (1 + p) : v + (255 - v) * p));
  return '#' + c.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
};
const lum = (h: string) => {
  const [r, g, b] = hx(h);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const split = (v: ColorValue): [string, string | null] => (typeof v === 'string' ? [v, null] : [v.base, v.stripe]);
const col = (s: Slot) => pieceById[s.piece].colors[s.color];
const kind = (s: Slot) => pieceById[s.piece].drawKind;
const J = 'stroke-linejoin="round" stroke-linecap="round"';

function top(o: Outfit, u: string): string {
  const k = kind(o.top);
  const [c, stripe] = split(col(o.top));
  const d = sh(c, -0.16), l = sh(c, 0.14), s = `stroke="${sh(c, -0.32)}" stroke-opacity=".55" stroke-width="1"`;
  const sleeves = `<path d="M52,40 L30,50 L14,106 L32,111 L48,66 Z" fill="${c}" ${s} ${J}/><path d="M138,40 L160,50 L176,106 L158,111 L142,66 Z" fill="${c}" ${s} ${J}/>`;
  const cuffs = `<path d="M14,106 L32,111 L30,118 L12,113 Z M176,106 L158,111 L160,118 L178,113 Z" fill="${d}"/>`;
  const body = `<path d="M52,40 Q95,32 138,40 L144,112 L46,112 Z" fill="${c}" ${s} ${J}/>`;
  const fold = `<path d="M50,66 Q95,72 140,66" fill="none" stroke="${sh(c, -0.08)}" stroke-width="6" opacity=".5"/>`;
  const hem = `<path d="M46,112 L144,112 L143,120 L47,120 Z" fill="${d}"/>`;
  const neck = `<path d="M77,38 Q95,52 113,38" fill="none" stroke="${d}" stroke-width="5" ${J}/>`;
  const hood = `<path d="M68,42 C62,6 128,6 122,42 Q95,50 68,42 Z" fill="${sh(c, -0.05)}" ${s}/><path d="M78,40 C76,18 114,18 112,40 Q95,46 78,40 Z" fill="${sh(c, -0.3)}"/>`;
  const strings = `<path d="M88,44 L86,64 M102,44 L104,64" stroke="${l}" stroke-width="1.8" ${J}/><circle cx="86" cy="65" r="1.6" fill="${l}"/><circle cx="104" cy="65" r="1.6" fill="${l}"/>`;
  const pocket = `<path d="M68,84 L122,84 L128,110 L62,110 Z" fill="${sh(c, -0.03)}" stroke="${sh(c, -0.22)}" stroke-width="1"/>`;
  const zipLine = `<path d="M95,45 L95,120" stroke="${lum(c) > 0.5 ? sh(c, -0.4) : sh(c, 0.35)}" stroke-width="2"/>`;
  const longBody = `<path d="M54,40 L34,50 L20,110 L34,113 L50,66 Z" fill="${c}" ${s} ${J}/><path d="M136,40 L156,50 L170,110 L156,113 L140,66 Z" fill="${c}" ${s} ${J}/><path d="M54,40 Q95,32 136,40 L141,118 L49,118 Z" fill="${c}" ${s} ${J}/>`;
  const teeNeck = `<path d="M79,38 Q95,50 111,38" fill="none" stroke="${d}" stroke-width="4" ${J}/>`;
  const under = o.whiteTeeUnder ? `<path d="M49,110 L141,110 L141,126 L49,126 Z" fill="#f8f8f6" stroke="#d6d6d2" stroke-width="1"/>` : '';
  let x: string;

  if (k === 'flannel') {
    const pl = stripe || sh(c, -0.4);
    x = longBody;
    let g = '';
    for (let y = 46; y < 120; y += 14) g += `<rect x="10" y="${y}" width="170" height="4" fill="${pl}" opacity=".55"/>`;
    for (let xx = 20; xx < 175; xx += 14) g += `<rect x="${xx}" y="36" width="4" height="84" fill="${pl}" opacity=".45"/>`;
    x += `<g clip-path="url(#cr${u})">${g}</g><path d="M95,44 L95,118" stroke="${sh(c, -0.35)}" stroke-width="1.2"/>`
      + [56, 72, 88, 104].map((cy) => `<circle cx="98" cy="${cy}" r="1.5" fill="#eee"/>`).join('')
      + `<path d="M76,36 L95,48 L86,58 Z M114,36 L95,48 L104,58 Z" fill="${c}" stroke="${sh(c, -0.35)}" stroke-width="1"/><rect x="62" y="60" width="18" height="16" rx="2" fill="none" stroke="${sh(c, -0.35)}" stroke-width="1"/>`;
  } else if (k === 'denimjkt' || k === 'leather' || k === 'puffer') {
    const tee = `<path d="M82,38 L108,38 L110,120 L80,120 Z" fill="#f6f6f4" stroke="#d6d6d2" stroke-width="1"/>`;
    x = sleeves + `<path d="M52,40 Q95,32 138,40 L144,120 L46,120 Z" fill="${c}" ${s} ${J}/>` + (k === 'puffer' ? '' : tee) + cuffs;
    if (k === 'puffer') {
      let q = '';
      for (let y = 52; y < 120; y += 13) q += `M48,${y} Q95,${y + 4} 142,${y} `;
      x += `<path d="${q}" fill="none" stroke="${sh(c, -0.3)}" stroke-width="1.3"/><path d="M95,44 L95,120" stroke="${sh(c, 0.3)}" stroke-width="2"/>`
        + `<path d="M68,42 C62,6 128,6 122,42 Q95,50 68,42 Z" fill="${sh(c, -0.05)}" ${s}/><path d="M74,40 C72,14 118,14 116,40" fill="none" stroke="#d9d2c4" stroke-width="7" stroke-linecap="round"/>`;
    } else {
      x += `<path d="M82,38 L95,58 L80,120 M108,38 L95,58 L110,120" fill="none" stroke="${sh(c, -0.3)}" stroke-width="1"/>`;
      if (k === 'denimjkt')
        x += `<path d="M60,58 L78,58 L78,74 L60,74 Z M112,58 L130,58 L130,74 L112,74 Z" fill="none" stroke="${sh(c, 0.3)}" stroke-width="1.2" stroke-dasharray="2 2"/><path d="M50,100 L80,100 M110,100 L140,100" stroke="${sh(c, 0.3)}" stroke-width="1.2" stroke-dasharray="2 2"/>`
          + `<path d="M72,40 C66,14 124,14 118,40" fill="none" stroke="#9fa1a5" stroke-width="9" stroke-linecap="round"/>`;
      else
        x += `<path d="M70,34 L95,46 L82,64 Z M120,34 L95,46 L108,64 Z" fill="#ece5d6" stroke="#cfc6b4" stroke-width="1"/><rect x="58" y="86" width="16" height="2.5" fill="${sh(c, 0.25)}"/><rect x="116" y="86" width="16" height="2.5" fill="${sh(c, 0.25)}"/>`;
    }
  } else if (k === 'wind') {
    const acc2 = stripe || sh(c, -0.3);
    x = sleeves + body + cuffs + hem
      + `<path d="M46,80 L95,62 L144,80 L144,94 L95,76 L46,94 Z" fill="${acc2}"/><path d="M14,92 L48,78 L48,90 L18,104 Z M176,92 L142,78 L142,90 L172,104 Z" fill="${acc2}"/>`
      + hood + zipLine;
  } else if (k === 'hoodie' || k === 'waffle' || k === 'zip' || k === 'sherpa') {
    const isSplit = k === 'zip' || k === 'sherpa';
    x = sleeves + body + fold + hem + cuffs
      + (isSplit ? `<path d="M64,86 L90,86 L90,110 L62,110 Z M100,86 L126,86 L128,110 L100,110 Z" fill="${sh(c, -0.03)}" stroke="${sh(c, -0.22)}" stroke-width="1"/>` : pocket)
      + hood + strings;
    if (isSplit) x += zipLine;
    if (k === 'waffle') x += `<rect x="12" y="8" width="168" height="114" fill="url(#wf${u})" clip-path="url(#cl${u})"/>`;
    if (k === 'sherpa') x += `<rect x="12" y="8" width="168" height="114" fill="url(#sp${u})" clip-path="url(#cl${u})"/>`;
  } else if (k === 'crew' || k === 'mock' || k === 'qzip' || k === 'sweater') {
    x = sleeves + body + fold + hem + cuffs + neck;
    if (k === 'mock' || k === 'qzip') x += `<path d="M79,30 L111,30 L113,44 Q95,50 77,44 Z" fill="${d}" ${s}/>`;
    if (k === 'qzip') {
      const z = lum(c) > 0.5 ? sh(c, -0.45) : sh(c, 0.45);
      x += `<path d="M95,31 L95,68" stroke="${z}" stroke-width="2"/><rect x="93" y="64" width="4" height="7" rx="1.5" fill="${z}"/>`;
    }
    if (k === 'sweater')
      x += `<path d="M72,50 q-5,8 0,15 q5,8 0,15 q-5,8 0,15 M95,52 q-5,8 0,15 q5,8 0,15 q-5,8 0,15 M118,50 q-5,8 0,15 q5,8 0,15 q-5,8 0,15" fill="none" stroke="${sh(c, -0.13)}" stroke-width="2.2"/>`;
  } else if (k === 'tee' || k === 'polo') {
    x = `<path d="M54,40 L28,50 L20,76 L42,82 L52,62 Z" fill="${c}" ${s} ${J}/><path d="M136,40 L162,50 L170,76 L148,82 L138,62 Z" fill="${c}" ${s} ${J}/><path d="M54,40 Q95,32 136,40 L141,118 L49,118 Z" fill="${c}" ${s} ${J}/>`;
    x += k === 'tee'
      ? teeNeck
      : `<path d="M95,46 L95,66" stroke="${d}" stroke-width="1.6"/><circle cx="95" cy="54" r="1.6" fill="${l}"/><circle cx="95" cy="61" r="1.6" fill="${l}"/><path d="M78,36 L95,50 L84,57 Z M112,36 L95,50 L106,57 Z" fill="${sh(c, -0.05)}" ${s}/>`;
  } else {
    // ls, henley, rugby
    x = longBody;
    if (k === 'rugby' && stripe) {
      let st = '';
      for (let y = 44; y < 120; y += 16) st += `<rect x="10" y="${y}" width="170" height="8" fill="${stripe}"/>`;
      x += `<g clip-path="url(#cr${u})">${st}</g>`;
    }
    if (k === 'rugby')
      x += `<path d="M92,44 L92,66 L98,66 L98,44 Z" fill="#f4f2ec"/><circle cx="95" cy="52" r="1.4" fill="#c9c4b8"/><circle cx="95" cy="60" r="1.4" fill="#c9c4b8"/><path d="M76,36 L95,48 L86,58 Z M114,36 L95,48 L104,58 Z" fill="#f4f2ec" stroke="#cfcac0" stroke-width="1"/>`;
    else if (k === 'henley')
      x += teeNeck + `<path d="M95,44 L95,68" stroke="${d}" stroke-width="1.6"/><circle cx="95" cy="52" r="1.7" fill="${l}"/><circle cx="95" cy="60" r="1.7" fill="${l}"/>`;
    else x += teeNeck;
  }
  return under + x;
}

const WIDTH: Record<string, [number, number]> = {
  track: [52, 138], sweat: [52, 138], jean: [50, 140], ultra: [44, 146], twill: [52, 138],
  chino: [58, 132], cargo: [50, 140], cord: [50, 140],
};

function bottom(o: Outfit, u: string): string {
  const k = kind(o.bottom);
  const c = split(col(o.bottom))[0];
  const camo = c === 'camo';
  const base = camo ? '#bdbebf' : c;
  const fill = camo ? `url(#cm${u})` : c;
  const d = sh(base, -0.18), s = `stroke="${sh(base, -0.32)}" stroke-opacity=".55" stroke-width="1"`;
  let x: string;
  if (k === 'jogger')
    x = `<path d="M59,136 L131,136 L126,256 L102,256 L95,170 L88,256 L64,256 Z" fill="${fill}" ${s} ${J}/><path d="M64,256 L88,256 L88,268 L64,268 Z M102,256 L126,256 L126,268 L102,268 Z" fill="${d}"/>`;
  else {
    const [a, b] = WIDTH[k];
    x = `<path d="M59,136 L131,136 L${b},270 L101,270 L95,${k === 'chino' ? 166 : 172} L89,270 L${a},270 Z" fill="${fill}" ${s} ${J}/>`;
  }
  const elastic = k === 'sweat' || k === 'jogger' || k === 'twill' || k === 'track';
  if (k === 'track') x += `<path d="M57,140 L50,268 M61,140 L54.5,268 M133,140 L140,268 M129,140 L135.5,268" stroke="#f2f2f2" stroke-width="1.6"/>`;
  x += `<path d="M59,126 L131,126 L131,137 L59,137 Z" fill="${elastic ? d : sh(base, -0.07)}" ${s}/>`;
  if (elastic)
    x += `<path d="M70,129.5 L120,129.5 M70,133 L120,133" stroke="${sh(base, -0.3)}" stroke-width=".7"/><path d="M92,137 L90,151 M98,137 L100,151" stroke="${sh(base, 0.4)}" stroke-width="1.5" ${J}/>`;
  else
    x += `<path d="M68,126 L68,137 M84,126 L84,137 M106,126 L106,137 M122,126 L122,137" stroke="${sh(base, -0.3)}" stroke-width="1.8"/><circle cx="95" cy="131.5" r="2" fill="${sh(base, -0.35)}"/>`;
  const denim = k === 'jean' || k === 'ultra';
  if (denim || k === 'cargo' || k === 'cord')
    x += `<path d="M62,139 Q72,150 80,139 M128,139 Q118,150 110,139 M95,137 Q100,152 95,166" fill="none" stroke="${sh(base, denim ? 0.32 : -0.22)}" stroke-width="1.1" ${denim ? 'stroke-dasharray="2 2"' : ''}/>`;
  if (k === 'chino' || k === 'twill')
    x += `<path d="M64,139 L72,160 M126,139 L118,160 M74,176 L72,268 M116,176 L118,268" fill="none" stroke="${sh(base, -0.16)}" stroke-width="1"/>`;
  if (k === 'sweat') x += `<path d="M63,140 L70,166 M127,140 L120,166" stroke="${sh(base, -0.16)}" stroke-width="1"/>`;
  if (k === 'cargo')
    x += `<path d="M48,188 L70,188 L69,222 L49,222 Z M120,188 L142,188 L141,222 L121,222 Z" fill="${sh(base, -0.04)}" ${s}/><path d="M48,196 L70,196 M120,196 L142,196" stroke="${sh(base, -0.3)}" stroke-width="1"/>`;
  if (k === 'cord') {
    let l = '';
    for (let xx = 54; xx < 140; xx += 4.5) l += `M${xx},140 L${xx + (xx < 95 ? -4 : 4)},268 `;
    x += `<path d="${l}" stroke="${sh(base, -0.1)}" stroke-width="1" clip-path="url(#cb${u})"/>`;
  }
  if (denim) x += `<path d="M${WIDTH[k][0] + 3},263 L90,263 M100,263 L${WIDTH[k][1] - 3},263" stroke="${sh(base, 0.28)}" stroke-width="1" stroke-dasharray="2 2"/>`;
  return x;
}

function shoe(o: Outfit, u: string, dx: number, dy: number): string {
  const k = kind(o.shoes);
  const c = split(col(o.shoes))[0];
  const g = 'stroke="#8a8c91" stroke-opacity=".7" stroke-width="1"';
  const up = `<path d="M2,16 C2,6 10,0 20,2 L34,6 C46,8 58,10 62,16 L62,20 L2,20 Z" fill="${c}" ${g} ${J}/>`;
  const lace = `<path d="M24,6 L26,10 M29,7 L31,11 M34,8 L36,12" stroke="#a3a5aa" stroke-width="1.1"/>`;
  let x: string;
  if (k === 'golf')
    x = `<path d="M2,16 C2,6 10,0 20,2 L34,6 C46,8 58,10 62,16 L62,20 L2,20 Z" fill="#f7f7f5" ${g} ${J}/><path d="M18,3 L34,6 L38,20 L20,20 Z" fill="#e4e5e7" stroke="#b9bbbf" stroke-width=".8"/><path d="M44,10 C52,11 58,13 60,16" fill="none" stroke="#c4c6ca" stroke-width="1.4" stroke-dasharray="1 2"/><path d="M0,20 L64,20 L64,25 L0,25 Z" fill="#3a3b3f"/><path d="M8,25 l2,3 l2,-3 M24,25 l2,3 l2,-3 M44,25 l2,3 l2,-3 M56,25 l2,3 l2,-3" fill="#3a3b3f" stroke="#3a3b3f"/><path d="M24,6 L26,10 M29,7 L31,11" stroke="#a3a5aa" stroke-width="1.1"/>`;
  else if (k === 'af1')
    x = up + `<path d="M0,20 L64,20 Q64,28 58,28 L4,28 Q0,28 0,20 Z" fill="#fff" ${g}/><path d="M2,24 L62,24" stroke="#d3d5d9" stroke-width="1"/><path d="M14,17 Q30,9 44,17" fill="none" stroke="#d8dade" stroke-width="2"/><path d="M50,13 h.1 M53,14 h.1 M56,15 h.1" stroke="#c4c6ca" stroke-width="1.6" stroke-linecap="round"/>` + lace;
  else if (k === 'samba')
    x = up + `<path d="M44,9 C52,11 60,13 62,16 L62,19 L44,19 Z" fill="#dcdad3"/><path d="M4,9 L12,7 L12,19 L4,19 Z" fill="#1e1f22"/><path d="M20,18 L30,6 M24,18 L34,7 M28,18 L38,8" stroke="#1e1f22" stroke-width="2.2"/><path d="M0,20 L64,20 L64,24 Q64,26 62,26 L2,26 Q0,26 0,24 Z" fill="#b58457"/>` + lace;
  else {
    const dark = c === '#26272a';
    const ac = dark ? '#c7c9cc' : c === '#9a9ca0' ? '#f2f2f2' : '#a4a8ae';
    x = up + `<path d="M8,18 Q24,4 48,12" fill="none" stroke="${ac}" stroke-width="3" stroke-linecap="round"/><path d="M0,19 L64,19 L64,24 L0,24 Z" fill="${dark ? '#dcdcdc' : '#f6f6f6'}" ${g}/><path d="M0,24 L64,24 L62,28 L2,28 Z" fill="${dark ? '#26272a' : '#cdd0d4'}"/>` + lace;
  }
  return `<g transform="translate(${dx},${dy})" filter="url(#ds${u})">${x}</g>`;
}

function extras(o: Outfit, u: string): string {
  let x = '';
  const has = (id: string) => o.extras.find((a) => a.piece === id);
  const f = `filter="url(#ds${u})"`;
  const cp = has('cap'), bn = has('beanie') || has('titBeanie'), bg = has('jester'), sk = has('socks');
  let y = 16;
  if (cp) {
    const c = split(col(cp))[0];
    x += `<g transform="translate(188,${y})" ${f}><path d="M0,24 C0,6 12,0 26,0 C40,0 50,8 50,24 Z" fill="${c}" stroke="${sh(c, -0.3)}" stroke-opacity=".6"/><path d="M14,4 Q18,14 18,24 M38,4 Q34,14 34,24" fill="none" stroke="${sh(c, -0.15)}" stroke-width="1"/><path d="M36,21 Q56,19 64,27 Q48,32 30,25 Z" fill="${sh(c, -0.12)}" stroke="${sh(c, -0.3)}" stroke-opacity=".6"/><circle cx="26" cy="1.5" r="2.4" fill="${sh(c, -0.2)}"/></g>`;
    y = 60;
  }
  if (bn) {
    const bc = split(col(bn))[0];
    const patch = bn.piece === 'titBeanie' ? `<rect x="16" y="31" width="18" height="7" rx="1.5" fill="${lum(bc) > 0.5 ? '#1e1f22' : '#f2f2f2'}" opacity=".85"/>` : '';
    x += `<g transform="translate(194,${y - 4})" ${f}><path d="M0,30 C0,4 50,4 50,30 Z" fill="${bc}" stroke="${sh(bc, -0.25)}" stroke-opacity=".5"/><path d="M-2,26 L52,26 L52,42 Q52,44 50,44 L0,44 Q-2,44 -2,42 Z" fill="${sh(bc, -0.08)}"/><path d="M4,28 L4,42 M10,28 L10,42 M16,28 L16,42 M22,28 L22,42 M28,28 L28,42 M34,28 L34,42 M40,28 L40,42 M46,28 L46,42" stroke="${sh(bc, -0.18)}"/>${patch}</g>`;
    y = 60;
  }
  if (bg) {
    x += `<g transform="translate(192,${y + 6})" ${f}><path d="M20,8 Q29,-3 38,8" fill="none" stroke="#232427" stroke-width="3" stroke-linecap="round"/><rect x="0" y="6" width="58" height="84" rx="18" fill="#606268"/><path d="M6,30 Q29,20 52,30" fill="none" stroke="#45474c" stroke-width="1.4"/><rect x="7" y="42" width="44" height="42" rx="12" fill="#26272a"/><path d="M12,50 Q29,44 46,50" fill="none" stroke="#45474c" stroke-width="1.2"/><rect x="42" y="47" width="3" height="8" rx="1" fill="#9a9ca1"/><rect x="40" y="24" width="3" height="8" rx="1" fill="#2b2c30"/></g>`;
    y += 104;
  }
  if (sk) {
    const sock = (tx: number, ty: number) =>
      `<g transform="translate(${tx},${ty})" ${f}><path d="M0,0 L16,0 L16,28 Q16,36 26,38 L30,38 Q36,38 36,44 Q36,50 30,50 L6,50 Q0,50 0,42 Z" fill="#fbfbfa" stroke="#cfd0d3"/><path d="M1,4.5 L15,4.5 M1,8.5 L15,8.5" stroke="#e1e2e4"/><path d="M27,38.6 Q35,39 35.4,44" fill="none" stroke="#eaeaec" stroke-width="3"/></g>`;
    x += sock(194, y) + sock(208, y + 6);
  }
  return x;
}

function defs(u: string): string {
  return `<defs><filter id="ds${u}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.6" flood-color="#000" flood-opacity=".16"/></filter><pattern id="cm${u}" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#bdbebf"/><path d="M4,6 q8,-6 14,2 q4,8 -6,10 q-10,0 -8,-12Z M24,20 q10,-4 12,6 q-2,10 -12,6 q-6,-6 0,-12Z M6,28 q6,-2 8,4 q-2,6 -8,4Z" fill="#919294"/><path d="M20,2 q6,0 6,6 q-6,4 -8,-2Z M30,32 q6,0 4,6 q-6,0 -4,-6Z M2,18 q4,-2 6,2 q-4,4 -6,-2Z" fill="#e2e2e0"/></pattern><pattern id="wf${u}" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0,0 L5,0 M0,0 L0,5" stroke="rgba(0,0,0,.12)" stroke-width="1"/></pattern><pattern id="sp${u}" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.2" fill="rgba(255,255,255,.16)"/></pattern><clipPath id="cl${u}"><path d="M52,40 L30,50 L14,106 L32,111 L48,66 L46,112 L144,112 L142,66 L158,111 L176,106 L160,50 L138,40 Q95,32 52,40Z M68,42 C62,6 128,6 122,42Z"/></clipPath><clipPath id="cr${u}"><path d="M54,40 L34,50 L20,110 L34,113 L50,66 L49,118 L141,118 L140,66 L156,113 L170,110 L156,50 L136,40 Q95,32 54,40Z"/></clipPath><clipPath id="cb${u}"><path d="M59,137 L131,137 L140,270 L101,270 L95,172 L89,270 L50,270 Z"/></clipPath></defs>`;
}

/** Inner markup (no <svg> wrapper). `u` must be unique per rendered board. */
export function flatLayMarkup(o: Outfit, u: string): string {
  return `${defs(u)}<g filter="url(#ds${u})">${bottom(o, u)}${top(o, u)}</g>${extras(o, u)}${shoe(o, u, 170, 234)}${shoe(o, u, 184, 252)}`;
}

const TOP_NOUN: Record<string, string> = {
  hoodie: 'hoodie', waffle: 'waffle hoodie', zip: 'zip hoodie', sherpa: 'sherpa jacket', crew: 'crewneck',
  mock: 'mock neck', qzip: 'quarter-zip', sweater: 'sweater', tee: 'tee', polo: 'polo', ls: 'long-sleeve tee',
  henley: 'henley', rugby: 'rugby shirt', flannel: 'flannel', denimjkt: 'denim jacket', leather: 'leather jacket',
  puffer: 'puffer', wind: 'windbreaker',
};
const BOTTOM_NOUN: Record<string, string> = {
  sweat: 'loose sweatpants', jogger: 'joggers', jean: 'baggy jeans', ultra: 'ultra-baggy jeans', twill: 'twill pants',
  chino: 'chinos', cargo: 'cargo pants', cord: 'cords', track: 'track pants',
};
const SHOE_NOUN: Record<string, string> = {
  af1: 'white Air Force 1s', samba: 'Sambas', runner: 'New Balance 530s', golf: 'FootJoy golf shoes',
};

export function flatLayLabel(o: Outfit): string {
  const parts = [
    `${o.top.color} ${TOP_NOUN[kind(o.top)]}`,
    `${o.bottom.color} ${BOTTOM_NOUN[kind(o.bottom)]}`,
    SHOE_NOUN[kind(o.shoes)],
  ];
  return `${o.name}: ${parts.join(', ')}`;
}
