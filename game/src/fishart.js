// Realm of the Deep: detailed procedural SVG fish illustrations.
// One parameterized painter: body proportions, fin shapes and pattern
// overlays come from the species definition, so all 17 species read as
// distinct animals in the journal, catch panel and shop. No external assets.

const hex = c => '#' + c.toString(16).padStart(6, '0');

// deterministic pseudo-random from a seed string, so scales/spots are stable
function seeded(str) {
  let s = 2166136261;
  for (const ch of str) { s ^= ch.charCodeAt(0); s = Math.imul(s, 16777619); }
  return () => { s = Math.imul(s ^ (s >>> 15), 2246822519); s ^= s >>> 13; return ((s >>> 0) % 10000) / 10000; };
}

// mute a species color toward natural grey-olive so illustrations read
// like real fish, not flat cartoon fills (legendaries keep more chroma)
function mute(hexColor, amt = 0.34) {
  const n = parseInt(hexColor.slice(1), 16);
  const grey = ((n >> 16 & 255) * 0.35 + (n >> 8 & 255) * 0.45 + (n & 255) * 0.2);
  const mix = v => Math.round(v + (grey - v) * amt);
  return `rgb(${mix(n >> 16 & 255)},${mix(n >> 8 & 255)},${mix(n & 255)})`;
}
function shade(hexColor, f) {
  const n = parseInt(hexColor.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

// scale rows: overlapping arcs clipped to the body
function scaleRows(x0, x1, y0, y1, rnd, stroke, opacity) {
  let out = '';
  const stepX = 7.5, stepY = 5.6, r = 5.2;
  for (let y = y0, row = 0; y < y1; y += stepY, row++) {
    for (let x = x0 + (row % 2) * stepX * 0.5; x < x1; x += stepX) {
      out += `<path d="M ${x - r} ${y} A ${r} ${r} 0 0 0 ${x + r} ${y}" fill="none" stroke="${stroke}" stroke-width="0.8" opacity="${opacity}"/>`;
    }
  }
  return out;
}

function spots(x0, x1, y0, y1, count, rnd, fill, rMax, opacity) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
    const r = 1 + rnd() * rMax;
    out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(r * 1.35).toFixed(1)}" ry="${r.toFixed(1)}" fill="${fill}" opacity="${opacity}"/>`;
  }
  return out;
}

