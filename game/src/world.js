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
export const woodTexture = () => canvasTexture((g, w, h) => {
  g.fillStyle = '#8a6844'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 24; i++) {
    g.strokeStyle = `rgba(${60 + Math.random() * 50},${38 + Math.random() * 30},18,${0.25 + Math.random() * 0.4})`;
    g.lineWidth = 1 + Math.random() * 3; g.beginPath();
    const y = Math.random() * h; g.moveTo(0, y);
    g.bezierCurveTo(w * 0.3, y + 6 - Math.random() * 12, w * 0.7, y - 6 + Math.random() * 12, w, y); g.stroke();
  }
});
export const rockTexture = () => canvasTexture((g, w, h) => {
  g.fillStyle = '#7d8894'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(${70 + Math.random() * 90},${80 + Math.random() * 90},${90 + Math.random() * 80},0.5)`;
    g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 4 + Math.random() * 22, 3 + Math.random() * 12, Math.random() * 3, 0, 7); g.fill();
  }
});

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
    for (let j = 0; j < 5; j++) {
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
      float noise(vec2 p){ return sin(p.x*1.7+sin(p.y*1.3))*sin(p.y*1.9+sin(p.x*1.1)); }
      void main(){
        float dist=length(vW.xz-vec2(0.0,-10.0));
        vec3 c=mix(shallow,deep,smoothstep(6.0,130.0,dist));
        float n1=noise(vW.xz*0.55+vec2(time*0.55,time*0.34));
        float n2=noise(vW.xz*1.6-vec2(time*0.8,time*0.5));
        float ripple=sin(vW.x*2.6+time*2.2)*sin(vW.z*2.2-time*1.8);
        c+=vec3(0.03,0.06,0.06)*(n1*0.5+0.5)+vec3(0.02,0.04,0.04)*(n2*0.5+0.5);
        vec2 sunXZ=normalize(sunDir.xz);
        float path=exp(-pow(dot(normalize(vW.xz-vec2(0.0,4.0)),vec2(-sunXZ.y,sunXZ.x)),2.0)*0.012);
        float glitter=pow(max(0.0,n2),14.0)*path*0.85+pow(max(0.0,ripple),30.0)*0.16;
        float foam=smoothstep(0.17,0.26,vWave)*0.08+smoothstep(0.96,1.0,n1)*0.03;
        float horizon=smoothstep(60.0,220.0,dist);
        c=mix(c,vec3(0.55,0.78,0.84),0.22+horizon*0.3);
        c+=vec3(1.0,0.78,0.5)*glitter+vec3(0.92,0.97,0.97)*foam;
        gl_FragColor=vec4(c,0.9); }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(520, 520, 90, 90), material);
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -70);
  return { water, uniforms };
}

function tree(x, z, s, pine = true, dead = false) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.38 * s, 3.4 * s, 7),
    mat(dead ? 0x4a4038 : 0x6b4a2e, 1));
  trunk.position.y = 1.7 * s; trunk.castShadow = true; g.add(trunk);
  if (dead) {
    for (let i = 0; i < 5; i++) {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.1 * s, 2.2 * s, 5), mat(0x4a4038, 1));
      branch.position.set(Math.cos(i * 1.7) * 0.8 * s, (3 + i * 0.35) * s, Math.sin(i * 1.7) * 0.8 * s);
      branch.rotation.z = 0.8 + Math.random() * 0.5; branch.rotation.y = i * 1.7; g.add(branch);
    }
  } else if (pine) {
    const greens = [0x1f4d30, 0x2c5f3a, 0x36734a, 0x478a55, 0x5a9a5c];
    for (let i = 0; i < 5; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry((2.2 - i * 0.4) * s, 2.5 * s, 10), mat(greens[(i + Math.floor(Math.random() * 3)) % 5], 1));
      cone.position.y = (3 + i * 1.18) * s; cone.castShadow = true; g.add(cone);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const blob = new THREE.Mesh(new THREE.SphereGeometry((1.1 + Math.random()) * s, 9, 7),
        mat([0x3f7a44, 0x5a9a52, 0x2c6b4a][i % 3], 1));
      blob.position.set((Math.random() - 0.5) * 2.4 * s, (3.6 + Math.random() * 1.6) * s, (Math.random() - 0.5) * 2.4 * s);
      blob.castShadow = true; g.add(blob);
    }
  }
  g.position.set(x, 0, z); g.rotation.y = Math.random() * 6.28;
  return g;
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
function mountain(x, z, s, snow = true) {
  const g = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ map: rockTexture(), color: 0x54788e, roughness: 1, flatShading: true });
  const rockMat2 = new THREE.MeshStandardMaterial({ map: rockTexture(), color: 0x6d93a8, roughness: 1, flatShading: true });
  const peak = new THREE.Mesh(new THREE.ConeGeometry(42 * s, 46 * s, 9), rockMat);
  peak.position.y = 20 * s; g.add(peak);
  for (const [ox, oz, os, m] of [[-26, 8, 0.62, rockMat2], [25, 6, 0.55, rockMat], [8, 16, 0.42, rockMat2], [-12, 18, 0.38, rockMat]]) {
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(42 * s * os, 46 * s * os, 8), m);
    ridge.position.set(ox * s, 20 * s * os, oz * s); ridge.rotation.y = Math.random() * 3; g.add(ridge);
  }
  const foothill = new THREE.Mesh(new THREE.ConeGeometry(58 * s, 13 * s, 9), mat(0x3d6b52, 1));
  foothill.position.y = 3.5 * s; g.add(foothill);
  if (snow) {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(13 * s, 16 * s, 9), mat(0xf6fbff, 0.55));
    cap.position.y = 36 * s; g.add(cap);
    for (let i = 0; i < 6; i++) {
      const patch = new THREE.Mesh(new THREE.ConeGeometry((3.5 + Math.random() * 3) * s, (5 + Math.random() * 5) * s, 6), mat(0xeef6ff, 0.6));
      const a = Math.random() * 6.28;
      patch.position.set(Math.cos(a) * 15 * s, (24 + Math.random() * 8) * s, Math.sin(a) * 15 * s);
      g.add(patch);
    }
  }
  g.position.set(x, 0, z); g.rotation.y = Math.random() * 3;
  return g;
}

export function buildRegion(region) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.9 });
  // shore and far shore
  const shore = new THREE.Mesh(new THREE.BoxGeometry(240, 2.4, 46), mat(region.ground, 1));
  shore.position.set(0, -0.4, 30); shore.receiveShadow = true; g.add(shore);
  const far = new THREE.Mesh(new THREE.BoxGeometry(340, 5, 60), mat(region.ground, 1));
  far.position.set(0, 0.4, -128); g.add(far);
  // dock: planks, posts, rails, lanterns
  const dock = new THREE.Group();
  for (let i = 0; i < 15; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 1.55), wood);
    plank.position.set(0, 1.05, 12 - i * 1.62); plank.receiveShadow = plank.castShadow = true; dock.add(plank);
  }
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
    for (let i = 0; i < 64; i++) {
      const side = i % 2 ? 1 : -1;
      g.add(tree(side * (17 + Math.random() * 72), 16 - Math.random() * 34, 0.75 + Math.random() * 1.5, Math.random() > 0.18));
      g.add(tree(-150 + Math.random() * 300, -100 - Math.random() * 34, 0.9 + Math.random() * 1.3, true));
      if (i % 3 === 0) g.add(tree(side * (30 + Math.random() * 90), -52 - Math.random() * 44, 1 + Math.random() * 1.2, true));
    }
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
    // coral gardens under the surface, visible through clear water
    const coralColors = [0xff8a7a, 0xffb36b, 0xc89aff, 0x69d5c8];
    for (let i = 0; i < 60; i++) {
      const coral = new THREE.Mesh(new THREE.ConeGeometry(0.5 + Math.random(), 1.4 + Math.random() * 2, 6),
        mat(coralColors[i % 4], 0.7, { emissive: coralColors[i % 4], emissiveIntensity: 0.14 }));
      coral.position.set(-70 + Math.random() * 140, -1.2, -18 - Math.random() * 80); g.add(coral);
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
    for (let i = 0; i < 26; i++) g.add(tree(-120 + Math.random() * 240, -108 - Math.random() * 22, 1, true));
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
  return g;
}

export function buildCharacter() {
  const g = new THREE.Group();
  const skin = mat(0xe0aa84, 0.6), jacket = mat(0x55704a, 0.88), vest = mat(0x9a865c, 0.95);
  const pants = mat(0x4c4438, 0.95), bootM = mat(0x3a2e22, 0.8), hairM = mat(0x2e2118, 0.9);
  const hips = new THREE.Group(); hips.position.y = 1.02; g.add(hips);
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), pants);
  pelvis.scale.set(1.05, 0.72, 0.8); hips.add(pelvis);
  const torso = new THREE.Group(); torso.position.y = 0.18; hips.add(torso);
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.37, 0.52, 6, 12), jacket);
  chest.position.y = 0.42; chest.scale.set(1.08, 1, 0.78); chest.castShadow = true; torso.add(chest);
  const vestMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.34, 6, 12), vest);
  vestMesh.position.set(0, 0.36, -0.05); vestMesh.scale.set(1.1, 1, 0.82); torso.add(vestMesh);
  for (const px of [-0.2, 0.2]) {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.1), mat(0x6b5c3e, 0.95));
    pocket.position.set(px, 0.3, -0.36); torso.add(pocket);
  }
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.16, 14), mat(0x3a2e22, 0.85));
  belt.position.y = 0.02; belt.scale.z = 0.8; torso.add(belt);
  // backpack
  const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.42, 6, 10), mat(0x6b6248, 0.95));
  pack.position.set(0, 0.48, 0.42); pack.scale.set(1, 1.05, 0.62); pack.castShadow = true; torso.add(pack);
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
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), mat(0x1c1410, 0.4));
    eye.position.set(ex, 0.28, -0.28); headG.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skin);
  nose.position.set(0, 0.2, -0.3); headG.add(nose);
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
    body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), skin);
    body.scale.set(L * 0.62, 0.16, L * 0.95);
  } else {
    body = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 16), skin);
    body.scale.set(L * 0.5, L * depthF * 0.62, L * 0.2);
  }
  body.castShadow = true; g.add(body);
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
  // tail fin (animated)
  const tail = new THREE.Group(); tail.position.x = -L * 0.46; g.add(tail);
  const tailFin = new THREE.Mesh(new THREE.ConeGeometry(L * depthF * (species.ray ? 0.3 : 1.05) * tailF + 0.12, L * 0.52, 4), finMat);
  tailFin.rotation.z = Math.PI / 2; tailFin.scale.z = 0.14; tailFin.position.x = -L * 0.24; tail.add(tailFin);
  if (species.ray || species.eel) {
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.045, L * 1.1, 6), finMat);
    whip.rotation.z = Math.PI / 2 - 0.12; whip.position.x = -L * 0.95; tail.add(whip);
  }
  // dorsal and pectoral fins
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(L * depthF * 0.75 * finF + 0.08, L * 0.55 * finF, 4), finMat);
  dorsal.position.set(-L * 0.05, L * depthF * 0.72, 0); dorsal.scale.z = 0.12; dorsal.rotation.z = -0.35; g.add(dorsal);
  const fins = [];
  for (const fz of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(L * depthF * 0.55 + 0.06, L * 0.42, 4), finMat);
    fin.position.set(L * 0.22, -L * depthF * 0.35, fz * L * 0.2);
    fin.rotation.set(fz * 1.15, 0, 0.7); fin.scale.z = 0.16; g.add(fin); fins.push(fin);
  }
  g.scale.setScalar(scale);
  g.userData = { tail, fins, body };
  return g;
}
