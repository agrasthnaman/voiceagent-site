/* ChromeFace: an original raymarched liquid-chrome bust (woman, eyes closed, head tilted). WebGL1, no dependencies.
   ChromeFace(canvas, {mode:'hero'|'icon'|'mask', dpr, quality}) -> {look(x,y), stop()} */
function ChromeFace(canvas, opts) {
  opts = opts || {};
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const mode = opts.mode || 'hero';
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;
  uniform vec2 R; uniform float T; uniform vec2 M; uniform float MODE; uniform float STEPS;
  float sdEll(vec3 p, vec3 r){ float k0=length(p/r); float k1=length(p/(r*r)); return k0*(k0-1.)/k1; }
  float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
  float smax(float a,float b,float k){ return -smin(-a,-b,k); }
  float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-r; }
  mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
  float map(vec3 p0){
    vec3 p=p0;
    p.xy*=rot(-.13);                       // elegant head tilt
    p.xz*=rot(M.x*.55+sin(T*.35)*.08);     // look left/right
    p.yz*=rot(M.y*.30+sin(T*.27)*.03);
    vec3 q=vec3(abs(p.x),p.y,p.z);
    float d=sdEll(p-vec3(0.,.16,-.06),vec3(.60,.78,.72));
    d=smin(d,sdEll(p-vec3(0.,-.36,.08),vec3(.40,.56,.48)),.32);
    d=smin(d,length(p-vec3(0.,-.80,.34))-.12,.20);
    d=smin(d,sdCap(p,vec3(0.,-.65,-.06),vec3(0.,-1.8,-.14),.22),.30);
    d=smin(d,sdEll(p-vec3(0.,-2.05,-.08),vec3(1.25,.42,.58)),.50);
    d=smin(d,length(q-vec3(.32,-.06,.46))-.12,.16);                  // cheekbones
    d=smin(d,sdCap(q,vec3(.03,.22,.60),vec3(.42,.24,.48),.06),.10);  // brow
    d=smax(d,-sdEll(q-vec3(.24,.10,.62),vec3(.16,.075,.09)),.09);    // sockets
    d=smin(d,sdEll(q-vec3(.24,.10,.58),vec3(.15,.070,.08)),.07);     // closed lids
    d=smax(d,-sdEll(q-vec3(.24,.08,.655),vec3(.125,.008,.03)),.025); // lash line
    d=smin(d,sdCap(p,vec3(0.,.10,.62),vec3(0.,-.18,.76),.06),.11);   // nose bridge
    d=smin(d,length(p-vec3(0.,-.21,.82))-.07,.09);                   // tip
    d=smin(d,length(q-vec3(.085,-.225,.73))-.05,.07);                // wings
    d=smax(d,-(length(q-vec3(.045,-.262,.79))-.022),.03);            // nostrils
    float lip=smin(sdEll(p-vec3(0.,-.46,.665),vec3(.15,.035,.05)),sdEll(p-vec3(0.,-.525,.655),vec3(.14,.048,.055)),.06);
    d=smin(d,lip,.07);
    d=smax(d,-sdEll(p-vec3(0.,-.490,.715),vec3(.14,.006,.04)),.02);  // mouth line
    d=smin(d,sdEll(q-vec3(.585,.02,-.06),vec3(.05,.16,.10)),.09);    // ears
    // liquid ripples
    d+=.012*sin(p.x*5.+p.y*3.+T*.5)*sin(p.y*4.-p.z*2.+T*.35);
    d+=.010*sin(p.y*9.+p.x*2.+T*.3)*smoothstep(-.7,-1.7,p.y);        // slow liquid sag down the neck
    return d;
  }
  vec3 normal(vec3 p, float t){ vec2 e=vec2(.0045*t,0.); 
    return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
  float lbox(vec3 r, vec3 c, float w, float h, float s){
    c=normalize(c); vec3 rt=normalize(cross(vec3(0.,1.,0.),c)); vec3 up=cross(c,rt);
    float dn=dot(r,c); if(dn<.15) return 0.;
    vec2 xy=vec2(dot(r,rt),dot(r,up))/dn;
    vec2 d=abs(xy)-vec2(w,h);
    return 1.-smoothstep(-s,s,max(d.x,d.y));
  }
  vec3 env(vec3 r){
    vec3 c=mix(vec3(.015),vec3(.44,.45,.49),smoothstep(-.6,1.,r.y));
    c+=vec3(1.,.99,.97)*lbox(r,vec3(-.6,.7,.7),.75,.45,.35)*3.4;      // key softbox, upper left
    c+=vec3(.9,.95,1.)*lbox(r,vec3(1.,.1,.25),.14,1.1,.12)*3.0;       // tall rim strip, right
    c+=vec3(1.)*lbox(r,vec3(.1,1.,-.4),.9,.3,.25)*2.2;                 // overhead bar
    c+=vec3(1.)*lbox(r,vec3(.2,-.7,.7),1.1,.10,.12)*1.3;               // floor line
    c+=vec3(.7,.75,.9)*lbox(r,vec3(-1.,-.1,.2),.12,.9,.14)*1.4;        // cool fill, left
    return c;
  }
  void main(){
    vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
    float zoom = MODE>.5 ? 1.0 : 1.0;
    vec3 ro=vec3(0.,.05,4.2), rd=normalize(vec3(uv*vec2(1.,1.)*zoom*.62,-1.));
    float t=2.2, dmin=1e9, hit=0.;
    for(int i=0;i<110;i++){
      if(float(i)>STEPS) break;
      float d=map(ro+rd*t); dmin=min(dmin,d/t);
      if(d<.0012*t){ hit=1.; break; }
      t+=d*.85; if(t>8.) break;
    }
    if(hit<.5){ float a=1.-smoothstep(0.,.0035,dmin); if(MODE>1.5){gl_FragColor=vec4(vec3(a),a);} else gl_FragColor=vec4(0.,0.,0.,0.)+vec4(vec3(.8)*a,a)*step(.001,a)*.0; if(a>0.&&MODE<1.5) { gl_FragColor=vec4(vec3(.5)*a,a);} return; }
    vec3 p=ro+rd*t; vec3 n=normal(p,t);
    if(MODE>1.5){ gl_FragColor=vec4(1.,1.,1.,1.); return; }
    vec3 r=reflect(rd,n);
    float f=pow(1.-max(dot(n,-rd),0.),4.);
    vec3 col=env(r)*mix(.82,1.,f);
    col+=vec3(.5,.5,.55)*pow(max(dot(n,normalize(vec3(-.5,.7,.6))),0.),60.)*1.2;     // pinpoint specular
    vec3 irid=.5+.5*cos(6.28318*(f*1.1+vec3(0.,.33,.67)));
    col=mix(col,col*irid*1.6,.22*f);                                                 // faint oil-film at the edges
    col=col/(1.+col*.30); col=pow(col,vec3(.9));
    gl_FragColor=vec4(col,1.);
  }`;
  function sh(t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } return o; }
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(pr)); return null; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n);
  const uR = U('R'), uT = U('T'), uM = U('M'), uMode = U('MODE'), uSteps = U('STEPS');
  let mx = 0, my = 0, tx = 0, ty = 0, running = true, t0 = performance.now();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(opts.dpr || devicePixelRatio || 1, opts.maxDpr || 1.5);
  function size() {
    const w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  function frame(ts) {
    if (!running) return;
    size(); gl.viewport(0, 0, canvas.width, canvas.height);
    mx += (tx - mx) * .06; my += (ty - my) * .06;
    gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform1f(uT, reduce ? 3. : (ts - t0) / 1000);
    gl.uniform2f(uM, mx, my); gl.uniform1f(uMode, mode === 'mask' ? 2 : 0); gl.uniform1f(uSteps, opts.steps || 90);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduce && !opts.once) requestAnimationFrame(frame);
  }
  if (opts.follow !== false) addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2; });
  requestAnimationFrame(frame);
  return { look(x, y) { tx = x; ty = y; }, stop() { running = false; }, redraw() { requestAnimationFrame(frame); } };
}
