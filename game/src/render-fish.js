// Realm of the Deep: anatomical fish models, skin patterns and fins.
import * as THREE from 'three';
import { mat, canvasTexture } from './render-textures.js';
import { seeded } from './rng.js';

function mute(hexStr, amt = 0.34) {
  const n = parseInt(hexStr.slice(1), 16);
  const grey = ((n >> 16 & 255) * 0.35 + (n >> 8 & 255) * 0.45 + (n & 255) * 0.2);
  const mix = v => Math.round(v + (grey - v) * amt);
  return `rgb(${mix(n >> 16 & 255)},${mix(n >> 8 & 255)},${mix(n & 255)})`;
}
function fishSkin(species) {
  const raw = species.colors.map(c => '#' + c.toString(16).padStart(6, '0'));
  const [c1, c2, c3] = raw.map(c => mute(c, species.legend ? 0.14 : 0.36));
  return canvasTexture((g, w, h) => {
    const rnd = seeded(species.id.length * 977 + 13);
    // vertical countershading gradient (texture v runs back -> belly)
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, mute(raw[0], 0.42));
    grad.addColorStop(0.34, c1);
    grad.addColorStop(0.58, c2);
    grad.addColorStop(0.82, c3);
    grad.addColorStop(1, '#e9e6d8');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    // soft mottling so no area reads as one flat fill
    for (let i = 0; i < 240; i++) {
      const x = rnd() * w, y = rnd() * h, r = 6 + rnd() * 26;
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      const dark = rnd() > 0.5;
      rg.addColorStop(0, dark ? 'rgba(24,34,30,0.13)' : 'rgba(255,252,238,0.12)');
      rg.addColorStop(1, 'transparent');
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    const P = species.pattern, id = species.id;
    const speck = (n, col, rMax, yMax, op) => {
      for (let i = 0; i < n; i++) {
        g.fillStyle = col; g.globalAlpha = op * (0.5 + rnd() * 0.5);
        g.beginPath();
        g.ellipse(rnd() * w, rnd() * h * yMax, 1 + rnd() * rMax, 0.8 + rnd() * rMax * 0.8, rnd() * 3, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    };
    if (P === 'speckle' || P === 'spots') { speck(420, '#26332a', 2.6, 0.78, 0.55); speck(120, '#f4f1e2', 1.8, 0.7, 0.4); }
    if (P === 'stripe') {
      g.fillStyle = 'rgba(30,48,34,0.55)'; g.fillRect(0, h * 0.44, w, h * 0.13);
      g.fillStyle = 'rgba(255,255,244,0.28)'; g.fillRect(0, h * 0.59, w, h * 0.05);
      speck(160, '#2c3e2a', 3.4, 0.5, 0.4);
    }
    if (P === 'bands') {
      g.fillStyle = '#f6f2ea';
      for (const x of [0.16, 0.47, 0.77]) g.fillRect(w * x, 0, w * 0.12, h);
      g.fillStyle = 'rgba(22,22,28,0.85)';
      for (const x of [0.135, 0.445, 0.745, 0.875]) g.fillRect(w * x, 0, w * 0.022, h);
    }
    if (P === 'glow') speck(90, '#cfeeff', 2.2, 1, 0.8);
    if (id === 'trout') {
      const band = g.createLinearGradient(0, h * 0.4, 0, h * 0.66);
      band.addColorStop(0, 'rgba(214,120,140,0)'); band.addColorStop(0.5, 'rgba(206,110,132,0.55)');
      band.addColorStop(1, 'rgba(214,120,140,0)');
      g.fillStyle = band; g.fillRect(0, h * 0.4, w, h * 0.26);
      speck(150, '#8a3a44', 1.7, 0.72, 0.6);
    } else if (id === 'koi') {
      for (const [x, y, rx, ry, col] of [[0.34, 0.36, 62, 34, 'rgba(150,124,196,0.75)'],
        [0.66, 0.56, 54, 28, 'rgba(222,150,176,0.72)'], [0.12, 0.28, 20, 15, 'rgba(204,96,128,0.85)']]) {
        g.fillStyle = col; g.beginPath(); g.ellipse(w * x, h * y, rx, ry, 0.35, 0, 7); g.fill();
      }
      speck(110, '#f4e2a8', 1.6, 1, 0.8);
    } else if (id === 'tang') {
      g.fillStyle = 'rgba(18,30,58,0.88)';
      g.beginPath(); g.ellipse(w * 0.52, h * 0.4, 150, 42, -0.1, 0, 7); g.fill();
      g.fillStyle = '#e8c83a'; g.fillRect(w * 0.9, 0, w * 0.1, h);
    } else if (id === 'sailfish') {
      g.fillStyle = 'rgba(150,204,232,0.4)';
      for (let i = 0; i < 11; i++) g.fillRect(40 + i * 42, 0, 11, h * 0.7);
      speck(140, '#d8f0fc', 1.6, 0.66, 0.7);
    } else if (id === 'grouper') { speck(60, '#5c4030', 13, 1, 0.5); speck(200, '#e6dcc2', 2, 1, 0.75); }
    else if (id === 'salmon') { speck(120, '#33424c', 2, 0.46, 0.75); }
    else if (id === 'eel') { g.fillStyle = 'rgba(200,255,240,0.9)'; g.fillRect(0, h * 0.47, w, h * 0.06); }
    else if (id === 'manta') speck(160, '#dfeaf4', 2.6, 1, 0.8);
    else if (id === 'bass') speck(130, '#31462a', 4, 0.5, 0.45);
    else if (id === 'catfish') { speck(150, '#33333c', 6, 1, 0.42); speck(90, '#a8a89c', 4, 1, 0.35); }
    else if (id === 'barracuda') {
      g.fillStyle = 'rgba(52,82,92,0.5)';
      for (let i = 0; i < 10; i++) g.fillRect(50 + i * 46, 0, 16, h * 0.8);
    }
    // fine dense overlapping scales: dark lower edge, pale upper rim, tiny
    // iridescent fleck. Small and tight so the flank reads wet and real.
    if (!species.ray && !species.eel) {
      const sx = 13, sy = 9, r = 8.5;
      for (let y = 4, row = 0; y < h + sy; y += sy, row++) {
        for (let x = -sx + (row % 2) * sx * 0.5; x < w + sx; x += sx) {
          g.strokeStyle = 'rgba(18,28,30,0.34)'; g.lineWidth = 1.5;
          g.beginPath(); g.arc(x, y, r, 0.25, Math.PI - 0.25); g.stroke();
          g.strokeStyle = 'rgba(255,255,246,0.34)'; g.lineWidth = 1.1;
          g.beginPath(); g.arc(x, y - 1.6, r, 0.35, Math.PI - 0.35); g.stroke();
        }
      }
    }
    // lateral line: a row of tiny pores along the flank
    g.fillStyle = 'rgba(28,38,40,0.5)';
    for (let x = 8; x < w; x += 9) {
      const y = h * 0.52 + Math.sin(x * 0.02) * 3;
      g.beginPath(); g.arc(x, y, 1.15, 0, 7); g.fill();
    }
    // wet sheen streaks
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(226,246,252,${0.08 + rnd() * 0.22})`;
      g.fillRect(rnd() * w, rnd() * h * 0.8, 5 + rnd() * 16, 1.1);
    }
  }, 512, 256);
}
// translucent fin membrane with radiating rays, alpha fades to the edge
function finTexture(colorHex) {
  return canvasTexture((g, w, h) => {
    g.clearRect(0, 0, w, h);
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, colorHex + 'e6'); grad.addColorStop(0.7, colorHex + '99');
    grad.addColorStop(1, colorHex + '4d');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(30,40,44,0.42)'; g.lineWidth = 2;
    for (let i = 0; i <= 14; i++) {
      g.beginPath(); g.moveTo(0, h / 2);
      g.quadraticCurveTo(w * 0.55, h / 2 + (i / 14 - 0.5) * h * 0.72, w, (i / 14) * h);
      g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,250,0.35)'; g.lineWidth = 1;
    for (let i = 0; i <= 28; i++) {
      g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, (i / 28) * h); g.stroke();
    }
  }, 256, 256);
}
// fusiform body: rings along the length, deep shoulders, narrow caudal
// peduncle, rounded or pointed snout by species. Vertex colors deepen the
// back and pale the belly on top of the skin texture.
function fusiformGeometry(L, depthF, snoutF) {
  const rings = 38, segs = 26;
  const positions = [], normals = [], uvs = [], colors = [], index = [];
  const profile = t => { // t: 0 tail peduncle -> 1 snout tip
    const shoulder = Math.exp(-Math.pow((t - 0.68) / 0.34, 2));
    const peduncle = 0.16 + 0.84 * Math.min(1, t / 0.3);
    const snout = t > 0.86 ? Math.max(0.06, 1 - Math.pow((t - 0.86) / (0.14 * (1.6 - snoutF)), 2)) : 1;
    return Math.max(0.05, (0.34 + shoulder * 0.78) * peduncle * snout);
  };
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const x = (t - 0.5) * L;
    const prof = profile(t);
    const ry = L * depthF * 0.62 * prof;
    const rz = L * 0.155 * (0.35 + prof * 0.75);
    const spineY = Math.sin(t * Math.PI) * L * depthF * 0.1; // arched back line
    for (let j = 0; j <= segs; j++) {
      const a = j / segs * Math.PI * 2;
      const cy = Math.cos(a), sz = Math.sin(a);
      // cross-section: taller than wide, flattened belly, keeled back
      const y = cy * ry * (cy > 0 ? 1.06 : 0.88);
      const z = sz * rz * (1 - Math.abs(cy) * 0.22);
      positions.push(x, spineY + y, z);
      normals.push(0, cy, sz);
      uvs.push(t, 0.5 - cy * 0.5);
      const shadeF = 0.62 + (0.5 - cy * 0.5) * 0.55; // dark back, pale belly
      colors.push(shadeF, shadeF, shadeF * 1.02);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = i * (segs + 1) + j, b = a + segs + 1;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

export function buildFish(species, scale = 1) {
  const [lenF, depthF, tailF, finF, snoutF] = species.body;
  const g = new THREE.Group();
  const skin = new THREE.MeshPhysicalMaterial({ map: fishSkin(species), vertexColors: true,
    roughness: 0.27, metalness: 0.22, clearcoat: 1, clearcoatRoughness: 0.2,
    emissive: species.legend ? species.colors[1] : 0x000000, emissiveIntensity: species.legend ? 0.16 : 0 });
  const finColor = '#' + species.colors[1].toString(16).padStart(6, '0');
  const finMat = new THREE.MeshPhysicalMaterial({ map: finTexture(finColor), transparent: true,
    opacity: species.legend ? 0.94 : 0.84, roughness: 0.34, side: THREE.DoubleSide, depthWrite: false,
    emissive: species.legend ? species.colors[1] : 0x000000, emissiveIntensity: species.legend ? 0.34 : 0 });
  const L = 1.6 * lenF;
  let body;
  if (species.ray) {
    // manta: broad diamond wings swept back from a flattened central body
    const shape = new THREE.Shape();
    shape.moveTo(L * 0.55, 0);
    shape.quadraticCurveTo(L * 0.3, L * 0.62, -L * 0.28, L * 1.02);
    shape.quadraticCurveTo(-L * 0.42, L * 0.5, -L * 0.5, 0);
    shape.quadraticCurveTo(-L * 0.42, -L * 0.5, -L * 0.28, -L * 1.02);
    shape.quadraticCurveTo(L * 0.3, -L * 0.62, L * 0.55, 0);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.12, bevelSegments: 2, curveSegments: 18 });
    geo.rotateX(-Math.PI / 2);
    body = new THREE.Mesh(geo, skin);
    body.position.y = 0.05;
  } else {
    body = new THREE.Mesh(fusiformGeometry(L, depthF, snoutF), skin);
  }
  body.castShadow = true; g.add(body);
  const headX = L * 0.4, eyeY = L * depthF * 0.3, eyeZ = L * 0.115;
  if (!species.ray) {
    // operculum (gill cover): a curved plate line behind the eye, both sides
    for (const gz of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const a = -1.15 + i / 12 * 2.3;
        pts.push(new THREE.Vector3(headX - L * 0.1 + Math.sin(a) * L * 0.045,
          Math.cos(a) * L * depthF * 0.52, gz * (eyeZ + 0.035 - Math.abs(Math.cos(a)) * 0.02)));
      }
      const gillLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0x24333a, transparent: true, opacity: 0.55 }));
      g.add(gillLine);
      // realistic eye: dark iris ring, black pupil, tiny catchlight, no cartoon size
      const iris = new THREE.Mesh(new THREE.SphereGeometry(L * 0.032, 14, 12),
        new THREE.MeshPhysicalMaterial({ color: species.legend ? 0x8a6ab8 : 0x6b5a34, roughness: 0.18, clearcoat: 1 }));
      iris.position.set(headX + L * 0.045, eyeY, gz * eyeZ); iris.scale.z = 0.55; g.add(iris);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(L * 0.02, 12, 10), mat(0x0c1014, 0.12));
      pupil.position.set(headX + L * 0.045, eyeY, gz * (eyeZ + L * 0.014)); pupil.scale.z = 0.5; g.add(pupil);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(L * 0.007, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff }));
      glint.position.set(headX + L * 0.058, eyeY + L * 0.014, gz * (eyeZ + L * 0.026)); g.add(glint);
      // nostril pit ahead of the eye
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(L * 0.008, 8, 8), mat(0x2c363c, 0.6));
      nostril.position.set(headX + L * 0.13, eyeY + L * 0.01, gz * eyeZ * 0.72); g.add(nostril);
    }
    // mouth: a fine curved seam at the snout, lower jaw slightly proud
    const mouthPts = [];
    for (let i = 0; i <= 10; i++) {
      const a = -1.2 + i / 10 * 2.4;
      mouthPts.push(new THREE.Vector3(L * 0.485 - Math.abs(Math.sin(a)) * L * 0.03,
        -L * depthF * 0.24 + Math.cos(a) * L * depthF * 0.16, Math.sin(a) * L * 0.075));
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(mouthPts),
      new THREE.LineBasicMaterial({ color: 0x2c363c, transparent: true, opacity: 0.6 })));
    if (species.teeth) for (let i = 0; i < 9; i++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.09, 5), mat(0xece4cc, 0.35));
      tooth.position.set(L * (0.47 - i * 0.012), -L * depthF * 0.3, (i % 2 ? 1 : -1) * 0.045);
      tooth.rotation.x = Math.PI; g.add(tooth);
    }
    if (species.whiskers) for (const wz of [-1, 1]) for (let i = 0; i < 3; i++) {
      // barbels as smooth curved tubes, not straight sticks
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(L * 0.47, -L * depthF * 0.2 - i * 0.05, wz * 0.06),
        new THREE.Vector3(L * 0.58, -L * depthF * 0.34 - i * 0.07, wz * (0.2 + i * 0.08)),
        new THREE.Vector3(L * 0.66, -L * depthF * 0.52 - i * 0.09, wz * (0.36 + i * 0.1)),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.011 - i * 0.002, 5), mat(0xcfcfc2, 0.65)));
    }
    if (species.bill) {
      const bill = new THREE.Mesh(new THREE.ConeGeometry(0.04, 1.25, 10), mat(0x46586a, 0.4));
      bill.position.set(L * 0.82, L * depthF * 0.06, 0); bill.rotation.z = -Math.PI / 2 + 0.05; g.add(bill);
      const lowerJaw = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.7, 8), mat(0x5a6e7e, 0.45));
      lowerJaw.position.set(L * 0.68, -L * depthF * 0.22, 0); lowerJaw.rotation.z = -Math.PI / 2; g.add(lowerJaw);
    }
    if (species.lure) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(L * 0.34, L * depthF * 0.72, 0),
        new THREE.Vector3(L * 0.52, L * depthF * 1.28, 0),
        new THREE.Vector3(L * 0.74, L * depthF * 1.18, 0),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.02, 6), mat(0x34344e, 0.65)));
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0x9ae8ff, emissive: 0x69c8ff, emissiveIntensity: 2.6 }));
      bulb.position.set(L * 0.76, L * depthF * 1.14, 0); g.add(bulb);
    }
    if (species.crystal) for (let i = 0; i < 8; i++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.5 + (i % 3) * 0.22, 6),
        new THREE.MeshPhysicalMaterial({ color: 0xbfe8ff, emissive: 0x7ab8e8, emissiveIntensity: 0.9,
          roughness: 0.16, clearcoat: 1, transparent: true, opacity: 0.94 }));
      shard.position.set(L * (0.3 - i * 0.1), L * depthF * 0.66, (i % 2 ? 1 : -1) * 0.05);
      shard.rotation.z = 0.42; shard.rotation.x = (i % 2 ? 1 : -1) * 0.18; g.add(shard);
    }
  }
  // shaped translucent fins with ray texture: forked caudal, swept dorsal
  // (sail on the sailfish, veil on the koi), anal and fan pectorals
  const finShape = pts => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.quadraticCurveTo(pts[i][0], pts[i][1], pts[i][2], pts[i][3]);
    const geo = new THREE.ShapeGeometry(shape, 10);
    const uv = geo.attributes.uv, pos = geo.attributes.position;
    geo.computeBoundingBox();
    const bb = geo.boundingBox, sx = Math.max(0.001, bb.max.x - bb.min.x), sy = Math.max(0.001, bb.max.y - bb.min.y);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / sx, (pos.getY(i) - bb.min.y) / sy);
    return geo;
  };
  const tailH = L * depthF * (species.ray ? 0.3 : 1.18) * tailF + 0.1;
  const tail = new THREE.Group(); tail.position.x = -L * 0.48; g.add(tail);
  const fork = species.id === 'koi' ? 0.12 : 0.34; // koi veil tail barely forks
  const tailFin = new THREE.Mesh(finShape([
    [0, tailH * 0.16],
    [-L * 0.34, tailH * 0.72, -L * (0.4 + tailF * 0.14), tailH],
    [-L * 0.3, tailH * fork, -L * 0.33, 0],
    [-L * 0.3, -tailH * fork, -L * (0.4 + tailF * 0.14), -tailH],
    [-L * 0.34, -tailH * 0.72, 0, -tailH * 0.16],
    [L * 0.03, 0, 0, tailH * 0.16],
  ]), finMat);
  tail.add(tailFin);
  if (species.ray || species.eel) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(-L * 0.55, 0.06, 0.05),
      new THREE.Vector3(-L * 1.15, -0.04, -0.04),
    ]);
    tail.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, species.ray ? 0.018 : 0.035, 6), finMat));
  }
  const dorsalH = L * 0.4 * finF + 0.08;
  const dorsal = new THREE.Mesh(finShape(species.id === 'sailfish' ? [
    [L * 0.3, 0], [L * 0.28, dorsalH * 1.5, L * 0.02, dorsalH * 1.62],
    [-L * 0.34, dorsalH * 1.3, -L * 0.42, 0], [-L * 0.05, -dorsalH * 0.1, L * 0.3, 0],
  ] : [
    [L * 0.26, 0], [L * 0.12, dorsalH * 0.92, -L * 0.1, dorsalH],
    [-L * 0.3, dorsalH * 0.4, -L * 0.38, 0], [-L * 0.05, -dorsalH * 0.12, L * 0.26, 0],
  ]), finMat);
  dorsal.position.set(0, L * depthF * 0.5, 0); g.add(dorsal);
  // small adipose fin on salmonids, a real-anatomy tell
  if (['trout', 'salmon'].includes(species.id)) {
    const adipose = new THREE.Mesh(finShape([
      [0, 0], [-L * 0.05, L * 0.09, -L * 0.13, L * 0.07], [-L * 0.16, 0, 0, 0],
    ]), finMat);
    adipose.position.set(-L * 0.3, L * depthF * 0.42, 0); g.add(adipose);
  }
  const anal = new THREE.Mesh(finShape([
    [L * 0.04, 0], [-L * 0.12, -dorsalH * 0.58, -L * 0.3, -dorsalH * 0.5],
    [-L * 0.35, -dorsalH * 0.08, -L * 0.3, 0], [-L * 0.1, dorsalH * 0.08, L * 0.04, 0],
  ]), finMat);
  anal.position.set(-L * 0.06, -L * depthF * 0.48, 0); g.add(anal);
  const fins = [];
  for (const fz of [-1, 1]) {
    const fin = new THREE.Mesh(finShape([
      [0, 0], [-L * 0.3, L * depthF * 0.4, -L * 0.46, L * depthF * 0.26],
      [-L * 0.32, -L * depthF * 0.14, -L * 0.15, -L * depthF * 0.36],
      [-L * 0.03, -L * depthF * 0.16, 0, 0],
    ]), finMat);
    fin.position.set(L * 0.22, -L * depthF * 0.3, fz * L * 0.13);
    fin.rotation.y = fz * 0.8; fin.rotation.z = -0.3;
    g.add(fin); fins.push(fin);
    // pelvic fin pair under the belly
    const pelvic = new THREE.Mesh(finShape([
      [0, 0], [-L * 0.16, -L * depthF * 0.34, -L * 0.26, -L * depthF * 0.4],
      [-L * 0.1, -L * depthF * 0.1, 0, 0],
    ]), finMat);
    pelvic.position.set(L * 0.08, -L * depthF * 0.52, fz * L * 0.06);
    pelvic.rotation.y = fz * 0.35; g.add(pelvic);
  }
  if (species.legend) { // drifting glow motes around legendary fish
    const n = 42, posArr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      posArr[i * 3] = (Math.random() - 0.5) * L * 1.7;
      posArr[i * 3 + 1] = (Math.random() - 0.5) * L * 0.9;
      posArr[i * 3 + 2] = (Math.random() - 0.5) * L * 0.8;
    }
    const pgeo = new THREE.BufferGeometry();
    pgeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    g.add(new THREE.Points(pgeo, new THREE.PointsMaterial({
      color: species.colors[1], size: 0.08, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false })));
  }
  g.scale.setScalar(scale);
  g.userData = { tail, fins, body };
  return g;
}
