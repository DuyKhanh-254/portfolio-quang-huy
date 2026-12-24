(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const make = (tag, cls, html = '') => { const el = document.createElement(tag); if (cls) el.className = cls; el.innerHTML = html; return el; };

  /* ---------- âm thanh (WebAudio, chỉ sau khi người xem chạm vào trang) ---------- */
  let sound = localStorage.getItem('qh-snd') !== 'off', ac, noise;
  const ready = () => {
    if (!sound || !navigator.userActivation?.hasBeenActive) return false;
    if (!ac) {
      ac = new AudioContext();
      noise = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate);
      noise.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; });
    }
    return true;
  };
  function hiss(freq, dur, vol = 0.2, at = 0) {
    if (!ready()) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at;
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + dur);
  }
  function tone(freqs, gap = 0.08) {
    if (!ready()) return;
    freqs.forEach((hz, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * gap;
      o.type = 'triangle'; o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.25);
    });
  }

  /* ---------- hạt: sao theo chuột, nổ khi bấm, pháo giấy, bỏng ngô ---------- */
  const cv = make('canvas'); cv.id = 'sparks'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
  const cx = cv.getContext('2d');
  let W = 0, H = 0, parts = [], raf = 0, last = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); };
  addEventListener('resize', size); size();
  function add(p) {
    if (calm || parts.length > 260) return;
    parts.push({ vx: 0, vy: 0, g: 0, life: 1, fade: 1, r: 5, a: 0, va: 0, k: 'star', c: '#f0b94e', ...p });
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    cx.clearRect(0, 0, W, H);
    parts = parts.filter((p) => (p.life -= dt * p.fade) > 0 && p.y < H + 40);
    for (const p of parts) {
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.globalAlpha = Math.min(1, p.life * 1.6); cx.fillStyle = p.c; cx.beginPath();
      if (p.k === 'star') for (let i = 0; i < 10; i++) { const q = i % 2 ? p.r * 0.45 : p.r, t = (i * Math.PI) / 5; cx.lineTo(Math.cos(t) * q, Math.sin(t) * q); }
      else if (p.k === 'corn') { for (const [x, y, r] of [[-.5, 0, .7], [.5, -.1, .65], [0, -.6, .6], [.05, .45, .6]]) { cx.moveTo(x * p.r + r * p.r, y * p.r); cx.arc(x * p.r, y * p.r, r * p.r, 0, 7); } }
      else cx.rect(-p.r * 0.7, -p.r * 0.45, p.r * 1.4, p.r * 0.9);
      cx.fill(); cx.restore();
    }
    raf = parts.length ? requestAnimationFrame(tick) : 0;
  }
  const PAPER = ['#f0b94e', '#fffaf1', '#b0121f', '#ffe2a0'];
  const burst = (x, y, n = 12) => { for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, v = 90 + Math.random() * 120; add({ x, y, vx: Math.cos(t) * v, vy: Math.sin(t) * v, g: 260, r: 4 + Math.random() * 4, va: 5, c: PAPER[i % 4], k: i % 3 ? 'star' : 'bit' }); } };
  const confetti = () => { for (let i = 0; i < 130; i++) add({ x: Math.random() * W, y: -Math.random() * 60, vx: Math.random() * 90 - 45, vy: 90 + Math.random() * 170, g: 90, r: 5 + Math.random() * 6, va: Math.random() * 9 - 4.5, fade: 0.28, c: PAPER[i % 4], k: i % 4 ? 'bit' : 'star' }); };
  const popcorn = (x, y) => { for (let i = 0; i < 46; i++) add({ x, y, vx: Math.random() * 520 - 260, vy: -220 - Math.random() * 360, g: 620, r: 6 + Math.random() * 6, va: Math.random() * 10 - 5, fade: 0.45, k: 'corn', c: i % 3 ? '#fff3cf' : '#ffd873' }); hiss(1800, 0.07, 0.25); hiss(2600, 0.06, 0.2, 0.09); hiss(2100, 0.07, 0.2, 0.2); };
  let trail = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.timeStamp - trail < 55) return;
    trail = e.timeStamp;
    add({ x: e.clientX + 8, y: e.clientY + 12, vx: Math.random() * 36 - 18, vy: 16 + Math.random() * 26, r: 3 + Math.random() * 3, fade: 1.8, va: 3 });
  }, { passive: true });
  addEventListener('pointerdown', (e) => { if (!e.target.closest('dialog, .stick')) burst(e.clientX, e.clientY, 8); });

  /* ---------- phụ đề phim ---------- */
  const sub = make('p', 'sub'); sub.setAttribute('role', 'status'); document.body.append(sub);
  let captions = localStorage.getItem('qh-cc') !== 'off', typing = 0, hide = 0;
  function say(text) {
    clearInterval(typing); clearTimeout(hide);
    if (!captions) return sub.classList.remove('show');
    let i = calm ? text.length : 0;
    sub.textContent = text.slice(0, i); sub.classList.add('show');
    typing = setInterval(() => {
      sub.textContent = text.slice(0, ++i);
      if (i >= text.length) { clearInterval(typing); hide = setTimeout(() => sub.classList.remove('show'), 3800); }
    }, 24);
  }
  const ctl = make('div', 'ctl', '<button type="button" id="cc" aria-label="Bật tắt phụ đề">CC</button><button type="button" id="snd" aria-label="Bật tắt âm thanh">♪</button>');
  document.body.append(ctl);
  $('#cc').setAttribute('aria-pressed', captions); $('#snd').setAttribute('aria-pressed', sound);
  $('#cc').addEventListener('click', () => { captions = !captions; $('#cc').setAttribute('aria-pressed', captions); localStorage.setItem('qh-cc', captions ? 'on' : 'off'); say('[Phụ đề đã bật]'); });
  $('#snd').addEventListener('click', () => { sound = !sound; $('#snd').setAttribute('aria-pressed', sound); localStorage.setItem('qh-snd', sound ? 'on' : 'off'); tone([660, 880]); });

  const scenes = [['.hero', '[Màn nhung kéo ra] Chào mừng đến suất chiếu của Huy.'], ['.about', '[Lật trang] Nhân vật chính xin tự giới thiệu. Bấm vào tấm ảnh thử xem.'], ['.skills', '[Tiếng giấy sột soạt] Sáu cuốn sách trên kệ. Rút một cuốn đi.'], ['.craft', '[Nhạc hồi hộp] Bảng tự chấm. Không ai được điểm tuyệt đối.'], ['.why', '[Giọng trầm] Vì sao công nghệ số quan trọng.'], ['.end', '[Đèn sáng dần] Hết phim rồi. Lấy ít bỏng ngô nhé.']];
  let scene = null;
  const watch = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting || e.target === scene) return;
    scene = e.target; say(e.target.dataset.sub);
  }), { rootMargin: '-45% 0px -50% 0px' });
  scenes.forEach(([s, t]) => { const el = $(s); el.dataset.sub = t; watch.observe(el); });

  /* ---------- cuộn phim chạy theo trang ---------- */
  const bar = make('i', 'reelbar'); document.body.append(bar);
  const progress = () => {
    const p = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
    bar.style.setProperty('--p', p);
    $$('.stick.spin svg').forEach((s) => { s.style.rotate = `${scrollY / 3}deg`; });
  };
  addEventListener('scroll', progress, { passive: true });

  /* ---------- đèn chiếu và tên chạy chữ ---------- */
  const hero = $('.hero'), spot = make('div', 'spot');
  hero.append(spot);
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    spot.style.setProperty('--mx', `${e.clientX - r.left}px`); spot.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });
  const h1 = $('.hero h1');
  h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
  let k = 0;
  $$('span', h1).forEach((s) => { s.setAttribute('aria-hidden', 'true'); s.innerHTML = [...s.textContent].map((c) => (c === ' ' ? ' ' : `<i style="--i:${k++}">${c}</i>`)).join(''); });

  /* ---------- sticker kéo thả ---------- */
  const art = {
    clap: '<svg viewBox="0 0 120 100"><rect x="8" y="38" width="104" height="56" rx="6" fill="#2a0308" stroke="#f0b94e" stroke-width="3"/><g fill="#fffaf1" font-family="Georgia,serif" font-weight="700" text-anchor="middle"><text x="60" y="64" font-size="17">ACTION!</text><text x="60" y="83" font-size="10">CẢNH 1 · ĐÚP 1</text></g><g class="top-arm" style="transform-origin:12px 38px"><rect x="8" y="18" width="104" height="18" rx="3" fill="#fffaf1" stroke="#2a0308" stroke-width="3"/><path d="M22 18l16 18M50 18l16 18M78 18l16 18" stroke="#2a0308" stroke-width="9"/></g></svg>',
    reel: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#f0b94e" stroke="#2a0308" stroke-width="4"/><g fill="#2a0308"><circle cx="50" cy="24" r="11"/><circle cx="75" cy="42" r="11"/><circle cx="65" cy="71" r="11"/><circle cx="35" cy="71" r="11"/><circle cx="25" cy="42" r="11"/><circle cx="50" cy="50" r="6"/></g></svg>',
    corn: '<svg viewBox="0 0 90 110"><g fill="#fff3cf" stroke="#c98a1d" stroke-width="2"><circle cx="24" cy="36" r="15"/><circle cx="45" cy="24" r="17"/><circle cx="67" cy="35" r="15"/><circle cx="36" cy="42" r="14"/><circle cx="56" cy="43" r="14"/></g><path d="M12 44h66l-9 62H21z" fill="#fffaf1" stroke="#2a0308" stroke-width="3"/><path d="M24 44l5 62M41 44l1 62M55 44l-1 62M68 44l-6 62" stroke="#b0121f" stroke-width="7"/></svg>',
    ticket: '<svg viewBox="0 0 130 70"><path d="M6 6h118v18a11 11 0 0 0 0 22v18H6V46a11 11 0 0 0 0-22z" fill="#f0b94e" stroke="#2a0308" stroke-width="3"/><g fill="#2a0308" text-anchor="middle" font-family="Georgia,serif" font-weight="700"><text x="65" y="34" font-size="16">VÉ VÀO CỬA</text><text x="65" y="52" font-size="11">ghế H26040057</text></g></svg>',
    glasses: '<svg viewBox="0 0 130 60"><g fill="rgba(255,250,241,.5)" stroke="#2a0308" stroke-width="6"><circle cx="34" cy="32" r="23"/><circle cx="96" cy="32" r="23"/></g><path d="M56 26q9-9 18 0M11 28L2 14M119 28l9-14" fill="none" stroke="#2a0308" stroke-width="5"/></svg>',
    book: '<svg viewBox="0 0 120 90"><path d="M60 16C44 4 22 6 8 12v68c16-6 36-6 52 4 16-10 36-10 52-4V12C98 6 76 4 60 16z" fill="#fffaf1" stroke="#b0121f" stroke-width="5"/><path d="M60 16v68M18 28q16-4 32 3M18 42q16-4 32 3M18 56q16-4 32 3M70 31q16-7 32-3M70 45q16-7 32-3" fill="none" stroke="#6d4a48" stroke-width="2.5"/></svg>',
  };
  const names = { clap: 'Bảng clapper', reel: 'Cuộn phim', corn: 'Hộp bỏng ngô', ticket: 'Vé xem phim', glasses: 'Cặp kính', book: 'Cuốn sách mở' };
  [['.hero', 'clap', 'left:47%;top:62%;--w:7.5rem;--r:-9deg', 'wide idle'], ['.hero', 'reel', 'right:3%;top:14%;--w:5.5rem', 'spin wide'],
    ['.about', 'glasses', 'right:2%;top:5.4rem;--w:7rem;--r:8deg', 'idle'], ['.about', 'reel', 'left:-3rem;bottom:2rem;--w:5rem', 'spin wide'],
    ['.skills', 'book', 'right:6%;top:2.5rem;--w:7rem;--r:-6deg', 'idle'], ['.skills', 'ticket', 'left:5%;bottom:2rem;--w:7.5rem;--r:-12deg', 'wide'],
    ['.craft', 'clap', 'right:0;top:3.5rem;--w:7rem;--r:9deg', 'idle'], ['.why', 'glasses', 'right:4%;top:0;--w:6rem;--r:-8deg', 'wide idle'],
    ['.end', 'corn', 'left:9%;top:6rem;--w:6rem;--r:-9deg', 'idle'], ['.end', 'ticket', 'right:8%;top:8rem;--w:8rem;--r:11deg', 'idle'],
  ].forEach(([where, what, css, cls]) => {
    const el = make('button', `stick ${what} ${cls}`, art[what]);
    el.type = 'button'; el.style.cssText = css; el.setAttribute('aria-label', names[what]);
    $(where).append(el);
    let x = 0, y = 0, ox = 0, oy = 0, moved = false;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('held'); moved = false; ox = e.clientX - x; oy = e.clientY - y; });
    el.addEventListener('pointermove', (e) => {
      if (!el.classList.contains('held')) return;
      const nx = e.clientX - ox, ny = e.clientY - oy;
      if (Math.hypot(nx - x, ny - y) > 3) moved = true;
      x = nx; y = ny; el.style.translate = `${x}px ${y}px`;
    });
    ['pointerup', 'pointercancel'].forEach((n) => el.addEventListener(n, () => el.classList.remove('held')));
    el.addEventListener('click', () => {
      if (moved) return;
      const r = el.getBoundingClientRect(), mx = r.left + r.width / 2, my = r.top + r.height / 2;
      if (what === 'clap') {
        el.classList.remove('clap'); void el.offsetWidth; el.classList.add('clap');
        setTimeout(() => { hiss(1500, 0.09, 0.5); burst(mx, my, 22); const m = $('main'); m.classList.remove('shaking'); void m.offsetWidth; m.classList.add('shaking'); say('[Cạch!] Cảnh quay bắt đầu. Diễn!'); }, calm ? 0 : 220);
      } else if (what === 'corn') popcorn(mx, my);
      else { burst(mx, my, 16); tone([660, 990]); }
    });
  });

  /* ---------- polaroid lật mặt sau ---------- */
  const pol = $('.polaroid');
  pol.dataset.back = 'Sau này: thầy Huy dạy tiếng Anh.';
  pol.tabIndex = 0; pol.setAttribute('role', 'button'); pol.setAttribute('aria-label', 'Lật tấm ảnh');
  const flip = () => { pol.classList.toggle('flip'); hiss(900, 0.18, 0.2); };
  pol.addEventListener('click', flip);
  pol.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });

  /* ---------- giá sách: rút ngẫu nhiên, đánh dấu đã đọc ---------- */
  const tools = make('div', 'shelftools', '<button type="button" class="btn btn--red" id="rand">Chọn giúp mình một cuốn</button><output id="readn">Đã đọc 0 / 6 cuốn</output>');
  $('.stack').before(tools);
  const read = new Set(), spines = $$('.spine');
  let allDone = false;
  spines.forEach((s) => s.addEventListener('click', () => {
    read.add(s.dataset.n); hiss(700, 0.3, 0.22); hiss(2400, 0.25, 0.1, 0.55);
    s.classList.add('read'); $('#readn').textContent = `Đã đọc ${read.size} / 6 cuốn`;
  }));
  $('#bk').addEventListener('close', () => {
    if (read.size < 6 || allDone) return;
    allDone = true; confetti(); tone([523, 659, 784, 1047], 0.12); say('[Vỗ tay] Đọc đủ sáu cuốn. Trao giải Mọt Sách của năm!');
  });
  let rolling = false;
  $('#rand').addEventListener('click', () => {
    if (rolling) return;
    rolling = true;
    const left = spines.filter((s) => !read.has(s.dataset.n)), pool = left.length ? left : spines;
    const pick = pool[(Math.random() * pool.length) | 0];
    let i = 0;
    const total = calm ? 0 : 12 + spines.indexOf(pick);
    const step = () => {
      spines.forEach((s) => { s.style.transform = ''; });
      if (i >= total) { rolling = false; pick.click(); return; }
      spines[i % 6].style.transform = 'translateX(30px)'; tone([330 + (i % 6) * 70]);
      i++; setTimeout(step, 60 + i * 7);
    };
    step();
  });

  /* ---------- bỏng ngô cuối phim ---------- */
  const corn = make('button', 'btn btn--line pop-btn', 'Nổ bỏng ngô');
  corn.type = 'button';
  const holder = make('p'); holder.append(corn); $('.thanks').after(holder);
  corn.addEventListener('click', () => { const r = corn.getBoundingClientRect(); popcorn(r.left + r.width / 2, r.top); });
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { confetti(); o.disconnect(); } }, { threshold: 0.6 }).observe($('.end__title'));

  /* ---------- thẻ nghiêng theo chuột, bấm thanh kỹ năng để chạy lại ---------- */
  if (fine && !calm) $$('.trio article').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transition = 'none'; el.style.transform = `perspective(700px) rotateX(${-y * 9}deg) rotateY(${x * 11}deg) translateY(-5px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transition = ''; el.style.transform = ''; });
  });
  $$('.meters li').forEach((li) => li.addEventListener('click', () => {
    const bar = $('.meter i', li);
    bar.style.transition = 'none'; bar.style.width = '0'; void bar.offsetWidth; bar.style.transition = ''; bar.style.width = '';
    tone([440, 660]);
  }));
  progress();
})();
