/* CopyDock site: demo player, capture viewer, copy buttons, docs table-of-contents. No dependencies. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- copy buttons ---------- */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch { ok = false; }
    const old = b.textContent; b.textContent = ok ? 'Copied' : 'Select & copy'; b.classList.toggle('ok', ok);
    setTimeout(() => { b.textContent = old; b.classList.remove('ok'); }, 1400);
  }));
  // Docs code blocks get a copy button automatically (commands only, without comments or "$ ").
  $$('.doc pre[data-copyable]').forEach((pre) => {
    const b = document.createElement('button');
    b.className = 'copy-btn'; b.type = 'button'; b.textContent = 'Copy';
    b.setAttribute('aria-label', 'Copy commands');
    b.addEventListener('click', async () => {
      const text = pre.innerText.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#'))
        .map((l) => l.replace(/^\$\s?/, '')).join('\n');
      try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; b.classList.add('ok'); } catch { b.textContent = 'Failed'; }
      setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('ok'); }, 1400);
    });
    const wrap = document.createElement('div'); wrap.className = 'pre-wrap';
    pre.before(wrap); wrap.append(b, pre);
  });

  /* ---------- CLI walkthrough ---------- */
  const term = $('#term');
  if (term) {
    const chaps = [
      [{ t: 'cmd', v: 'copydock inspect ./examples/sample-app' }, { t: 'banner', sub: 'inspecting sample-app' },
       { t: 'row', l: 'Services', m: 'backend · caddy · db · frontend' },
       { t: 'row', l: 'Publishes port 80', m: 'caddy' },
       { t: 'row', l: 'Asks on the server for', m: 'POSTGRES_PASSWORD' },
       { t: 'done', v: 'ready to package' }],
      [{ t: 'cmd', v: 'copydock package ./examples/sample-app --app-version 1.0 -o dist' },
       { t: 'row', l: 'Reading the compose project', m: '4 services · 0.4s' },
       { t: 'row', l: 'Building sample-backend:1.0', m: '18.1 MB · 4.2s' },
       { t: 'row', l: 'Pulling caddy:2.8', m: '18.6 MB · 15.2s' },
       { t: 'row', l: 'Pulling postgres:16-alpine', m: '119.0 MB · 48.6s' },
       { t: 'row', l: 'Building sample-frontend:1.0', m: '21.0 MB · 31.6s' },
       { t: 'row', l: 'Sealing the bundle', m: '171.7 MB · 9.0s' },
       { t: 'done', v: 'bundle ready', b: 'sample-1.0-linux-amd64.tar.gz' }],
      [{ t: 'cmd', v: './install.sh --check' },
       { t: 'row', l: 'Bundle files verified', m: '9 files intact' },
       { t: 'row', l: 'Docker & Compose', m: 'Engine 27.5 · v2.29' },
       { t: 'row', l: 'CPU type matches', m: 'linux/amd64' },
       { t: 'row', l: 'Disk space', m: '2.1 GB free' },
       { t: 'row', l: 'Port 80 free', m: '' },
       { t: 'done', v: 'server is ready.', b: 'Nothing was changed.' }],
      [{ t: 'cmd', v: './install.sh' },
       { t: 'row', l: 'Settings saved', m: '.env · mode 600' },
       { t: 'row', l: 'Images loaded', m: '4 images · IDs verified' },
       { t: 'row', l: 'Application started', m: 'health checks passed' },
       { t: 'row', l: 'Port 80 answers', m: 'HTTP 200' },
       { t: 'done', v: 'installed.', b: 'Open http://192.168.1.50' }]
    ];
    const render = (r) => {
      if (r.t === 'cmd') return `<div class="ln cmd"><span class="p">$</span>${esc(r.v)}</div>`;
      if (r.t === 'banner') return `<div class="ln banner"><pre>▛▀▜▛▀▜\n▙▄▟▙▄▟</pre><div><b>copydock</b> <span>v0.1.1</span><br><span>${esc(r.sub)}</span></div></div>`;
      if (r.t === 'row') return `<div class="ln row"><span class="k">✓</span><span>${esc(r.l)}</span><span class="m">${esc(r.m)}</span></div>`;
      return `<div class="ln done">✓ ${esc(r.v)}${r.b ? ' <b>' + esc(r.b) + '</b>' : ''}<span class="cur"></span></div>`;
    };
    const steps = $$('.step'), counter = $('#counter'), playBtn = $('#play');
    const STEP = 110, HOLD = 2600;
    let cur = 0, playing = !reduce, visible = false, timers = [], anim = null;
    const clearAll = () => { timers.forEach(clearTimeout); timers = []; anim?.cancel(); };
    const show = (i, scrollChip) => {
      clearAll(); cur = i;
      steps.forEach((b, k) => {
        b.classList.toggle('active', k === i); b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1;
        b.querySelector('.prog').style.transform = k < i ? 'scaleX(1)' : 'scaleX(0)';
      });
      if (scrollChip && matchMedia('(max-width: 960px)').matches) {
        const rail = steps[i].parentElement, s = steps[i];
        rail.scrollTo({ left: s.offsetLeft - (rail.clientWidth - s.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
      }
      counter.textContent = `0${i + 1} / 0${chaps.length}`;
      term.innerHTML = chaps[i].map(render).join('');
      const els = $$('.ln', term);
      if (reduce) { els.forEach((el) => el.classList.add('show')); return; }
      els.forEach((el, k) => timers.push(setTimeout(() => el.classList.add('show'), k * STEP)));
      const total = els.length * STEP + HOLD;
      if (playing && visible) {
        anim = steps[i].querySelector('.prog').animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: total, fill: 'forwards', easing: 'linear' });
        timers.push(setTimeout(() => show((i + 1) % chaps.length, true), total));
      }
    };
    steps.forEach((b) => {
      b.addEventListener('click', () => show(+b.dataset.i, true));
      b.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return; e.preventDefault();
        const n = (cur + d + steps.length) % steps.length; show(n, true); steps[n].focus();
      });
    });
    playBtn.addEventListener('click', () => {
      playing = !playing; playBtn.textContent = playing ? 'Pause' : 'Play';
      playBtn.setAttribute('aria-pressed', String(!playing));
      show(playing ? (cur + 1) % chaps.length : cur);
    });
    $('#replay').addEventListener('click', () => show(cur));
    new IntersectionObserver(([e]) => {
      const was = visible; visible = e.isIntersecting && !document.hidden;
      if (visible && !was) show(cur); if (!visible) clearAll();
    }, { threshold: .25 }).observe($('#demo'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { visible = false; clearAll(); } });
    if (reduce) playBtn.textContent = 'Play';
    show(0);
  }

  /* ---------- captures + viewer ---------- */
  const caps = $$('.cap');
  if (caps.length) {
    const capImg = $('#cap-img'), lb = $('#lb'), lbImg = $('#lb-img'), lbBody = $('#lb-body'), lbZoom = $('#lb-zoom'), dots = $$('#dots i');
    const phone = () => matchMedia('(max-width: 640px)').matches;
    let active = caps[0], opener = null;
    const openLB = (c, from) => {
      opener = from || c;
      lbImg.src = c.dataset.src; lbImg.alt = c.dataset.alt;
      $('#lb-title').textContent = '$ ' + c.dataset.title;
      lbBody.classList.remove('zoom'); lbZoom.textContent = 'Actual size';
      lb.showModal(); lbBody.scrollTop = 0; lbBody.scrollLeft = 0;
    };
    caps.forEach((c) => c.addEventListener('click', () => {
      if (phone()) return openLB(c);
      if (c === active) return;
      caps.forEach((x) => { x.classList.toggle('active', x === c); x.setAttribute('aria-pressed', String(x === c)); });
      active = c;
      capImg.classList.add('swap');
      setTimeout(() => { capImg.src = c.dataset.src; capImg.alt = c.dataset.alt; capImg.classList.remove('swap'); }, reduce ? 0 : 180);
    }));
    $('#expand').addEventListener('click', (e) => openLB(active, e.currentTarget));
    $('#lb-close').addEventListener('click', () => lb.close());
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
    lb.addEventListener('close', () => opener?.focus());
    lbZoom.addEventListener('click', () => { const z = lbBody.classList.toggle('zoom'); lbZoom.textContent = z ? 'Fit to screen' : 'Actual size'; });
    const list = $('#cap-list');
    let capTick = 0;
    list.addEventListener('scroll', () => { if (capTick) return; capTick = requestAnimationFrame(() => { capTick = 0;
      const mid = list.scrollLeft + list.clientWidth / 2;
      let best = 0, d = Infinity;
      caps.forEach((c, k) => { const dd = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (dd < d) { d = dd; best = k; } });
      dots.forEach((x, k) => x.classList.toggle('on', k === best));
    }); }, { passive: true });
  }

  /* ---------- docs: highlight the section in view ---------- */
  const toc = $$('.toc a');
  if (toc.length) {
    const map = new Map(toc.map((a) => [a.hash.slice(1), a]));
    const secs = [...map.keys()].map((id) => document.getElementById(id)).filter(Boolean);
    let last = null;
    const mark = (id) => {
      if (!id || id === last) return; last = id;
      toc.forEach((a) => a.classList.toggle('on', a === map.get(id)));
      const a = map.get(id), bar = a?.parentElement;
      if (a && bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: a.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
    };
    // A heading becomes current when it enters the top 30% of the screen. Scrolling back up past it
    // hands the highlight to the section before. A sentinel at the end marks the last section.
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const k = secs.indexOf(e.target);
        if (e.isIntersecting) mark(e.target.id);
        else if (e.boundingClientRect.top > (e.rootBounds?.bottom ?? 0) && last === e.target.id) mark(secs[Math.max(0, k - 1)].id);
      }
    }, { rootMargin: '0px 0px -70% 0px' });
    secs.forEach((s) => io.observe(s));
    const endMark = document.getElementById('doc-end');
    if (endMark) new IntersectionObserver(([e]) => { if (e.isIntersecting) mark(secs[secs.length - 1].id); }).observe(endMark);
    mark(secs[0].id);
  }
})();