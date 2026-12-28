finishLayout();
(() => {
  const FIRST = 5; // antal case på startsidan innan "Show all work"
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) k in n ? n[k] = v : n.setAttribute(k, v);
    n.append(...kids.filter(Boolean));
    return n;
  }
  function icon(d) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p);
    return s;
  }

  // Tonar in element och spelar förhandsfilmer när de syns
  const revealer = new IntersectionObserver(list => {
    let i = 0;
    for (const e of list) if (e.isIntersecting) {
      revealer.unobserve(e.target);
      e.target.style.transitionDelay = `${i++ * 80}ms`;
      e.target.classList.add('in');
      setTimeout(() => { e.target.style.transitionDelay = ''; }, 1200);
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  const player = new IntersectionObserver(list => {
    for (const e of list) e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause();
  }, { threshold: .25 });
  for (const img of $$('img[data-preview]')) {
    if (still.matches) break;
    const v = el('video', { src: img.dataset.preview, muted: true, loop: true, playsInline: true, preload: 'none', 'aria-hidden': 'true' });
    v.addEventListener('playing', () => v.classList.add('on'), { once: true });
    img.after(v); player.observe(v);
  }

  // Skärmen glider till rätt avsnitt när man klickar på Work, Contact, Selected work eller Back to top
  let gliding = 0;
  const halt = () => { cancelAnimationFrame(gliding); gliding = 0; };
  for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(ev, halt, { passive: true });
  function glide(target) { // utan target: högst upp
    halt();
    const root = document.documentElement, from = scrollY, header = $('.top').offsetHeight - 1;
    const goal = () => target ? Math.min(root.scrollHeight - innerHeight, target.getBoundingClientRect().top + scrollY - header) : 0;
    const time = Math.min(1400, 600 + Math.abs(goal() - from) * .25), start = performance.now();
    const frame = now => {
      const t = Math.min(1, Math.max(0, (now - start) / time)), eased = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      scrollTo({ top: from + (goal() - from) * eased, behavior: 'instant' });
      gliding = t < 1 ? requestAnimationFrame(frame) : 0;
    };
    gliding = requestAnimationFrame(frame);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const id = a.getAttribute('href').slice(1), target = id && id !== 'home' ? document.getElementById(id) : null;
    if (id && id !== 'home' && !target) return;
    e.preventDefault();
    if (target) {
      if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
      target.tabIndex = -1; target.focus({ preventScroll: true }); // tangentbordet följer med
    }
    glide(target);
  });

  if ($('#grid')) startHome();
  if ($('.gallery')) startCase();
  for (const n of $$('.reveal, .card, .tile')) revealer.observe(n);

  /* ---------- Startsidan ---------- */
  function startHome() {
    const grid = $('#grid'), more = $('#more'), filters = $('.filters');
    const cards = [...grid.children].map((node, i) => {
      node.style.viewTransitionName = `card-${i}`;
      node.querySelector('h3').append(icon('M5 19 19 5M8 5h11v11'));
      node.addEventListener('click', () => { // bilden glider över till case-sidan
        for (const c of cards) c.node.querySelector('.thumb').style.viewTransitionName = c.node === node ? 'cover' : '';
      });
      return { node, categories: node.querySelector('p').textContent.split(',').map(s => s.trim()) };
    });
    const names = [...new Set(['Product Visualization', '3D animation', 'Motion Graphics', 'CAD to 3D', 'Rigging & Technical 3D', ...cards.flatMap(c => c.categories)])];

    // Valen sparas så att de finns kvar när man kommer tillbaka från ett case
    let filter = '', expanded = false;
    try { ({ filter, expanded } = JSON.parse(sessionStorage.work)); } catch { /* första besöket */ }

    // Rader om två eller tre kort så att rutnätet alltid går jämnt ut
    function rowsFor(n) {
      const rows = [];
      for (let two = true; n > 0; two = !two) {
        const take = n === 2 || n === 4 ? 2 : n === 3 ? 3 : n === 1 ? 1 : two ? 2 : 3;
        rows.push(take); n -= take;
      }
      return rows;
    }
    function layout() {
      const match = cards.filter(c => !filter || c.categories.includes(filter));
      const show = filter || expanded ? match : match.slice(0, FIRST);
      const wide = rowsFor(show.length).flatMap(n => Array(n).fill(n < 3));
      for (const c of cards) c.node.hidden = !show.includes(c);
      show.forEach(({ node }, i) => {
        node.classList.toggle('wide', wide[i]);
        node.classList.toggle('full', i === 0 && show.length % 2 === 1);
      });
      more.hidden = !!filter || cards.length <= FIRST;
      more.setAttribute('aria-expanded', expanded);
      more.firstElementChild.textContent = expanded ? 'Show less' : `Show all work`;
      for (const b of filters.children) b.setAttribute('aria-pressed', b.value === filter);
      return show;
    }
    function save() {
      try { sessionStorage.work = JSON.stringify({ filter, expanded }); } catch { /* blockerad lagring */ }
    }
    function relayout() {
      stop(); save();
      const update = () => {
        const show = layout();
        for (const c of show) { c.node.classList.add('in'); revealer.unobserve(c.node); }
        $('#status').textContent = `Showing ${show.length} projects`;
      };
      document.startViewTransition && !still.matches ? document.startViewTransition(update) : update();
    }
    filters.append(...['', ...names].map(c => el('button', {
      type: 'button', value: c, textContent: c || 'All',
      onclick: () => { filter = filter === c ? '' : c; relayout(); }
    })));
    // "Show all work": korten tonas fram medan rutnätet växer, så att knappen glider ner
    let running = [];
    const stop = () => { running.forEach(a => a.cancel()); running = []; };
    function grow(from, to, duration) {
      const a = grid.animate([{ height: `${from}px`, overflow: 'clip' }, { height: `${to}px`, overflow: 'clip' }],
        { duration, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      running.push(a);
      return a.finished;
    }
    more.onclick = () => {
      stop();
      const from = grid.offsetHeight, before = cards.filter(c => !c.node.hidden);
      expanded = !expanded; save();
      const show = layout(), to = grid.offsetHeight;
      $('#status').textContent = `Showing ${show.length} projects`;
      if (expanded) {
        grow(from, to, 900).then(() => running.shift().cancel(), () => {});
        show.filter(c => !before.includes(c)).forEach(({ node }, i) => {
          revealer.unobserve(node); node.classList.add('in');
          running.push(node.animate([{ opacity: 0, transform: 'translateY(32px)' }, { opacity: 1, transform: 'none' }],
            { duration: 800, delay: 200 + i * 130, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'backwards' }));
        });
      } else {
        const leaving = before.filter(c => !show.includes(c));
        for (const { node } of leaving) { // synliga tills de har tonat bort
          node.hidden = false;
          running.push(node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }));
        }
        grow(from, to, 700).then(() => { layout(); stop(); }, () => {});
        glide($('#work'));
      }
    };
    layout();
  }

  /* ---------- Case-sida ---------- */
  function startCase() {
    // Avsnitt utan text visas inte
    for (const s of $$('.story section')) s.hidden = ![...s.querySelectorAll('p, li')].some(n => n.textContent.trim());
    $('.story').hidden = $$('.story section').every(s => s.hidden);

    const gallery = $('.gallery');
    const items = [...gallery.children].map(n => {
      if (n.tagName !== 'IMG') return n;
      const a = el('a', { href: n.src }); // en ensam <img> fungerar också
      n.replaceWith(a); a.append(n);
      return a;
    }).filter(n => n.getAttribute('href')).map((node, i) => {
      const href = node.href, yt = href.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
      const type = yt ? 'youtube' : /\.(mp4|webm|mov|m4v)$/i.test(href) ? 'video' : 'image';
      let img = node.querySelector('img');
      if (!img && yt) {
        img = el('img', { alt: '', width: 1280, height: 720 });
        const small = () => { img.onload = img.onerror = null; img.src = `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg`; };
        img.onerror = small;
        img.onload = () => { if (img.naturalWidth < 200) small(); }; // YouTubes grå platshållare
        img.src = `https://i.ytimg.com/vi/${yt[1]}/maxresdefault.jpg`;
        node.prepend(img);
      }
      const it = { node, type, href, id: yt?.[1], img, caption: node.dataset.caption || '' };
      it.label = it.caption || img?.alt || `${$('h1').textContent} film`;
      const w = +img?.getAttribute('width'), h = +img?.getAttribute('height');
      it.ratio = w && h ? w / h : 1.5;
      if (img && !(w && h)) {
        const measure = () => { it.ratio = img.naturalWidth / img.naturalHeight || 1.5; cols = 0; arrange(); };
        if (img.complete && img.naturalWidth) queueMicrotask(measure); else img.addEventListener('load', measure, { once: true });
      }
      node.classList.add('tile');
      if (!i) { node.classList.add('lead', 'in'); if (img) img.loading = 'eager'; }
      if (type !== 'image') {
        node.append(el('span', { className: 'play' }, icon('M7 4v16l13-8z'), 'Play film'));
        node.setAttribute('aria-label', `Play film: ${it.label}`);
      }
      node.addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        history.pushState(null, '', `#${i + 1}`);
        opened = true; show(i);
      });
      return it;
    });
    let cols = 0, index = -1, opened = false;
    if (!items.length) {
      gallery.replaceWith(el('p', { className: 'soon', textContent: 'The film for this project is coming soon.' }));
      return;
    }

    // Delar upp bilderna i jämna rader efter deras proportioner
    function arrange() {
      const target = Math.max(1.3, Math.min(3.4, gallery.clientWidth / 380));
      if (Math.abs(target - cols) < .15) return;
      cols = target;
      const [lead, ...rest] = items, best = [{ cost: 0 }], groups = [];
      for (let i = 1; i <= rest.length; i++) {
        let sum = 0;
        for (let j = i; j > 0; j--) {
          sum += rest[j - 1].ratio;
          const cost = best[j - 1].cost + Math.log(sum / target) ** 2;
          if (!best[i] || cost < best[i].cost) best[i] = { cost, from: j - 1 };
        }
      }
      for (let i = rest.length; i > 0; i = best[i].from) groups.unshift(rest.slice(best[i].from, i));
      gallery.replaceChildren(...[[lead], ...groups].map(g => {
        for (const t of g) { t.node.style.flex = `${t.ratio} 1 0`; t.node.style.aspectRatio = t.ratio; }
        return el('div', { className: 'row' }, ...g.map(t => t.node));
      }));
    }
    arrange();
    const resized = new ResizeObserver(arrange);
    resized.observe(gallery);

    /* ---------- Lightbox ---------- */
    const box = $('#lightbox'), stage = $('.lb-stage'), n = items.length;
    const large = m => {
      const img = el('img', { alt: m.label, draggable: false, src: m.href, className: m.node.classList.contains('cutout') ? 'cutout' : '' });
      if (m.img?.currentSrc && !m.node.classList.contains('cutout')) { // visa miniatyren tills den stora är laddad
        img.style.background = `url("${m.img.currentSrc}") center/contain no-repeat`;
      }
      img.width = 2800; img.height = Math.round(2800 / m.ratio);
      return img;
    };
    function show(i, dir = 0) {
      const m = items[i], item = el('div', { className: 'lb-item' });
      index = i;
      item.style.setProperty('--dir', dir);
      item.style.setProperty('--ar', m.ratio); // spelaren får filmens format
      if (m.type === 'youtube' && location.protocol === 'file:') {
        // YouTube vägrar spela på sidor som öppnats från disk (fel 153). Starta med start-site.bat i stället.
        item.append(el('a', { className: 'lb-external', href: `https://youtu.be/${m.id}`, target: '_blank', rel: 'noopener' },
          el('img', { src: m.img.src, alt: '' }), el('span', { className: 'play' }, icon('M7 4v16l13-8z'), 'Play on YouTube')));
      } else if (m.type === 'youtube') {
        item.append(el('iframe', {
          title: m.label, allow: 'autoplay; fullscreen; encrypted-media; picture-in-picture', allowFullscreen: true,
          referrerPolicy: 'strict-origin-when-cross-origin', src: `https://www.youtube-nocookie.com/embed/${m.id}?autoplay=1&rel=0`
        }));
      } else if (m.type === 'video') {
        item.append(el('video', { src: m.href, poster: m.img?.src || '', controls: true, autoplay: true, playsInline: true }));
      } else {
        const img = large(m);
        const aim = e => {
          const r = item.getBoundingClientRect();
          img.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
        };
        img.onclick = e => { if (matchMedia('(hover: hover)').matches && item.classList.toggle('zoom')) aim(e); };
        item.onpointermove = e => { if (item.classList.contains('zoom')) aim(e); };
        item.append(img);
      }
      stage.replaceChildren(item);

      const film = item.querySelector('iframe, video'), full = $('.lb-full');
      // iPhone saknar helskärm för inbäddade spelare, där används YouTubes egen knapp
      const enter = film && (document.fullscreenEnabled && film.requestFullscreen || film.webkitEnterFullscreen);
      full.hidden = !enter;
      full.onclick = () => enter.call(film);
      const cap = $('.lb-caption');
      cap.replaceChildren(m.caption);
      if (m.type === 'youtube') cap.append(m.caption ? ' ' : '', el('a', { href: `https://youtu.be/${m.id}`, target: '_blank', rel: 'noopener', textContent: 'Watch on YouTube' }));
      $('.lb-count').textContent = `${i + 1} / ${n}`;
      $('.lb-prev').hidden = $('.lb-next').hidden = n < 2;
      for (const j of [i + 1, i - 1]) { // ladda grannarna i förväg
        const near = items[(j + n) % n];
        if (near.type === 'image') new Image().src = near.href;
      }
      if (!box.open) { box.showModal(); document.documentElement.classList.add('locked'); }
    }
    function hide() {
      if (index < 0) return;
      const last = items[index].node;
      index = -1; opened = false;
      if (box.open) box.close();
      stage.replaceChildren(); document.documentElement.classList.remove('locked');
      last.focus({ preventScroll: true });
    }
    function step(d) {
      if (n < 2) return;
      const i = (index + d + n) % n;
      history.replaceState(null, '', `#${i + 1}`);
      show(i, d);
    }
    const clean = () => history.replaceState(null, '', location.pathname + location.search);
    function close() { // bakåtknappen på telefonen stänger också
      if (opened) history.back(); else { clean(); hide(); }
    }
    function sync() {
      const i = Number(location.hash.slice(1)) - 1;
      if (!items[i]) hide(); else if (i !== index) show(i);
    }
    $('.lb-close').onclick = close;
    $('.lb-prev').onclick = () => step(-1);
    $('.lb-next').onclick = () => step(1);
    box.addEventListener('cancel', e => { e.preventDefault(); close(); });
    box.addEventListener('close', () => { if (index >= 0) { clean(); hide(); } });
    box.addEventListener('keydown', e => {
      if (e.target.tagName === 'VIDEO') return;
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
    let swipe = null;
    stage.addEventListener('click', e => { if (e.target.className === 'lb-item' || e.target === stage) close(); });
    stage.addEventListener('touchstart', e => { swipe = e.touches.length === 1 && (visualViewport?.scale || 1) < 1.05 ? e.touches[0] : null; }, { passive: true });
    stage.addEventListener('touchend', e => {
      if (!swipe) return;
      const dx = e.changedTouches[0].clientX - swipe.clientX, dy = e.changedTouches[0].clientY - swipe.clientY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
      swipe = null;
    });
    addEventListener('popstate', sync);
    sync();
  }
})();
