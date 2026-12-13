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
      float disc=smoothstep(0.99965,0.99985,sd);
      float corona=pow(sd,90.0); float halo=pow(sd,6.0);
      float band=exp(-abs(d.y-0.02)*9.0)*pow(sd,2.0);
      c+=vec3(1.0,0.8,0.52)*disc*1.7+vec3(1.0,0.68,0.4)*corona*0.85;
      c+=vec3(1.0,0.62,0.34)*halo*0.4+vec3(1.0,0.55,0.3)*band*0.52;
      c+=vec3(0.98,0.72,0.44)*exp(-abs(d.y-0.06)*16.0)*0.16;
      gl_FragColor=vec4(c,1.0); }`,
  });
  const sky = new THREE.Mesh(geo, material); scene.add(sky);
  // soft clouds
  const clouds = new THREE.Group();
  const cm = new THREE.MeshStandardMaterial({ color: 0xfdf3e6, roughness: 1, transparent: true, opacity: 0.17, emissive: 0x9a6a52, emissiveIntensity: 0.08, flatShading: true });
  for (let i = 0; i < 22; i++) {
    const cloud = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(4 + Math.random() * 6, 10, 8), cm);
      puff.position.set(j * 5 - 10 + Math.random() * 3, Math.random() * 2, Math.random() * 4);
      puff.scale.set(1.7, 0.42, 1); cloud.add(puff);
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
        float fine=fbm(p*3.4-vec2(time*0.35,time*0.22))*0.7+fbm(p*7.5+vec2(time*0.5,-time*0.3))*0.3;
        vec3 n=normalize(vec3((h0-hx)*2.5+(fine-0.5)*0.34,1.0,(h0-hz)*2.5+(fine-0.5)*0.34));
        vec3 viewDir=normalize(cameraPosition-vW);
        float fresnel=pow(1.0-max(dot(viewDir,n),0.0),3.0);
        vec3 c=mix(shallow,deep,smoothstep(5.0,120.0,dist));
        c=mix(c,vec3(dot(c,vec3(0.333))),0.16); // muted natural saturation
        // depth tint bands and drifting current streaks
        c*=0.92+0.16*fbm(p*0.09+vec2(time*0.02,0.0));
        c+=vec3(0.02,0.05,0.05)*smoothstep(0.55,0.85,fine);
        // sky reflection through fresnel
        vec3 skyRef=mix(vec3(0.35,0.62,0.72),vec3(0.98,0.66,0.4),clamp(sunDir.y<0.35?0.75:0.18,0.0,1.0));
        c=mix(c,skyRef,0.22+fresnel*0.62);
        // sun specular: broad sheen plus tight glitter path
        vec3 halfV=normalize(viewDir+normalize(sunDir));
        float spec=pow(max(dot(n,halfV),0.0),180.0);
        float sheen=pow(max(dot(n,halfV),0.0),24.0);
        vec2 toFrag=p-vec2(0.0,6.0);
        vec2 sunXZ=normalize(sunDir.xz);
        float lateral=dot(normalize(toFrag+vec2(0.001)),vec2(-sunXZ.y,sunXZ.x));
        float path=exp(-lateral*lateral*2.6)*smoothstep(4.0,26.0,length(toFrag));
        float glitter=spec*(0.9+path*3.1)+sheen*path*0.5;
        // foam: wave crests, shoreline band, dock post collars
        float crest=smoothstep(0.16,0.27,vWave)*smoothstep(0.45,0.8,fine);
        float shore=smoothstep(3.2,0.4,abs(vW.z-8.6))*smoothstep(0.4,0.75,fbm(p*1.4+vec2(0.0,time*0.3)));
        float dockFoam=0.0;
        for(int i=0;i<6;i++){
          vec2 post=vec2(2.6,11.0-float(i)*4.4);
          dockFoam+=smoothstep(1.15,0.25,length(p-post));
          dockFoam+=smoothstep(1.15,0.25,length(p-vec2(-post.x,post.y)));
        }
        float foam=clamp(crest*0.55+shore*(0.5+0.34*sin(time*1.4+vW.x*0.22))+dockFoam*0.46*smoothstep(0.35,0.8,fine),0.0,0.9);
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
function instancedForest(spots, tint = 0x2c5f3a) {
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
function mountain(x, z, s, snow = true) {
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
const clamp01 = v => Math.max(0, Math.min(1, v));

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
