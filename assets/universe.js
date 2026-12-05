// Universe: one fixed WebGL scene. Deep space with real parallax stars, chrome human bodies (scanned sculptures) floating in it,
// a gravitational lens that follows the cursor, and a shockwave when you click. Scroll flies the camera between figures.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = innerWidth < 800;

function studioEnv(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;void main(){float y=p.y;
      vec3 sky=mix(vec3(.10,.105,.12),vec3(.34,.35,.38),smoothstep(.05,.9,y));
      vec3 gnd=vec3(.004);
      vec3 c=mix(gnd,sky,smoothstep(-.02,.04,y)); c+=vec3(1.4)*exp(-abs(y)*80.);
      c*=.6+.4*sin(atan(p.x,p.z)*3.+1.); gl_FragColor=vec4(c,1.);}` })));
  const box = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(14, 8, -14, 12, 14, 8); box(1.6, 30, 20, 2, 4, 10); box(1.6, 30, -22, 0, -6, 6); box(30, 2, 0, 24, -6, 4); box(6, 30, 26, 0, -14, 3); box(30, 1, 0, -14, 16, 2);
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.02).texture;
}

function chrome(U, normalMap) {
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xeef1f6, metalness: 1, roughness: 0.05, envMapIntensity: 1.35 });
  if (normalMap) { mat.normalMap = normalMap; mat.normalScale.set(.35, -.35); }
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform float uT; uniform float uCy; uniform float uH; uniform float uBoot; varying vec3 vObj;\nfloat ring(float y,float c,float w){return 1.-smoothstep(w*.35,w,abs(y-c));}\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      if (uCy > 1.5) {
        vec3 o = vObj / uH; float w = .0028; float s = 0.; vec3 c = gl_FragColor.rgb;
        float fr = step(-.06, o.z);
        s = max(s, 1. - smoothstep(w * .3, w, abs(o.y - .45 * o.z - .757)));                       // skull cap
        s = max(s, (1. - smoothstep(w * .3, w, abs(abs(o.x) - .192))) * step(.5, o.y) * step(o.y, .80) * fr * step(.02, o.z));  // face plate edges
        s = max(s, (1. - smoothstep(w * .3, w, abs(o.y + .2 * o.z - .5))) * step(-.02, o.z) * step(abs(o.x), .2));             // jaw line
        s = max(s, 1. - smoothstep(w * .3, w, abs(o.y - .31))); s = max(s, 1. - smoothstep(w * .3, w, abs(o.y - .345)));     // neck rings
        s = max(s, (1. - smoothstep(w * .3, w, abs(o.y - .20))) * step(abs(o.x), .17));
        float ear = abs(length(vec2(o.y - .60, o.z + .03)) - .045); s = max(s, (1. - smoothstep(w * .3, w, ear)) * step(.24, abs(o.x)));
        s = max(s, (1. - smoothstep(.001, .0028, abs(o.x))) * step(o.y, .2) * step(.08, o.z));                               // sternum line
        c = mix(c, c * .05, s);
        c += vec3(.8, .9, 1.) * s * pow(.5 + .5 * sin(o.y * 22. - uT * 1.6), 16.) * 1.6 + vec3(.8, .9, 1.) * s * (1. - smoothstep(0., .06, abs(o.y - mix(1.1, .1, uBoot)))) * 2.;
        vec2 e = vec2(abs(o.x) - .096, o.y - .649); float r = length(e); float front = step(.19, o.z);
        float iris = (1. - smoothstep(.0115, .0135, r)) * front, pupil = 1. - smoothstep(.004, .0055, r);
        float ringI = (1. - smoothstep(.0015, .003, abs(r - .0098))) * front;
        c = mix(c, vec3(.02), iris * .85);
        float bt = uBoot * (1. - .5 * step(fract(uBoot * 3.7), .5) * step(uBoot, .6)); c += bt * vec3(.55, .78, 1.) * (ringI * 1.5 + iris * (1. - pupil) * .35 * (.75 + .25 * sin(uT * 2.))) ;
        gl_FragColor.rgb = c;
      } else if (uCy > 0.) {
        vec3 o = vObj / uH; float w = .0055; float s = 0.;
        s = max(s, ring(o.y, .735, w)); s = max(s, ring(o.y, .47, w)); s = max(s, ring(o.y, .33, w)); s = max(s, ring(o.y, .19, w));
        s = max(s, ring(o.y, .03, w)); s = max(s, ring(o.y, -.36, w)); s = max(s, ring(o.y, -.53, w)); s = max(s, ring(o.y, -.80, w));
        s = max(s, (1. - smoothstep(.0015, .0045, abs(o.x))) * step(-.02, o.y) * step(o.y, .72));
        float vis = (1. - smoothstep(.010, .019, abs(o.y - .868))) * step(0.02, o.z) * (1. - smoothstep(.07, .10, abs(o.x)));
        vec3 c = gl_FragColor.rgb;
        c = mix(c, c * .06, s);
        c = mix(c, vec3(.01) + c * .22, vis);
        c += vec3(.85, .92, 1.) * vis * pow(.5 + .5 * sin(o.x * 70. - uT * 2.5), 10.) * .9;
        c += vec3(.85, .9, 1.) * s * pow(.5 + .5 * sin(o.y * 9. - uT * 1.4), 14.) * 1.4;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, c, uCy);
      }`);
    sh.vertexShader = 'uniform float uT; uniform vec3 uDrop; uniform float uDT; varying vec3 vObj;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float lq = sin(position.y*1.1+uT*.7)*sin(position.x*1.3-uT*.5)*.025;
        vec3 dv = position-uDrop; float dr=length(dv);
        float ph = dr*6.-uDT*9.; float en = exp(-dr*.5)*exp(-uDT*1.1)*step(0.,uDT)*smoothstep(0.,1.,uDT*20.);
        float rp = sin(ph)*en*.08; float drp = cos(ph)*en*.08*6.;
        objectNormal = normalize(objectNormal - normalize(dv+1e-4)*drp*.6);`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n        vObj = position; transformed += normal*(lq+rp);');
  };
  return mat;
}

function stars(n) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), sz = new Float32Array(n), tw = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - .5) * 360; pos[i * 3 + 1] = (Math.random() - .5) * 220; pos[i * 3 + 2] = 60 - Math.random() * 520;
    sz[i] = Math.pow(Math.random(), 6) * 3.2 + .35; tw[i] = Math.random() * 6.28;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); g.setAttribute('tw', new THREE.BufferAttribute(tw, 1));
  return new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uPR: { value: 1 } },
    vertexShader: `attribute float sz; attribute float tw; uniform float uT; uniform float uPR; varying float a;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
        float d=-mv.z; a=clamp(1.2-d/420.,0.,1.)*(.75+.25*sin(uT*1.3+tw)); gl_PointSize=max(1.,sz*uPR*(60./max(d,1.))); }`,
    fragmentShader: `varying float a; void main(){ vec2 c=gl_PointCoord-.5; float r=length(c); float k=exp(-r*r*28.)+exp(-r*9.)*.25; gl_FragColor=vec4(vec3(.92,.95,1.)*k*a,k*a); }` }));
}

function sky() {
  return new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;
      float h(vec3 q){return fract(sin(dot(q,vec3(12.9898,78.233,45.164)))*43758.5453);}
      float n(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float fbm(vec3 q){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(q);q*=2.05;a*=.5;}return v;}
      void main(){
        float band=exp(-pow(dot(p,normalize(vec3(.35,1.,.15))),2.)*14.);           // a galactic band crossing the sky
        float dust=fbm(p*3.2+vec3(3.));float lanes=smoothstep(.45,.75,fbm(p*6.+vec3(9.)));
        vec3 c=vec3(.0002,.0002,.0003);
        c+=vec3(.010,.0105,.013)*band*dust*dust*(1.-lanes*.85);
        c+=vec3(.006,.005,.008)*pow(fbm(p*1.6),4.)*2.;                               // faint violet-grey nebula
        float s=step(.9985,h(floor(p*900.)));c+=vec3(.6)*s*band;                      // fine distant stars in the band
        gl_FragColor=vec4(c,1.);}` }));
}

