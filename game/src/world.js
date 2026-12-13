// Realm of the Deep: procedural 3D world, water, character and fish models.
import * as THREE from 'three';

export const mat = (color, rough = 0.85, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.04, ...extra });

function canvasTexture(draw, w = 256, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// deterministic pseudo-random so textures look identical on every load
function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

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

export function buildSky(scene) {
  const geo = new THREE.SphereGeometry(420, 24, 16);
  const uniforms = { top: { value: new THREE.Color(0x7fc4e8) }, bottom: { value: new THREE.Color(0xdff3f2) }, sunDir: { value: new THREE.Vector3(0.5, 0.6, -0.6) } };
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms,
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir;
      void main(){ vec3 d=normalize(vP); float h=d.y*0.5+0.5;
      vec3 mid=mix(bottom,top,0.45);
      vec3 c=mix(bottom,mid,smoothstep(0.42,0.62,h));
      c=mix(c,top,smoothstep(0.6,0.95,h));
      float sd=max(dot(d,normalize(sunDir)),0.0);
      float disc=smoothstep(0.9993,0.9997,sd);
      float corona=pow(sd,90.0); float halo=pow(sd,6.0);
      float band=exp(-abs(d.y-0.02)*9.0)*pow(sd,2.0);
      c+=vec3(1.0,0.88,0.62)*disc*2.2+vec3(1.0,0.72,0.42)*corona*0.9;
      c+=vec3(1.0,0.62,0.34)*halo*0.28+vec3(1.0,0.55,0.3)*band*0.35;
      gl_FragColor=vec4(c,1.0); }`,
  });
  const sky = new THREE.Mesh(geo, material); scene.add(sky);
  // soft clouds
  const clouds = new THREE.Group();
  const cm = new THREE.MeshStandardMaterial({ color: 0xffe9d8, roughness: 1, transparent: true, opacity: 0.75, emissive: 0x8a5a48, emissiveIntensity: 0.18 });
  for (let i = 0; i < 22; i++) {
    const cloud = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(4 + Math.random() * 6, 10, 8), cm);
      puff.position.set(j * 5 - 10 + Math.random() * 3, Math.random() * 2, Math.random() * 4);
      puff.scale.y = 0.42; cloud.add(puff);
    }
    cloud.position.set(-220 + Math.random() * 440, 62 + Math.random() * 45, -240 + Math.random() * 160);
    clouds.add(cloud);
  }
  scene.add(clouds);
  return { sky, uniforms, clouds };
}

export function buildWater(region) {
  const uniforms = {
    time: { value: 0 }, shallow: { value: new THREE.Color(region.water) },
    deep: { value: new THREE.Color(region.deep) }, sunDir: { value: new THREE.Vector3(0.5, 0.6, -0.6) },
  };
  const material = new THREE.ShaderMaterial({
    transparent: true, uniforms,
    vertexShader: `uniform float time; varying vec3 vW; varying float vWave;
      void main(){ vec4 wp=modelMatrix*vec4(position,1.0);
      float w=sin(wp.x*0.32+time*1.5)*0.09+cos(wp.z*0.27+time*1.15)*0.09+sin((wp.x+wp.z)*0.13+time*0.7)*0.07;
      wp.y+=w; vWave=w; vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform float time; uniform vec3 shallow; uniform vec3 deep; uniform vec3 sunDir;
      varying vec3 vW; varying float vWave;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ return vnoise(p)*0.55+vnoise(p*2.13)*0.28+vnoise(p*4.41)*0.17; }
      void main(){
        vec2 p=vW.xz;
        float dist=length(p-vec2(0.0,-10.0));
        // animated normal from layered noise, stretched along the view for ripples
        float e=0.55;
        float h0=fbm(p*0.42+vec2(time*0.16,time*0.1));
        float hx=fbm((p+vec2(e,0.0))*0.42+vec2(time*0.16,time*0.1));
        float hz=fbm((p+vec2(0.0,e))*0.42+vec2(time*0.16,time*0.1));
        float fine=fbm(p*2.6-vec2(time*0.35,time*0.22));
        vec3 n=normalize(vec3((h0-hx)*1.9+(fine-0.5)*0.24,1.0,(h0-hz)*1.9+(fine-0.5)*0.24));
        vec3 viewDir=normalize(cameraPosition-vW);
        float fresnel=pow(1.0-max(dot(viewDir,n),0.0),3.0);
        vec3 c=mix(shallow,deep,smoothstep(5.0,120.0,dist));
        // depth tint bands and drifting current streaks
        c*=0.92+0.16*fbm(p*0.09+vec2(time*0.02,0.0));
        c+=vec3(0.02,0.05,0.05)*smoothstep(0.55,0.85,fine);
        // sky reflection through fresnel
        vec3 skyRef=mix(vec3(0.35,0.62,0.72),vec3(0.98,0.66,0.4),clamp(sunDir.y<0.35?0.75:0.18,0.0,1.0));
        c=mix(c,skyRef,0.18+fresnel*0.55);
        // sun specular: broad sheen plus tight glitter path
        vec3 halfV=normalize(viewDir+normalize(sunDir));
        float spec=pow(max(dot(n,halfV),0.0),180.0);
        float sheen=pow(max(dot(n,halfV),0.0),24.0);
        vec2 toFrag=p-vec2(0.0,6.0);
        vec2 sunXZ=normalize(sunDir.xz);
        float lateral=dot(normalize(toFrag+vec2(0.001)),vec2(-sunXZ.y,sunXZ.x));
        float path=exp(-lateral*lateral*2.6)*smoothstep(4.0,26.0,length(toFrag));
        float glitter=spec*(0.7+path*2.4)+sheen*path*0.35;
        // foam: wave crests, shoreline band, dock post collars
        float crest=smoothstep(0.16,0.27,vWave)*smoothstep(0.45,0.8,fine);
        float shore=smoothstep(3.2,0.4,abs(vW.z-8.6))*smoothstep(0.4,0.75,fbm(p*1.4+vec2(0.0,time*0.3)));
        float dockFoam=0.0;
        for(int i=0;i<6;i++){
          vec2 post=vec2(2.6,11.0-float(i)*4.4);
          dockFoam+=smoothstep(1.15,0.25,length(p-post));
          dockFoam+=smoothstep(1.15,0.25,length(p-vec2(-post.x,post.y)));
        }
        float foam=clamp(crest*0.5+shore*0.55+dockFoam*0.34*smoothstep(0.35,0.8,fine),0.0,0.85);
        float horizon=smoothstep(70.0,240.0,dist);
        c=mix(c,vec3(0.62,0.8,0.86),horizon*0.42);
        c+=vec3(1.0,0.76,0.46)*glitter+vec3(0.94,0.98,0.98)*foam;
        float alpha=mix(0.82,0.96,smoothstep(2.0,42.0,dist));
        gl_FragColor=vec4(c,alpha); }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(520, 520, 90, 90), material);
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -70);
  return { water, uniforms };
}

