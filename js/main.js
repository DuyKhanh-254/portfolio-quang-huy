(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  /* lật trang khi cuộn tới */
  const seen = new IntersectionObserver((list) => list.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => seen.observe(el));

  /* bụi trong luồng máy chiếu */
  const c = $('#dust'), g = c.getContext('2d');
  let W = 0, H = 0, motes = [], visible = true;
  function size() {
    W = c.clientWidth; H = c.clientHeight;
    const d = Math.min(devicePixelRatio || 1, 1.5);
    c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    motes = Array.from({ length: Math.min(80, W / 14) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.8, p: Math.random() * 7 }));
  }
  let last = 0;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (visible) {
      g.clearRect(0, 0, W, H);
      g.fillStyle = '#ffe2a0';
      for (const m of motes) {
        m.y -= (6 + m.r * 6) * dt; m.x += Math.sin(now / 1600 + m.p) * 8 * dt;
        if (m.y < -4) m.y = H + 4;
        g.globalAlpha = 0.15 + 0.4 * Math.abs(Math.sin(now / 900 + m.p));
        g.beginPath(); g.arc(m.x, m.y, m.r, 0, 7); g.fill();
      }
    }
    requestAnimationFrame(frame);
  }
  if (!calm) {
    size(); addEventListener('resize', size);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(c);
    requestAnimationFrame(frame);
  }

  /* số trên bảng đèn chạy lên */
  const counts = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    counts.unobserve(e.target);
    const n = +e.target.dataset.count, t0 = performance.now();
    const step = (now) => {
      const k = Math.min((now - t0) / 1200, 1);
      e.target.textContent = Math.round(n * k);
      if (k < 1) requestAnimationFrame(step);
    };
    if (!calm) requestAnimationFrame(step);
  }));
  $$('[data-count]').forEach((el) => counts.observe(el));

  /* mục đang xem */
  const links = $$('.top nav a');
  const onScroll = () => {
    let active = '';
    links.forEach((a) => { if ($(a.getAttribute('href')).getBoundingClientRect().top < innerHeight * 0.45) active = a.getAttribute('href'); });
    links.forEach((a) => (a.getAttribute('href') === active ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* xem ảnh cỡ lớn */
  const lb = $('#lb');
  let set = [], at = 0;
  function show(i) {
    at = (i + set.length) % set.length;
    $('#lbImg').src = set[at][0]; $('#lbImg').alt = set[at][1]; $('#lbCap').textContent = set[at][1];
  }

  /* rút sách khỏi kệ và mở ra */
  const bk = $('#bk'), book = $('#bkBook'), cover = $('#bkCover');
  let cur = null, busy = false;
  const play = (el, frames, ms) => el.animate(frames, { duration: calm ? 1 : ms, easing: 'cubic-bezier(.45, .05, .2, 1)', fill: 'forwards' }).finished;

  let pick = 0;
  function proof(i) {
    pick = i;
    const [src, cap] = set[i];
    $('#bkImg').src = src; $('#bkImg').alt = cap; $('#bkCap').textContent = cap;
    [...$('#bkThumbs').children].forEach((t, k) => t.setAttribute('aria-pressed', k === i));
  }
  function fill(n) {
    const b = window.BAI[n - 1];
    $('#bkNo').textContent = `Bài ${n}, ${b.kind.toLowerCase()}`;
    $('#bkTitle').textContent = b.title;
    $('#bkDesc').textContent = b.desc;
    $('#bkFacts').innerHTML = [['Mục tiêu', b.goal], ['Công cụ', b.tools], ['Kết quả', b.result]].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    $('#bkSteps').innerHTML = b.steps.map((s) => `<li>${s}</li>`).join('');
    $('#bkDl').href = `assets/pdf/bai-${n}.pdf`; $('#bkDl').setAttribute('download', `PhamQuangHuy_Bai${n}.pdf`);
    set = b.imgs;
    $('#bkThumbs').innerHTML = set.map(([src, cap]) => `<button type="button" aria-label="${cap}"><img src="${src}" alt=""></button>`).join('');
    proof(0);
  }

  async function takeOut(spine) {
    if (busy) return;
    busy = true;
    const n = +spine.dataset.n;
    fill(n);
    $('#bkCoverNo').textContent = n;
    $('#bkCoverName').textContent = $('span', spine).textContent;
    const pull = spine.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(56px)' }], { duration: calm ? 1 : 260, easing: 'ease-out', fill: 'forwards' });
    await pull.finished;
    bk.showModal();
    const wide = innerWidth > 700;
    const h = Math.min(innerHeight * (wide ? 0.82 : 0.76), 640);
    const w = Math.min(h * 0.76, innerWidth * (wide ? 0.46 : 0.9));
    // màn hẹp chỉ thấy một trang nên minh chứng nằm chung trang chữ
    if (wide) $('.bk__inside').append($('#bkProof'));
    else $('.bk__page').insertBefore($('#bkProof'), $('.bk__actions'));
    const r = spine.getBoundingClientRect(), s = r.width / h, t = r.height / s;
    bk.style.cssText = `--w:${w}px;--h:${h}px;--t:${t}px;--k:${1 / s};--c:${getComputedStyle(spine).backgroundColor}`;
    $('#bkSpine').innerHTML = `<i></i><span>${$('span', spine).textContent}</span><b>${n}</b>`;
    const dx = r.left + r.width / 2 - innerWidth / 2, dy = r.top + r.height / 2 - innerHeight / 2 - r.height / 2;
    const from = `translate3d(${dx}px, ${dy}px, 0px) scale3d(${s}, ${s}, ${s}) rotateZ(-90deg) translateZ(${-w / 2}px) rotateY(90deg)`;
    const mid = 'translate3d(0px, 0px, 0px) scale3d(1, 1, 1) rotateZ(0deg) translateZ(0px) rotateY(0deg)';
    const open = `translate3d(${wide ? w / 2 : 0}px, 0px, 0px) scale3d(1, 1, 1) rotateZ(0deg) translateZ(0px) rotateY(0deg)`;
    cur = { spine, pull, from, mid, open, n };
    spine.style.visibility = 'hidden';
    bk.classList.remove('out');
    $('.bk__page').scrollTop = 0;
    await play(book, [{ transform: from }, { transform: mid }], 800);
    await Promise.all([
      play(cover, [{ transform: 'translateZ(2px) rotateY(0deg)' }, { transform: 'translateZ(2px) rotateY(-180deg)' }], 850),
      play(book, [{ transform: mid }, { transform: open }], 850),
    ]);
    bk.classList.add('ready');
    $('#bkRead').focus({ preventScroll: true });
    busy = false;
  }

  function cleanup() {
    const { spine, pull } = cur;
    bk.close();
    [book, cover].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    pull.cancel();
    spine.style.visibility = '';
    bk.classList.remove('ready', 'out');
    cur = null; busy = false;
  }

  async function putBack() {
    if (busy || !cur) return;
    busy = true;
    const { spine, pull, from, mid, open } = cur;
    bk.classList.remove('ready'); bk.classList.add('out');
    await Promise.all([
      play(cover, [{ transform: 'translateZ(2px) rotateY(-180deg)' }, { transform: 'translateZ(2px) rotateY(0deg)' }], 600),
      play(book, [{ transform: open }, { transform: mid }], 600),
    ]);
    await play(book, [{ transform: mid }, { transform: from }], 650);
    cleanup();
    spine.animate([{ transform: 'translateX(56px)' }, { transform: 'translateX(0)' }], { duration: calm ? 1 : 260, easing: 'ease-in' });
    spine.focus({ preventScroll: true });
  }

  $$('.spine').forEach((s) => s.addEventListener('click', (e) => { e.preventDefault(); takeOut(s); }));
  $('#bkClose').addEventListener('click', putBack);
  bk.addEventListener('cancel', (e) => { e.preventDefault(); putBack(); });
  bk.addEventListener('click', (e) => { if (e.target === bk || e.target.classList.contains('bk__stage')) putBack(); });
  $('#bkThumbs').addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (t) proof([...t.parentNode.children].indexOf(t));
  });
  $('#bkShot').addEventListener('click', () => { show(pick); lb.showModal(); });
  $('#bkRead').addEventListener('click', () => openReport(cur.n, `Bài ${cur.n}: ${window.BAI[cur.n - 1].title}`, `assets/pdf/bai-${cur.n}.pdf`));

  /* đường dẫn #bai-3 mở thẳng cuốn số 3 */
  const fromHash = () => {
    const m = location.hash.match(/^#bai-([1-6])$/);
    if (!m) return;
    $('#bai-tap').scrollIntoView();
    takeOut($(`.spine--${m[1]}`));
  };
  addEventListener('hashchange', fromHash);

  $('#lbClose').addEventListener('click', () => lb.close());
  $('#lbPrev').addEventListener('click', () => show(at - 1));
  $('#lbNext').addEventListener('click', () => show(at + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });

  /* khung đọc báo cáo trong web */
  const pv = $('#pv'), pages = $('#pvPages'), side = $('#pvSide');
  let zoom = 1, page = 0;
  function mark() {
    const imgs = pages.children, line = pages.scrollTop + pages.clientHeight * 0.4;
    let i = 0;
    while (i < imgs.length - 1 && imgs[i + 1].offsetTop <= line) i++;
    if (pages.scrollTop + pages.clientHeight >= pages.scrollHeight - 4) i = imgs.length - 1;
    const max = pages.scrollHeight - pages.clientHeight;
    $('#pvLine').style.width = (max > 0 ? (pages.scrollTop / max) * 100 : 100) + '%';
    if (i === page) return;
    page = i;
    $('#pvCount').textContent = `Trang ${i + 1} / ${imgs.length}`;
    [...side.children].forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    const t = side.children[i];
    if (t) side.scrollTop = t.offsetTop - side.offsetTop - side.clientHeight / 2 + t.clientHeight / 2;
  }
  function setZoom(z) {
    const pos = pages.scrollTop / Math.max(pages.scrollHeight, 1);
    zoom = Math.min(2.2, Math.max(0.6, z));
    pages.style.setProperty('--z', zoom);
    pages.scrollTop = pos * pages.scrollHeight;
    $('#pvZoom').textContent = Math.round(zoom * 100) + '%';
  }
  function openReport(n, title, file) {
    const list = window.PAGES[n];
    const tag = (w, h, k, alt) => `<img src="assets/pages/b${n}/${k + 1}.webp" width="${w}" height="${h}" loading="lazy" alt="${alt}">`;
    $('#pvTitle').textContent = title;
    $('#pvDl').href = file; $('#pvDl').setAttribute('download', `PhamQuangHuy_Bai${n}.pdf`);
    pages.innerHTML = list.map(([w, h], k) => tag(w, h, k, `Trang ${k + 1}`)).join('');
    side.innerHTML = list.map(([w, h], k) => `<button type="button" aria-label="Đến trang ${k + 1}">${tag(w, h, k, '')}<span>${k + 1}</span></button>`).join('');
    pv.showModal();
    page = -1; setZoom(1); pages.scrollTop = 0; mark(); pages.focus();
  }
  side.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) pages.scrollTop = pages.children[[...side.children].indexOf(b)].offsetTop - 12;
  });
  pages.addEventListener('scroll', mark, { passive: true });
  $('#pvIn').addEventListener('click', () => setZoom(zoom + 0.2));
  $('#pvOut').addEventListener('click', () => setZoom(zoom - 0.2));
  $('#pvClose').addEventListener('click', () => pv.close());
  pv.addEventListener('click', (e) => { if (e.target === pv) pv.close(); });
  fromHash();
})();
