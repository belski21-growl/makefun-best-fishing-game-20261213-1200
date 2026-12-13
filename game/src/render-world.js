// Realm of the Deep: region scenery - dock, cabin, shore and props per water.
import * as THREE from 'three';
import { mat, woodTexture, groundTexture } from './render-textures.js';
import { seeded } from './rng.js';
import { tree, instancedForest, forestBand, palm, rock, mountain, leafMat, jitterCone } from './render-flora.js';

export function buildRegion(region) {
  const g = new THREE.Group();
  const woodTex = woodTexture(); woodTex.repeat.set(1.6, 1.6);
  const wood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.88 });
  const woodDark = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x9a7c5c, roughness: 0.95 });
  // textured shore and far shore with a soft waterline lip
  const groundPalettes = {
    emerald: ['#3d7247', ['#2c5a36', '#548c52', '#6fa85e', '#8a9a5c']],
    coral: ['#dec9a0', ['#cbb384', '#f0e2c0', '#b89a6e', '#fff4d8']],
    marsh: ['#314f38', ['#223c2a', '#40644a', '#557a4e', '#6b8a58']],
    abyss: ['#1d3049', ['#14243a', '#2a4462', '#3a5a7a', '#274a5e']],
    glacier: ['#dcecf2', ['#c4dcea', '#f2f9fc', '#a9cadd', '#e4f2f8']],
    canyon: ['#b87a4e', ['#9e6238', '#d29a62', '#8a5230', '#e0aa72']],
    lagoon: ['#7a9a5e', ['#64824c', '#93b274', '#55703f', '#a8c48c']],
    storm: ['#4a4e56', ['#3a3e46', '#5c626c', '#2e323a', '#6c727c']],
  };
  const [gBase, gFleck] = groundPalettes[region.id] || groundPalettes.emerald;
  const gTex = groundTexture(gBase, gFleck, region.id.length * 131);
  gTex.repeat.set(26, 6);
  const groundMat = new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 });
  const shore = new THREE.Mesh(new THREE.BoxGeometry(260, 2.4, 48), groundMat);
  shore.position.set(0, -0.4, 31); shore.receiveShadow = true; g.add(shore);
  const lipTex = groundTexture(region.id === 'coral' ? '#e8d8ae' : '#6b7a52',
    ['#8a9a68', '#a8b47e', '#5c6e48', '#c9c49a'], 55);
  lipTex.repeat.set(30, 2);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(260, 1.1, 7),
    new THREE.MeshStandardMaterial({ map: lipTex, roughness: 1 }));
  lip.position.set(0, 0.05, 8.6); lip.rotation.x = 0.1; lip.receiveShadow = true; g.add(lip);
  const far = new THREE.Mesh(new THREE.BoxGeometry(380, 6, 72), groundMat);
  far.position.set(0, 0.6, -132); g.add(far);
  // dock: individual planks with gaps, side beams, posts, lanterns
  const dock = new THREE.Group();
  for (const bx of [-2.45, 2.45]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 25.5), woodDark);
    beam.position.set(bx, 0.82, 0); dock.add(beam);
  }
  for (let i = 0; i < 16; i++) {
    const plankMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9,
      color: new THREE.Color().setHSL(0.08, 0.32, 0.5 + ((i * 37) % 5) * 0.035) });
    const plank = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.26, 1.42), plankMat);
    plank.position.set(0, 1.06 + ((i * 13) % 3) * 0.012, 12.2 - i * 1.58);
    plank.rotation.y = ((i * 29) % 5 - 2) * 0.004;
    plank.receiveShadow = plank.castShadow = true; dock.add(plank);
    for (const nx of [-2.35, 2.35]) { // nail heads
      const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 8), mat(0x3a3f45, 0.5));
      nail.position.set(nx, 1.21, plank.position.z); dock.add(nail);
    }
  }
  // rope coil and bucket props on the dock
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 8, 20), mat(0xb89a6e, 1));
  rope.rotation.x = Math.PI / 2; rope.position.set(2.05, 1.28, -9.6); dock.add(rope);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.62, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x7a8894, roughness: 0.45, metalness: 0.6, side: THREE.DoubleSide }));
  bucket.position.set(-2.1, 1.5, -7.8); dock.add(bucket);
  for (const sx of [-2.6, 2.6]) for (let i = 0; i < 6; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 2.6, 7), wood);
    post.position.set(sx, 0, 11 - i * 4.4); dock.add(post);
    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.3, 6), mat(0x3c3428, 0.8));
    lampPost.position.set(sx, 2.2, 10 - i * 4.4); dock.add(lampPost);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffb84d, emissiveIntensity: 1.6 }));
    lamp.position.set(sx, 3.32, 10 - i * 4.4); dock.add(lamp);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffc478, transparent: true, opacity: 0.2, depthWrite: false }));
    halo.position.copy(lamp.position); dock.add(halo);
  }
  // landing net leaning on a lamp post, tackle box, mooring cleats
  const netGroup = new THREE.Group();
  const netHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 7), wood);
  netHandle.position.y = 1.3; netGroup.add(netHandle);
  const netHoop = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 8, 22), mat(0x8a97a2, 0.4));
  netHoop.position.y = 3.05; netHoop.scale.y = 1.25; netGroup.add(netHoop);
  const netMesh = new THREE.Mesh(new THREE.CircleGeometry(0.52, 18),
    new THREE.MeshStandardMaterial({ color: 0xd8e4e0, transparent: true, opacity: 0.34,
      side: THREE.DoubleSide, roughness: 0.9 }));
  netMesh.position.y = 3.05; netMesh.scale.y = 1.25; netGroup.add(netMesh);
  netGroup.position.set(-2.3, 1.12, 6.2); netGroup.rotation.z = 0.2; netGroup.rotation.y = 0.5; netGroup.scale.setScalar(0.82); dock.add(netGroup);
  const tackle = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.55), mat(0x35506b, 0.65));
  tackle.position.set(-1.95, 1.45, -4.6); tackle.castShadow = true; dock.add(tackle);
  const tackleLid = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.6), mat(0x2a4258, 0.65));
  tackleLid.position.set(-1.95, 1.76, -4.6); dock.add(tackleLid);
  for (const cz of [-10.5, -1.5, 7.5]) for (const cx of [-2.55, 2.55]) {
    const cleat = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 7), mat(0x6a767f, 0.4));
    cleat.rotation.z = Math.PI / 2; cleat.position.set(cx, 1.32, cz); dock.add(cleat);
  }
  const rope2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 8, 18), mat(0xa88a5e, 1));
  rope2.rotation.x = Math.PI / 2; rope2.position.set(-2.15, 1.26, 3.4); dock.add(rope2);
  g.add(dock);
  // boat
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.55, 4.6, 10, 1), wood);
  const gunwale = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.09, 8, 22), woodDark);
  gunwale.rotation.x = Math.PI / 2; gunwale.scale.set(1, 2.05, 1); gunwale.position.y = 0.95; boat.add(gunwale);
  const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.1, 7), wood);
  oar.position.set(0.5, 1.05, 0.4); oar.rotation.set(0.4, 0, 1.15); boat.add(oar);
  hull.rotation.x = Math.PI / 2; hull.scale.set(1, 1, 0.55); hull.position.y = 0.42; boat.add(hull);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.6), wood); bench.position.y = 0.82; boat.add(bench);
  boat.position.set(-8.5, 0.1, -6); boat.rotation.y = 0.5; g.add(boat);
  // crates, barrel, tackle box on dock
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), wood);
  crate.position.set(3.6, 1.75, 6); crate.castShadow = true; g.add(crate);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.58, 1.25, 12), wood);
  barrel.position.set(-3.7, 1.82, 2); barrel.castShadow = true; g.add(barrel);

  const R = region.id;
  if (R === 'emerald') {
    g.add(mountain(-100, -238, 1.5), mountain(110, -248, 1.7), mountain(0, -292, 2.05));
    for (let i = 0; i < 40; i++) {
      const side = i % 2 ? 1 : -1;
      g.add(tree(side * (17 + Math.random() * 66), 16 - Math.random() * 32, 0.8 + Math.random() * 1.45, Math.random() > 0.16));
      if (i % 3 === 0) g.add(tree(side * (30 + Math.random() * 84), -52 - Math.random() * 42, 1 + Math.random() * 1.15, true));
    }
    // dense instanced forest: far shore, side slopes and mountain skirts
    g.add(instancedForest([
      ...forestBand(300, -185, 185, -138, -98, 2.6, 0.95, 1.9),
      ...forestBand(130, -150, -24, -92, 14, 0.6, 0.85, 1.7),
      ...forestBand(130, 24, 150, -92, 14, 0.6, 0.85, 1.7),
      ...forestBand(170, -210, 210, -196, -140, 3.5, 1.1, 2.2),
    ], 0x2a5c38));
    // cabin with warm windows
    const cabin = new THREE.Group();
    const walls = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 7), wood); walls.position.y = 2.5; walls.castShadow = true; cabin.add(walls);
    for (let li = 0; li < 7; li++) { // horizontal log courses on the lake face
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 9.2, 9), woodDark);
      log.rotation.z = Math.PI / 2; log.position.set(0, 0.55 + li * 0.68, 3.55); cabin.add(log);
    }
    for (const fx of [-4.6, 4.6]) {
      const cornerPost = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 5.4, 9), woodDark);
      cornerPost.position.set(fx, 2.6, 3.5); cabin.add(cornerPost);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(7.4, 3.6, 4), mat(0x5a4030, 1));
    roof.position.y = 6.8; roof.rotation.y = Math.PI / 4; roof.scale.z = 0.78; cabin.add(roof);
    for (const wx of [-2.4, 2.4]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.7, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffa83c, emissiveIntensity: 1.3 }));
      win.position.set(wx, 2.7, 3.56); cabin.add(win);
    }
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, 1.1), mat(0x7a6a5e, 1));
    chimney.position.set(2.8, 8.2, -1); cabin.add(chimney);
    const porch = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.3, 3), wood);
    porch.position.set(0, 0.35, 5); cabin.add(porch);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.4, 0.14), mat(0x4a3423, 0.9));
    door.position.set(0, 1.9, 3.56); cabin.add(door);
    for (const wx of [-2.4, 2.4]) { // window frames and cross bars
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.95, 0.09), woodDark);
      frame.position.set(wx, 2.7, 3.52); cabin.add(frame);
      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.7, 0.06), woodDark);
      barV.position.set(wx, 2.7, 3.64); cabin.add(barV);
      const barH = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.06), woodDark);
      barH.position.set(wx, 2.7, 3.64); cabin.add(barH);
    }
    for (let i = 0; i < 12; i++) { // stacked firewood beside the porch
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.5, 8), woodDark);
      log.rotation.x = Math.PI / 2;
      log.position.set(5.6 + (i % 4) * 0.38, 0.35 + Math.floor(i / 4) * 0.36, 4.4);
      cabin.add(log);
    }
    for (let i = 0; i < 5; i++) { // drifting chimney smoke
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.55 + i * 0.24, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xe8ecec, transparent: true, opacity: 0.34 - i * 0.05, roughness: 1 }));
      puff.position.set(2.8 + i * 0.65, 10.1 + i * 0.85, -1 - i * 0.2);
      puff.scale.y = 0.72; cabin.add(puff);
    }
    cabin.position.set(-21, 0.8, 19); cabin.rotation.y = 0.42; cabin.scale.setScalar(1.12); g.add(cabin);
    // split-rail fence along the shore path
    for (let i = 0; i < 9; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.25, 7), woodDark);
      post.position.set(-16 + i * 2.6, 1.35, 13.5 + Math.sin(i) * 0.4); post.castShadow = true; g.add(post);
      if (i < 8) for (const ry of [1.55, 1.95]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.7, 6), wood);
        rail.rotation.z = Math.PI / 2; rail.rotation.y = Math.sin(i + 0.5) * 0.06;
        rail.position.set(-14.7 + i * 2.6, ry, 13.5 + Math.sin(i + 0.5) * 0.4); g.add(rail);
      }
    }
  } else if (R === 'coral') {
    g.add(mountain(-85, -218, 1.05, false), mountain(95, -226, 1.15, false));
    for (let i = 0; i < 30; i++) {
      const side = i % 2 ? 1 : -1;
      g.add(palm(side * (14 + Math.random() * 60), 14 - Math.random() * 26, 0.9 + Math.random() * 0.9));
      g.add(palm(-120 + Math.random() * 240, -106 - Math.random() * 22, 1 + Math.random() * 0.7));
    }
    g.add(instancedForest(forestBand(190, -170, 170, -136, -100, 2.6, 0.9, 1.6), 0x2f7a4e));
    // branching coral gardens under the surface, visible through clear water
    const coralColors = [0xff8a7a, 0xffb36b, 0xc89aff, 0x69d5c8, 0xff6a9a];
    for (let i = 0; i < 52; i++) {
      const color = coralColors[i % 5];
      const coral = new THREE.Group();
      const cm = mat(color, 0.65, { emissive: color, emissiveIntensity: 0.16 });
      const branches = 4 + Math.floor(Math.random() * 5);
      for (let b = 0; b < branches; b++) {
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.17, 1.1 + Math.random() * 1.5, 6), cm);
        const a = b / branches * Math.PI * 2;
        branch.position.set(Math.cos(a) * 0.4, 0.7, Math.sin(a) * 0.4);
        branch.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
        coral.add(branch);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), cm);
        tip.position.set(Math.cos(a) * 0.85, 1.45 + Math.random() * 0.5, Math.sin(a) * 0.85);
        coral.add(tip);
      }
      if (i % 4 === 0) { // fan coral
        const fan = new THREE.Mesh(new THREE.CircleGeometry(1.15, 14, 0, Math.PI),
          new THREE.MeshStandardMaterial({ color, roughness: 0.7, side: THREE.DoubleSide,
            transparent: true, opacity: 0.82, emissive: color, emissiveIntensity: 0.2 }));
        fan.position.y = 0.7; fan.rotation.y = Math.random() * 3; coral.add(fan);
      }
      coral.position.set(-72 + Math.random() * 144, -2.1, -16 - Math.random() * 82);
      coral.scale.setScalar(0.9 + Math.random() * 1.1);
      g.add(coral);
    }
    // starfish and shells on the sand lip
    for (let i = 0; i < 22; i++) {
      const star = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.16, 5), mat(i % 2 ? 0xff9a6a : 0xffc46a, 0.8));
      const side = Math.random() > 0.5 ? 1 : -1;
      star.position.set(side * (7 + Math.random() * 40), 0.95, 9.5 - Math.random() * 4);
      star.rotation.y = Math.random() * 3; g.add(star);
    }
    // lighthouse
    const light = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(1.7 - i * 0.16, 1.85 - i * 0.16, 3, 12), mat(i % 2 ? 0xf2ede2 : 0xd8554a, 0.8));
      seg.position.y = 1.5 + i * 3; light.add(seg);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffd76a, emissiveIntensity: 2.2 }));
    beacon.position.y = 16.4; light.add(beacon);
    light.position.set(34, 0.8, -96); g.add(light);
  } else if (R === 'marsh') {
    g.add(mountain(-80, -222, 1.1, false), mountain(90, -230, 1.2, false));
    for (let i = 0; i < 44; i++) {
      const side = i % 2 ? 1 : -1;
      g.add(tree(side * (14 + Math.random() * 66), 15 - Math.random() * 30, 0.9 + Math.random(), false, Math.random() > 0.45));
      g.add(tree(-125 + Math.random() * 250, -106 - Math.random() * 24, 1 + Math.random(), false, true));
    }
    // lily pads and fireflies
    for (let i = 0; i < 70; i++) {
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.5 + Math.random() * 0.9, 10), mat(0x3f7a4a, 0.9));
      pad.rotation.x = -Math.PI / 2; pad.position.set(-60 + Math.random() * 120, 0.14, -8 - Math.random() * 70); g.add(pad);
    }
    const hut = new THREE.Group();
    const walls = new THREE.Mesh(new THREE.BoxGeometry(8, 4.4, 6.4), wood); walls.position.y = 3.4; hut.add(walls);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.6, 3, 4), mat(0x4a5a3c, 1));
    roof.position.y = 7; roof.rotation.y = Math.PI / 4; roof.scale.z = 0.78; hut.add(roof);
    for (const [lx, lz] of [[-3.4, -2.6], [3.4, -2.6], [-3.4, 2.6], [3.4, 2.6]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 3.4, 6), wood);
      leg.position.set(lx, 0.6, lz); hut.add(leg);
    }
    hut.position.set(-27, 0, -34); hut.rotation.y = 0.5; g.add(hut);
  } else if (R === 'glacier') {
    g.add(mountain(-95, -240, 1.65), mountain(105, -250, 1.8), mountain(0, -295, 2.1));
    g.add(instancedForest(forestBand(240, -180, 180, -140, -100, 2.6, 0.9, 1.7), 0x2a4a5e));
    for (let i = 0; i < 26; i++) { // icebergs and floes
      const berg = new THREE.Mesh(new THREE.ConeGeometry(1.6 + Math.random() * 3.4, 2.5 + Math.random() * 5, 7),
        mat(0xe8f4fa, 0.35));
      berg.position.set(-85 + Math.random() * 170, 0.4, -34 - Math.random() * 85);
      berg.rotation.y = Math.random() * 3; g.add(berg);
    }
    for (let i = 0; i < 3; i++) { // aurora ribbons over the shelf
      const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(320, 16 + i * 7, 48, 1),
        new THREE.MeshBasicMaterial({ color: [0x69ffb8, 0x69c8ff, 0xb89aff][i], transparent: true,
          opacity: 0.16 - i * 0.035, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      const pos = ribbon.geometry.attributes.position;
      for (let v = 0; v < pos.count; v++) pos.setY(v, pos.getY(v) + Math.sin(pos.getX(v) * 0.035 + i * 1.7) * 7);
      ribbon.position.set(0, 74 + i * 13, -235 - i * 18); g.add(ribbon);
    }
  } else if (R === 'canyon') {
    for (const [mx, mz, ms] of [[-95, -215, 1.5], [100, -228, 1.7], [-30, -262, 1.9], [55, -275, 1.6]]) {
      const mesa = new THREE.Mesh(new THREE.CylinderGeometry(34 * ms, 48 * ms, 42 * ms, 9), mat(0xa8623c, 1));
      mesa.position.set(mx, 12 * ms, mz); g.add(mesa);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(36 * ms, 35 * ms, 5 * ms, 9), mat(0xc47e4c, 1));
      cap.position.set(mx, 34 * ms, mz); g.add(cap);
    }
    for (let i = 0; i < 34; i++) { // saguaro and scrub
      const side = i % 2 ? 1 : -1;
      const cactus = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 2.6, 4, 8), mat(0x3f7a4e, 0.9));
      trunk.position.y = 1.9; cactus.add(trunk);
      for (const ax of [-0.75, 0.75]) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.1, 4, 8), mat(0x3f7a4e, 0.9));
        arm.position.set(ax, 2.3, 0); cactus.add(arm);
      }
      cactus.position.set(side * (16 + Math.random() * 70), 0.8, 14 - Math.random() * 40);
      g.add(cactus);
    }
    // waterfall plunge pool backdrop
    const falls = new THREE.Mesh(new THREE.PlaneGeometry(9, 46),
      new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.55, depthWrite: false }));
    falls.position.set(-52, 22, -150); g.add(falls);
  } else if (R === 'lagoon') {
    g.add(mountain(-90, -232, 1.25, false), mountain(98, -240, 1.35, false));
    g.add(instancedForest(forestBand(200, -175, 175, -138, -100, 2.6, 0.9, 1.6), 0x4a7a52));
    for (let i = 0; i < 38; i++) { // sakura canopy trees, petal drift on the water
      const side = i % 2 ? 1 : -1;
      const t = tree(side * (14 + Math.random() * 62), 15 - Math.random() * 30, 0.95 + Math.random(), false);
      t.traverse(o => { if (o.isMesh && o.material && o.material.color) o.material = leafMat([0xf2a8c4, 0xf6c4d8, 0xe88ab0][i % 3]); });
      g.add(t);
      const petal = new THREE.Mesh(new THREE.CircleGeometry(0.5 + Math.random() * 0.8, 8),
        new THREE.MeshBasicMaterial({ color: 0xf6c4d8, transparent: true, opacity: 0.5, depthWrite: false }));
      petal.rotation.x = -Math.PI / 2;
      petal.position.set(-55 + Math.random() * 110, 0.16, -8 - Math.random() * 66); g.add(petal);
    }
    // vermilion torii gate in the shallows
    const torii = new THREE.Group();
    for (const tx of [-4.5, 4.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 13, 10), mat(0xc23a2a, 0.7));
      post.position.set(tx, 5.2, 0); torii.add(post);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(15, 1.1, 1.2), mat(0xc23a2a, 0.7));
    beam.position.y = 12.2; torii.add(beam);
    const beam2 = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.8, 0.9), mat(0xc23a2a, 0.7));
    beam2.position.y = 9.6; torii.add(beam2);
    torii.position.set(26, 0, -78); g.add(torii);
  } else if (R === 'storm') {
    g.add(mountain(-85, -228, 1.35, false), mountain(95, -238, 1.5, false));
    g.add(instancedForest(forestBand(200, -175, 175, -138, -100, 2.6, 0.9, 1.6), 0x24382e));
    for (let i = 0; i < 30; i++) { // black basalt stacks and surge foam
      const stack = new THREE.Mesh(new THREE.ConeGeometry(1.8 + Math.random() * 3, 5 + Math.random() * 11, 7), mat(0x2e323a, 1));
      stack.position.set(-90 + Math.random() * 180, 1.2, -38 - Math.random() * 80);
      stack.rotation.z = (Math.random() - 0.5) * 0.24; g.add(stack);
      const foam = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.4 + Math.random() * 2, 18),
        new THREE.MeshBasicMaterial({ color: 0xeef6fa, transparent: true, opacity: 0.4, depthWrite: false }));
      foam.rotation.x = -Math.PI / 2;
      foam.position.set(stack.position.x, 0.18, stack.position.z); g.add(foam);
    }
  } else {
    // abyss: crystal spires, glowing plants, cave arch
    for (let i = 0; i < 24; i++) {
      const side = i % 2 ? 1 : -1;
      const crystal = new THREE.Mesh(new THREE.ConeGeometry(1 + Math.random() * 2.2, 6 + Math.random() * 13, 6),
        new THREE.MeshStandardMaterial({ color: [0x69c8ff, 0x9874c7, 0x69ffd8][i % 3], roughness: 0.25,
          emissive: [0x2a7ab8, 0x6a4a9e, 0x2a9e7a][i % 3], emissiveIntensity: 0.85, transparent: true, opacity: 0.92 }));
      crystal.position.set(side * (18 + Math.random() * 85), 2.5, 12 - Math.random() * 120);
      crystal.rotation.z = (Math.random() - 0.5) * 0.35; g.add(crystal);
    }
    g.add(mountain(-70, -238, 1.45, false), mountain(85, -252, 1.7, false));
    g.add(instancedForest(forestBand(220, -175, 175, -138, -100, 2.6, 0.95, 1.8), 0x1e3a4e));
    // bioluminescent shore plants: glowing bulbs on dark stalks
    for (let i = 0; i < 64; i++) {
      const side = Math.random() > 0.5 ? 1 : -1;
      const glowColor = [0x69ffd8, 0x69c8ff, 0xc89aff][i % 3];
      const plant = new THREE.Group();
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 1.1, 6), mat(0x1e3a44, 0.9));
      stalk.position.y = 0.55; plant.add(stalk);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17 + Math.random() * 0.1, 10, 8),
        new THREE.MeshStandardMaterial({ color: glowColor, emissive: glowColor, emissiveIntensity: 2.1 }));
      bulb.position.y = 1.2; plant.add(bulb);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8),
        new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.16, depthWrite: false }));
      halo.position.y = 1.2; plant.add(halo);
      plant.position.set(side * (7 + Math.random() * 55), 0.8, 12 - Math.random() * 46);
      g.add(plant);
    }
  }
  // reeds and rocks along the waterline in every region
  for (let i = 0; i < 90; i++) {
    const side = Math.random() > 0.5 ? 1 : -1;
    const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 1.8 + Math.random() * 1.6, 5),
      mat(R === 'coral' ? 0x4aa86b : 0x5a8a4a, 1));
    reed.position.set(side * (13 + Math.random() * 48), 0.55, 6 - Math.random() * 34);
    reed.rotation.z = (Math.random() - 0.5) * 0.22; g.add(reed);
    if (i % 4 === 0) {
      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.3, 4, 8), mat(0x6b4a2a, 1));
      head.position.set(reed.position.x, reed.position.y + 1.05, reed.position.z); g.add(head);
    }
  }
  for (let i = 0; i < 26; i++) {
    const side = Math.random() > 0.5 ? 1 : -1;
    g.add(rock(side * (16 + Math.random() * 62), 4 - Math.random() * 58, 0.45 + Math.random() * 0.95));
  }
  // bushes, grass tufts and wildflowers framing the shore (foreground depth)
  const bushGreens = R === 'abyss' ? [0x2a4a5e, 0x35586e, 0x274a52] : R === 'coral'
    ? [0x3f9a5c, 0x57b56e, 0x2f8a6b] : [0x2e6338, 0x3f7f47, 0x548f4e];
  for (let i = 0; i < 46; i++) {
    const side = Math.random() > 0.5 ? 1 : -1;
    const bush = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 + Math.random() * 0.5, 1),
        leafMat(bushGreens[j % 3]));
      puff.position.set((Math.random() - 0.5) * 1.3, 0.42 + Math.random() * 0.5, (Math.random() - 0.5) * 1.1);
      puff.scale.y = 0.78; puff.castShadow = true; bush.add(puff);
    }
    if (R === 'emerald' && i % 3 === 0) for (let f = 0; f < 7; f++) { // wildflower dots
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 6),
        mat([0xffd76a, 0xff9ad5, 0xffffff][f % 3], 0.6));
      fl.position.set((Math.random() - 0.5) * 1.6, 0.75 + Math.random() * 0.4, (Math.random() - 0.5) * 1.3);
      bush.add(fl);
    }
    bush.position.set(side * (8.5 + Math.random() * 52), 0.75, 8.5 + Math.random() * 7.5);
    bush.scale.setScalar(0.8 + Math.random() * 1.1);
    g.add(bush);
  }
  const grassSpots = [];
  const grnd = seeded(31337);
  for (let i = 0; i < 420; i++) {
    const side = grnd() > 0.5 ? 1 : -1;
    grassSpots.push([side * (6.5 + grnd() * 58), 0.8, 7.5 + grnd() * 9, 0.55 + grnd() * 0.95]);
  }
  const grass = new THREE.InstancedMesh(jitterCone(0.3, 1.05, 6, 0.5, 606),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), grassSpots.length);
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const base = new THREE.Color(R === 'coral' ? 0x57a85e : R === 'abyss' ? 0x2c5a66 : 0x4c8f4a), col = new THREE.Color();
    grassSpots.forEach(([x, y, z, s], i) => {
      e.set((i % 5 - 2) * 0.06, i * 2.4, (i % 7 - 3) * 0.05); q.setFromEuler(e);
      m.compose(new THREE.Vector3(x, y + 0.45 * s, z), q, new THREE.Vector3(s, s, s));
      grass.setMatrixAt(i, m);
      col.copy(base).offsetHSL(0, 0, (i % 9 - 4) * 0.02); grass.setColorAt(i, col);
    });
  }
  g.add(grass);
  return g;
}

