// Realm of the Deep: the articulated angler model.
import * as THREE from 'three';
import { mat, fabricTexture } from './render-textures.js';

export function buildCharacter() {
  const g = new THREE.Group();
  const skin = mat(0xe2ac86, 0.58);
  const jacket = new THREE.MeshStandardMaterial({ map: fabricTexture('#55704a', '#3c5534'), roughness: 0.92 });
  const vest = new THREE.MeshStandardMaterial({ map: fabricTexture('#9a865c', '#77643f'), roughness: 0.96 });
  const pants = new THREE.MeshStandardMaterial({ map: fabricTexture('#4c4438', '#38312a'), roughness: 0.96 });
  const bootM = mat(0x3a2e22, 0.72), hairM = mat(0x2e2118, 0.88);
  const hips = new THREE.Group(); hips.position.y = 1.14; g.add(hips);
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), pants);
  pelvis.scale.set(1.05, 0.72, 0.8); hips.add(pelvis);
  const torso = new THREE.Group(); torso.position.y = 0.18; hips.add(torso);
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.56, 6, 14), jacket);
  chest.position.y = 0.44; chest.scale.set(1.12, 1, 0.74); chest.castShadow = true; torso.add(chest);
  const vestMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.34, 6, 12), vest);
  vestMesh.position.set(0, 0.36, -0.05); vestMesh.scale.set(1.1, 1, 0.82); torso.add(vestMesh);
  for (const px of [-0.2, 0.2]) {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.11), mat(0x6b5c3e, 0.95));
    pocket.position.set(px, 0.28, -0.37); torso.add(pocket);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.1, 0.13), mat(0x7d6c48, 0.95));
    flap.position.set(px, 0.45, -0.37); torso.add(flap);
    const snap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 8), mat(0xc8a44a, 0.4));
    snap.rotation.x = Math.PI / 2; snap.position.set(px, 0.45, -0.44); torso.add(snap);
    // backpack shoulder strap over the vest
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.78, 0.05), mat(0x4a4034, 0.95));
    strap.position.set(px * 1.25, 0.48, -0.38); strap.rotation.x = 0.1; torso.add(strap);
  }
  // jacket zipper line and collar
  const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.72, 0.03), mat(0x2e3a2a, 0.7));
  zipper.position.set(0, 0.44, -0.42); torso.add(zipper);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.09, 8, 16), jacket);
  collar.position.y = 0.86; collar.rotation.x = Math.PI / 2 - 0.25; torso.add(collar);
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.3, 16), jacket);
  hem.position.y = 0.08; hem.scale.z = 0.76; torso.add(hem);
  for (const sx of [-1, 1]) {
    const shoulderPad = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), jacket);
    shoulderPad.position.set(sx * 0.44, 0.76, 0); shoulderPad.scale.set(1, 0.82, 1); torso.add(shoulderPad);
  }
  // tackle pouch and lure box on the belt
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.18), mat(0x6b5c3e, 0.95));
  pouch.position.set(0.42, -0.06, -0.1); torso.add(pouch);
  const lureBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.24), mat(0x35506b, 0.7));
  lureBox.position.set(-0.42, -0.04, 0.05); torso.add(lureBox);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.16, 14), mat(0x3a2e22, 0.85));
  belt.position.y = 0.02; belt.scale.z = 0.8; torso.add(belt);
  // backpack
  const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.42, 6, 10),
    new THREE.MeshStandardMaterial({ map: fabricTexture('#6b6248', '#4e4634'), roughness: 0.96 }));
  pack.position.set(0, 0.48, 0.42); pack.scale.set(1, 1.05, 0.62); pack.castShadow = true; torso.add(pack);
  const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.5, 0.14), mat(0x5a5140, 0.96));
  packPocket.position.set(0, 0.34, 0.66); torso.add(packPocket);
  for (const px of [-0.16, 0.16]) {
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.05), mat(0x2e2a24, 0.7));
    buckle.position.set(px, 0.72, 0.68); torso.add(buckle);
  }
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.62, 10), mat(0x9a5a44, 0.95));
  roll.rotation.z = Math.PI / 2; roll.position.set(0, 0.94, 0.42); torso.add(roll);
  // head, hair, cap
  const headG = new THREE.Group(); headG.position.y = 1.02; torso.add(headG);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.24, 10), skin); neck.position.y = -0.05; headG.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.265, 22, 18), skin);
  head.position.y = 0.24; head.scale.set(0.86, 1.12, 0.92); head.castShadow = true; headG.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.278, 22, 14, 0, Math.PI * 2, 0, 1.65), hairM);
  hair.position.set(0, 0.28, 0.03); hair.scale.set(0.88, 1.1, 0.94); headG.add(hair);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.295, 22, 12, 0, Math.PI * 2, 0, 1.25), mat(0x35506b, 0.9));
  cap.position.y = 0.33; cap.scale.set(0.9, 0.98, 0.96); headG.add(cap);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.05, 14, 1, false, -0.9, 1.8), mat(0x35506b, 0.9));
  brim.position.set(0, 0.39, -0.26); brim.scale.setScalar(0.88); brim.rotation.x = 0.12; headG.add(brim);
  for (const ex of [-0.11, 0.11]) {
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat(0xf6f2ea, 0.35));
    white.position.set(ex * 0.92, 0.26, -0.228); white.scale.set(0.8, 0.95, 0.5); white.scale.set(1, 1.15, 0.55); headG.add(white);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), mat(0x241610, 0.3));
    eye.position.set(ex * 0.92, 0.26, -0.248); eye.scale.setScalar(0.82); headG.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.03), hairM);
    brow.position.set(ex * 0.92, 0.345, -0.232); brow.scale.setScalar(0.88); brow.rotation.z = ex < 0 ? 0.12 : -0.12; headG.add(brow);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), skin);
    ear.position.set(ex * 2.55, 0.24, 0.01); ear.scale.set(0.45, 1, 0.7); headG.add(ear);
    // hair tufts escaping under the cap
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 7), hairM);
    tuft.position.set(ex * 2.1, 0.34, 0.1); tuft.rotation.z = ex < 0 ? 0.35 : -0.35; headG.add(tuft);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skin);
  nose.position.set(0, 0.18, -0.255); nose.scale.set(0.72, 1, 0.85); nose.scale.set(0.85, 1.15, 1); headG.add(nose);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 6, 12, Math.PI * 0.8), mat(0x9a5a48, 0.6));
  mouth.position.set(0, 0.085, -0.242); mouth.scale.setScalar(0.85); mouth.rotation.z = Math.PI + Math.PI * 0.1; headG.add(mouth);
  for (const cx of [-0.17, 0.17]) { // sun-kissed cheeks
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xd88a6a, roughness: 0.8, transparent: true, opacity: 0.55 }));
    cheek.position.set(cx * 0.88, 0.14, -0.205); cheek.scale.set(0.85, 0.6, 0.35); cheek.scale.set(1, 0.7, 0.4); headG.add(cheek);
  }
  const capBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 12), mat(0xd8b36b, 0.45));
  capBadge.rotation.x = Math.PI / 2 - 0.35; capBadge.position.set(0, 0.47, -0.255); capBadge.scale.setScalar(0.85); headG.add(capBadge);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.11, 10, 18), mat(0xb85c48, 0.95));
  scarf.position.y = -0.12; scarf.rotation.x = Math.PI / 2 - 0.18; headG.add(scarf);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), skin);
  jaw.position.set(0, 0.02, -0.05); jaw.scale.set(0.82, 0.78, 0.9); headG.add(jaw);
  for (const hx of [-0.235, 0.235]) { // hair escaping at the sides, under the cap
    const sideHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.22, 4, 8), hairM);
    sideHair.position.set(hx, 0.22, 0.04); sideHair.rotation.z = hx < 0 ? 0.14 : -0.14; headG.add(sideHair);
  }
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.07), mat(0xa8503e, 0.95));
  scarfTail.position.set(0.2, -0.42, -0.24); scarfTail.rotation.z = 0.14; headG.add(scarfTail);
  // arms: shoulder pivots, upper arm, elbow, forearm, hand
  function arm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * 0.46, 0.72, 0); torso.add(shoulder);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.38, 5, 12), jacket);
    upper.position.y = -0.26; upper.castShadow = true; shoulder.add(upper);
    const elbow = new THREE.Group(); elbow.position.y = -0.52; shoulder.add(elbow);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.34, 5, 12), mat(0x5d7a52, 0.9));
    fore.position.y = -0.24; elbow.add(fore);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat(0x2e2a24, 0.85));
    glove.position.y = -0.52; glove.scale.set(0.9, 1.15, 0.9); elbow.add(glove);
    for (let f = 0; f < 4; f++) { // curled fingers gripping the rod
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.09, 4, 7), mat(0xc89878, 0.65));
      finger.position.set(-0.07 + f * 0.047, -0.63, -0.05);
      finger.rotation.x = 0.85; elbow.add(finger);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.1, 4, 7), mat(0xc89878, 0.65));
    thumb.position.set(side * -0.11, -0.56, -0.07); thumb.rotation.z = side * 0.7; elbow.add(thumb);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.14, 10), mat(0x46543e, 0.92));
    cuff.position.y = -0.4; elbow.add(cuff);
    return { shoulder, elbow };
  }
  function leg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.2, -0.08, 0); hips.add(hip);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.44, 5, 12), pants);
    thigh.position.y = -0.27; thigh.castShadow = true; hip.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.52; hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.38, 5, 12), pants);
    shin.position.y = -0.23; knee.add(shin);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.44), bootM);
    boot.position.set(0, -0.43, -0.08); knee.add(boot);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), bootM);
    toe.position.set(0, -0.45, -0.3); toe.scale.set(0.92, 0.62, 1); knee.add(toe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.52), mat(0x241a12, 0.95));
    sole.position.set(0, -0.515, -0.1); knee.add(sole);
    const bootTop = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.24, 10), mat(0x4a3826, 0.8));
    bootTop.position.y = -0.3; knee.add(bootTop);
    for (let li = 0; li < 3; li++) { // boot laces
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.04), mat(0x8a7350, 0.9));
      lace.position.set(0, -0.3 - li * 0.07, -0.21 - li * 0.045); lace.rotation.x = 0.5; knee.add(lace);
    }
    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mat(0x3e382e, 0.9));
    kneePad.position.set(0, -0.02, -0.13); kneePad.scale.set(1, 1.1, 0.55); knee.add(kneePad);
    return { hip, knee };
  }
  const parts = { hips, torso, headG, armL: arm(-1), armR: arm(1), legL: leg(-1), legR: leg(1) };
  g.userData.parts = parts;
  return g;
}

// Natural countershaded skin: dark olive/slate back fading through the
// flank tone to a pale belly, fine overlapping scales, species markings
// muted toward real fish colors instead of flat cartoon fills.
