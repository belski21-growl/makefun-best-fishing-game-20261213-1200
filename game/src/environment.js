// Realm of the Deep: time of day, weather, events and region travel.
import * as THREE from 'three';
import { $ } from './util.js';
import { REGIONS } from './data-regions.js';
import { TIMES, WEATHERS, EVENTS } from './data-gear.js';
import { buildWater } from './render-sky-water.js';
import { buildRegion } from './render-world.js';

export function createEnvironment(C) {
// ---------- environment: time, weather, region ----------
C.applyEnvironment = function applyEnvironment() {
  const time = TIMES[C.G.timeIdx];
  const palettes = {
    Morning:   { top: 0x7fc4e8, bot: 0xdff3f2, sun: 0xfff2d0, sunI: 2.6, hemi: 0.95, fog: 0xbfe3e2, sunPos: [45, 62, -55] },
    Afternoon: { top: 0x4aa8e0, bot: 0xcfeef2, sun: 0xffffff, sunI: 2.9, hemi: 1.0, fog: 0xaedce4, sunPos: [18, 85, -30] },
    Sunset:    { top: 0x46589e, bot: 0xffa95e, sun: 0xff8f42, sunI: 2.35, hemi: 0.58, fog: 0xdfa878, sunPos: [-46, 20, -95] },
    Night:     { top: 0x0a1c38, bot: 0x274a6b, sun: 0xbfe0ff, sunI: 0.85, hemi: 0.38, fog: 0x16324e, sunPos: [-35, 55, -60] },
  };
  let p = { ...palettes[time] };
  if (C.region.id === 'abyss') { p.top = 0x081a33; p.bot = 0x1c4468; p.fog = 0x102a44; p.hemi = 0.78; p.sunI = Math.max(p.sunI, 1.25); }
  if (C.G.weather === 'Fog') { p.fog = 0xaebfb2; }
  if (C.G.weather === 'Cloudy') { p.sunI *= 0.78; p.hemi *= 0.9; p.fog = 0xb8c8c4; }
  if (C.G.weather === 'Rain') { p.sunI *= 0.62; p.hemi *= 0.8; }
  if (C.G.weather === 'Storm') { p.sunI *= 0.45; p.hemi *= 0.66; p.fog = 0x7e93a8; }
  C.sky.uniforms.top.value.set(p.top); C.sky.uniforms.bottom.value.set(p.bot);
  C.sky.uniforms.sunDir.value.set(...p.sunPos).normalize();
  C.waterKit.uniforms.sunDir.value.copy(C.sky.uniforms.sunDir.value);
  C.sun.color.set(p.sun); C.sun.intensity = p.sunI; C.sun.position.set(...p.sunPos);
  C.scene.children.forEach(o => { if (o.isHemisphereLight) o.intensity = p.hemi; });
  C.scene.fog.color.set(p.fog);
  C.scene.fog.near = C.G.weather === 'Fog' ? 26 : 95;
  C.scene.fog.far = C.G.weather === 'Fog' ? 170 : 540;
  C.rain.visible = C.G.weather === 'Rain' || C.G.weather === 'Storm';
  const mistBase = C.G.weather === 'Fog' ? 0.34 : time === 'Morning' ? 0.16 : time === 'Night' ? 0.07 : 0.1;
  C.mistBands.forEach((band, i) => {
    band.material.opacity = mistBase * (1 - i * 0.16);
    band.material.color.set(p.fog).lerp(new THREE.Color(0xffffff), 0.35);
  });
  C.renderer.toneMappingExposure = time === 'Sunset' ? 1.24 : time === 'Night' ? 1.05 : 1.16;
  C.sky.clouds.visible = time !== 'Night';
  const activity = C.fishActivity();
  $('envLine').textContent = `${time === 'Night' ? '🌙' : time === 'Sunset' ? '🌇' : '☀'} ${time} · ${C.G.weather}${C.G.event ? ' · ✦ ' + C.G.event.name : ''} · ${activity > 1.12 ? 'feeding hard' : activity > 0.95 ? 'fish rising' : 'fish wary'}${C.save.streak > 1 ? ' · 🔥 streak x' + C.save.streak : ''}`;
  $('statClock').textContent = time;
}
C.fishActivity = function fishActivity() {
  const t = TIMES[C.G.timeIdx];
  let a = t === 'Morning' || t === 'Sunset' ? 1.22 : t === 'Night' ? 1.02 : 0.92;
  if (C.G.weather === 'Cloudy') a *= 1.05;
  if (C.G.weather === 'Rain') a *= 1.14;
  if (C.G.weather === 'Fog') a *= 1.06;
  if (C.G.weather === 'Storm') a *= 1.28;
  if (C.G.event) a *= C.G.event.bite;
  return a;
}
C.setRegion = function setRegion(id, announce = true) {
  C.region = REGIONS.find(r => r.id === id) || REGIONS[0];
  C.save.region = C.region.id; C.persist();
  C.scene.remove(C.regionGroup); C.regionGroup = buildRegion(C.region); C.scene.add(C.regionGroup);
  C.scene.remove(C.waterKit.water); C.waterKit = buildWater(C.region); C.scene.add(C.waterKit.water);
  C.G.weather = C.region.weatherBias;
  C.player.position.set(0.6, 1.2, -4.5);
  $('regionName').textContent = C.region.name;
  $('regionSub').textContent = C.region.sub;
  C.applyEnvironment(); C.refreshHud();
  if (announce) C.showBanner(C.region.name, C.region.sub);
}
C.rollEvent = function rollEvent(announce = true) {
  const time = TIMES[C.G.timeIdx];
  const pool = EVENTS.filter(ev =>
    ev.id === 'aurora' ? time === 'Night' :
    ev.id === 'surge' ? (C.G.weather === 'Storm' || C.G.weather === 'Rain') :
    ev.id === 'golden' ? (time === 'Sunset' || time === 'Morning') : true);
  C.G.event = Math.random() < 0.55 && pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  if (C.G.event && announce) C.showBanner('✦ ' + C.G.event.name + ' ✦', C.G.event.note);
  return C.G.event;
}
C.advanceTime = function advanceTime() {
  C.G.timeIdx = (C.G.timeIdx + 1) % 4;
  if (C.G.timeIdx === 0) { C.save.day++; C.persist(); }
  if (Math.random() < 0.45) C.G.weather = WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
  C.rollEvent(false);
  C.applyEnvironment(); C.refreshHud(); C.audio.ui();
  if (C.G.event) C.showBanner('✦ ' + C.G.event.name + ' ✦', C.G.event.note); else C.toast(`${TIMES[C.G.timeIdx]} · ${C.G.weather} — the water changes`);
}

// ---------- HUD ----------
}
