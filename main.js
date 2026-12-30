const header = document.querySelector('#site-header');
const menu = document.querySelector('.menu');
const nav = document.querySelector('#nav');

function closeMenu() {
  if (!nav || !menu) return;
  nav.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Open menu');
}

if (menu && nav) {
  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });

  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) closeMenu();
  });

  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target) && !menu.contains(e.target)) closeMenu();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      closeMenu();
      menu.focus();
    }
  });

  window.matchMedia('(min-width:901px)').addEventListener('change', closeMenu);
}

/* Header scroll glass transition */
const syncHeader = () => {
  if (!header) return;
  header.classList.toggle('scrolled', window.scrollY > 24);
};
syncHeader();
window.addEventListener('scroll', syncHeader, { passive: true });

/* Copy Discord invite controls */
const copyButtons = document.querySelectorAll('[data-copy]');
for (const btn of copyButtons) {
  btn.addEventListener('click', async () => {
    const text = btn.getAttribute('data-copy');
    if (!text) return;
    const label = btn.querySelector('.invite-copy-action');
    const original = label ? label.textContent : '';
    try {
      await navigator.clipboard.writeText(text);
      btn.classList.add('copied');
      if (label) label.textContent = 'Copied!';
    } catch {
      const input = document.createElement('input');
      input.value = text;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.append(input);
      input.select();
      try {
        document.execCommand('copy');
        btn.classList.add('copied');
        if (label) label.textContent = 'Copied!';
      } catch {
        if (label) label.textContent = 'Copy failed';
      }
      input.remove();
    }
    window.setTimeout(() => {
      btn.classList.remove('copied');
      if (label) label.textContent = original;
    }, 1800);
  });
}

/* Safe URL helper */
const safeURL = (value) => {
  try {
    const u = new URL(value, document.baseURI);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password ? u : null;
  } catch {
    return null;
  }
};

const playIcon = () => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', 'M8 5v14l11-7z');
  s.append(p);
  return s;
};

function youtubeId(u) {
  const host = u.hostname.replace(/^www\./, '');
  if (host === 'youtu.be') return u.pathname.split('/')[1];
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    return u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  }
  return null;
}

function renderVideos(items) {
  const gallery = document.querySelector('#video-gallery');
  const empty = document.querySelector('#video-empty');
  if (!gallery || !empty) return;
  gallery.innerHTML = '';
  const seen = new Set();

  for (const item of items) {
    const url = safeURL(typeof item === 'string' ? item : item.url);
    if (!url) continue;
    const id = youtubeId(url);
    const key = id || url.href;
    if (seen.has(key)) continue;
    seen.add(key);

    const a = document.createElement('a');
    a.className = 'video-card surface-card';
    a.href = url.href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    const frame = document.createElement('span');
    frame.className = 'video-frame';
    if (id) {
      const img = document.createElement('img');
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/hqdefault.jpg';
      img.onerror = () => img.remove();
      frame.append(img);
    }

    const watch = document.createElement('span');
    watch.className = 'watch';
    watch.append(playIcon());
    frame.append(watch);

    const meta = document.createElement('span');
    meta.className = 'video-body';
    const title = document.createElement('span');
    title.className = 'video-title';
    title.textContent = (typeof item === 'object' && item.title) || 'Watch Stack Network';
    const sub = document.createElement('span');
    sub.className = 'video-sub';
    sub.textContent = 'Watch on YouTube ↗';
    meta.append(title, sub);

    a.setAttribute('aria-label', 'Watch ' + title.textContent + ' on YouTube');
    a.append(frame, meta);
    gallery.append(a);
  }

  const hasItems = gallery.children.length > 0;
  gallery.hidden = !hasItems;
  empty.hidden = hasItems;
}

async function loadJSON(file) {
  try {
    const response = await fetch(file, { cache: 'no-store' });
    if (!response.ok) throw Error('Missing data');
    return await response.json();
  } catch {
    return [];
  }
}

/* Strip leading decorative emoji symbols while keeping crisp human role text */
function cleanRole(role) {
  return String(role || '')
    .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '')
    .trim() || String(role || '');
}

function getTier(roleText) {
  const r = roleText.toLowerCase();
  if (r.includes('founder') || r.includes('owner') || r.includes('partner')) {
    return 'leadership';
  }
  if (r.includes('developer')) {
    return 'development';
  }
  return 'moderation';
}

function getInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

let allTeam = [];

