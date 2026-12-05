(() => { const m = location.search.match(/[?&]y=(\d+)/); if (m) { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, +m[1]); } })();
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // section rail + depth readout
  const secs = [...document.querySelectorAll('main > section, main > footer')], links = [...document.querySelectorAll('.rail a')], cz = document.getElementById('cz');
  function onScroll() {
    const mid = scrollY + innerHeight / 2; let cur = 0; secs.forEach((s, i) => { if (s.offsetTop <= mid) cur = i; });
    links.forEach((a, i) => a.classList.toggle('on', i === Math.min(cur, links.length - 1)));
    if (cz) cz.textContent = 'Z −' + (scrollY / 10).toFixed(1).padStart(5, '0') + ' ly';
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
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
  let run = 0; const sleep = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  async function play() {
    const id = ++run; con.innerHTML = ''; appr.classList.remove('on');
    for (const [c, t] of script) { if (id !== run) return; const d = document.createElement('div'); d.className = 'line ' + c; d.textContent = t; con.appendChild(d); requestAnimationFrame(() => d.classList.add('on')); await sleep(650); }
    if (id !== run) return; appr.classList.add('on');
    const choice = await new Promise(res => { document.getElementById('ap-y').onclick = () => res(true); document.getElementById('ap-n').onclick = () => res(false); setTimeout(() => res(null), 9000); });
    if (id !== run) return; appr.classList.remove('on');
    const d = document.createElement('div'); d.className = 'line t-fin on';
    d.textContent = choice ? '✓ Sent. Verified in Sent Mail.' : '✗ Not sent (' + (choice === false ? 'you refused' : 'no answer, so refused') + '). The draft waits in Mail.';
    con.appendChild(d);
  }
  new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { play(); ob.disconnect(); } }, { threshold: .3 }).observe(document.getElementById('loop'));
  document.getElementById('replay').onclick = play;
  if (location.search.includes('all')) play();
})();
