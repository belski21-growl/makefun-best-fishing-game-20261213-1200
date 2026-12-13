// Realm of the Deep: procedural canvas textures and the shared material helper.
import * as THREE from 'three';
import { seeded } from './rng.js';

export const mat = (color, rough = 0.85, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.04, ...extra });

export function canvasTexture(draw, w = 256, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const woodTexture = () => canvasTexture((g, w, h) => {
  const rnd = seeded(1234);
  const base = g.createLinearGradient(0, 0, w, 0);
  base.addColorStop(0, '#7d5a38'); base.addColorStop(0.5, '#97744c'); base.addColorStop(1, '#7a5636');
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  // long grain streaks
  for (let i = 0; i < 90; i++) {
    const y = rnd() * h, dark = rnd() > 0.45;
    g.strokeStyle = dark ? `rgba(66,42,20,${0.18 + rnd() * 0.4})` : `rgba(214,178,128,${0.12 + rnd() * 0.28})`;
    g.lineWidth = 0.6 + rnd() * 2.4; g.beginPath(); g.moveTo(-6, y);
    g.bezierCurveTo(w * 0.3, y + (rnd() - 0.5) * 10, w * 0.7, y + (rnd() - 0.5) * 10, w + 6, y + (rnd() - 0.5) * 6);
    g.stroke();
  }
  // knots with growth rings
  for (let i = 0; i < 5; i++) {
    const x = rnd() * w, y = rnd() * h;
    for (let r = 9; r > 1; r -= 2) {
      g.strokeStyle = `rgba(58,36,16,${0.55 - r * 0.04})`; g.lineWidth = 1.4;
      g.beginPath(); g.ellipse(x, y, r * 1.5, r, 0.2, 0, 7); g.stroke();
    }
    g.fillStyle = '#3d2812'; g.beginPath(); g.ellipse(x, y, 3.4, 2.3, 0.2, 0, 7); g.fill();
  }
  // plank seams and weathering
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(${40 + rnd() * 60},${28 + rnd() * 40},14,${rnd() * 0.22})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1);
  }
});
export const barkTexture = () => canvasTexture((g, w, h) => {
  const rnd = seeded(777);
  g.fillStyle = '#5d4230'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 130; i++) {
    const x = rnd() * w;
    g.strokeStyle = rnd() > 0.5 ? `rgba(34,20,10,${0.35 + rnd() * 0.45})` : `rgba(150,116,80,${0.25 + rnd() * 0.4})`;
    g.lineWidth = 1 + rnd() * 4; g.beginPath(); g.moveTo(x, -6);
    g.bezierCurveTo(x + (rnd() - 0.5) * 22, h * 0.35, x + (rnd() - 0.5) * 22, h * 0.7, x + (rnd() - 0.5) * 14, h + 6);
    g.stroke();
  }
});
export const rockTexture = () => canvasTexture((g, w, h) => {
  const rnd = seeded(4242);
  g.fillStyle = '#78838e'; g.fillRect(0, 0, w, h);
  // strata bands
  for (let y = 0; y < h; y += 9 + rnd() * 16) {
    g.fillStyle = `rgba(${52 + rnd() * 70},${62 + rnd() * 70},${72 + rnd() * 66},0.55)`;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= w; x += 24) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 5 + (rnd() - 0.5) * 6);
    g.lineTo(w, y + 26); g.lineTo(0, y + 26); g.closePath(); g.fill();
  }
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${60 + rnd() * 110},${70 + rnd() * 110},${80 + rnd() * 100},${0.2 + rnd() * 0.5})`;
    g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 15, 1.5 + rnd() * 8, rnd() * 3, 0, 7); g.fill();
  }
  // cracks
  g.strokeStyle = 'rgba(30,36,42,0.6)';
  for (let i = 0; i < 26; i++) {
    let x = rnd() * w, y = rnd() * h; g.lineWidth = 0.8 + rnd(); g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 5; j++) { x += (rnd() - 0.5) * 44; y += rnd() * 30; g.lineTo(x, y); }
    g.stroke();
  }
});
export const groundTexture = (base, fleck, seed = 99) => canvasTexture((g, w, h) => {
  const rnd = seeded(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = fleck[Math.floor(rnd() * fleck.length)];
    g.globalAlpha = 0.16 + rnd() * 0.5;
    const x = rnd() * w, y = rnd() * h;
    g.fillRect(x, y, 1 + rnd() * 2.4, 2 + rnd() * 6);
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 60; i++) { // soft patches
    const x = rnd() * w, y = rnd() * h, r = 12 + rnd() * 40;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, fleck[Math.floor(rnd() * fleck.length)] + '55'); rg.addColorStop(1, 'transparent');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
});
export const fabricTexture = (base, thread) => canvasTexture((g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  g.strokeStyle = thread; g.lineWidth = 1;
  for (let y = 0; y < h; y += 3) { g.globalAlpha = y % 6 ? 0.16 : 0.3; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let x = 0; x < w; x += 3) { g.globalAlpha = x % 6 ? 0.1 : 0.2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.globalAlpha = 1;
}, 128, 128);