const barkMat = () => new THREE.MeshStandardMaterial({ map: barkTexture(), roughness: 1 });
const leafMat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
function jitterCone(radius, height, seg, amount, seed) {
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
function tree(x, z, s, pine = true, dead = false) {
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
    const layers = 6;
    for (let i = 0; i < layers; i++) {
      const f = i / (layers - 1);
      const cone = new THREE.Mesh(
        jitterCone((2.35 - f * 1.75) * s, 2.1 * s, 11, 0.34, 500 + i * 37 + Math.floor(x * 10)),
        leafMat(greens[Math.min(5, tone + Math.floor(f * 3))]));
      cone.position.y = (2.75 + i * 0.92) * s;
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
function instancedForest(spots, tint = 0x2c5f3a) {
  const group = new THREE.Group();
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.34, 3.2, 6);
  const canopyGeo = jitterCone(2.15, 6.4, 9, 0.3, 909);
  const trunks = new THREE.InstancedMesh(trunkGeo, barkMat(), spots.length);
  const canopies = new THREE.InstancedMesh(canopyGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const base = new THREE.Color(tint), col = new THREE.Color();
  spots.forEach(([x, y, z, s], i) => {
    e.set(0, (i * 2.399) % 6.28, 0); q.setFromEuler(e);
    m.compose(new THREE.Vector3(x, y + 1.6 * s, z), q, new THREE.Vector3(s, s, s));
    trunks.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, y + 5.6 * s, z), q, new THREE.Vector3(s, s * (0.92 + (i % 5) * 0.07), s));
    canopies.setMatrixAt(i, m);
    col.copy(base).offsetHSL((i % 7 - 3) * 0.008, 0, (i % 9 - 4) * 0.016);
    canopies.setColorAt(i, col);
  });
  canopies.castShadow = false;
  group.add(trunks, canopies);
  return group;
}
function forestBand(count, x0, x1, z0, z1, y = 0, s0 = 0.8, s1 = 1.7) {
  const rnd = seeded(count * 31 + Math.floor(z0));
  const spots = [];
  for (let i = 0; i < count; i++)
    spots.push([x0 + rnd() * (x1 - x0), y, z0 + rnd() * (z1 - z0), s0 + rnd() * (s1 - s0)]);
  return spots;
}
function palm(x, z, s) {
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
function rock(x, z, s, color = 0xaebac2) {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0),
    new THREE.MeshStandardMaterial({ map: rockTexture(), color, roughness: 1, flatShading: true }));
  m.position.set(x, s * 0.32, z); m.scale.y = 0.72; m.rotation.set(Math.random(), Math.random() * 3, Math.random());
  m.castShadow = m.receiveShadow = true; return m;
}
// displaced ridge with vertex colors: forest skirt, rock faces, snow by height and slope
function ridgeGeometry(radius, height, seed, snowLine) {
  const geo = new THREE.ConeGeometry(radius, height, 56, 14, true);
  const rnd = seeded(seed);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cForest = new THREE.Color(0x2e5a40), cForest2 = new THREE.Color(0x47784e);
  const cRock = new THREE.Color(0x5d7488), cRockDark = new THREE.Color(0x3e5468);
  const cSnow = new THREE.Color(0xf4f9ff), c = new THREE.Color();
  // per-angle ridge noise so spurs and gullies run down the face
  const spur = Array.from({ length: 64 }, () => 0.72 + rnd() * 0.62);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const hFrac = py / height + 0.5; // 0 base, 1 summit
    const ang = Math.atan2(pz, px);
    const ai = ((Math.floor((ang + Math.PI) / (Math.PI * 2) * 64) % 64) + 64) % 64;
    const ridgeN = spur[ai] * 0.65 + spur[(ai + 1) % 64] * 0.35;
    const radial = 1 + (ridgeN - 1) * (1 - hFrac) * 0.85 + Math.sin(ang * 9 + seed) * 0.05 * (1 - hFrac);
    pos.setX(i, px * radial);
    pos.setZ(i, pz * radial);
    pos.setY(i, py + Math.sin(ang * 13 + hFrac * 9 + seed) * height * 0.012 * (1 - hFrac));
    // color zones with noisy boundaries
    const n = Math.sin(ang * 17 + hFrac * 22 + seed) * 0.5 + Math.sin(ang * 5 - hFrac * 8) * 0.5;
    if (hFrac > snowLine + n * 0.055) c.copy(cSnow).offsetHSL(0, 0, n * 0.03);
    else if (hFrac > 0.34 + n * 0.07) c.copy(cRock).lerp(cRockDark, clamp01(ridgeN - 0.72) * 0.9 + n * 0.18);
    else c.copy(cForest).lerp(cForest2, 0.5 + n * 0.5);
    // warm sun kiss on west faces
    const sunFace = Math.max(0, Math.cos(ang - 2.4));
    c.offsetHSL(0.01 * sunFace, 0.03 * sunFace, 0.035 * sunFace * hFrac);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}
