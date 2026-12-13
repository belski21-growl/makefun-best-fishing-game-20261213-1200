// Realm of the Deep: trees, forests, rocks and mountain ridges.
import * as THREE from 'three';
import { mat, barkTexture, rockTexture } from './render-textures.js';
import { seeded } from './rng.js';

const barkMat = () => new THREE.MeshStandardMaterial({ map: barkTexture(), roughness: 1 });
export const leafMat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
export function jitterCone(radius, height, seg, amount, seed) {
  const geo = new THREE.ConeGeometry(radius, height, seg, 3);
  const rnd = seeded(seed); const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), f = 1 - (y / height + 0.5);
    pos.setX(i, pos.getX(i) * (1 + (rnd() - 0.5) * amount * f));
    pos.setZ(i, pos.getZ(i) * (1 + (rnd() - 0.5) * amount * f));
    pos.setY(i, y + (rnd() - 0.5) * height * 0.05 * f);
  }
  geo.computeVertexNormals(); return geo;
}
export function tree(x, z, s, pine = true, dead = false) {
  const g = new THREE.Group();
  const lean = (Math.random() - 0.5) * 0.07;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * s, 0.42 * s, 3.6 * s, 8),
    dead ? mat(0x4a4038, 1) : barkMat());
  trunk.position.y = 1.8 * s; trunk.rotation.z = lean; trunk.castShadow = true; g.add(trunk);
  // root flare
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Mesh(new THREE.ConeGeometry(0.16 * s, 0.9 * s, 5), dead ? mat(0x4a4038, 1) : barkMat());
    const a = i * 1.7 + Math.random();
    root.position.set(Math.cos(a) * 0.34 * s, 0.22 * s, Math.sin(a) * 0.34 * s);
    root.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); g.add(root);
  }
  if (dead) {
    for (let i = 0; i < 7; i++) {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * s, 0.11 * s, (1.6 + Math.random()) * s, 5), mat(0x4a4038, 1));
      branch.position.set(Math.cos(i * 1.7) * 0.85 * s, (2.9 + i * 0.34) * s, Math.sin(i * 1.7) * 0.85 * s);
      branch.rotation.z = 0.75 + Math.random() * 0.55; branch.rotation.y = i * 1.7; g.add(branch);
      if (i % 2 === 0) { // hanging moss
        const moss = new THREE.Mesh(new THREE.ConeGeometry(0.22 * s, 1.15 * s, 6),
          new THREE.MeshStandardMaterial({ color: 0x7a9a6b, roughness: 1, transparent: true, opacity: 0.82 }));
        moss.position.set(Math.cos(i * 1.7) * 1.5 * s, (2.5 + i * 0.34) * s, Math.sin(i * 1.7) * 1.5 * s);
        moss.rotation.x = Math.PI; g.add(moss);
      }
    }
  } else if (pine) {
    const greens = [0x1c452c, 0x245434, 0x2e653e, 0x3a7a4a, 0x4c8f57, 0x63a866];
    const tone = Math.floor(Math.random() * 3);
    const layers = 10;
    for (let i = 0; i < layers; i++) {
      const f = i / (layers - 1);
      const cone = new THREE.Mesh(
        jitterCone((2.4 - f * 1.85) * s, 1.75 * s, 12, 0.42, 500 + i * 37 + Math.floor(x * 10)),
        leafMat(greens[Math.min(5, tone + Math.floor(f * 3))]));
      cone.position.y = (2.55 + i * 0.66) * s;
      cone.position.x = lean * i * 0.5 * s;
      cone.castShadow = true; g.add(cone);
      // drooping branch tips around the lower skirts
      if (i < 2) for (let b = 0; b < 4; b++) {
        const a = b / 5 * Math.PI * 2 + i;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.34 * s, 1.25 * s, 6), leafMat(greens[tone + 1]));
        tip.position.set(Math.cos(a) * (1.95 - f * 1.2) * s, (2.35 + i * 0.92) * s, Math.sin(a) * (1.95 - f * 1.2) * s);
        tip.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); g.add(tip);
      }
    }
  } else {
    // broadleaf: branching limbs plus clustered canopy puffs
    for (let i = 0; i < 4; i++) {
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * s, 0.16 * s, 2.1 * s, 6), barkMat());
      const a = i * 1.62 + 0.4;
      limb.position.set(Math.cos(a) * 0.75 * s, 3.9 * s, Math.sin(a) * 0.75 * s);
      limb.rotation.set(Math.sin(a) * 0.72, 0, -Math.cos(a) * 0.72); g.add(limb);
    }
    const greens = [0x2f6b3e, 0x3f7f47, 0x548f4e, 0x6da85c, 0x87b96a];
    for (let i = 0; i < 11; i++) {
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry((0.72 + Math.random() * 0.75) * s, 1),
        leafMat(greens[i % 5]));
      const a = Math.random() * 6.28, r = Math.random() * 1.55;
      blob.position.set(Math.cos(a) * r * s, (4.15 + Math.random() * 1.9) * s, Math.sin(a) * r * s);
      blob.scale.y = 0.82; blob.castShadow = true; g.add(blob);
    }
  }
  g.position.set(x, 0, z); g.rotation.y = Math.random() * 6.28;
  return g;
}
// dense distant forest as instanced pines: hundreds of trees, two draw calls
export function instancedForest(spots, tint = 0x2c5f3a) {
  const group = new THREE.Group();
  const trunkGeo = new THREE.CylinderGeometry(0.15, 0.36, 3.4, 6);
  const layerGeos = [jitterCone(2.3, 3.4, 9, 0.36, 909), jitterCone(1.8, 3.1, 9, 0.36, 917),
    jitterCone(1.28, 2.9, 8, 0.4, 923), jitterCone(0.72, 2.4, 8, 0.44, 929)];
  const trunks = new THREE.InstancedMesh(trunkGeo, barkMat(), spots.length);
  const leafM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
  const layers = layerGeos.map(geo => new THREE.InstancedMesh(geo, leafM, spots.length));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const base = new THREE.Color(tint), col = new THREE.Color();
  spots.forEach(([x, y, z, s], i) => {
    e.set((i % 5 - 2) * 0.012, (i * 2.399) % 6.28, (i % 7 - 3) * 0.01); q.setFromEuler(e);
    m.compose(new THREE.Vector3(x, y + 1.7 * s, z), q, new THREE.Vector3(s, s, s));
    trunks.setMatrixAt(i, m);
    const heights = [3.9, 5.6, 7.1, 8.5], widths = [1, 0.95, 0.9, 0.84];
    layers.forEach((layer, li) => {
      m.compose(new THREE.Vector3(x, y + heights[li] * s, z), q,
        new THREE.Vector3(s * widths[li], s * (0.95 + (i % 5) * 0.06), s * widths[li]));
      layer.setMatrixAt(i, m);
      col.copy(base).offsetHSL((i % 7 - 3) * 0.008, 0, (i % 9 - 4) * 0.016 + li * 0.022);
      layer.setColorAt(i, col);
    });
  });
  group.add(trunks, ...layers);
  return group;
}
export function forestBand(count, x0, x1, z0, z1, y = 0, s0 = 0.8, s1 = 1.7) {
  const rnd = seeded(count * 31 + Math.floor(z0));
  const spots = [];
  for (let i = 0; i < count; i++)
    spots.push([x0 + rnd() * (x1 - x0), y, z0 + rnd() * (z1 - z0), s0 + rnd() * (s1 - s0)]);
  return spots;
}
export function palm(x, z, s) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.3 * s, 5 * s, 7), mat(0x9a7a52, 1));
  trunk.position.y = 2.5 * s; trunk.rotation.z = 0.16; g.add(trunk);
  for (let i = 0; i < 8; i++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.32 * s, 3.4 * s, 5), mat(0x2f9a5c, 1));
    const a = i / 8 * Math.PI * 2;
    frond.position.set(Math.cos(a) * 1.3 * s + 0.8 * s, 5.2 * s, Math.sin(a) * 1.3 * s);
    frond.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15); g.add(frond);
  }
  g.position.set(x, 0, z); return g;
}
export function rock(x, z, s, color = 0xaebac2) {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0),
    new THREE.MeshStandardMaterial({ map: rockTexture(), color, roughness: 1, flatShading: true }));
  m.position.set(x, s * 0.32, z); m.scale.y = 0.72; m.rotation.set(Math.random(), Math.random() * 3, Math.random());
  m.castShadow = m.receiveShadow = true; return m;
}
// mountain range: a displaced ridge grid with ridged-noise spurs and
// gullies, vertex-colored forest / rock / snow zones. Reads as a range
// with a skyline, never as a cone.
function ridgeNoise(x, z, seed) {
  const n = (a, b) => {
    const v = Math.sin(a * 127.1 + b * 311.7 + seed * 17.3) * 43758.5453;
    return v - Math.floor(v);
  };
  const smooth = (x, z) => {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    return n(xi, zi) * (1 - u) * (1 - v) + n(xi + 1, zi) * u * (1 - v) +
      n(xi, zi + 1) * (1 - u) * v + n(xi + 1, zi + 1) * u * v;
  };
  let amp = 0.55, f = 1, sum = 0, norm = 0;
  for (let o = 0; o < 4; o++) {
    const r = 1 - Math.abs(smooth(x * f, z * f) * 2 - 1); // ridged
    sum += r * r * amp; norm += amp; amp *= 0.5; f *= 2.13;
  }
  return sum / norm;
}
export function mountain(x, z, s, snow = true) {
  const W = 200 * s, D = 100 * s, H = 76 * s;
  const segX = 96, segZ = 36;
  const geo = new THREE.PlaneGeometry(W, D, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const seed = Math.abs(Math.floor(x * 3 + z)) % 97;
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cForest = new THREE.Color(0x24482f), cForest2 = new THREE.Color(0x3d6b42);
  const cRock = new THREE.Color(0x5d7186), cRockDark = new THREE.Color(0x2f4256);
  const cSnow = new THREE.Color(0xeaf2f8), c = new THREE.Color();
  const heights = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), pz = pos.getZ(i);
    const u = px / W + 0.5, v = pz / D + 0.5; // v: 0 far crest side, 1 near shore
    // skyline envelope: several summits along the range, falling to shore
    const summits = 0.55 + 0.45 * Math.sin(u * 9.4 + seed) * Math.sin(u * 3.1 + seed * 2.2);
    const crest = Math.exp(-Math.pow((v - 0.3) / 0.34, 2));
    const shoreFall = Math.pow(1 - v, 1.35);
    const n = ridgeNoise(u * 7 + seed, v * 4.2, seed);
    const h = H * summits * crest * shoreFall * (0.42 + n * 0.95);
    heights[i] = h;
    pos.setY(i, h - 2.5 * s);
  }
  geo.computeVertexNormals();
  const nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const hFrac = heights[i] / H;
    const slope = 1 - Math.abs(nor.getY(i));
    const n = ridgeNoise(pos.getX(i) * 0.05, pos.getZ(i) * 0.05, seed + 9);
    if (snow && hFrac > 0.4 + n * 0.09 && slope < 0.62) c.copy(cSnow).offsetHSL(0, 0, (n - 0.5) * 0.05);
    else if (hFrac > 0.3 || slope > 0.42) c.copy(cRock).lerp(cRockDark, Math.min(1, slope * 1.3 + n * 0.35));
    else c.copy(cForest).lerp(cForest2, n);
    const sunFace = Math.max(0, -nor.getX(i) * 0.7 + nor.getZ(i) * 0.4);
    c.offsetHSL(0.012 * sunFace, 0.04 * sunFace, 0.045 * sunFace * Math.min(1, hFrac + 0.3));
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: rockTexture(), vertexColors: true, roughness: 1, flatShading: true }));
  mesh.position.set(x, 0, z);
  return mesh;
}
export const clamp01 = v => Math.max(0, Math.min(1, v));

