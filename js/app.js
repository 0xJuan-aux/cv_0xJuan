/* CV · lógica de la página. Todo el contenido profesional se lee de data/cv.json. */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IMAGE_RE = /^assets\/projects\/[a-z0-9-]+\.svg$/i;
  const KEY_SKILLS = 12;

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  /* ---------- Tema ---------- */
  const root = document.documentElement;
  const themeBtn = $('#theme-toggle');
  const syncThemeLabel = () => {
    const dark = root.dataset.theme !== 'light';
    themeBtn.setAttribute('aria-label', dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
    document.querySelector('meta[name="theme-color"]').content = dark ? '#070b14' : '#f7f9fc';
  };
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('cv_theme_v2', root.dataset.theme); } catch (_) {}
    syncThemeLabel();
  });
  syncThemeLabel();

  /* ---------- Menú móvil ---------- */
  const nav = $('#nav');
  const menuBtn = $('#menu-btn');
  const closeMenu = () => { nav.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); };
  menuBtn.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });

  /* ---------- PDF ---------- */
  const printCV = () => {
    document.querySelectorAll('.reveal').forEach(n => n.classList.add('is-visible'));
    $('#skills-list').classList.add('is-visible');
    window.print();
  };
  $('#print-btn').addEventListener('click', printCV);
  $('#print-btn-2').addEventListener('click', printCV);
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Barra superior, progreso y sección activa ---------- */
  const topbar = $('#topbar');
  const progress = $('#scroll-progress-bar');
  const timeline = $('#experience-list');
  const navLinks = [...nav.querySelectorAll('a')];
  const sections = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    topbar.classList.toggle('is-scrolled', y > 20);
    progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;

    const mid = y + window.innerHeight * 0.35;
    let current = null;
    sections.forEach(s => { if (s.offsetTop <= mid) current = s.id; });
    navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + current));

    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const t = (window.innerHeight * 0.7 - r.top) / Math.max(r.height, 1);
      timeline.style.setProperty('--tl', Math.max(0, Math.min(1, t)).toFixed(3));
    }
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ---------- Aparición al hacer scroll ---------- */
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  const observeReveal = node => revealObserver.observe(node);

  /* ---------- Contadores ---------- */
  const animateCount = node => {
    const target = Number(node.dataset.count) || 0;
    const suffix = node.dataset.suffix || '';
    if (reduceMotion) { node.textContent = target + suffix; return; }
    const start = performance.now();
    const dur = 1600;
    const step = now => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      node.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const runCounters = () => document.querySelectorAll('[data-count]').forEach(animateCount);

  /* ---------- Texto que se escribe solo ---------- */
  const startTyping = roles => {
    const node = $('#typed');
    if (!node || !roles.length) return;
    node.textContent = roles[0];
    if (reduceMotion || roles.length < 2) return;
    let i = 0, chars = roles[0].length, deleting = true;
    const tick = () => {
      const word = roles[i];
      if (deleting) {
        chars--;
        node.textContent = word.slice(0, chars);
        if (chars <= 0) { deleting = false; i = (i + 1) % roles.length; }
        setTimeout(tick, 35);
      } else {
        const next = roles[i];
        chars++;
        node.textContent = next.slice(0, chars);
        if (chars >= next.length) { deleting = true; setTimeout(tick, 2200); }
        else setTimeout(tick, 65);
      }
    };
    setTimeout(tick, 2600);
  };

  /* ---------- Inclinación suave con el cursor ---------- */
  const attachTilt = (node, strength = 4) => {
    if (reduceMotion || !window.matchMedia('(hover: hover)').matches) return;
    node.addEventListener('pointermove', e => {
      const r = node.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      node.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      node.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      node.style.setProperty('--rx', ((0.5 - y) * strength).toFixed(2) + 'deg');
      node.style.setProperty('--ry', ((x - 0.5) * strength).toFixed(2) + 'deg');
    });
    node.addEventListener('pointerleave', () => {
      node.style.removeProperty('--rx');
      node.style.removeProperty('--ry');
    });
  };
  attachTilt($('.hero-card'), 6);

  /* ---------- Visor de imágenes ---------- */
  const lightbox = $('#lightbox');
  const openLightbox = (project) => {
    if (typeof lightbox.showModal !== 'function') { window.open(project.image, '_blank', 'noopener'); return; }
    $('#lightbox-title').textContent = project.title;
    const img = $('#lightbox-img');
    img.src = project.image;
    img.alt = project.image_alt || project.title;
    $('#lightbox-desc').textContent = project.description || '';
    lightbox.showModal();
  };
  $('#lightbox-close').addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', e => { if (e.target === lightbox) lightbox.close(); });

  /* ---------- Render ---------- */
  const icons = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    edu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9l10-5 10 5-10 5L2 9z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/></svg>'
  };

  const renderProfile = cv => {
    const p = cv.profile || {};
    const full = (p.name || 'Juan de Dios Castro Nuñez').trim();
    const m = full.match(/^(.*?)\s+(\S+\s+\S+)$/);
    $('#hero-name').textContent = m ? m[1] : full;
    $('#hero-surname').textContent = m ? m[2] : '';
    $('#profile-title').textContent = p.title || '';
    $('#role-print').textContent = (p.title || '').split('|').map(x => x.trim()).filter(Boolean).join(' · ');
    const summary = $('#profile-summary');
    summary.replaceChildren(...(p.summary || []).map((t, i) => {
      const para = el('p', 'reveal', t);
      para.style.setProperty('--rd', (i * 0.06) + 's');
      return para;
    }));
    const roles = (p.title || '').split('|').map(s => s.trim()).filter(Boolean);
    startTyping(roles.length ? roles : ['Analista BI y de Datos']);
  };

  const renderExperience = cv => {
    const list = $('#experience-list');
    list.replaceChildren(...(cv.experience || []).map((job, idx) => {
      const li = el('li', 'tl-item reveal');
      li.style.setProperty('--rd', (idx * 0.05) + 's');
      const card = el('article', 'tl-card');
      const top = el('div', 'tl-top');
      const left = el('div');
      left.append(el('h3', null, job.role), el('p', 'tl-company', job.company));
      const current = /actual/i.test(job.end || '');
      const period = el('span', 'tl-period' + (current ? ' is-current' : ''), [job.start, job.end].filter(Boolean).join(' — '));
      top.append(left, period);
      card.append(top);

      const meta = [job.location, job.work_mode, job.employment_type].filter(Boolean);
      if (meta.length) {
        const m = el('div', 'tl-meta');
        meta.forEach((t, i) => {
          const s = el('span');
          if (i === 0) s.innerHTML = icons.pin.replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"');
          s.append(t);
          m.append(s);
        });
        card.append(m);
      }

      const resp = job.responsibilities || [];
      if (resp.length) {
        const ul = el('ul', 'tl-list');
        resp.forEach((r, i) => ul.append(el('li', i >= 3 ? 'is-extra' : null, r)));
        card.append(ul);
        if (resp.length > 3) {
          const more = el('button', 'tl-more', `Ver ${resp.length - 3} logros más`);
          more.type = 'button';
          more.setAttribute('aria-expanded', 'false');
          more.addEventListener('click', () => {
            const open = li.classList.toggle('is-open');
            more.setAttribute('aria-expanded', String(open));
            more.textContent = open ? 'Ver menos' : `Ver ${resp.length - 3} logros más`;
            onScroll();
          });
          card.append(more);
        }
      }
      li.append(card);
      return li;
    }));
  };

  const renderProjects = cv => {
    const grid = $('#projects-list');
    const projects = cv.projects || [];
    grid.replaceChildren(...projects.map((project, idx) => {
      const featured = idx === 0;
      const card = el('article', 'project reveal' + (featured ? ' is-featured' : ''));
      card.style.setProperty('--rd', ((idx % 3) * 0.08) + 's');

      if (typeof project.image === 'string' && IMAGE_RE.test(project.image)) {
        const media = el('button', 'project-media');
        media.type = 'button';
        media.setAttribute('aria-label', 'Ampliar imagen de ' + project.title);
        const img = el('img');
        img.src = project.image;
        img.alt = project.image_alt || project.title;
        img.loading = idx < 2 ? 'eager' : 'lazy';
        img.decoding = 'async';
        media.append(img);
        media.addEventListener('click', () => openLightbox(project));
        card.append(media);
      }

      const body = el('div', 'project-body');
      const tag = el('div', 'project-tag');
      const num = el('b', null, String(idx + 1).padStart(2, '0'));
      tag.append(num, document.createTextNode(' / ' + String(projects.length).padStart(2, '0')));
      if (featured) tag.append(el('span', 'badge', 'DESTACADO'));
      const [main, ...rest] = String(project.title || '').split('|').map(s => s.trim());
      const h3 = el('h3', null, main);
      if (rest.length) h3.append(el('span', 'project-title-sub', rest.join(' · ')));
      body.append(tag, h3, el('p', null, project.description));
      card.append(body);
      attachTilt(card, featured ? 2 : 5);
      return card;
    }));
  };

  const renderSkills = cv => {
    const skills = cv.skills || [];
    const wrap = $('#skills-list');
    wrap.replaceChildren(...skills.map((s, i) => {
      const chip = el('span', 'skill' + (i < KEY_SKILLS ? ' is-key' : ''), s);
      chip.style.setProperty('--sd', Math.min(i * 0.025, 1) + 's');
      return chip;
    }));
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { wrap.classList.add('is-visible'); io.disconnect(); }
    }, { threshold: 0.1 });
    io.observe(wrap);

    const track = $('#marquee-track');
    const top = skills.slice(0, 16);
    const items = [...top, ...top].map(s => el('span', null, s));
    track.replaceChildren(...items);
  };

  const renderEducation = cv => {
    $('#education-list').replaceChildren(...(cv.education || []).map((ed, i) => {
      const item = el('article', 'edu-item reveal');
      item.style.setProperty('--rd', (i * 0.07) + 's');
      const icon = el('div', 'edu-icon');
      icon.innerHTML = icons.edu;
      const txt = el('div');
      txt.append(el('h3', null, ed.institution), el('p', null, ed.level), el('p', 'mono', [ed.start, ed.end].filter(Boolean).join(' — ')));
      item.append(icon, txt);
      return item;
    }));
    $('#languages-list').replaceChildren(...(cv.languages || []).map(l => {
      const li = el('li', null, l.language);
      li.append(el('span', null, l.level));
      return li;
    }));
    $('#soft-skills-list').replaceChildren(...(cv.soft_skills || []).map(s => el('li', null, s)));
  };

  const render = cv => {
    renderProfile(cv);
    renderExperience(cv);
    renderProjects(cv);
    renderSkills(cv);
    renderEducation(cv);
    $('#stat-projects').dataset.count = (cv.projects || []).length;
    $('#stat-skills').dataset.count = (cv.skills || []).length;
    document.querySelectorAll('.reveal').forEach(observeReveal);
    onScroll();
    setTimeout(runCounters, 500);
  };

  fetch('data/cv.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error('No se pudo cargar data/cv.json'); return r.json(); })
    .then(render)
    .catch(err => {
      console.error(err);
      document.querySelectorAll('.reveal').forEach(n => n.classList.add('is-visible'));
      runCounters();
    });

  /* ---------- Red de partículas del encabezado ---------- */
  const canvas = $('#hero-canvas');
  const hero = $('#inicio');
  const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  if (ctx && !reduceMotion) {
    let w = 0, h = 0, nodes = [], raf = null, visible = true;
    const mouse = { x: -9999, y: -9999 };
    const setup = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = hero.clientWidth; h = hero.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, Math.max(28, (w * h) / 16000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 0.8
      }));
    };
    const frame = () => {
      raf = null;
      if (!visible || document.hidden) return;
      const rgb = getComputedStyle(root).getPropertyValue('--node').trim() || '34, 211, 238';
      ctx.clearRect(0, 0, w, h);
      const maxD = w < 700 ? 110 : 150;
      for (const n of nodes) {
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
        const dx = n.x - mouse.x, dy = n.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 140 && d > 0) { n.x += dx / d * 0.8; n.y += dy / d * 0.8; }
      }
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < maxD) {
            ctx.strokeStyle = `rgba(${rgb},${(1 - d / maxD) * 0.22})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        ctx.fillStyle = `rgba(${rgb},.7)`;
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf) raf = requestAnimationFrame(frame); };
    setup(); start();
    window.addEventListener('resize', () => { setup(); start(); });
    hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(hero);
    document.addEventListener('visibilitychange', start);
  }
})();