const clamp01 = v => Math.max(0, Math.min(1, v));
function mountain(x, z, s, snow = true) {
  const g = new THREE.Group();
  const peakMat = new THREE.MeshStandardMaterial({ map: rockTexture(), vertexColors: true, roughness: 1, flatShading: true });
  const seed = Math.floor(Math.abs(x) * 7 + Math.abs(z));
  const peak = new THREE.Mesh(ridgeGeometry(46 * s, 52 * s, seed, snow ? 0.68 : 1.2), peakMat);
  peak.position.y = 22 * s; g.add(peak);
  for (const [ox, oz, os] of [[-30, 10, 0.64], [29, 8, 0.57], [10, 20, 0.44], [-15, 22, 0.4], [42, 22, 0.36]]) {
    const ridge = new THREE.Mesh(ridgeGeometry(46 * s * os, 52 * s * os, seed + Math.floor(ox), snow ? 0.72 : 1.2), peakMat);
    ridge.position.set(ox * s, 22 * s * os, oz * s); ridge.rotation.y = ox * 0.37; g.add(ridge);
  }
  // forested foothill apron
  const foothill = new THREE.Mesh(ridgeGeometry(66 * s, 15 * s, seed + 5, 1.2),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  foothill.position.y = 3.2 * s; g.add(foothill);
  g.position.set(x, 0, z); g.rotation.y = (seed % 10) * 0.31;
  return g;
}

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
  g.add(dock);
  // boat
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.55, 4.6, 8, 1), wood);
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
    g.add(mountain(-130, -265, 1.9), mountain(-45, -290, 2.4), mountain(55, -280, 2.1), mountain(150, -260, 1.7));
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
    cabin.position.set(-21, 0.8, 19); cabin.rotation.y = 0.42; cabin.scale.setScalar(1.12); g.add(cabin);
  } else if (R === 'coral') {
    g.add(mountain(-110, -190, 1.1, false), mountain(105, -185, 1.2, false));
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
    g.add(mountain(-90, -195, 1.2, false), mountain(90, -190, 1.1, false));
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
    g.add(mountain(-80, -200, 1.6, false), mountain(30, -215, 2, false), mountain(120, -195, 1.4, false));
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
    g.add(rock(side * (12 + Math.random() * 66), 8 - Math.random() * 62, 0.5 + Math.random() * 1.3));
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

export function buildCharacter() {
  const g = new THREE.Group();
  const skin = mat(0xe2ac86, 0.58);
  const jacket = new THREE.MeshStandardMaterial({ map: fabricTexture('#55704a', '#3c5534'), roughness: 0.92 });
  const vest = new THREE.MeshStandardMaterial({ map: fabricTexture('#9a865c', '#77643f'), roughness: 0.96 });
  const pants = new THREE.MeshStandardMaterial({ map: fabricTexture('#4c4438', '#38312a'), roughness: 0.96 });
  const bootM = mat(0x3a2e22, 0.72), hairM = mat(0x2e2118, 0.88);
  const hips = new THREE.Group(); hips.position.y = 1.02; g.add(hips);
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), pants);
  pelvis.scale.set(1.05, 0.72, 0.8); hips.add(pelvis);
  const torso = new THREE.Group(); torso.position.y = 0.18; hips.add(torso);
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.37, 0.52, 6, 12), jacket);
  chest.position.y = 0.42; chest.scale.set(1.08, 1, 0.78); chest.castShadow = true; torso.add(chest);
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
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14), skin);
  head.position.y = 0.26; head.scale.set(0.88, 1.06, 0.94); head.castShadow = true; headG.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.325, 18, 12, 0, Math.PI * 2, 0, 1.65), hairM);
  hair.position.set(0, 0.3, 0.03); hair.scale.set(0.9, 1.04, 0.96); headG.add(hair);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.345, 18, 10, 0, Math.PI * 2, 0, 1.25), mat(0x35506b, 0.9));
  cap.position.y = 0.36; cap.scale.set(0.92, 0.95, 0.98); headG.add(cap);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.05, 14, 1, false, -0.9, 1.8), mat(0x35506b, 0.9));
  brim.position.set(0, 0.42, -0.3); brim.rotation.x = 0.12; headG.add(brim);
  for (const ex of [-0.11, 0.11]) {
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat(0xf6f2ea, 0.35));
    white.position.set(ex, 0.28, -0.265); white.scale.set(1, 1.15, 0.55); headG.add(white);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), mat(0x241610, 0.3));
    eye.position.set(ex, 0.28, -0.29); headG.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.03), hairM);
    brow.position.set(ex, 0.375, -0.27); brow.rotation.z = ex < 0 ? 0.12 : -0.12; headG.add(brow);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), skin);
    ear.position.set(ex * 2.55, 0.24, 0.01); ear.scale.set(0.45, 1, 0.7); headG.add(ear);
    // hair tufts escaping under the cap
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 7), hairM);
    tuft.position.set(ex * 2.1, 0.34, 0.1); tuft.rotation.z = ex < 0 ? 0.35 : -0.35; headG.add(tuft);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skin);
  nose.position.set(0, 0.2, -0.3); nose.scale.set(0.85, 1.15, 1); headG.add(nose);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 6, 12, Math.PI * 0.8), mat(0x9a5a48, 0.6));
  mouth.position.set(0, 0.1, -0.285); mouth.rotation.z = Math.PI + Math.PI * 0.1; headG.add(mouth);
  for (const cx of [-0.17, 0.17]) { // sun-kissed cheeks
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xd88a6a, roughness: 0.8, transparent: true, opacity: 0.55 }));
    cheek.position.set(cx, 0.16, -0.24); cheek.scale.set(1, 0.7, 0.4); headG.add(cheek);
  }
  const capBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 12), mat(0xd8b36b, 0.45));
  capBadge.rotation.x = Math.PI / 2 - 0.35; capBadge.position.set(0, 0.52, -0.3); headG.add(capBadge);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.11, 10, 18), mat(0xb85c48, 0.95));
  scarf.position.y = -0.12; scarf.rotation.x = Math.PI / 2 - 0.18; headG.add(scarf);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.07), mat(0xa8503e, 0.95));
  scarfTail.position.set(0.2, -0.42, -0.24); scarfTail.rotation.z = 0.14; headG.add(scarfTail);
  // arms: shoulder pivots, upper arm, elbow, forearm, hand
  function arm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * 0.46, 0.72, 0); torso.add(shoulder);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 5, 10), jacket);
    upper.position.y = -0.26; upper.castShadow = true; shoulder.add(upper);
    const elbow = new THREE.Group(); elbow.position.y = -0.52; shoulder.add(elbow);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.3, 5, 10), mat(0x5d7a52, 0.9));
    fore.position.y = -0.24; elbow.add(fore);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat(0x2e2a24, 0.85));
    glove.position.y = -0.52; glove.scale.set(0.9, 1.15, 0.9); elbow.add(glove);
    for (let f = 0; f < 4; f++) { // curled fingers gripping the rod
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.09, 4, 7), mat(0x35302a, 0.85));
      finger.position.set(-0.07 + f * 0.047, -0.63, -0.05);
      finger.rotation.x = 0.85; elbow.add(finger);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.1, 4, 7), mat(0x35302a, 0.85));
    thumb.position.set(side * -0.11, -0.56, -0.07); thumb.rotation.z = side * 0.7; elbow.add(thumb);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.14, 10), mat(0x46543e, 0.92));
    cuff.position.y = -0.4; elbow.add(cuff);
    return { shoulder, elbow };
  }
  function leg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.2, -0.08, 0); hips.add(hip);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.36, 5, 10), pants);
    thigh.position.y = -0.3; thigh.castShadow = true; hip.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.6; hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.32, 5, 10), pants);
    shin.position.y = -0.26; knee.add(shin);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.44), bootM);
    boot.position.set(0, -0.56, -0.08); knee.add(boot);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), bootM);
    toe.position.set(0, -0.58, -0.3); toe.scale.set(0.92, 0.62, 1); knee.add(toe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.52), mat(0x241a12, 0.95));
    sole.position.set(0, -0.66, -0.1); knee.add(sole);
    const bootTop = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.24, 10), mat(0x4a3826, 0.8));
    bootTop.position.y = -0.4; knee.add(bootTop);
    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mat(0x3e382e, 0.9));
    kneePad.position.set(0, -0.02, -0.13); kneePad.scale.set(1, 1.1, 0.55); knee.add(kneePad);
    return { hip, knee };
  }
  const parts = { hips, torso, headG, armL: arm(-1), armR: arm(1), legL: leg(-1), legR: leg(1) };
  g.userData.parts = parts;
  return g;
}