// species pattern overlays, drawn inside the body clip
function patternArt(sp, geo, rnd) {
  const { noseX, tailX, midY, depth } = geo;
  const top = midY - depth, bot = midY + depth;
  const [c1, c2, c3] = sp.colors.map(hex);
  let out = '';
  switch (sp.id) {
    case 'trout': // rainbow lateral band + dense speckles
      out += `<path d="M ${noseX + 6} ${midY + 2} C 60 ${midY - 4}, 110 ${midY + 5}, ${tailX} ${midY}" stroke="#e86a92" stroke-width="9" fill="none" opacity="0.75" stroke-linecap="round"/>`;
      out += `<path d="M ${noseX + 6} ${midY + 2} C 60 ${midY - 4}, 110 ${midY + 5}, ${tailX} ${midY}" stroke="#f2b04a" stroke-width="3.4" fill="none" opacity="0.8" stroke-linecap="round"/>`;
      out += spots(noseX + 8, tailX, top + 3, bot - 6, 90, rnd, '#2c3a2e', 1.7, 0.65);
      out += spots(noseX + 8, tailX, top + 3, midY, 26, rnd, '#c94a5a', 1.5, 0.7);
      break;
    case 'carp': // big golden scales, darker back
      out += `<rect x="0" y="${top - 4}" width="200" height="${depth * 0.9}" fill="${shade(c1, 0.72)}" opacity="0.55"/>`;
      out += scaleRows(noseX + 16, tailX, top + 6, bot, rnd, 'rgba(120,74,10,0.75)', 0.9);
      out += scaleRows(noseX + 16, tailX, top + 3, bot - 3, rnd, 'rgba(255,240,190,0.8)', 0.55);
      break;
    case 'bass': // dark lateral stripe + pale belly, mottled back
      out += `<path d="M ${noseX + 4} ${midY - 1} C 62 ${midY - 5}, 112 ${midY + 3}, ${tailX} ${midY - 1}" stroke="#24381e" stroke-width="7.5" fill="none" opacity="0.8" stroke-linecap="round"/>`;
      out += spots(noseX + 10, tailX, top + 2, midY - 4, 42, rnd, '#33482a', 3.2, 0.55);
      out += `<ellipse cx="86" cy="${bot - 2}" rx="62" ry="${depth * 0.52}" fill="#f4f6e2" opacity="0.65"/>`;
      break;
    case 'pike': // pale bean spots on olive
      out += spots(noseX + 14, tailX, top + 3, bot - 4, 80, rnd, '#e6eec0', 2.4, 0.85);
      out += `<rect x="0" y="${top - 4}" width="200" height="${depth * 0.8}" fill="${shade(c1, 0.8)}" opacity="0.5"/>`;
      break;
    case 'salmon': // silver sheen, dark back, sparse spots, pink flush
      out += `<rect x="0" y="${top - 4}" width="200" height="${depth * 1.05}" fill="#5d7d8c" opacity="0.75"/>`;
      out += `<path d="M ${noseX + 8} ${midY + 3} C 66 ${midY - 2}, 116 ${midY + 6}, ${tailX} ${midY + 1}" stroke="#e8a0a8" stroke-width="6" fill="none" opacity="0.45" stroke-linecap="round"/>`;
      out += spots(noseX + 12, tailX, top + 3, midY, 46, rnd, '#2e3c44', 1.8, 0.8);
      break;
    case 'catfish': // mottled slate, pale belly
      out += spots(noseX + 8, tailX, top + 2, bot - 4, 70, rnd, '#33333c', 4.2, 0.5);
      out += spots(noseX + 8, tailX, top + 4, bot - 4, 40, rnd, '#9a9a92', 3, 0.4);
      out += `<ellipse cx="92" cy="${bot}" rx="66" ry="${depth * 0.55}" fill="#d8d8c8" opacity="0.7"/>`;
      break;
    case 'clown': // orange with three white bands, black edging
      for (const [bx, bw] of [[34, 13], [78, 17], [126, 12]]) {
        out += `<path d="M ${bx} ${top - 6} Q ${bx + bw * 0.9} ${midY} ${bx} ${bot + 6} L ${bx + bw} ${bot + 6} Q ${bx + bw * 1.9} ${midY} ${bx + bw} ${top - 6} Z" fill="#ffffff"/>`;
        out += `<path d="M ${bx - 2.4} ${top - 6} Q ${bx + bw * 0.9 - 2.4} ${midY} ${bx - 2.4} ${bot + 6}" stroke="#1c1c22" stroke-width="2.6" fill="none"/>`;
        out += `<path d="M ${bx + bw + 2.4} ${top - 6} Q ${bx + bw * 1.9 + 2.4} ${midY} ${bx + bw + 2.4} ${bot + 6}" stroke="#1c1c22" stroke-width="2.6" fill="none"/>`;
      }
      break;
    case 'tang': // royal blue, black palette marking, yellow tail zone
      out += `<path d="M 40 ${midY - depth * 0.55} C 78 ${top + 2}, 128 ${top + 6}, ${tailX - 6} ${midY - 4} C 128 ${midY + 2}, 84 ${midY + depth * 0.3}, 52 ${midY + depth * 0.42} C 40 ${midY + 4}, 36 ${midY - depth * 0.2}, 40 ${midY - depth * 0.55} Z" fill="#101c3a" opacity="0.92"/>`;
      out += `<path d="M ${tailX - 26} ${top} L 200 ${top} L 200 ${bot} L ${tailX - 26} ${bot} Q ${tailX - 12} ${midY} ${tailX - 26} ${top} Z" fill="#f2d13c"/>`;
      break;
    case 'barracuda': // silver bars + dark back
      out += `<rect x="0" y="${top - 4}" width="200" height="${depth * 0.95}" fill="#4a6a72" opacity="0.8"/>`;
      for (let i = 0; i < 9; i++) {
        const x = 52 + i * 13;
        out += `<path d="M ${x} ${top + 2} L ${x + 5} ${bot - 4} L ${x + 10} ${bot - 4} L ${x + 6} ${top + 2} Z" fill="#33525c" opacity="0.55"/>`;
      }
      break;
    case 'grouper': // brown blotches + pale spots
      out += spots(noseX + 8, tailX, top + 2, bot - 3, 34, rnd, '#54382a', 7.5, 0.65);
      out += spots(noseX + 8, tailX, top + 3, bot - 3, 90, rnd, '#e8dcc0', 1.9, 0.8);
      break;
    case 'sailfish': // cobalt back, vertical bars, silver belly
      out += `<rect x="0" y="${top - 4}" width="200" height="${depth * 1.1}" fill="#1d4480" opacity="0.85"/>`;
      for (let i = 0; i < 10; i++) {
        const x = 48 + i * 12;
        out += `<path d="M ${x} ${top + 2} L ${x + 4} ${midY + depth * 0.5} L ${x + 8} ${midY + depth * 0.5} L ${x + 5} ${top + 2} Z" fill="#9fd4ee" opacity="0.5"/>`;
      }
      out += spots(noseX + 16, tailX, top + 3, midY + 4, 60, rnd, '#cfeaff', 1.5, 0.75);
      break;
    case 'manta': // dark wings, pale belly spots (drawn on the ray body)
      out += spots(46, 150, midY - depth, midY + depth, 60, rnd, '#dfeaf4', 2.6, 0.85);
      out += `<path d="M 30 ${midY} C 70 ${midY - depth * 0.7}, 130 ${midY - depth * 0.7}, 168 ${midY}" stroke="#8fa8c0" stroke-width="2.4" fill="none" opacity="0.7"/>`;
      break;
    case 'koi': // white silk, violet + rose patches, gold flecks
      out += `<path d="M 44 ${top + 4} C 66 ${top - 2}, 88 ${midY - 6}, 84 ${midY + 6} C 66 ${midY + 12}, 42 ${midY + 8}, 40 ${midY - 6} Z" fill="#b89ae8" opacity="0.85"/>`;
      out += `<path d="M 102 ${midY - 2} C 124 ${top + 2}, 146 ${midY - 8}, 144 ${midY + 8} C 126 ${midY + 16}, 102 ${midY + 12}, 100 ${midY + 2} Z" fill="#f0a8c8" opacity="0.8"/>`;
      out += `<circle cx="34" cy="${midY - depth * 0.42}" r="6.5" fill="#e86a92" opacity="0.9"/>`;
      out += spots(noseX + 10, tailX, top + 3, bot - 3, 70, rnd, '#ffe9a8', 1.6, 0.95);
      break;
    case 'eel': // translucent glow stripe along the flank
      out += `<path d="M ${noseX + 6} ${midY} C 60 ${midY - 9}, 118 ${midY + 9}, ${tailX} ${midY - 2}" stroke="#c8fff0" stroke-width="4.6" fill="none" opacity="0.95" stroke-linecap="round"/>`;
      out += spots(noseX + 10, tailX, top + 2, bot - 2, 80, rnd, '#eafff6', 1.7, 0.9);
      break;
    case 'angler': // abyssal violet, glowing photophores
      out += spots(noseX + 12, tailX, top + 4, bot - 3, 46, rnd, '#9ae8ff', 2.1, 0.95);
      out += spots(noseX + 8, tailX, top + 2, bot - 3, 30, rnd, '#17172e', 5, 0.6);
      break;
    case 'leviathan': // crystal facets + violet glow seams
      for (let i = 0; i < 8; i++) {
        const x = 40 + i * 15;
        out += `<path d="M ${x} ${bot} L ${x + 12} ${top + 4} L ${x + 20} ${bot} Z" fill="${i % 2 ? 'rgba(190,235,255,0.34)' : 'rgba(151,116,199,0.34)'}"/>`;
      }
      out += `<path d="M ${noseX + 8} ${midY + 2} C 70 ${midY - 6}, 122 ${midY + 7}, ${tailX} ${midY}" stroke="#d9c2ff" stroke-width="3" fill="none" opacity="0.95" stroke-linecap="round"/>`;
      out += spots(noseX + 12, tailX, top + 3, bot - 3, 60, rnd, '#eaf8ff', 1.7, 0.95);
      break;
    case 'deepjaw': // ancient stone scales + scars
      out += scaleRows(noseX + 18, tailX, top + 5, bot, rnd, 'rgba(24,22,38,0.8)', 0.9);
      out += scaleRows(noseX + 18, tailX, top + 2, bot - 3, rnd, 'rgba(232,220,200,0.55)', 0.6);
      for (let i = 0; i < 5; i++) {
        const x = 62 + i * 19, y = midY - depth * 0.4 + rnd() * depth * 0.7;
        out += `<path d="M ${x} ${y} l 12 7 M ${x + 3} ${y - 3} l 10 6" stroke="#e8dcc8" stroke-width="1.8" opacity="0.75" stroke-linecap="round"/>`;
      }
      break;
    default:
      out += spots(noseX + 8, tailX, top + 3, bot - 3, 40, rnd, shade(c1, 0.7), 2.4, 0.5);
  }
  // fine scale sheen over every species except the smooth ray/eel
  if (!sp.ray && !sp.eel && sp.id !== 'carp' && sp.id !== 'deepjaw') {
    out += scaleRows(noseX + 18, tailX, top + 7, bot - 2, rnd, 'rgba(255,255,255,0.35)', 0.5);
    out += scaleRows(noseX + 18, tailX, top + 10, bot, rnd, 'rgba(10,24,30,0.28)', 0.45);
  }
  return out;
}

