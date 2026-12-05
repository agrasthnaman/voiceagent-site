// Chrome head: a real scanned head rendered as liquid mirror metal. Follows the cursor; clicking sends a ripple across the surface.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';

function studio(renderer) {
  // Dark studio with softboxes, so chrome reads as black mirror with bright strip highlights.
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){float y=p.y; vec3 sky=mix(vec3(.30,.31,.34),vec3(.62,.63,.66),smoothstep(.05,.9,y)); sky*=.8+.2*smoothstep(.3,.32,fract(y*4.)); vec3 gnd=mix(vec3(.0),vec3(.035),smoothstep(-1.,-.1,y)); vec3 c=mix(gnd,sky,smoothstep(-.02,.03,y)); c+=vec3(1.6)*exp(-abs(y-.0)*90.); c*=.75+.25*sin(atan(p.x,p.z)*3.+1.); gl_FragColor=vec4(c,1.);}' }));
  s.add(room);
  const box = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(16, 9, -14, 12, 14, 7);    // key softbox, upper left front
  box(2.2, 26, 20, 2, 4, 9);     // tall rim strip, right
  box(2.2, 26, -22, 0, -6, 5);   // rim strip, left back
  box(28, 3, 0, 22, -6, 4);      // overhead bar
  box(30, 1.2, 0, -14, 16, 2.5); // floor kicker
  box(6, 30, 26, 0, -14, 3);     // back right column
  const pm = new THREE.PMREMGenerator(renderer);
  return pm.fromScene(s, 0.02).texture;
}

export async function mountHead(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opts.still });
  renderer.setPixelRatio(Math.min(devicePixelRatio, opts.maxDpr || 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(); scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(opts.fov || 26, 1, 0.1, 200);
  const gltf = await new GLTFLoader().loadAsync(opts.model);
  let mesh = null; gltf.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  const geo = mesh.geometry; if (opts.smooth || !geo.attributes.normal) geo.computeVertexNormals(); geo.computeBoundingBox(); geo.center();
  const size = new THREE.Vector3(); geo.boundingBox.getSize(size);
  const scale = 10 / size.y; geo.scale(scale, scale, scale);
  geo.computeBoundingSphere();
  const U = { uT: { value: 0 }, uDrop: { value: new THREE.Vector3(0, 0, 99) }, uDT: { value: 99 } };
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xf2f4f8, metalness: 1, roughness: opts.roughness ?? 0.04, envMapIntensity: 1.25 });
  if (opts.normal) { const t = await new THREE.TextureLoader().loadAsync(opts.normal); t.flipY = false; mat.normalMap = t; mat.normalScale.set(.35, -.35); }
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform float uT; uniform vec3 uDrop; uniform float uDT;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float lq = sin(position.y*1.3+uT*.9)*sin(position.x*1.1-uT*.7)*.035;
      vec3 dv = position-uDrop; float dr=length(dv);
      float ph = dr*5.5-uDT*9.; float env = exp(-dr*.55)*exp(-uDT*1.1)*step(0.,uDT)*smoothstep(0.,1.,uDT*20.)*(1.-step(1e3,dr));
      float rp = sin(ph)*env*.09; float drp = cos(ph)*env*.09*5.5;
      objectNormal = normalize(objectNormal - normalize(dv+1e-4)*drp*.6);`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n      transformed += normal*(lq+rp);');
  };
  mesh = new THREE.Mesh(geo, mat);
  const rig = new THREE.Group(); rig.add(mesh); scene.add(rig);
  rig.rotation.set(opts.tiltX || 0, 0, opts.tiltZ || 0);
  camera.position.set(0, opts.camY ?? 1.4, opts.dist || 32); camera.lookAt(0, opts.camY ?? 1.4, 0);
  let tx = 0, ty = 0, rx = 0, ry = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2; });
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObject(mesh)[0];
    if (hit) { U.uDrop.value.copy(mesh.worldToLocal(hit.point.clone())); U.uDT.value = 0; }
  });
  function size2() { const w = canvas.clientWidth, h = canvas.clientHeight; if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } }
  const clock = new THREE.Clock();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame() {
    const dt = Math.min(clock.getDelta(), .05);
    size2(); if (!reduce) U.uT.value += dt; U.uDT.value += dt;
    const k = opts.still ? 1 : .05; rx += ((opts.baseX || 0) + ty * .18 - rx) * k; ry += ((opts.baseY || 0) + tx * .45 - ry) * k;
    mesh.rotation.set(rx, ry, 0);
    renderer.render(scene, camera);
    if (!opts.still) requestAnimationFrame(frame);
  }
  frame();
  return { drop(x, y, z) { U.uDrop.value.set(x, y, z); U.uDT.value = 0; }, pump(n) { for (let i = 0; i < n; i++) { U.uDT.value += 1 / 60; } frame(); }, look(x, y) { tx = x; ty = y; } };
}