function fishSkin(species) {
  const [c1, c2, c3] = species.colors.map(c => '#' + c.toString(16).padStart(6, '0'));
  return canvasTexture((g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, c1); grad.addColorStop(0.55, c2); grad.addColorStop(1, c3);
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    const P = species.pattern;
    if (P === 'speckle' || P === 'spots') {
      for (let i = 0; i < 260; i++) {
        g.fillStyle = i % 3 ? 'rgba(30,40,30,0.55)' : 'rgba(255,255,255,0.5)';
        g.beginPath(); g.arc(Math.random() * w, Math.random() * h * 0.75, 1.5 + Math.random() * 3.5, 0, 7); g.fill();
      }
    } else if (P === 'stripe') {
      g.fillStyle = 'rgba(25,45,30,0.65)'; g.fillRect(0, h * 0.42, w, h * 0.16);
      g.fillStyle = 'rgba(255,255,240,0.35)'; g.fillRect(0, h * 0.6, w, h * 0.07);
    } else if (P === 'bands') {
      g.fillStyle = '#ffffff';
      for (const x of [0.18, 0.48, 0.78]) g.fillRect(w * x, 0, w * 0.13, h);
      g.fillStyle = 'rgba(20,20,20,0.8)';
      for (const x of [0.155, 0.455, 0.755]) g.fillRect(w * x, 0, w * 0.025, h);
    } else if (P === 'scales' || P === 'crystal') {
      g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1.6;
      for (let y = 0; y < 9; y++) for (let x = 0; x < 14; x++) {
        g.beginPath(); g.arc(x * 19 + (y % 2) * 9, y * 15, 11, 0.15, Math.PI - 0.15); g.stroke();
      }
    } else if (P === 'glow') {
      for (let i = 0; i < 24; i++) {
        g.fillStyle = `rgba(190,240,255,${0.35 + Math.random() * 0.6})`;
        g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, 7); g.fill();
      }
    } else {
      for (let i = 0; i < 40; i++) {
        g.fillStyle = 'rgba(255,255,255,0.16)';
        g.fillRect(0, Math.random() * h, w, 2 + Math.random() * 5);
      }
    }
    // species signature markings, matching the journal illustrations
    const id = species.id;
    if (id === 'trout') { // rainbow band
      g.fillStyle = 'rgba(232,106,146,0.72)'; g.fillRect(0, h * 0.46, w, h * 0.15);
      g.fillStyle = 'rgba(242,176,74,0.8)'; g.fillRect(0, h * 0.52, w, h * 0.05);
    } else if (id === 'koi') { // violet and rose patches on white silk
      g.fillStyle = 'rgba(184,154,232,0.88)';
      g.beginPath(); g.ellipse(w * 0.36, h * 0.4, 34, 20, 0.4, 0, 7); g.fill();
      g.fillStyle = 'rgba(240,168,200,0.85)';
      g.beginPath(); g.ellipse(w * 0.68, h * 0.58, 30, 17, -0.3, 0, 7); g.fill();
      g.fillStyle = 'rgba(232,106,146,0.95)';
      g.beginPath(); g.arc(w * 0.12, h * 0.3, 9, 0, 7); g.fill();
    } else if (id === 'tang') { // black palette marking
      g.fillStyle = 'rgba(16,28,58,0.92)';
      g.beginPath(); g.ellipse(w * 0.52, h * 0.42, 74, 24, -0.12, 0, 7); g.fill();
      g.fillStyle = '#f2d13c'; g.fillRect(w * 0.9, 0, w * 0.1, h);
    } else if (id === 'sailfish') { // cobalt bars
      g.fillStyle = 'rgba(159,212,238,0.5)';
      for (let i = 0; i < 9; i++) g.fillRect(26 + i * 24, 0, 7, h * 0.72);
    } else if (id === 'grouper') { // brown blotches
      for (let i = 0; i < 26; i++) {
        g.fillStyle = 'rgba(84,56,42,0.6)';
        g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 12 + Math.random() * 16, 8 + Math.random() * 9, Math.random(), 0, 7); g.fill();
      }
    } else if (id === 'salmon') { // dark back + pink flush
      g.fillStyle = 'rgba(93,125,140,0.8)'; g.fillRect(0, 0, w, h * 0.4);
      g.fillStyle = 'rgba(232,160,168,0.45)'; g.fillRect(0, h * 0.52, w, h * 0.12);
    } else if (id === 'eel') { // glowing flank stripe
      g.fillStyle = 'rgba(200,255,240,0.95)'; g.fillRect(0, h * 0.47, w, h * 0.07);
    } else if (id === 'manta') { // pale spots on dark wings
      for (let i = 0; i < 70; i++) {
        g.fillStyle = 'rgba(223,234,244,0.85)';
        g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1.6 + Math.random() * 3, 0, 7); g.fill();
      }
    } else if (id === 'bass') { // stronger lateral stripe + jaw shading
      g.fillStyle = 'rgba(36,56,30,0.85)'; g.fillRect(0, h * 0.44, w, h * 0.13);
      g.fillStyle = 'rgba(244,246,226,0.7)'; g.fillRect(0, h * 0.78, w, h * 0.22);
    }
    // scale arcs over every pattern plus a lateral line, so skin reads as fish up close
    const rnd = seeded(species.id.length * 977);
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1.3;
    for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) {
      g.beginPath(); g.arc(x * 17 + (y % 2) * 8, y * 14 + 4, 10, 0.2, Math.PI - 0.2); g.stroke();
    }
    g.strokeStyle = 'rgba(20,30,34,0.35)';
    for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) {
      g.beginPath(); g.arc(x * 17 + (y % 2) * 8, y * 14 + 6, 10, 0.2, Math.PI - 0.2); g.stroke();
    }
    g.strokeStyle = 'rgba(255,246,214,0.5)'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(0, h * 0.52);
    g.bezierCurveTo(w * 0.3, h * 0.46, w * 0.7, h * 0.58, w, h * 0.5); g.stroke();
    for (let i = 0; i < 130; i++) { // iridescent flecks
      g.fillStyle = `rgba(210,245,255,${0.12 + rnd() * 0.4})`;
      g.fillRect(rnd() * w, rnd() * h, 2.4, 1.2);
    }
  }, 256, 128);
}

