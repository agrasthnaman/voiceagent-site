/* LiquidOrb: mercury metaballs shaded like polished chrome. No dependencies, ~2 KB. */
function LiquidOrb(canvas, opts) {
  opts = opts || {};
  const N = opts.res || 160, ctx = canvas.getContext('2d');
  canvas.width = canvas.height = N;
  const img = ctx.createImageData(N, N), px = img.data, F = new Float32Array(N * N);
  const blobs = [[.20, .9, 0], [.15, 1.4, 2.1], [.13, 1.1, 4.2], [.11, 1.8, 1.1], [.09, 2.3, 5.3]];
  const modes = {
    idle: { speed: .35, amp: 1, tint: [255, 255, 255] },
    listening: { speed: .9, amp: 1.5, tint: [190, 215, 255] },
    busy: { speed: 1.5, amp: 1.2, tint: [255, 214, 150] },
    alert: { speed: 2.2, amp: 1.7, tint: [255, 120, 110] },
  };
  let mode = modes.idle, cur = { speed: .35, amp: 1, tint: [255, 255, 255] }, t = 0, last = 0, mouse = null, running = true;
  const stops = [[0, 8, 8, 10], [.12, 40, 42, 48], [.24, 250, 251, 255], [.33, 140, 146, 158], [.44, 12, 13, 16], [.52, 70, 74, 84], [.62, 200, 205, 215], [.72, 255, 255, 255], [.84, 96, 101, 112], [1, 20, 21, 25]];
  function env(v) {
    v = Math.max(0, Math.min(1, v));
    for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) {
      const a = stops[i - 1], b = stops[i], k = (v - a[0]) / (b[0] - a[0]);
      return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
    }
    return [36, 38, 44];
  }
  const LUT = Array.from({ length: 256 }, (_, i) => env(i / 255));
  const smooth = (e0, e1, x) => { x = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return x * x * (3 - 2 * x); };
  function frame(ts) {
    if (!running) return;
    const dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts;
    for (const k of ['speed', 'amp']) cur[k] += (mode[k] - cur[k]) * Math.min(1, dt * 3);
    for (let i = 0; i < 3; i++) cur.tint[i] += (mode.tint[i] - cur.tint[i]) * Math.min(1, dt * 3);
    t += dt * cur.speed;
    const pts = blobs.map((b, i) => {
      const a = t * (1 + i * .27) + b[2];
      return [.5 + Math.cos(a) * b[1] * .15 * cur.amp, .5 + Math.sin(a * 1.31 + i) * b[1] * .15 * cur.amp, b[0]];
    });
    if (mouse) pts.push([mouse[0], mouse[1], .10]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N; let s = 0;
      for (const p of pts) { const dx = u - p[0], dy = v - p[1]; s += p[2] * p[2] / (dx * dx + dy * dy + .012); }
      F[y * N + x] = s;
    }
    const tn = cur.tint;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x, s = F[i];
      const a = smooth(.62, .70, s);
      if (a <= 0) { px[i * 4 + 3] = 0; continue; }
      const hx = Math.log(1 + F[i + 1]) - Math.log(1 + F[i - 1]), hy = Math.log(1 + F[i + N]) - Math.log(1 + F[i - N]);
      const K = 9 * N / 128; let nx = -hx * K, ny = -hy * K, nz = 1, l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const c = LUT[Math.max(0, Math.min(255, Math.round((0.5 - ny * .62 + nx * .30) * 255)))];
      const spec = Math.pow(Math.max(0, nx * -.45 + ny * -.62 + nz * .64), 48) * 255;
      const rim = Math.pow(1 - nz, 2) * 40;
      px[i * 4] = Math.min(255, c[0] * (tn[0] / 255) + spec + rim * .4);
      px[i * 4 + 1] = Math.min(255, c[1] * (tn[1] / 255) + spec + rim * .4);
      px[i * 4 + 2] = Math.min(255, c[2] * (tn[2] / 255) + spec + rim * .5);
      px[i * 4 + 3] = a * 255;
    }
    ctx.putImageData(img, 0, 0);
    if (!reduce) requestAnimationFrame(frame);
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(frame);
  if (opts.follow) {
    addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      mouse = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
      if (reduce) requestAnimationFrame(frame);
    });
  }
  return {
    set(m) { mode = modes[m] || modes.idle; if (reduce) { for (const k of ['speed', 'amp']) cur[k] = mode[k]; requestAnimationFrame(frame); } },
    stop() { running = false },
  };
}