// Full illustration. known=false renders the same detailed silhouette dark.
export function fishArtSVG(sp, known = true, uid = '') {
  const [lenF, depthF, tailF, finF, snoutF] = sp.body;
  const rawCols = sp.colors.map(hex);
  const [c1, c2, c3] = rawCols.map(c => mute(c, sp.legend ? 0.13 : 0.34));
  const rnd = seeded(sp.id);
  const midY = 52;
  const depth = sp.ray ? 30 : sp.eel ? 11 : 13 + depthF * 34;
  const noseX = sp.bill ? 30 : 16;
  const tailX = Math.min(162, 94 + lenF * 44);
  const pedY = Math.max(4.5, depth * 0.22); // caudal peduncle half-height
  const id = `fa-${sp.id}-${uid}`;
  const bodyFill = known ? `url(#${id}-body)` : `url(#${id}-dark)`;
  const finFill = known ? mute(rawCols[1], sp.legend ? 0.1 : 0.3) : '#232c38';
  const finEdge = known ? shade(c1, 0.62) : '#161d27';

  let bodyPath;
  if (sp.ray) {
    bodyPath = `M 22 ${midY} C 52 ${midY - depth - 6}, 118 ${midY - depth - 4}, 158 ${midY - 3}
      C 166 ${midY} 166 ${midY} 158 ${midY + 3} C 118 ${midY + depth + 4}, 52 ${midY + depth + 6}, 22 ${midY} Z`;
  } else if (sp.eel) {
    bodyPath = `M ${noseX} ${midY - 3} C 52 ${midY - depth - 7}, 96 ${midY + depth + 4}, ${tailX} ${midY - 4}
      L ${tailX + 8} ${midY - 1} C 100 ${midY + depth + 11}, 54 ${midY - depth + 2}, ${noseX + 2} ${midY + 5}
      C ${noseX - 3} ${midY + 2}, ${noseX - 3} ${midY - 1}, ${noseX} ${midY - 3} Z`;
  } else {
    const snout = snoutF > 0.85 ? 5 : 11; // pike/barracuda: long flat snout
    bodyPath = `M ${noseX} ${midY - snout * 0.32}
      C ${noseX + 14} ${midY - depth * 0.92}, 58 ${midY - depth}, 96 ${midY - depth * 0.86}
      C 122 ${midY - depth * 0.66}, ${tailX - 14} ${midY - pedY - 3}, ${tailX} ${midY - pedY}
      L ${tailX} ${midY + pedY}
      C ${tailX - 14} ${midY + pedY + 3}, 122 ${midY + depth * 0.66}, 96 ${midY + depth * 0.86}
      C 58 ${midY + depth}, ${noseX + 14} ${midY + depth * 0.92}, ${noseX} ${midY + snout * 0.42}
      C ${noseX - 4} ${midY + 2}, ${noseX - 4} ${midY - 2}, ${noseX} ${midY - snout * 0.32} Z`;
  }

  // forked tail with rays (flowing veil for koi, whip for ray/eel)
  const tailH = sp.ray ? 7 : depth * (0.95 + tailF * 0.75);
  let tail = '';
  if (sp.ray || sp.eel) {
    tail = `<path d="M ${tailX - 4} ${midY} C ${tailX + 18} ${midY - 3}, 188 ${midY + 7}, 197 ${midY + 12}"
      stroke="${finFill}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  } else {
    const veil = sp.id === 'koi' ? 1.35 : 1;
    const tx = Math.min(196, tailX + 34 * veil);
    tail = `<path d="M ${tailX - 3} ${midY - pedY}
        C ${tailX + 16} ${midY - tailH * 0.72}, ${tx - 8} ${midY - tailH}, ${tx} ${midY - tailH * 1.02}
        C ${tx - 12} ${midY - tailH * 0.4}, ${tx - 15} ${midY - tailH * 0.16}, ${tx - 17} ${midY}
        C ${tx - 15} ${midY + tailH * 0.16}, ${tx - 12} ${midY + tailH * 0.4}, ${tx} ${midY + tailH * 1.02}
        C ${tx - 8} ${midY + tailH}, ${tailX + 16} ${midY + tailH * 0.72}, ${tailX - 3} ${midY + pedY} Z"
        fill="${finFill}" opacity="0.78" stroke="${finEdge}" stroke-width="1.3"/>`;
    for (let i = -6; i <= 6; i++) {
      tail += `<path d="M ${tailX} ${midY} Q ${tailX + 16} ${midY + i * tailH * 0.13} ${tx - 5} ${midY + i * tailH * 0.155}" stroke="${finEdge}" stroke-width="0.7" fill="none" opacity="0.5"/>`;
    }
    if (sp.id === 'trout' || sp.id === 'salmon') tail += spots(tailX + 4, tx - 6, midY - tailH * 0.8, midY + tailH * 0.8, 22, rnd, '#2c3a2e', 1.5, 0.7);
  }

  // dorsal + anal fins (sailfish gets the great sail, koi a flowing dorsal)
  let fins = '';
  if (!sp.ray && !sp.eel) {
    const dH = sp.id === 'sailfish' ? depth * 1.9 : depth * (0.42 + finF * 0.5);
    const dX0 = sp.id === 'sailfish' ? 44 : 58, dX1 = tailX - 16;
    fins += `<path d="M ${dX0} ${midY - depth * 0.82}
      C ${dX0 + 14} ${midY - depth * 0.82 - dH}, ${dX1 - 22} ${midY - depth * 0.7 - dH * 0.82}, ${dX1} ${midY - depth * 0.52}
      C ${dX1 - 30} ${midY - depth * 0.78}, ${dX0 + 26} ${midY - depth * 0.9}, ${dX0} ${midY - depth * 0.82} Z"
      fill="${finFill}" opacity="0.8" stroke="${finEdge}" stroke-width="1.3"/>`;
    for (let i = 0; i < 11; i++) {
      const x = dX0 + 6 + i * ((dX1 - dX0 - 12) / 10);
      fins += `<path d="M ${x} ${midY - depth * 0.84} L ${x + 4} ${midY - depth * 0.84 - dH * (0.86 - Math.abs(i - 2.5) * 0.13)}" stroke="${finEdge}" stroke-width="0.7" opacity="0.45"/>`;
    }
    if (sp.id === 'sailfish') fins += spots(dX0 + 8, dX1 - 8, midY - depth - dH * 0.8, midY - depth * 0.85, 42, rnd, '#cfeaff', 1.7, 0.9);
    const aH = depth * 0.52;
    fins += `<path d="M ${tailX - 44} ${midY + depth * 0.72}
      C ${tailX - 30} ${midY + depth * 0.72 + aH}, ${tailX - 14} ${midY + depth * 0.6 + aH * 0.7}, ${tailX - 8} ${midY + depth * 0.4}
      C ${tailX - 26} ${midY + depth * 0.66}, ${tailX - 38} ${midY + depth * 0.74}, ${tailX - 44} ${midY + depth * 0.72} Z"
      fill="${finFill}" opacity="0.78" stroke="${finEdge}" stroke-width="1.2"/>`;
    // pectoral fin, swept back with rays
    const px = noseX + 30, py = midY + depth * 0.34;
    fins += `<path d="M ${px} ${py} C ${px + 16} ${py + 3}, ${px + 26} ${py + depth * 0.62}, ${px + 24} ${py + depth * 0.86}
      C ${px + 12} ${py + depth * 0.6}, ${px + 3} ${py + depth * 0.34}, ${px} ${py} Z"
      fill="${finFill}" opacity="0.82" stroke="${finEdge}" stroke-width="1.2"/>`;
    for (let i = 0; i < 7; i++) {
      fins += `<path d="M ${px + 2} ${py + 2} L ${px + 11 + i * 2.1} ${py + depth * (0.44 + i * 0.065)}" stroke="${finEdge}" stroke-width="0.65" opacity="0.5"/>`;
    }
  }

  // head detail: eye, gill arc, mouth, species extras
  const eyeX = noseX + (sp.ray ? 30 : 17), eyeY = midY - depth * 0.3;
  let head = '';
  if (known) {
    head += `<ellipse cx="${eyeX}" cy="${eyeY - 3.4}" rx="5.2" ry="2.2" fill="${shade(c1, 0.6)}" opacity="0.5"/>
      <circle cx="${eyeX}" cy="${eyeY}" r="3.7" fill="${sp.legend ? '#6a54a8' : '#7a6438'}"/>
      <circle cx="${eyeX}" cy="${eyeY}" r="2.9" fill="${sp.legend ? '#4a3480' : '#54431f'}"/>
      <circle cx="${eyeX}" cy="${eyeY}" r="1.85" fill="#0c1014"/>
      <circle cx="${eyeX - 1}" cy="${eyeY - 1.25}" r="0.8" fill="#ffffff" opacity="0.95"/>
      <circle cx="${eyeX}" cy="${eyeY}" r="3.7" fill="none" stroke="${shade(c1, 0.5)}" stroke-width="0.9" opacity="0.7"/>`;
  } else {
    head += `<circle cx="${eyeX}" cy="${eyeY}" r="3.1" fill="#3d4a5c"/><circle cx="${eyeX}" cy="${eyeY}" r="1.6" fill="#121a24"/>`;
  }
  const gillX = noseX + 30;
  head += `<path d="M ${gillX} ${midY - depth * 0.74} C ${gillX + 10} ${midY - depth * 0.3}, ${gillX + 10} ${midY + depth * 0.3}, ${gillX} ${midY + depth * 0.74}"
    stroke="${known ? shade(c1, 0.5) : '#141c26'}" stroke-width="2.6" fill="none" opacity="0.8" stroke-linecap="round"/>
    <path d="M ${gillX + 4.5} ${midY - depth * 0.66} C ${gillX + 13} ${midY - depth * 0.26}, ${gillX + 13} ${midY + depth * 0.26}, ${gillX + 4.5} ${midY + depth * 0.66}"
    stroke="${known ? 'rgba(255,255,246,0.5)' : 'rgba(120,140,165,0.3)'}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  // mouth: bass/grouper/deepjaw gape wide, others a neat seam
  const gape = ['bass', 'grouper', 'deepjaw', 'angler'].includes(sp.id);
  head += gape
    ? `<path d="M ${noseX - 1} ${midY + 1} C ${noseX + 12} ${midY - depth * 0.34}, ${noseX + 24} ${midY - depth * 0.3}, ${noseX + 27} ${midY - 2}
        C ${noseX + 24} ${midY + depth * 0.4}, ${noseX + 10} ${midY + depth * 0.5}, ${noseX - 1} ${midY + 4} Z"
        fill="${known ? '#5a2430' : '#141c26'}" opacity="0.92"/>
       <path d="M ${noseX - 1} ${midY + 1} C ${noseX + 12} ${midY - depth * 0.34}, ${noseX + 24} ${midY - depth * 0.3}, ${noseX + 27} ${midY - 2}"
        stroke="${known ? shade(c1, 0.6) : '#141c26'}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
    : `<path d="M ${noseX - 2} ${midY + 2} C ${noseX + 7} ${midY + 4.5}, ${noseX + 14} ${midY + 3.5}, ${noseX + 19} ${midY + 1}"
        stroke="${known ? shade(c1, 0.55) : '#141c26'}" stroke-width="2.1" fill="none" stroke-linecap="round"/>`;
  if (sp.teeth) {
    for (let i = 0; i < 7; i++) {
      const tx2 = noseX + 2 + i * 3.6;
      head += `<path d="M ${tx2} ${midY - depth * 0.2} l 1.8 6 l 2 -6 Z" fill="${known ? '#f4eed8' : '#2c3644'}"/>`;
      head += `<path d="M ${tx2 + 1.6} ${midY + depth * 0.34} l 1.7 -5.4 l 2 5.4 Z" fill="${known ? '#f4eed8' : '#2c3644'}"/>`;
    }
  }
  if (sp.whiskers || sp.id === 'carp') {
    const n = sp.whiskers ? 3 : 2;
    for (let i = 0; i < n; i++) {
      head += `<path d="M ${noseX + 3} ${midY + 4 + i * 2} C ${noseX - 8} ${midY + 9 + i * 5}, ${noseX - 13} ${midY + 16 + i * 6}, ${noseX - 12} ${midY + 24 + i * 5}"
        stroke="${known ? '#e8e4d2' : '#2c3644'}" stroke-width="1.9" fill="none" stroke-linecap="round"/>`;
    }
  }
  if (sp.bill) {
    head += `<path d="M ${noseX + 2} ${midY - 3.4} L 2 ${midY - 1.2} L ${noseX + 2} ${midY + 1.6} Z" fill="${known ? '#3c4a5a' : '#232c38'}"/>`;
  }
  if (sp.lure) {
    head += `<path d="M ${noseX + 16} ${midY - depth * 0.8} C ${noseX + 8} ${midY - depth - 16}, ${noseX - 2} ${midY - depth - 20}, ${noseX - 6} ${midY - depth - 13}"
      stroke="${known ? shade(c1, 1.1) : '#232c38'}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <circle cx="${noseX - 7}" cy="${midY - depth - 11}" r="6.4" fill="${known ? '#bdf0ff' : '#2c3644'}"/>
      ${known ? `<circle cx="${noseX - 7}" cy="${midY - depth - 11}" r="11" fill="#69c8ff" opacity="0.3"/>` : ''}`;
  }
  if (sp.crystal) {
    for (let i = 0; i < 6; i++) {
      const x = 52 + i * 16, hgt = 15 + (i % 3) * 7;
      head += `<path d="M ${x} ${midY - depth * 0.78} L ${x + 6} ${midY - depth * 0.78 - hgt} L ${x + 13} ${midY - depth * 0.72} Z"
        fill="${known ? 'rgba(190,235,255,0.92)' : '#232c38'}" stroke="${known ? '#7ab8e8' : '#161d27'}" stroke-width="1.1"/>`;
    }
  }
  if (sp.ray) { // cephalic fins curled at the mouth
    head += `<path d="M 26 ${midY - 7} C 16 ${midY - 9}, 13 ${midY - 1}, 20 ${midY + 2}" stroke="${finFill}" stroke-width="4.4" fill="none" stroke-linecap="round"/>
             <path d="M 26 ${midY + 8} C 16 ${midY + 10}, 13 ${midY + 3}, 20 ${midY + 1}" stroke="${finFill}" stroke-width="4.4" fill="none" stroke-linecap="round"/>`;
  }

  const glow = known && sp.legend
    ? `<ellipse cx="100" cy="${midY}" rx="94" ry="${depth + 17}" fill="${hex(sp.colors[1])}" opacity="0.16"/>
       ${spots(24, 182, midY - depth - 12, midY + depth + 12, 26, rnd, '#ffeeb8', 1.8, 0.95)}`
    : '';
  const pattern = known ? patternArt(sp, { noseX, tailX, midY, depth }, rnd) : '';

  return `<svg class="fishArt" viewBox="0 0 200 104" role="img" aria-label="${known ? sp.name : 'Undiscovered species'}">
    <defs>
      <linearGradient id="${id}-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${mute(rawCols[0], 0.45)}"/>
        <stop offset="0.3" stop-color="${c1}"/>
        <stop offset="0.52" stop-color="${c2}"/>
        <stop offset="0.74" stop-color="${c3}"/>
        <stop offset="0.92" stop-color="#ece8da"/>
        <stop offset="1" stop-color="#dcd8c8"/>
      </linearGradient>
      <linearGradient id="${id}-dark" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#39465a"/><stop offset="0.55" stop-color="#27313f"/><stop offset="1" stop-color="#1a222e"/>
      </linearGradient>
      <clipPath id="${id}-clip"><path d="${bodyPath}"/></clipPath>
    </defs>
    ${glow}
    ${tail}
    ${fins}
    <path d="${bodyPath}" fill="${bodyFill}" stroke="${known ? shade(c1, 0.55) : '#10161f'}" stroke-width="1.6"/>
    <g clip-path="url(#${id}-clip)">
      ${pattern}
      <ellipse cx="88" cy="${midY - depth * 0.6}" rx="74" ry="${depth * 0.4}" fill="#ffffff" opacity="${known ? 0.17 : 0.05}"/>
      <ellipse cx="92" cy="${midY + depth * 0.86}" rx="68" ry="${depth * 0.34}" fill="#1c2c34" opacity="${known ? 0.2 : 0.1}"/>
      <path d="M ${noseX + 18} ${midY - depth * 0.34} C 66 ${midY - depth * 0.52}, 120 ${midY - depth * 0.4}, ${tailX - 4} ${midY - depth * 0.2}"
        stroke="rgba(255,255,250,0.4)" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="${known ? 0.55 : 0.15}"/>
      <path d="M ${noseX + 24} ${midY + 1} C 70 ${midY - 3}, 118 ${midY + 4}, ${tailX - 2} ${midY}"
        stroke="${known ? 'rgba(255,246,214,0.55)' : 'rgba(120,140,165,0.35)'}" stroke-width="1.7" fill="none"/>
    </g>
    ${head}
  </svg>`;
}
