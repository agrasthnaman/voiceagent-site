(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.RB = RippleBG(document.getElementById('bg'), { scale: innerWidth < 800 ? .4 : .55 });
  if (location.search.includes('demo') && window.RB) [[.3,.4,1.6],[.62,.55,2],[.8,.3,1.4],[.45,.75,1.8]].forEach((d,i)=>setTimeout(()=>window.RB.drop(d[0],d[1],d[2]),100+i*10));
  if (location.search.includes('pump') && window.RB) setTimeout(()=>window.RB.pump(+location.search.match(/pump=(\d+)/)[1]),400);
  addEventListener('pointermove',e=>{const f=document.getElementById('face');f.style.setProperty('--px',((e.clientX/innerWidth-.5)*-16)+'px');f.style.setProperty('--py',((e.clientY/innerHeight-.5)*-12)+'px')});
  // scroll reveal
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  // cursor-lit plates
  document.addEventListener('pointermove', e => document.querySelectorAll('.glass').forEach(p => {
    const r = p.getBoundingClientRect(); p.style.setProperty('--mx', (e.clientX - r.left) + 'px'); p.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }), { passive: true });
  // tier stack lights up in sequence
  const tiers = [...document.querySelectorAll('.tier')];
  new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { tiers.forEach((t, i) => setTimeout(() => t.classList.add('lit'), reduce ? 0 : i * 450)); ob.disconnect(); } }, { threshold: .4 }).observe(document.getElementById('tierlist'));
  // console demo
  const con = document.getElementById('con'), appr = document.getElementById('appr');
  const script = [
    ['t-step', '› goal: “Email the Q4 expense report to Finance”'],
    ['t-step', '1. applescript  Numbers  export “Q4 expenses” as PDF'],
    ['t-ok', '   ✓ saved ~/Documents/Q4-expenses.pdf'],
    ['t-step', '2. read_file  size of the PDF'],
    ['t-ok', '   ✓ 184 KB · verified it exists'],
    ['t-step', '3. applescript  Mail  draft to finance@ with attachment'],
    ['t-ok', '   ✓ draft created, attachment present'],
    ['t-risk', '4. send message   ⚠ high risk'],
  ];
  let run = 0;
  const sleep = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  async function play() {
    const id = ++run; con.innerHTML = ''; appr.classList.remove('on');
    for (const [c, t] of script) { if (id !== run) return; const d = document.createElement('div'); d.className = 'line ' + c; d.textContent = t; con.appendChild(d); requestAnimationFrame(() => d.classList.add('on')); await sleep(700); }
    if (id !== run) return; appr.classList.add('on');
    const choice = await new Promise(res => { const y = document.getElementById('ap-y'), n = document.getElementById('ap-n'); y.onclick = () => res(true); n.onclick = () => res(false); setTimeout(() => res(null), 9000); });
    if (id !== run) return; appr.classList.remove('on');
    const d = document.createElement('div'); d.className = 'line t-fin on';
    d.textContent = choice ? '✓ Sent. Verified in Sent Mail.' : '✗ Not sent (' + (choice === false ? 'you refused' : 'no answer, so refused') + '). The draft is waiting in Mail.';
    con.appendChild(d);
  }
  new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { play(); ob.disconnect(); } }, { threshold: .3 }).observe(document.getElementById('how'));
  document.getElementById('replay').onclick = play;
})();

if(location.search.includes('all')){document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in'));document.querySelectorAll('.tier').forEach(e=>e.classList.add('lit'))}

if(location.search.includes('bare')){document.querySelectorAll('header,section,footer,nav').forEach(e=>e.style.display='none');document.querySelector('.veil').style.display='none'}