export function buildFish(species, scale = 1) {
  const [lenF, depthF, tailF, finF, snoutF] = species.body;
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ map: fishSkin(species), roughness: 0.3, metalness: 0.34,
    emissive: species.legend ? species.colors[1] : 0x000000, emissiveIntensity: species.legend ? 0.28 : 0 });
  const finMat = new THREE.MeshStandardMaterial({ color: species.colors[1], roughness: 0.5, transparent: true, opacity: 0.88,
    side: THREE.DoubleSide, emissive: species.legend ? species.colors[1] : 0x000000, emissiveIntensity: species.legend ? 0.5 : 0 });
  const L = 1.6 * lenF;
  let body;
  if (species.ray) {
    body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), skin);
    body.scale.set(L * 0.62, 0.16, L * 0.95);
  } else {
    // tapered body: deep at the shoulders, narrow caudal peduncle at the tail
    const geo = new THREE.SphereGeometry(1, 28, 20);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); // -1 tail, +1 head
      const taper = x < 0 ? 1 + x * 0.52 : 1 - x * x * 0.18;
      pos.setY(i, pos.getY(i) * taper);
      pos.setZ(i, pos.getZ(i) * (0.72 + taper * 0.28));
      if (pos.getY(i) > 0) pos.setY(i, pos.getY(i) * 1.08); // arched back
    }
    geo.computeVertexNormals();
    body = new THREE.Mesh(geo, skin);
    body.scale.set(L * 0.52, L * depthF * 0.66, L * 0.21);
  }
  body.castShadow = true; g.add(body);
  if (!species.ray) { // gill plate arcs both sides
    for (const gz of [-1, 1]) {
      const gill = new THREE.Mesh(new THREE.TorusGeometry(L * depthF * 0.52, 0.022, 6, 18, Math.PI * 1.15),
        new THREE.MeshStandardMaterial({ color: species.colors[0], roughness: 0.45, metalness: 0.3 }));
      gill.position.set(L * 0.3, 0, gz * L * 0.155);
      gill.rotation.z = Math.PI * 0.92;
      g.add(gill);
    }
  }
  // head and jaw
  if (!species.ray) {
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), skin);
    head.position.set(L * 0.42, -0.02, 0); head.scale.set(1.15 * snoutF, depthF * 1.5, 0.62); g.add(head);
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), skin);
    jaw.position.set(L * 0.5, -L * depthF * 0.42, 0); jaw.scale.set(1.2, 0.5, 0.7); g.add(jaw);
    for (const ez of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat(0x101418, 0.2));
      eye.position.set(L * 0.52, L * depthF * 0.28, ez * L * 0.13); g.add(eye);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), mat(0xffffff, 0.2));
      glint.position.set(L * 0.55, L * depthF * 0.36, ez * L * 0.16); g.add(glint);
    }
    if (species.teeth) for (let i = 0; i < 7; i++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.13, 5), mat(0xf4eed8, 0.4));
      tooth.position.set(L * (0.52 + i * 0.035), -L * depthF * 0.3, (i % 2 ? 1 : -1) * 0.07);
      tooth.rotation.x = Math.PI; g.add(tooth);
    }
    if (species.whiskers) for (const wz of [-1, 1]) for (let i = 0; i < 2; i++) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.85, 5), mat(0xd8d8cc, 0.7));
      w.position.set(L * 0.62, -0.12 - i * 0.1, wz * 0.3);
      w.rotation.set(wz * 0.9, 0, 1.25); g.add(w);
    }
    if (species.bill) {
      const bill = new THREE.Mesh(new THREE.ConeGeometry(0.055, 1.15, 8), mat(0x3c4a5a, 0.45));
      bill.position.set(L * 0.85, 0.04, 0); bill.rotation.z = -Math.PI / 2; g.add(bill);
    }
    if (species.lure) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.85, 6), mat(0x2a2a4a, 0.7));
      stalk.position.set(L * 0.5, L * depthF * 0.85, 0); stalk.rotation.z = -0.65; g.add(stalk);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x9ae8ff, emissive: 0x69c8ff, emissiveIntensity: 2.6 }));
      bulb.position.set(L * 0.78, L * depthF * 1.25, 0); g.add(bulb);
    }
    if (species.crystal) for (let i = 0; i < 7; i++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.65 + Math.random() * 0.5, 5),
        new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x7ab8e8, emissiveIntensity: 1.1, roughness: 0.2 }));
      shard.position.set(L * (0.32 - i * 0.13), L * depthF * 0.72, 0); shard.rotation.z = 0.35; g.add(shard);
    }
  }
  // shaped fins from 2D outlines: forked tail, swept dorsal, fan pectorals
  const finShape = (pts) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.quadraticCurveTo(pts[i][0], pts[i][1], pts[i][2], pts[i][3]);
    return new THREE.ShapeGeometry(shape, 8);
  };
  const tailH = L * depthF * (species.ray ? 0.35 : 1.25) * tailF + 0.14;
  const tail = new THREE.Group(); tail.position.x = -L * 0.47; g.add(tail);
  const tailFin = new THREE.Mesh(finShape([
    [0, 0],
    [-L * 0.3, tailH * 0.62, -L * 0.46, tailH],
    [-L * 0.3, tailH * 0.3, -L * 0.34, 0],
    [-L * 0.3, -tailH * 0.3, -L * 0.46, -tailH],
    [-L * 0.3, -tailH * 0.62, 0, 0],
  ]), finMat);
  tail.add(tailFin);
  // fin rays
  for (let i = -2; i <= 2; i++) {
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, L * 0.44, 4), finMat);
    ray.position.set(-L * 0.22, i * tailH * 0.3, 0.004);
    ray.rotation.z = Math.PI / 2 + i * 0.32; tail.add(ray);
  }
  if (species.ray || species.eel) {
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.045, L * 1.1, 6), finMat);
    whip.rotation.z = Math.PI / 2 - 0.12; whip.position.x = -L * 0.95; tail.add(whip);
  }
  const dorsalH = L * 0.42 * finF + 0.1;
  const dorsal = new THREE.Mesh(finShape([
    [L * 0.24, 0],
    [L * 0.1, dorsalH * 0.95, -L * 0.12, dorsalH],
    [-L * 0.3, dorsalH * 0.42, -L * 0.36, 0],
    [-L * 0.05, -dorsalH * 0.14, L * 0.24, 0],
  ]), finMat);
  dorsal.position.set(0, L * depthF * 0.52, 0); g.add(dorsal);
  const anal = new THREE.Mesh(finShape([
    [L * 0.05, 0],
    [-L * 0.12, -dorsalH * 0.62, -L * 0.3, -dorsalH * 0.55],
    [-L * 0.34, -dorsalH * 0.1, -L * 0.3, 0],
    [-L * 0.1, dorsalH * 0.1, L * 0.05, 0],
  ]), finMat);
  anal.position.set(-L * 0.08, -L * depthF * 0.5, 0); g.add(anal);
  const fins = [];
  for (const fz of [-1, 1]) {
    const fin = new THREE.Mesh(finShape([
      [0, 0],
      [-L * 0.3, L * depthF * 0.42, -L * 0.44, L * depthF * 0.3],
      [-L * 0.3, -L * depthF * 0.12, -L * 0.16, -L * depthF * 0.34],
      [-L * 0.04, -L * depthF * 0.18, 0, 0],
    ]), finMat);
    fin.position.set(L * 0.24, -L * depthF * 0.32, fz * L * 0.17);
    fin.rotation.y = fz * 0.85; fin.rotation.z = -0.25;
    g.add(fin); fins.push(fin);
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
    const motes = new THREE.Points(pgeo, new THREE.PointsMaterial({
      color: species.colors[1], size: 0.09, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false }));
    g.add(motes);
  }
  g.scale.setScalar(scale);
  g.userData = { tail, fins, body };
  return g;
}