const post = {
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D tS; uniform vec2 uM; uniform float uAsp; uniform vec2 uShock; uniform float uST; uniform float uT; uniform float uLens;
    varying vec2 vUv;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){
      vec2 uv=vUv; vec2 d=(uv-uM)*vec2(uAsp,1.); float r=length(d);
      float rs=.012*uLens;                                                       // event horizon
      float bend=rs*rs*3.2/max(r*r,1e-5)*uLens; uv-= (d/max(r,1e-4))*min(bend,.35)*vec2(1./uAsp,1.)*r;   // light bends around the mass
      vec2 sd=(vUv-uShock)*vec2(uAsp,1.); float sr=length(sd); float w=uST*.75;     // click shockwave
      float ring=exp(-pow((sr-w)*28.,2.))*exp(-uST*1.6)*step(0.,uST);
      uv+= (sd/max(sr,1e-4))*ring*.025*vec2(1./uAsp,1.);
      vec3 col=texture2D(tS,uv).rgb;
      col=aces(col*1.05); col=pow(col,vec3(1./2.2)); col=max(col-.012,0.)*1.012;
      float ein=exp(-pow((r-rs*1.55)/(rs*.35),2.))*uLens;                         // Einstein ring
      col+=vec3(.9,.93,1.)*ein*.55; col*=mix(1.,smoothstep(rs*.95,rs*1.25,r),uLens);
      col+=vec3(.8)*ring*.12;
      col+= (fract(sin(dot(vUv*vec2(1920.,1080.)+uT,vec2(12.98,78.23)))*43758.5)-.5)*.018; // film grain
      gl_FragColor=vec4(col,1.);
    }`
};

export async function universe(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.still });
  const pr = Math.min(devicePixelRatio, small ? 1.25 : 1.75); renderer.setPixelRatio(pr);
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(); scene.environment = studioEnv(renderer); scene.fog = new THREE.Fog(0x000000, 42, 95);
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 2000);
  scene.add(sky()); const st = stars(small ? 2500 : 6000); scene.add(st); st.material.uniforms.uPR.value = pr;
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: small ? 0 : 4 });
  const U = { tS: { value: rt.texture }, uM: { value: new THREE.Vector2(-9, -9) }, uAsp: { value: 1 }, uShock: { value: new THREE.Vector2(-9, -9) }, uST: { value: -1 }, uT: { value: 0 }, uLens: { value: 0 } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, ...post, depthTest: false }));
  const pscene = new THREE.Scene(), pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); pscene.add(quad);

  const loader = new GLTFLoader(), figs = [], byIdx = [];
  async function figure(f, idx) {
    const g = await loader.loadAsync(f.model); let mesh; g.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    const geo = mesh.geometry; if (f.smooth) geo.computeVertexNormals(); geo.computeBoundingBox(); geo.center();
    const sz = new THREE.Vector3(); geo.boundingBox.getSize(sz); const k = f.height / sz.y; geo.scale(k, k, k);
    const Uf = { uT: { value: 0 }, uDrop: { value: new THREE.Vector3(0, 0, 999) }, uDT: { value: 99 }, uCy: { value: f.cyber === 'face' ? 2 : f.cyber ? 1 : 0 }, uBoot: { value: 0 }, uH: { value: f.height / 2 } };
    const nm = f.normal ? await new THREE.TextureLoader().loadAsync(f.normal).then(t => (t.flipY = false, t)) : null;
    const m = new THREE.Mesh(geo, chrome(Uf, nm)); m.position.set(...f.pos); m.rotation.y = f.rotY || 0;
    m.userData = { U: Uf, base: [...f.pos], rotY: f.rotY || 0, spin: f.spin || 0, phase: Math.random() * 6, look: !!f.look };
    scene.add(m); figs.push(m); byIdx[idx] = m;
    if (f.mirror) { const mm = m.material.clone(); mm.side = THREE.DoubleSide; mm.onBeforeCompile = m.material.onBeforeCompile;
      const tw = new THREE.Mesh(geo, mm); tw.scale.y = -1; tw.position.set(f.pos[0], f.pos[1] - f.height - .15, f.pos[2]);
      tw.userData = { U: Uf, base: [f.pos[0], f.pos[1] - f.height - .15, f.pos[2]], rotY: f.rotY || 0, spin: 0, phase: m.userData.phase, twin: true }; scene.add(tw); figs.push(tw); }
    return m;
  }
  await Promise.all((opts.figures || []).map((f, i) => figure(f, i)));
  // kaleidoscope: a slowly turning ring of mirrored clones of one figure
  const ring = new THREE.Group();
  if (opts.ring && byIdx[opts.ring.from]) {
    const src = byIdx[opts.ring.from], n = opts.ring.count;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const c = new THREE.Mesh(src.geometry, src.material);
      c.position.set(Math.sin(a) * opts.ring.radius, (i % 2 ? -1 : 1) * 0.0, Math.cos(a) * opts.ring.radius); c.rotation.y = a + Math.PI; if (i % 2) { c.scale.y = -1; c.material = src.material.clone(); c.material.side = THREE.DoubleSide; c.material.onBeforeCompile = src.material.onBeforeCompile; }
      ring.add(c); }
    ring.position.set(...opts.ring.center); ring.rotation.x = opts.ring.tilt || 0; ring.scale.setScalar(opts.ring.scale || 1); scene.add(ring);
  }

  // camera path: one keyframe per section, read from data-cam
  const keys = [...document.querySelectorAll('[data-cam]')].map(el => ({ el, d: el.dataset.cam.split(',').map(Number), m: (el.dataset.camM || el.dataset.cam).split(',').map(Number) }));
  keys.forEach(k => Object.defineProperty(k, 'v', { get: () => innerWidth / innerHeight < .8 ? k.m : k.d }));
  const camNow = new Float32Array(6), camT = new Float32Array(6);
  function target() {
    const mid = scrollY + innerHeight * .5; let a = keys[0], b = keys[0], t = 0;
    for (let i = 0; i < keys.length; i++) {
      const top = keys[i].el.offsetTop + keys[i].el.offsetHeight * .5;
      if (mid >= top) { a = keys[i]; b = keys[Math.min(i + 1, keys.length - 1)];
        const nt = b.el.offsetTop + b.el.offsetHeight * .5; t = b === a ? 0 : Math.min(1, (mid - top) / Math.max(1, nt - top)); }
    }
    const e = t * t * (3 - 2 * t); for (let j = 0; j < 6; j++) camT[j] = a.v[j] + (b.v[j] - a.v[j]) * e;
  }
  target(); camNow.set(camT);

  let mx = 0, my = 0, tmx = 0, tmy = 0, lens = 0, lensT = 0;
  const ndc = new THREE.Vector2(), ray = new THREE.Raycaster();
  addEventListener('pointermove', e => { tmx = e.clientX / innerWidth; tmy = 1 - e.clientY / innerHeight; lensT = e.pointerType === 'touch' ? 0 : 1; }, { passive: true });
  document.addEventListener('pointerleave', () => lensT = 0);
  addEventListener('pointerdown', e => {
    if (e.target.closest('a,button,summary,input,.console')) return;
    U.uShock.value.set(e.clientX / innerWidth, 1 - e.clientY / innerHeight); U.uST.value = 0;
    ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(figs)[0]; if (hit) { const m = hit.object; m.userData.U.uDrop.value.copy(m.worldToLocal(hit.point.clone())); m.userData.U.uDT.value = 0; }
  });
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); rt.setSize(Math.round(w * pr), Math.round(h * pr));
    camera.aspect = w / h; camera.updateProjectionMatrix(); U.uAsp.value = w / h;
  }
  addEventListener('resize', resize); resize();
  const clock = new THREE.Clock(); let t = 0, on = true;
  document.addEventListener('visibilitychange', () => { on = !document.hidden; if (on) { clock.getDelta(); requestAnimationFrame(frame); } });
  function frame() {
    if (!on) return;
    const dt = Math.min(clock.getDelta(), .05); if (!reduce) t += dt;
    target(); const k = opts.still ? 1 : 1 - Math.pow(.02, dt); for (let j = 0; j < 6; j++) camNow[j] += (camT[j] - camNow[j]) * k;
    mx += (tmx - mx) * (opts.still ? 1 : .08); my += (tmy - my) * (opts.still ? 1 : .08); lens += (lensT - lens) * (opts.still ? 1 : .05);
    camera.position.set(camNow[0] + (mx - .5) * 1.6, camNow[1] + (my - .5) * 1.0, camNow[2]); camera.lookAt(camNow[3], camNow[4], camNow[5]);
    for (const m of figs) { const u = m.userData; u.U.uT.value = t; u.U.uDT.value += dt;
      m.position.y = u.base[1] + Math.sin(t * .5 + u.phase) * .25 * (u.twin ? -1 : 1); m.rotation.y = u.rotY + Math.sin(t * .18 + u.phase) * .12 + (mx - .5) * (u.look ? .7 : .5) + t * u.spin; if (u.look) { m.rotation.x = (.5 - my) * .16; m.position.y = u.base[1] + Math.sin(t * .5 + u.phase) * .08; } u.U.uBoot.value = opts.still ? 1 : Math.min(1, Math.max(0, (t - .6) / 2.2)); }
    for (const m of figs) m.visible = m.position.distanceTo(camera.position) < 92;
    ring.rotation.y = t * .06; ring.visible = ring.position.distanceTo(camera.position) < 80;
    st.material.uniforms.uT.value = t; U.uT.value = t; if (U.uST.value >= 0) U.uST.value += dt;
    U.uM.value.set(mx, my); U.uLens.value = opts.lens === false ? 0 : lens;
    renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(pscene, pcam);
    if (!opts.still) requestAnimationFrame(frame);
  }
  frame();
  return { lensAt(x, y) { tmx = mx = x; tmy = my = y; lensT = lens = 1; frame(); }, shock(x, y, tt) { U.uShock.value.set(x, y); U.uST.value = tt; frame(); }, render: frame };
}