function renderTeamCards(filter = 'all') {
  const roster = document.querySelector('#roster');
  const empty = document.querySelector('#team-empty');
  if (!roster || !empty) return;

  roster.innerHTML = '';
  const visible = filter === 'all'
    ? allTeam
    : allTeam.filter((person) => getTier(cleanRole(person.role)) === filter);

  for (const person of visible) {
    if (!person.name || !person.role) continue;
    const roleLabel = cleanRole(person.role);
    const tier = getTier(roleLabel);
    const linkUrl = person.link ? safeURL(person.link) : null;

    const member = document.createElement(linkUrl ? 'a' : 'div');
    member.className = `member glow-card tier-${tier}`;
    if (linkUrl) {
      member.href = linkUrl.href;
      member.target = '_blank';
      member.rel = 'noopener noreferrer';
      member.setAttribute('aria-label', `${person.name}, ${roleLabel} — open profile`);
    }

    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    const initials = getInitials(person.name);
    const initialsSpan = document.createElement('span');
    initialsSpan.className = 'avatar-initials';
    initialsSpan.textContent = initials;
    avatar.append(initialsSpan);

    const photoUrl = person.photo ? safeURL(person.photo) : null;
    if (photoUrl) {
      const img = document.createElement('img');
      img.src = photoUrl.href;
      img.alt = person.name;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        avatar.classList.add('has-photo');
      };
      img.onerror = () => {
        img.remove();
        avatar.classList.remove('has-photo');
      };
      avatar.append(img);
    }

    const info = document.createElement('span');
    info.className = 'member-info';

    const name = document.createElement('strong');
    name.className = 'member-name';
    name.textContent = person.name;

    const role = document.createElement('span');
    role.className = 'member-role';
    role.textContent = roleLabel;

    info.append(name, role);
    member.append(avatar, info);

    if (linkUrl) {
      const arrow = document.createElement('span');
      arrow.className = 'member-link-icon';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';
      member.append(arrow);
    }

    roster.append(member);
  }

  const hasMembers = roster.children.length > 0;
  roster.hidden = !hasMembers;
  empty.hidden = hasMembers;

  bindCardSpotlights(roster.querySelectorAll('.glow-card'));
}

function setupTeamFilters() {
  const buttons = [...document.querySelectorAll('.filter-btn')];
  if (!buttons.length) return;

  for (const btn of buttons) {
    const key = btn.dataset.filter;
    const count = key === 'all'
      ? allTeam.length
      : allTeam.filter((p) => getTier(cleanRole(p.role)) === key).length;
    if (count > 0 && key === 'all') {
      btn.textContent = `All (${count})`;
    }
    btn.addEventListener('click', () => {
      for (const other of buttons) {
        const active = other === btn;
        other.classList.toggle('active', active);
        other.setAttribute('aria-selected', String(active));
      }
      renderTeamCards(key);
    });
  }
}

/* Cursor-reactive subtle spotlight on surface cards */
function bindCardSpotlights(elements) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const el of elements) {
    if (el.dataset.spotlightBound) continue;
    el.dataset.spotlightBound = 'true';
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  }
}

bindCardSpotlights(document.querySelectorAll('.glow-card'));

/* Load dynamic content */
Promise.all([
  loadJSON('videos.json').then(renderVideos),
  loadJSON('team.json').then((items) => {
    allTeam = Array.isArray(items) ? items : [];
    setupTeamFilters();
    renderTeamCards('all');
  }),
]);

/* Year */
const yearEl = document.querySelector('#year');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

/* Active nav & subtle scroll reveals */
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          reveal.unobserve(e.target);
        }
      }
    },
    { threshold: 0.1 }
  );

  document
    .querySelectorAll('.section-heading, .community-grid, .pillars-row, .cinema-empty, .discord-banner')
    .forEach((el) => {
      el.classList.add('reveal');
      reveal.observe(el);
    });

  const navLinks = [...document.querySelectorAll('#nav a')];
  const activeObserver = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          navLinks.forEach((a) => {
            if (a.hash === '#' + e.target.id) a.setAttribute('aria-current', 'location');
            else a.removeAttribute('aria-current');
          });
        }
      }
    },
    { rootMargin: '-35% 0px -55% 0px' }
  );

  document.querySelectorAll('main section[id]').forEach((s) => activeObserver.observe(s));
}

/* Subtle drifting ambient motes in hero (respects reduced motion) */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'sparkle-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  hero.append(canvas);
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1, raf = 0, last = 0, motes = [], active = true;
  const colors = ['rgba(255,255,255,0.6)', 'rgba(216,196,255,0.65)', 'rgba(229,184,105,0.55)'];
  const rand = (a, b) => a + Math.random() * (b - a);

  function make(initial = false) {
    return {
      x: rand(0, w),
      y: initial ? rand(0, h) : h + rand(0, 30),
      r: rand(0.6, 1.55),
      speed: rand(6, 16),
      drift: rand(-4, 4),
      phase: rand(0, Math.PI * 2),
      twinkle: rand(0.8, 2.2),
      color: colors[Math.floor(Math.random() * colors.length)],
    };
  }

  function resize() {
    const r = hero.getBoundingClientRect();
    w = r.width;
    h = r.height;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(44, Math.max(18, Math.round((w * h) / 26000)));
    motes = Array.from({ length: count }, () => make(true));
  }

  function frame(now) {
    if (!active) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.05);
    last = now;
    ctx.clearRect(0, 0, w, h);

    for (const m of motes) {
      m.y -= m.speed * dt;
      m.x += m.drift * dt + Math.sin(now * 0.0004 + m.phase) * 0.1;
      m.phase += dt * m.twinkle;
      if (m.y < -10) Object.assign(m, make());

      const alpha = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(m.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (active && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  document.addEventListener('visibilitychange', () => {
    active = !document.hidden;
    if (active) start();
    else stop();
  });

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
  else addEventListener('resize', resize, { passive: true });

  resize();
  start();
})();
