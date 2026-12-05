/* FluidBG: slow domain-warped liquid chrome, shaded like polished black metal. WebGL1. */
function FluidBG(canvas, opts) {
  opts = opts || {};
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return null;
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float; uniform vec2 R; uniform float T; uniform vec2 M;
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p=p*1.9+vec2(1.7,9.2); a*=.5; } return v; }
  float h(vec2 p){
    vec2 q=vec2(fbm(p+T*.025), fbm(p+vec2(5.2,1.3)-T*.02));
    vec2 r=vec2(fbm(p+3.2*q+vec2(1.7,9.2)+T*.035), fbm(p+3.2*q+vec2(8.3,2.8)-T*.03));
    return fbm(p+3.4*r);
  }
  void main(){
    vec2 uv=gl_FragCoord.xy/R.y; vec2 p=uv*1.15+M*.08;
    float e=.012; float c0=h(p);
    float hx=h(p+vec2(e,0.))-c0, hy=h(p+vec2(0.,e))-c0;
    vec3 n=normalize(vec3(-hx*17.,-hy*17.,1.));
    vec3 r=reflect(vec3(0.,0.,-1.),n);
    vec3 col=mix(vec3(.01),vec3(.20,.205,.22),smoothstep(-.4,.9,r.y));
    col+=vec3(1.)*pow(max(dot(r,normalize(vec3(-.35,.75,.55))),0.),22.)*1.4;
    col+=vec3(.9,.95,1.)*pow(max(dot(r,normalize(vec3(.8,.15,.5))),0.),60.)*1.1;
    col+=vec3(1.)*pow(max(dot(r,normalize(vec3(.1,-.6,.75))),0.),90.)*.7;
    float curv=length(vec2(hx,hy))*17.;
    vec3 irid=.5+.5*cos(6.28318*(curv*.9+vec3(0.,.33,.67)));
    col=mix(col,col*irid*1.5,.16*smoothstep(.1,.8,curv));
    col*=.55+.45*smoothstep(1.4,0.,length(gl_FragCoord.xy/R-.5)*1.5);
    gl_FragColor=vec4(pow(col,vec3(.95)),1.);
  }`;
  function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){console.error(gl.getShaderInfoLog(o));return null}return o}
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.error(gl.getProgramInfoLog(pr));return null}
  gl.useProgram(pr);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  const uR=gl.getUniformLocation(pr,'R'),uT=gl.getUniformLocation(pr,'T'),uM=gl.getUniformLocation(pr,'M');
  const scale=opts.scale||.5, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mx=0,my=0,tx=0,ty=0,t0=performance.now(),on=true;
  addEventListener('pointermove',e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5});
  document.addEventListener('visibilitychange',()=>{on=!document.hidden;if(on)requestAnimationFrame(f)});
  function f(ts){
    if(!on)return;
    const w=Math.max(2,Math.round(canvas.clientWidth*scale)),h=Math.max(2,Math.round(canvas.clientHeight*scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h);mx+=(tx-mx)*.04;my+=(ty-my)*.04;
    gl.uniform2f(uR,w,h);gl.uniform1f(uT,reduce?8:(ts-t0)/1000+40);gl.uniform2f(uM,mx,my);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(!reduce&&!opts.once)requestAnimationFrame(f);
  }
  requestAnimationFrame(f);
}
