// Realm of the Deep: gradient sky dome with sun disc and clouds, shader water.
import * as THREE from 'three';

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

