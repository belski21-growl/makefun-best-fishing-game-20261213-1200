// Realm of the Deep: two-bone arm IK, rod pose and character animation.
// The model faces local -z; a positive shoulder rotation swings the limb
// forward. Arms solve onto real targets: right hand on the rod grip, left
// hand on the butt while casting and on the reel crank knob afterwards.
import * as THREE from 'three';
import { clamp, lerp } from './util.js';

export function createAnim(C) {
const DOWN = new THREE.Vector3(0, -1, 0);
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const easeOut = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const easeInOut = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

C.solveArm = function solveArm(arm, side, targetWorld) {
  // target in torso space (uniform scale, so lengths stay in model units)
  const target = C.P.torso.worldToLocal(targetWorld.clone());
  const shoulderPos = arm.shoulder.position;
  const toTarget = _v1.copy(target).sub(shoulderPos);
  const L1 = 0.52, L2 = 0.52;
  const d = clamp(toTarget.length(), 0.28, L1 + L2 - 0.02);
  const dir = toTarget.normalize();
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  // elbow pole: down, out to the side and slightly back, like a real arm
  const pole = _v2.set(side * 0.85, -1, 0.38);
  pole.addScaledVector(dir, -pole.dot(dir));
  if (pole.lengthSq() < 0.001) pole.set(side, 0, 0);
  pole.normalize();
  const elbowPos = _v3.copy(shoulderPos).addScaledVector(dir, a).addScaledVector(pole, h);
  const upperDir = elbowPos.clone().sub(shoulderPos).normalize();
  const foreDir = target.clone().sub(elbowPos).normalize();
  arm.shoulder.quaternion.setFromUnitVectors(DOWN, upperDir);
  _q1.copy(arm.shoulder.quaternion).invert();
  arm.elbow.quaternion.setFromUnitVectors(DOWN, foreDir.applyQuaternion(_q1));
}

// Rod pose for the current state: grip point, pitch (radians above the
// forward horizontal; > PI/2 means the tip is back over the shoulder) and
// yaw. Cast = wind back during charge, whip forward on release with a
// follow-through dip, then settle. Fight = rod up against the fish, pumped
// down while cranking. Hook set and line-break recoil snap the tip up.
C.rodPose = function rodPose(t) {
  const grip = new THREE.Vector3(C.player.position.x + 0.42, C.player.position.y + 1.78, C.player.position.z - 0.58);
  let pitch = 0.52, yaw = 0.06, bend = 0.1;
  if (C.G.mode === 'explore' || C.G.mode === 'menu') { pitch = 0.3; grip.y -= 0.35; grip.z += 0.3; }
  if (C.G.charging) {
    const w = easeInOut(C.G.castPower);
    pitch = lerp(0.52, 2.05, w);            // tip sweeps back over the shoulder
    yaw = lerp(0.06, 0.5, w);               // rod cocks to the right side
    grip.y += w * 0.42; grip.z += w * 0.34; grip.x += w * 0.12;
    bend = 0.1 + w * 0.3;
  } else if (C.G.castAnim < 0.85) {
    const k = C.G.castAnim / 0.85;
    // fast whip forward (first 40%), follow-through dip, gentle settle
    pitch = k < 0.4 ? lerp(2.05, 0.12, easeOut(k / 0.4))
      : k < 0.62 ? lerp(0.12, -0.06, easeInOut((k - 0.4) / 0.22))
      : lerp(-0.06, 0.52, easeInOut((k - 0.62) / 0.38));
    yaw = lerp(0.5, 0.06, easeOut(Math.min(1, k / 0.5)));
    grip.y += Math.sin(Math.min(1, k / 0.4) * Math.PI) * 0.3 - (k > 0.4 ? 0.12 : 0);
    grip.z -= easeOut(Math.min(1, k / 0.45)) * 0.34;
    bend = 0.42 * Math.sin(Math.min(1, k / 0.55) * Math.PI);
  }
  if (C.G.mode === 'waiting' || C.G.mode === 'bite') { pitch = 0.58 + Math.sin(t * 1.4) * 0.03; bend = 0.14; }
  if (C.G.mode === 'fight') {
    const reeling = !!C.G.keys.Space;
    pitch = 0.78 + C.G.tension * 0.5 - (reeling ? 0.22 : 0); // pump: lift, then crank down
    yaw = 0.06 + C.G.fishDir * (0.1 + C.G.surge * 0.22);
    grip.x -= C.G.fishDir * C.G.surge * 0.14;
    grip.y += C.G.tension * 0.16;
    bend = 0.3 + C.G.tension * 0.95;
  }
  if (C.G.hookAnim < 0.5) { // hook set: sharp lift, then into the fight pose
    const k = C.G.hookAnim / 0.5;
    pitch += Math.sin(k * Math.PI) * 0.85;
    grip.y += Math.sin(k * Math.PI) * 0.3; grip.z += Math.sin(k * Math.PI) * 0.18;
    bend += Math.sin(k * Math.PI) * 0.4;
  }
  if (C.G.mode === 'catch') { pitch = 0.34; yaw = 0.3; grip.y -= 0.2; bend = 0.22; }
  if (C.FX.recoil > 0) { // line break: rod springs up and back, then settles
    const r = Math.sin(C.FX.recoil * Math.PI);
    pitch += r * 0.9; grip.y += r * 0.34; grip.z += r * 0.2;
    bend = Math.max(0.03, bend - r * 0.8);
  }
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  return { grip, dir, pitch, yaw, bend };
}

C.poseCharacter = function poseCharacter(t, dt) {
  C.G.castAnim += dt; C.G.hookAnim += dt; C.G.landAnim += dt;
  const walk = C.G.moving ? Math.sin(C.G.walkPhase) : 0;
  const breathe = Math.sin(t * 1.65) * 0.5 + 0.5;
  const fishingPose = ['fishing', 'casting', 'waiting', 'bite', 'fight', 'catch'].includes(C.G.mode);
  const reeling = C.G.mode === 'fight' && C.G.keys.Space;
  if (reeling) C.G.reelAngle += dt * 10.5;
  const strain = C.G.mode === 'fight' ? C.G.tension : 0;
  const wind = C.G.charging ? easeInOut(C.G.castPower) : 0;
  const whip = C.G.castAnim < 0.4 ? Math.sin((C.G.castAnim / 0.4) * Math.PI * 0.5) : 0;

  // ----- legs and hips: staggered athletic stance while fishing -----
  if (fishingPose) {
    const crouch = 0.1 + strain * 0.12 + wind * 0.06;
    C.P.hips.position.y = 1.14 - crouch + breathe * 0.008;
    C.P.hips.position.x = C.G.mode === 'fight' ? -C.G.fishDir * C.G.surge * 0.07 : wind * 0.05;
    C.P.hips.rotation.z = C.G.mode === 'fight' ? C.G.fishDir * C.G.surge * 0.06 : 0;
    C.P.hips.rotation.y = wind * 0.42 - whip * 0.3; // coil back, uncoil through the cast
    C.P.legL.hip.rotation.x = 0.42 + crouch * 0.7;  // left foot forward
    C.P.legL.knee.rotation.x = -(0.5 + crouch * 1.1);
    C.P.legR.hip.rotation.x = -0.34 - strain * 0.14; // right foot braced back
    C.P.legR.knee.rotation.x = -(0.22 + crouch * 0.6);
    C.P.legL.hip.rotation.z = 0.1; C.P.legR.hip.rotation.z = -0.12;
  } else {
    C.P.hips.position.y = 1.14 + (C.G.moving ? Math.abs(Math.sin(C.G.walkPhase)) * 0.055 : breathe * 0.016);
    C.P.hips.position.x = 0;
    C.P.hips.rotation.z = C.G.moving ? Math.sin(C.G.walkPhase) * 0.055 : Math.sin(t * 0.8) * 0.012;
    C.P.hips.rotation.y = C.G.moving ? Math.sin(C.G.walkPhase) * 0.09 : 0;
    C.P.legL.hip.rotation.x = walk * 0.58; C.P.legR.hip.rotation.x = -walk * 0.58;
    C.P.legL.knee.rotation.x = -Math.max(0, Math.sin(C.G.walkPhase - 0.7)) * (C.G.moving ? 0.9 : 0.04);
    C.P.legR.knee.rotation.x = -Math.max(0, Math.sin(C.G.walkPhase + Math.PI - 0.7)) * (C.G.moving ? 0.9 : 0.04);
    C.P.legL.hip.rotation.z = 0.04; C.P.legR.hip.rotation.z = -0.04;
  }

  // ----- torso and head (positive rotation.x leans BACK, negative forward) -----
  if (C.G.mode === 'catch') {
    C.P.torso.rotation.set(-0.06, -0.24 + Math.sin(t * 1.2) * 0.05, 0);
    C.P.headG.rotation.set(0.1, -0.35, 0);
  } else if (fishingPose) {
    const lean = wind * 0.3 - whip * 0.34           // coil back, throw weight forward
      + (C.G.mode === 'fight' ? 0.14 + strain * 0.22 : 0.03)  // lean back against the fish
      + (C.G.hookAnim < 0.5 ? Math.sin((C.G.hookAnim / 0.5) * Math.PI) * 0.2 : 0)
      + (C.FX.recoil > 0 ? Math.sin(C.FX.recoil * Math.PI) * 0.16 : 0);
    C.P.torso.rotation.x = lean;
    C.P.torso.rotation.y = wind * 0.55 - whip * 0.45
      + (C.G.mode === 'fight' ? C.G.fishDir * (0.12 + C.G.surge * 0.16) : Math.sin(t * 0.7) * 0.03);
    C.P.torso.rotation.z = strain * 0.045 * Math.sin(t * 9) + wind * 0.08;
    C.P.headG.rotation.x = C.G.mode === 'fight' ? -0.12 : -0.04; // eyes down on the water
    C.P.headG.rotation.y = C.G.mode === 'fight' ? C.G.fishDir * 0.3 : -wind * 0.3;
  } else {
    C.P.torso.rotation.x = C.G.moving ? -0.1 : (breathe - 0.5) * 0.03;
    C.P.torso.rotation.y = C.G.moving ? -Math.sin(C.G.walkPhase) * 0.1 : 0;
    C.P.torso.rotation.z = 0;
    C.P.headG.rotation.x = 0;
    C.P.headG.rotation.y = Math.sin(t * 0.55) * 0.14;
  }

  // ----- rod curve from the pose, bending under load -----
  const { grip, dir, bend } = C.rodPose(t);
  const butt = grip.clone().addScaledVector(dir, -0.78);
  const tip = grip.clone().addScaledVector(dir, 4.55);
  tip.y -= bend * 1.35; tip.z += bend * 0.55;
  const ctrl = grip.clone().addScaledVector(dir, 2.3);
  ctrl.y -= bend * 0.35;
  const curve = new THREE.QuadraticBezierCurve3(butt, ctrl, tip);
  C.rodSegments.forEach((seg, i) => {
    const a = curve.getPoint(i / 7), b = curve.getPoint((i + 1) / 7);
    seg.position.copy(a).lerp(b, 0.5);
    seg.lookAt(b); seg.rotateX(Math.PI / 2);
    seg.scale.y = a.distanceTo(b) / 0.62;
  });
  const handleA = curve.getPoint(0), handleB = curve.getPoint(0.17);
  C.rodHandle.position.copy(handleA).lerp(handleB, 0.5);
  C.rodHandle.lookAt(handleB); C.rodHandle.rotateX(Math.PI / 2);
  C.rodHandle.scale.y = handleA.distanceTo(handleB) / 0.85;
  C.rodGuides.forEach((guide, i) => {
    guide.position.copy(curve.getPoint(0.36 + i * 0.15)).add(new THREE.Vector3(0, -0.07, 0));
  });
  // spinning reel hangs below the rod; crank knob orbits the reel axis
  const reelCenter = grip.clone().addScaledVector(dir, -0.08).add(new THREE.Vector3(0, -0.3, 0));
  const sideVec = new THREE.Vector3(dir.z, 0, -dir.x).normalize(); // rod's left
  const downVec = new THREE.Vector3().crossVectors(dir, sideVec).normalize();
  C.reelMesh.position.copy(reelCenter); C.reelSpool.position.copy(reelCenter);
  C.reelMesh.lookAt(reelCenter.clone().add(dir)); C.reelMesh.rotateX(Math.PI / 2);
  C.reelSpool.lookAt(reelCenter.clone().add(dir)); C.reelSpool.rotateX(Math.PI / 2);
  C.reelBody.position.copy(reelCenter).addScaledVector(dir, -0.14).add(new THREE.Vector3(0, -0.05, 0));
  C.reelBody.lookAt(reelCenter.clone().add(dir));
  const stemTop = grip.clone().addScaledVector(dir, -0.08).add(new THREE.Vector3(0, -0.05, 0));
  C.reelStem.position.copy(stemTop).lerp(reelCenter, 0.5);
  C.reelStem.lookAt(reelCenter); C.reelStem.rotateX(Math.PI / 2);
  const knobPos = reelCenter.clone().addScaledVector(sideVec, -0.24)
    .addScaledVector(downVec, Math.sin(C.G.reelAngle) * 0.2)
    .addScaledVector(dir, Math.cos(C.G.reelAngle) * 0.2);
  const crankBase = reelCenter.clone().addScaledVector(sideVec, -0.16);
  C.crankArm.position.copy(crankBase).lerp(knobPos, 0.5);
  C.crankArm.lookAt(knobPos); C.crankArm.rotateX(Math.PI / 2);
  C.crankArm.scale.y = crankBase.distanceTo(knobPos) / 0.3;
  C.crankKnob.position.copy(knobPos);
  C.crankKnob.lookAt(knobPos.clone().add(sideVec)); C.crankKnob.rotateX(Math.PI / 2);

  // ----- arms: IK onto grip / butt / crank, always in front of the body -----
  C.player.updateMatrixWorld(true);
  if (fishingPose && C.G.mode !== 'catch') {
    const rightHand = grip.clone().addScaledVector(dir, 0.14); // above the reel
    const casting = C.G.charging || C.G.castAnim < 0.85;
    const leftHand = casting
      ? butt.clone().addScaledVector(dir, 0.1)   // two-handed cast grip
      : knobPos.clone();                          // left hand turns the crank
    C.solveArm(C.P.armR, 1, rightHand);
    C.solveArm(C.P.armL, -1, leftHand);
  } else if (C.G.mode === 'catch') {
    // right hand keeps the rod, left arm lifts toward the presented fish
    C.solveArm(C.P.armR, 1, grip.clone().addScaledVector(dir, 0.14));
    const liftK = easeOut(C.G.landAnim / 0.7);
    const leftTarget = new THREE.Vector3(
      C.player.position.x - 0.75, C.player.position.y + 1.5 + liftK * 1.15, C.player.position.z - 0.75);
    C.solveArm(C.P.armL, -1, leftTarget);
  } else {
    // explore: relaxed counter-swing, elbows softly bent forward
    C.P.armL.shoulder.rotation.set(-walk * 0.52, 0, 0.14);
    C.P.armR.shoulder.rotation.set(walk * 0.52, 0, -0.14);
    C.P.armL.elbow.rotation.set(0.34 + Math.max(0, walk) * 0.3, 0, 0);
    C.P.armR.elbow.rotation.set(0.34 + Math.max(0, -walk) * 0.3, 0, 0);
  }

  C.contactShadow.position.set(C.player.position.x, C.player.position.y + 0.03, C.player.position.z);
  const shadowScale = C.G.mode === 'catch' ? 1.15 : 1;
  C.contactShadow.scale.set(shadowScale, shadowScale * 0.72, 1);

  // line from rod tip to bobber / fish with a sag that tightens under tension
  const snapping = C.FX.snapT < 1.1;
  const target = C.G.mode === 'fight' && C.catchFish ? C.catchFish.position
    : C.G.mode === 'catch' && C.catchFish ? C.catchFish.position.clone().add(new THREE.Vector3(0, 0.4, 0))
    : snapping ? C.FX.snapFrom.clone().lerp(tip, Math.min(1, C.FX.snapT * 1.6))
        .add(new THREE.Vector3(Math.sin(C.FX.snapT * 22) * (1 - C.FX.snapT) * 1.6, Math.sin(C.FX.snapT * 9) * (1 - C.FX.snapT) * 2.2, 0))
    : C.bobber.visible && C.G.mode !== 'fishing' ? C.G.bobberPos : null;
  C.lineMesh.visible = !!target;
  if (target) {
    const sag = snapping ? 0.25 + C.FX.snapT * 1.3
      : C.G.mode === 'fight' ? clamp(1.6 - C.G.tension * 1.7, 0.05, 1.6) : 0.85;
    const mid = tip.clone().lerp(target, 0.5); mid.y -= sag;
    const lineCurve = new THREE.QuadraticBezierCurve3(tip, mid, target);
    const pos = C.lineGeo.attributes.position;
    for (let i = 0; i < 24; i++) { const p = lineCurve.getPoint(i / 23); pos.setXYZ(i, p.x, p.y, p.z); }
    pos.needsUpdate = true;
  }
  return bend;
}

// ---------- main loop ----------
}
