/* =========================================================
   NOVA® — motion engine (vanilla, no deps)
   ========================================================= */
(function () {
  'use strict';

  const doc = document;
  const body = doc.body;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const $ = (s, r = doc) => r.querySelector(s);
  const $$ = (s, r = doc) => Array.from(r.querySelectorAll(s));
  const isTouch = matchMedia('(hover:none)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vh = () => window.innerHeight;

  /* ---------------------------------------------------------
     1. 载入器
  --------------------------------------------------------- */
  const loader = $('#loader');
  const loaderBar = $('#loaderBar');
  const loaderPct = $('#loaderPct');
  let loadP = 0, loaderDone = false, loadTimer;

  function paintLoader() {
    loaderBar.style.width = loadP + '%';
    loaderPct.textContent = Math.round(loadP);
  }
  loadTimer = setInterval(() => {
    loadP = Math.min(93, loadP + Math.random() * 9 + 2);
    paintLoader();
  }, 110);

  function finishLoader() {
    if (loaderDone) return;
    loaderDone = true;
    clearInterval(loadTimer);
    loadP = 100;
    paintLoader();
    setTimeout(() => {
      loader.classList.add('is-done');
      body.classList.remove('is-locked');
      doc.documentElement.classList.add('is-ready');
      const heroTitle = $('.hero .display');
      if (heroTitle) heroTitle.classList.add('is-in');
      // 入场后再补一轮 reveal 检测
      setTimeout(() => window.dispatchEvent(new Event('scroll')), 60);
    }, 460);
  }
  window.addEventListener('load', () => setTimeout(finishLoader, 420));
  setTimeout(finishLoader, 4600);

  /* ---------------------------------------------------------
     2. 文本拆字
  --------------------------------------------------------- */
  function splitChars(el) {
    if (!el || el.dataset.splitDone === '1') return;
    const idx = { i: 0 };

    function rebuild(node) {
      const frag = doc.createDocumentFragment();
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              const sp = doc.createElement('span');
              sp.className = 'char char--space';
              sp.textContent = '\u00A0';
              frag.appendChild(sp);
              return;
            }
            Array.from(part).forEach((ch) => {
              const s = doc.createElement('span');
              s.className = 'char';
              s.textContent = ch;
              s.style.setProperty('--i', idx.i++);
              frag.appendChild(s);
            });
          });
        } else if (n.nodeType === 1) {
          const clone = n.cloneNode(false);
          clone.appendChild(rebuild(n));
          frag.appendChild(clone);
        }
      });
      return frag;
    }

    const out = rebuild(el);
    el.textContent = '';
    el.appendChild(out);
    el.classList.add('is-split');
    el.dataset.splitDone = '1';
  }

  /* ---------------------------------------------------------
     3. 进场观察器
  --------------------------------------------------------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add('is-in');
        revealIO.unobserve(en.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });

  $$('.reveal').forEach((el) => {
    el.classList.add('is-init');
    revealIO.observe(el);
  });

  // 区块标题也参与进场
  $$('.section-head').forEach((el) => {
    el.classList.add('reveal', 'is-init');
    revealIO.observe(el);
  });

  $$('[data-split]').forEach((el) => {
    splitChars(el);
    if (el.closest('.hero')) return; // hero 由 loader 结束后触发
    revealIO.observe(el);
  });

  /* ---------------------------------------------------------
     4. 数字滚动
  --------------------------------------------------------- */
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      countIO.unobserve(el);
      const target = parseFloat(el.dataset.count || '0');
      const dec = parseInt(el.dataset.decimals || '0', 10);
      const dur = 1800;
      const t0 = performance.now();
      function step(t) {
        const p = clamp((t - t0) / dur, 0, 1);
        const e = 1 - Math.pow(1 - p, 4);
        el.textContent = (target * e).toFixed(dec);
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = target.toFixed(dec);
      }
      requestAnimationFrame(step);
    });
  }, { threshold: 0.5 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* ---------------------------------------------------------
     5. 光标
  --------------------------------------------------------- */
  const cursor = $('#cursor');
  const cursorLabel = $('#cursorLabel');
  const cursorDot = $('#cursorDot');
  let mx = window.innerWidth / 2, my = window.innerHeight / 2;
  let cx = mx, cy = my;
  let dx = mx, dy = my;

  if (!isTouch) {
    window.addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
    }, { passive: true });

    doc.addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-cursor]');
      if (!t) return;
      const label = t.getAttribute('data-cursor');
      if (label) {
        cursorLabel.textContent = label;
        cursor.classList.add('is-hover');
      }
    });
    doc.addEventListener('mouseout', (e) => {
      const t = e.target.closest('[data-cursor]');
      if (!t) return;
      if (t.contains(e.relatedTarget)) return;
      cursor.classList.remove('is-hover');
    });
    doc.addEventListener('mouseleave', () => {
      cursor.style.opacity = '0'; cursorDot.style.opacity = '0';
    });
    doc.addEventListener('mouseenter', () => {
      cursor.style.opacity = '1'; cursorDot.style.opacity = '1';
    });
  }

  /* ---------------------------------------------------------
     6. 磁吸元素
  --------------------------------------------------------- */
  if (!isTouch) {
    $$('[data-magnetic]').forEach((el) => {
      const strength = 0.3;
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const ox = e.clientX - (r.left + r.width / 2);
        const oy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${ox * strength}px, ${oy * strength}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------------------------------------------------------
     7. 3D 倾斜卡片
  --------------------------------------------------------- */
  if (!isTouch) {
    $$('[data-tilt]').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        el.style.transform =
          `perspective(1000px) rotateY(${(px - 0.5) * 7}deg) rotateX(${(0.5 - py) * 7}deg) translateY(-4px)`;
        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------------------------------------------------------
     8. 导航 / 滚动进度
  --------------------------------------------------------- */
  const nav = $('#nav');
  const scrollBar = $('#scrollBar');
  const totop = $('#totop');
  let lastY = window.scrollY;

  function onScrollUI() {
    const y = window.scrollY;
    const max = doc.documentElement.scrollHeight - window.innerHeight;
    scrollBar.style.width = clamp(y / (max || 1), 0, 1) * 100 + '%';
    nav.classList.toggle('is-scrolled', y > 40);
    if (y > 500 && y > lastY + 6) nav.classList.add('is-hidden');
    else if (y < lastY - 6 || y < 200) nav.classList.remove('is-hidden');
    totop.classList.toggle('is-on', y > vh() * 0.9);
    lastY = y;
  }
  window.addEventListener('scroll', onScrollUI, { passive: true });
  onScrollUI();

  if (totop) {
    totop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  /* ---------------------------------------------------------
     9. Hero 视差
  --------------------------------------------------------- */
  const heroStack = $('#heroStack');
  const spot = $('#spot');
  const depthEls = $$('[data-depth]');
  let trx = 0, tryy = 0, crx = 0, cry = 0;
  let mxN = 0, myN = 0;

  if (!isTouch) {
    window.addEventListener('mousemove', (e) => {
      mxN = e.clientX / window.innerWidth - 0.5;
      myN = e.clientY / window.innerHeight - 0.5;
      trx = -myN * 7;
      tryy = mxN * 9;
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     10. 方法区堆叠
  --------------------------------------------------------- */
  const stackCards = $$('#stack .stack__card');

  /* ---------------------------------------------------------
     11. 能力浮图
  --------------------------------------------------------- */
  const svcFloat = $('#svcFloat');
  const svcImg = svcFloat ? $('img', svcFloat) : null;
  const svcRows = $$('#svc .svc__row');
  let sfx = 0, sfy = 0, sfTx = 0, sfTy = 0;
  let sfActive = false;

  svcRows.forEach((row) => {
    row.addEventListener('mouseenter', () => {
      if (isTouch) return;
      if (svcImg) svcImg.src = row.dataset.img;
      svcFloat.classList.add('is-on');
      sfActive = true;
      if (!sfx) { sfx = sfTx = 0; }
    });
    row.addEventListener('mousemove', (e) => {
      sfTx = e.clientX; sfTy = e.clientY;
      if (!sfActive) { sfx = sfTx; sfy = sfTy; }
    });
    row.addEventListener('mouseleave', () => {
      svcFloat.classList.remove('is-on');
      sfActive = false;
    });
  });

  /* ---------------------------------------------------------
     12. 移动端菜单
  --------------------------------------------------------- */
  const burger = $('#navBurger');
  const menu = $('#menu');
  if (burger && menu) {
    const menuLinks = $$('.menu__links a', menu);
    menuLinks.forEach((a, i) => a.style.setProperty('--mi', (i * 0.06).toFixed(2) + 's'));
    const setMenu = (open) => {
      menu.classList.toggle('is-open', open);
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      body.classList.toggle('is-locked', open);
    };
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    menuLinks.forEach((a) => a.addEventListener('click', () => setMenu(false)));
    doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------------------------------------------------------
     13. FAQ
  --------------------------------------------------------- */
  const faqList = $('#faqList');
  if (faqList) {
    $$('.faq__item', faqList).forEach((item) => {
      const q = $('.faq__q', item);
      const a = $('.faq__a', item);
      q.addEventListener('click', () => {
        const wasOpen = item.classList.contains('is-open');
        $$('.faq__item', faqList).forEach((it) => {
          it.classList.remove('is-open');
          $('.faq__a', it).style.maxHeight = '';
        });
        if (!wasOpen) {
          item.classList.add('is-open');
          a.style.maxHeight = a.scrollHeight + 'px';
        }
      });
    });
    window.addEventListener('resize', () => {
      const open = $('.faq__item.is-open', faqList);
      if (open) $('.faq__a', open).style.maxHeight = $('.faq__a', open).scrollHeight + 'px';
    });
  }

  /* ---------------------------------------------------------
     13. 表单 / 时钟
  --------------------------------------------------------- */
  const form = $('#subscribeForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const btn = $('button', form);
      const input = $('input', form);
      const span = $('span', btn);
      if (!input.value) return;
      span.textContent = '已收到 · 48h 内回信';
      btn.style.background = '#8b5cf6';
      btn.style.color = '#fff';
      input.value = '';
      input.placeholder = '谢谢，我们会尽快联系你。';
      setTimeout(() => {
        span.textContent = '发送简报';
        btn.style.background = '';
        btn.style.color = '';
        input.placeholder = 'your@studio.com';
      }, 3200);
    });
  }

  const clock = $('#clock');
  if (clock) {
    const tickClock = () => {
      const d = new Date();
      clock.textContent = d.toLocaleTimeString('zh-CN', { hour12: false, timeZone: 'Asia/Shanghai' }) + ' CST';
    };
    tickClock();
    setInterval(tickClock, 1000);
  }

  /* ---------------------------------------------------------
     14. Canvas 尘埃
  --------------------------------------------------------- */
  const canvas = $('#dust');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  let dust = [];

  function sizeCanvas() {
    if (!canvas) return;
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = window.innerWidth < 700 ? 34 : 82;
    dust = Array.from({ length: n }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.5 + 0.35,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -(Math.random() * 0.22 + 0.04),
      a: Math.random() * 0.4 + 0.12,
      hue: Math.random() > 0.72 ? '200,255,77' : '255,255,255'
    }));
  }
  sizeCanvas();
  window.addEventListener('resize', sizeCanvas);

  function drawDust() {
    if (!ctx || reduce) return;
    ctx.clearRect(0, 0, W, H);
    for (const p of dust) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -12) { p.y = H + 8; p.x = Math.random() * W; }
      if (p.x < -12) p.x = W + 8;
      if (p.x > W + 12) p.x = -8;
      ctx.beginPath();
      ctx.fillStyle = `rgba(${p.hue},${p.a})`;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---------------------------------------------------------
     15. 主循环
  --------------------------------------------------------- */
  let finaleMassive = $('.finale__massive');

  function frame() {
    // 光标
    if (!isTouch) {
      cx = lerp(cx, mx, 0.16);
      cy = lerp(cy, my, 0.16);
      dx = lerp(dx, mx, 0.42);
      dy = lerp(dy, my, 0.42);
      cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      cursorDot.style.transform = `translate3d(${dx}px,${dy}px,0)`;
      if (spot) spot.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    }

    // hero 3D
    crx = lerp(crx, trx, 0.06);
    cry = lerp(cry, tryy, 0.06);
    if (heroStack && !isTouch && !reduce) {
      heroStack.style.transform =
        `perspective(1200px) rotateX(${crx.toFixed(2)}deg) rotateY(${cry.toFixed(2)}deg) translate3d(${(cry * 1.2).toFixed(2)}px, ${(-crx * 1.2).toFixed(2)}px, 0)`;
    }
    if (!reduce) {
      depthEls.forEach((el) => {
        const d = parseFloat(el.dataset.depth || '0');
        el.style.marginLeft = (tryy * d * 0.9).toFixed(2) + 'px';
        el.style.marginTop = (crx * d * 0.9).toFixed(2) + 'px';
      });
    }

    // 方法区堆叠
    if (stackCards.length) {
      stackCards.forEach((card, i) => {
        const r = card.getBoundingClientRect();
        const next = stackCards[i + 1];
        let cover = 0;
        if (next) {
          const nr = next.getBoundingClientRect();
          cover = clamp((r.bottom - nr.top) / r.height, 0, 1);
        }
        const sc = 1 - cover * 0.07;
        const ty = -cover * 26;
        const rot = (i % 2 === 0 ? -1 : 1) * cover * 1.2;
        card.style.transform =
          `perspective(1000px) translateY(${ty.toFixed(2)}px) scale(${sc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;
        card.style.opacity = String(1 - cover * 0.35);
        card.style.filter = `brightness(${(1 - cover * 0.18).toFixed(3)})`;
      });
    }

    // 能力浮图
    if (svcFloat && !isTouch) {
      sfx = lerp(sfx, sfTx, 0.14);
      sfy = lerp(sfy, sfTy, 0.14);
      svcFloat.style.left = sfx + 'px';
      svcFloat.style.top = sfy + 'px';
    }

    drawDust();

    // finale 巨字视差
    if (finaleMassive && !reduce) {
      const r = finaleMassive.getBoundingClientRect();
      const prog = clamp((vh() - r.top) / (vh() + r.height), 0, 1);
      finaleMassive.style.transform = `translateY(${(0.5 - prog) * 60}px) scale(${1 + prog * 0.04})`;
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------------------------------------------------------
     16. 视口尺寸变化时重置磁吸
  --------------------------------------------------------- */
  window.addEventListener('resize', () => {
    if (heroStack) heroStack.style.transform = '';
  }, { passive: true });

  /* ---------------------------------------------------------
     17. 平滑锚点滚动（考虑导航高度）
  --------------------------------------------------------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const target = doc.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
  /* 截图 / 调试定位：?shot=1800&fast=1 */
  const qs = new URLSearchParams(location.search);
  const shotParam = qs.get('shot');
  if (shotParam !== null) {
    setTimeout(() => {
      if (qs.has('fast')) {
        loader.classList.add('is-done');
        body.classList.remove('is-locked');
        doc.documentElement.classList.add('is-ready');
        const t = $('.hero .display');
        if (t) t.classList.add('is-in');
      }
      doc.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo(0, parseInt(shotParam, 10) || 0);
      doc.title = 'SHOT ' + window.scrollY + ' | PAGE ' + doc.body.scrollHeight + ' | VH ' + window.innerHeight;
      window.dispatchEvent(new Event('scroll'));
    }, 260);
  }
})();