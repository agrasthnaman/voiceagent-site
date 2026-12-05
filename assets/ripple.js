/* RippleBG: still liquid-chrome surface with a real water simulation on top (wave equation on a float heightfield).
   Hover leaves a wake, click drops a stone, rare ambient drops. WebGL1, no dependencies. */
function RippleBG(canvas, opts) {
  opts = opts || {};
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return null;
  let type = null;
  const fl = gl.getExtension('OES_texture_float'), hf = gl.getExtension('OES_texture_half_float');
  const fll = gl.getExtension('OES_texture_float_linear'), hfl = gl.getExtension('OES_texture_half_float_linear'); gl.getExtension('WEBGL_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
  const vs = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  function sh(t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } return o; }
  function prog(fs) { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(pr)); return null; }
    const u = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(pr, i).name; u[nm] = gl.getUniformLocation(pr, nm); }
    return { pr, u }; }
  const sim = prog(`precision highp float; varying vec2 uv; uniform sampler2D S; uniform vec2 px; uniform vec3 D; uniform vec2 asp;
    void main(){
      vec4 s=texture2D(S,uv);
      float avg=(texture2D(S,uv+vec2(px.x,0.)).r+texture2D(S,uv-vec2(px.x,0.)).r+texture2D(S,uv+vec2(0.,px.y)).r+texture2D(S,uv-vec2(0.,px.y)).r)*.25;
      float v=s.g+(avg-s.r)*1.9; v*=.9935; float h=s.r+v;
      if(D.z!=0.){ vec2 d=(uv-D.xy)*asp; h+=D.z*exp(-dot(d,d)/.00018); }
      gl_FragColor=vec4(h,v,0.,1.);
    }`);
  const draw = prog(`precision highp float; varying vec2 uv; uniform sampler2D S; uniform vec2 px; uniform vec2 R; uniform vec2 M; uniform float K;
    float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p=p*1.9+vec2(1.7,9.2); a*=.5; } return v; }
    float h(vec2 p){
      vec2 q=vec2(fbm(p), fbm(p+vec2(5.2,1.3)));
      vec2 r=vec2(fbm(p+3.2*q+vec2(1.7,9.2)), fbm(p+3.2*q+vec2(8.3,2.8)));
      return fbm(p+3.4*r);
    }
    void main(){
      vec2 fc=uv*R; vec2 p=fc/R.y*1.15+M*.06+vec2(11.,4.);
      float e=.012; float c0=h(p);
      float hx=h(p+vec2(e,0.))-c0, hy=h(p+vec2(0.,e))-c0;
      float rx=texture2D(S,uv+vec2(px.x,0.)).r-texture2D(S,uv-vec2(px.x,0.)).r;
      float ry=texture2D(S,uv+vec2(0.,px.y)).r-texture2D(S,uv-vec2(0.,px.y)).r;
      vec3 n=normalize(vec3(-hx*17.-rx*K,-hy*17.-ry*K,1.));
      vec3 r=reflect(vec3(0.,0.,-1.),n);
      vec3 col=mix(vec3(.01),vec3(.22,.225,.245),smoothstep(-.4,.9,r.y));
      col+=vec3(1.)*pow(max(dot(r,normalize(vec3(-.35,.75,.55))),0.),22.)*1.5;
      col+=vec3(.9,.95,1.)*pow(max(dot(r,normalize(vec3(.8,.15,.5))),0.),50.)*1.2;
      col+=vec3(1.)*pow(max(dot(r,normalize(vec3(.1,-.6,.75))),0.),70.)*.8;
      float curv=length(vec2(hx,hy))*17.+length(vec2(rx,ry))*K*.5;
      vec3 irid=.5+.5*cos(6.28318*(curv*.9+vec3(0.,.33,.67)));
      col=mix(col,col*irid*1.5,.14*smoothstep(.1,.9,curv));
      col*=.6+.4*smoothstep(1.4,0.,length(uv-.5)*1.5);
      gl_FragColor=vec4(pow(col,vec3(.95)),1.);
      if(K<0.) gl_FragColor=vec4(.5+texture2D(S,uv).r*8.,.5+texture2D(S,uv).g*8.,.5,1.);
    }`);
  if (!sim || !draw) return null;
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  let tex = [], fbo = [], W = 0, H = 0, cur = 0;
  function mk(w, h, t, lin) { const T = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, t, null);
    const flt = lin ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, flt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, flt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const F = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, F); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T, 0);
    return { T, F, ok: gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE }; }
  function alloc(w, h) {
    const tries = []; if (hf && hfl) tries.push([hf.HALF_FLOAT_OES, 1]); if (fl && fll) tries.push([gl.FLOAT, 1]); if (fl) tries.push([gl.FLOAT, 0]); if (hf) tries.push([hf.HALF_FLOAT_OES, 0]);
    for (const [t, lin] of tries) { const a = mk(w, h, t, lin), b = mk(w, h, t, lin); if (a.ok && b.ok) { type = t; tex = [a.T, b.T]; fbo = [a.F, b.F]; window.__rippleMode = (t === gl.FLOAT ? 'float' : 'half') + (lin ? '+linear' : '+nearest'); return true; } }
    return false; }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scale = opts.scale || .5;
  let drops = [], mx = 0, my = 0, tx = 0, ty = 0, lastX = null, lastY = null, nextAmbient = 3000, on = true;
  function dropAt(x, y, s) { if (drops.length < 24) drops.push([x, 1 - y, s]); }
  const loc = (p) => { const l = gl.getAttribLocation(p.pr, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); };
  function resize() {
    const w = Math.max(2, Math.round(canvas.clientWidth * scale)), h = Math.max(2, Math.round(canvas.clientHeight * scale));
    if (w === canvas.width && h === canvas.height && type !== null) return;
    canvas.width = w; canvas.height = h;
    W = Math.max(64, Math.round(w / 2)); H = Math.max(64, Math.round(h / 2));
    if (!alloc(W, H)) { canvas.style.background = '#050506'; on = false; }
  }
  function toUV(e) { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
  addEventListener('pointermove', e => {
    const [x, y] = toUV(e); tx = x - .5; ty = y - .5;
    if (lastX !== null) { const dx = x - lastX, dy = y - lastY, d = Math.hypot(dx, dy), n = Math.min(6, Math.ceil(d / .012));
      for (let i = 1; i <= n; i++) dropAt(lastX + dx * i / n, lastY + dy * i / n, .05 + Math.min(d, .1) * .8); }
    lastX = x; lastY = y; });
  addEventListener('pointerdown', e => { const [x, y] = toUV(e); dropAt(x, y, 1.4); lastX = x; lastY = y; });
  addEventListener('pointerleave', () => { lastX = lastY = null; });
  document.addEventListener('visibilitychange', () => { on = !document.hidden && type !== null; if (on) requestAnimationFrame(frame); });
  function step(d) {
    gl.useProgram(sim.pr); loc(sim);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[1 - cur]); gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[cur]); gl.uniform1i(sim.u.S, 0);
    gl.uniform2f(sim.u.px, 1 / W, 1 / H); gl.uniform2f(sim.u.asp, W / H, 1);
    gl.uniform3f(sim.u.D, d ? d[0] : 0, d ? d[1] : 0, d ? d[2] * .12 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3); cur = 1 - cur; }
  function frame(ts, manual) {
    if (!on) return;
    resize(); if (type === null) return;
    if (ts > nextAmbient && !reduce) { dropAt(.1 + Math.random() * .8, .1 + Math.random() * .8, .9); nextAmbient = ts + 3500 + Math.random() * 3500; }
    const d = drops.splice(0, 3);
    step(d[0]); step(d[1]); step(d[2]); if (!d.length) { step(); step(); }
    gl.useProgram(draw.pr); loc(draw);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[cur]); gl.uniform1i(draw.u.S, 0);
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    gl.uniform2f(draw.u.px, 1 / W, 1 / H); gl.uniform2f(draw.u.R, canvas.width, canvas.height); gl.uniform2f(draw.u.M, mx, my); gl.uniform1f(draw.u.K, location.search.includes('dbg') ? -1 : 100);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (manual !== true) requestAnimationFrame(frame);
  }
  resize(); requestAnimationFrame(frame);
  return { pump: (n) => { for (let i = 0; i < n; i++) frame(performance.now(), true); }, drop: (x, y, s) => dropAt(x, y, s || 1.2), type: () => type === gl.FLOAT ? 'float' : 'half' };
}
