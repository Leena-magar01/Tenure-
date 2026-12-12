'use strict';

(() => {
  const data = window.GDG_TENURE_DATA;
  if (!data) return;

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, txt) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (txt !== undefined) node.textContent = txt;
    return node;
  };

  const icons = new Set(['star', 'coin', 'block', 'mushroom', 'shell', 'flower', 'pipe', 'cloud']);
  function art(icon, cls) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    if (cls) svg.setAttribute('class', cls);
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', '#' + (icons.has(icon) ? icon : 'star'));
    svg.append(use);
    return svg;
  }

  // Toast helper
  let toastTimer = null;
  function toast(msg) {
    const t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2500);
  }

  // Chiptune sound & reduced-motion controls (matching reference site)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  let soundOn = false;
  let audioCtx = null;

  function sound(type) {
    if (!soundOn) return;
    try {
      audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;
      const notes =
        type === 'win'
          ? [523, 659, 784, 1047]
          : type === 'warp'
          ? [392, 523, 659]
          : type === 'coin'
          ? [784, 1047]
          : [440, 660];
      notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const t = now + i * 0.075;
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.055, t + 0.009);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    } catch {
      // Audio playback blocked or unsupported
    }
  }

  function setMotion(value) {
    paused = value;
    document.body.classList.toggle('motion-paused', value);
    const btn = $('motion-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(value));
      btn.textContent = value ? '▶' : 'Ⅱ';
      btn.setAttribute('aria-label', value ? 'Resume animation' : 'Pause animation');
    }
    window.GDG3D?.pause(value);
  }

  $('motion-toggle')?.addEventListener('click', () => setMotion(!paused));
  reduced.addEventListener('change', (e) => setMotion(e.matches));
  setMotion(paused);

  $('sound-toggle')?.addEventListener('click', () => {
    soundOn = !soundOn;
    const btn = $('sound-toggle');
    btn.setAttribute('aria-pressed', String(soundOn));
    btn.textContent = soundOn ? '♫' : '♪';
    if (soundOn) sound('coin');
    toast(soundOn ? 'Game sounds enabled' : 'Game sounds muted');
  });

  // Mobile nav drawer toggle
  const menuBtn = document.querySelector('.menu');
  const navLinks = $('navlinks');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      })
    );
  }

  // World atmosphere stars & hero particles
  const worldStars = document.querySelector('.world-stars');
  if (worldStars) {
    for (let i = 0; i < 54; i++) {
      const star = document.createElement('i');
      star.style.left = `${(i * 37.17) % 100}%`;
      star.style.top = `${(i * 23.83) % 100}%`;
      star.style.setProperty('--t', `${2 + (i % 6)}s`);
      star.style.setProperty('--d', `${-i * 0.27}s`);
      worldStars.append(star);
    }
  }

  const heroParticles = document.querySelector('.hero-particles');
  if (heroParticles) {
    for (let i = 0; i < 22; i++) {
      const p = document.createElement('i');
      p.className = 'particle';
      p.style.left = `${(i * 37.13) % 100}%`;
      p.style.top = `${(i * 19.73) % 100}%`;
      p.style.setProperty('--dur', `${3 + (i % 5)}s`);
      p.style.setProperty('--delay', `${-i * 0.31}s`);
      heroParticles.append(p);
    }
  }

  // Hero subtle parallax
  const hero = document.querySelector('.hero');
  const stage = document.querySelector('.hero-stage');
  if (hero && stage) {
    hero.addEventListener('pointermove', (e) => {
      if (paused || e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      hero.style.setProperty('--px', `${x * 100}%`);
      hero.style.setProperty('--py', `${y * 100}%`);
      stage.style.setProperty('--dx', `${(x - 0.5) * 20}px`);
      stage.style.setProperty('--dy', `${(y - 0.5) * 14}px`);
    });
    hero.addEventListener('pointerleave', () => {
      stage.style.setProperty('--dx', '0px');
      stage.style.setProperty('--dy', '0px');
    });
  }

  // Scroll meter
  const meter = document.querySelector('.scroll-meter i');
  if (meter) {
    let ticking = false;
    const updateMeter = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      meter.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      ticking = false;
    };
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateMeter);
        }
      },
      { passive: true }
    );
    window.addEventListener('resize', updateMeter);
    updateMeter();
  }

  // Pixel burst effect
  function burst(anchorEl) {
    if (paused || !anchorEl) return;
    const r = anchorEl.getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
      const p = document.createElement('i');
      const angle = (i * Math.PI * 2) / 14;
      const dist = 48 + (i % 4) * 18;
      p.className = 'burst';
      p.style.left = `${r.left + r.width / 2}px`;
      p.style.top = `${r.top + r.height / 2}px`;
      p.style.setProperty('--bx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--by', `${Math.sin(angle) * dist}px`);
      p.style.background = ['#4285f4', '#ea4335', '#fbbc04', '#34a853'][i % 4];
      document.body.append(p);
      setTimeout(() => p.remove(), 850);
    }
  }

  // Render Interactive Journey Timeline (Levels 01 - 04)
  const timelineContainer = $('journey-timeline');
  const allLevels = [
    ...data.completedTenures.map((t) => ({
      id: t.id,
      anchor: t.anchor,
      level: t.level,
      year: t.year,
      title: t.chapterTitle,
      status: t.status,
      icon: t.icon,
      accent: t.accent,
      upcoming: false
    })),
    {
      id: data.upcomingTenure.id,
      anchor: data.upcomingTenure.anchor,
      level: data.upcomingTenure.level,
      year: data.upcomingTenure.year,
      title: data.upcomingTenure.heading,
      status: data.upcomingTenure.status,
      icon: 'block',
      accent: '#ffcd63',
      upcoming: true
    }
  ];

  function focusTargetSection(anchorId) {
    const target = $(anchorId);
    if (!target) return;
    target.scrollIntoView({ behavior: paused ? 'instant' : 'smooth', block: 'start' });
    target.classList.add('flash-focus');
    setTimeout(() => target.classList.remove('flash-focus'), 1200);
  }

  if (timelineContainer) {
    allLevels.forEach((lvl, idx) => {
      const btn = el('button', `level-node${lvl.upcoming ? ' upcoming' : ''}${idx === 0 ? ' active' : ''}`);
      btn.type = 'button';
      btn.dataset.anchor = lvl.anchor;
      btn.style.setProperty('--node-accent', lvl.accent);

      const orb = el('div', 'node-orb');
      orb.append(art(lvl.icon));

      const levelTag = el('span', 'node-level mono', `LEVEL ${lvl.level} →`);
      const yearEl = el('strong', 'node-year', lvl.year);
      const titleEl = el('span', 'node-title', lvl.title);
      const pill = el(
        'span',
        `status-pill ${lvl.upcoming ? 'upcoming' : 'completed'}`,
        lvl.upcoming ? 'UPCOMING' : '✓ COMPLETED'
      );

      btn.append(orb, levelTag, yearEl, titleEl, pill);
      btn.addEventListener('click', () => {
        timelineContainer.querySelectorAll('.level-node').forEach((n) => n.classList.remove('active'));
        btn.classList.add('active');
        sound('warp');
        focusTargetSection(lvl.anchor);
      });
      timelineContainer.append(btn);
    });
  }

  // Helper to build Team Photo or Placeholder frame
  function buildPhotoBox(tenure, use3DPlaceholder = true) {
    const wrap = el('div', 'tenure-photo-wrap');
    if (tenure.teamPhoto.src) {
      const img = el('img');
      img.src = tenure.teamPhoto.src;
      img.alt = tenure.teamPhoto.alt;
      img.loading = 'lazy';
      wrap.append(img);
      wrap.append(el('span', 'photo-corner-pill mono', `${tenure.year} TEAM`));
      return wrap;
    }

    const placeholder = el('div', 'photo-placeholder');
    if (use3DPlaceholder && window.GDG3D) {
      const c = el('canvas');
      c.width = 200;
      c.height = 200;
      c.dataset.model = tenure.icon;
      c.setAttribute('aria-hidden', 'true');
      placeholder.append(c);
      window.GDG3D.attach(c);
    } else {
      placeholder.append(art(tenure.icon));
    }
    placeholder.append(
      el('span', 'placeholder-tag', tenure.teamPhoto.placeholderLabel),
      el('small', '', `Drop verified team group photo in tenure-data.js (${tenure.id}).`)
    );
    wrap.append(placeholder);
    return wrap;
  }

  // Render Completed Tenures
  const tenuresList = $('tenures-list');
  if (tenuresList) {
    data.completedTenures.forEach((tenure) => {
      const card = el('article', 'tenure-card');
      card.id = tenure.anchor;
      card.style.setProperty('--level-accent', tenure.accent);
      card.style.setProperty('--level-secondary', tenure.secondaryAccent);

      // Level HUD Header
      const hud = el('div', 'tenure-card-hud');
      const hudLeft = el('div', 'hud-left');
      hudLeft.append(
        el('span', 'level-badge', `LEVEL ${tenure.level}`),
        el('span', 'world-tag mono', tenure.worldLabel)
      );
      const statusBadge = el('span', 'status-pill completed', `STATUS: ${tenure.status} ✓`);
      hud.append(hudLeft, statusBadge);

      // Card Body
      const body = el('div', 'tenure-card-body');

      // Left Media & Lead Column
      const mediaCol = el('div', 'tenure-media-col');
      mediaCol.append(buildPhotoBox(tenure, true));

      const leadBox = el('div', 'lead-spotlight');
      const leadAvatar = el('div', 'lead-avatar');
      leadAvatar.append(art(tenure.icon));
      const leadText = el('div');
      leadText.append(
        el('span', 'mono', 'PRESIDENT / LEAD'),
        el('strong', '', tenure.lead.name),
        el('span', '', tenure.lead.role)
      );
      leadBox.append(leadAvatar, leadText);
      mediaCol.append(leadBox);

      const statsRow = el('div', 'tenure-stats-row');
      tenure.stats.forEach((s) => {
        const chip = el('div', 'stat-chip');
        chip.append(el('span', 'mono', s.label), el('strong', '', s.value));
        statsRow.append(chip);
      });
      mediaCol.append(statsRow);

      // Right Content Column
      const infoCol = el('div', 'tenure-info-col');
      const headerBlock = el('div', 'tenure-header-block');
      const yearLine = el('div', 'tenure-year-line');
      const h3 = el('h3');
      h3.append(document.createTextNode(`${tenure.year} – `), el('em', '', tenure.chapterTitle));
      yearLine.append(h3);
      headerBlock.append(yearLine, el('p', 'tenure-summary', tenure.summary));
      infoCol.append(headerBlock);

      // Core Team Chips
      infoCol.append(el('div', 'eyebrow mono', 'CORE TEAM MEMBERS'));
      const coreChips = el('div', 'core-chips');
      tenure.coreTeam.forEach((member) => {
        const chip = el('span', 'core-chip');
        chip.append(el('i'), document.createTextNode(`${member.name} · ${member.role}`));
        coreChips.append(chip);
      });
      infoCol.append(coreChips);

      // Events & Achievements 2-column grid
      const cols = el('div', 'tenure-columns');

      const eventsBox = el('div', 'tenure-box');
      eventsBox.append(el('h4', 'mono', 'MAJOR EVENTS & ACTIVITIES'));
      const eventsList = el('ul', 'tenure-list');
      tenure.events.forEach((ev) => {
        const li = el('li');
        li.append(document.createTextNode(ev.title), el('small', '', `${ev.date} · ${ev.type}`));
        eventsList.append(li);
      });
      eventsBox.append(eventsList);

      const achBox = el('div', 'tenure-box');
      achBox.append(el('h4', 'mono', 'KEY ACHIEVEMENTS'));
      const achList = el('ul', 'tenure-list');
      tenure.achievements.forEach((ach) => {
        achList.append(el('li', '', ach));
      });
      achBox.append(achList);

      cols.append(eventsBox, achBox);
      infoCol.append(cols);

      // Actions
      const actions = el('div', 'tenure-card-actions');
      const exploreBtn = el('button', 'primary');
      exploreBtn.type = 'button';
      const qMini = el('span', 'question-mini', '?');
      exploreBtn.append(qMini, document.createTextNode(' Explore Tenure '), el('span', '', '↗'));
      exploreBtn.addEventListener('click', () => openTenureModal(tenure.id, exploreBtn));

      actions.append(
        exploreBtn,
        el('span', 'gallery-hint mono', `${tenure.gallery.length} GALLERY SLOTS · FULL ROSTER INSIDE`)
      );
      infoCol.append(actions);

      body.append(mediaCol, infoCol);
      const floor = el('div', 'tenure-level-floor');
      floor.setAttribute('aria-hidden', 'true');

      card.append(hud, body, floor);
      tenuresList.append(card);
    });
  }

  // Dedicated Completed Tenure Modal + Photo Gallery
  const tenureDialog = $('tenure-dialog');
  const tenureModalBody = $('tenure-modal-body');
  const modalPrev = $('modal-prev');
  const modalNext = $('modal-next');
  const modalWorldCode = $('modal-world-code');
  let currentTenureIdx = 0;

  function renderTenureModal(idx) {
    currentTenureIdx = idx;
    const tenure = data.completedTenures[idx];
    if (!tenure || !tenureModalBody) return;

    modalWorldCode.textContent = `LEVEL ${tenure.level} · ${tenure.year}`;
    modalPrev.disabled = idx === 0;
    modalNext.disabled = idx === data.completedTenures.length - 1;

    tenureModalBody.replaceChildren();
    tenureDialog.style.setProperty('--level-accent', tenure.accent);

    // Top Hero Row inside modal
    const heroRow = el('div', 'modal-hero-row');
    heroRow.append(buildPhotoBox(tenure, false));

    const summaryCol = el('div');
    const title = el('h1', 'modal-title', `${tenure.year} – ${tenure.chapterTitle}`);
    title.id = 'tenure-modal-title';
    const leadPill = el('div', 'lead-spotlight');
    const av = el('div', 'lead-avatar');
    av.append(art(tenure.icon));
    const leadInfo = el('div');
    leadInfo.append(
      el('span', 'mono', 'PRESIDENT / LEAD'),
      el('strong', '', tenure.lead.name),
      el('span', '', `${tenure.lead.role} — ${tenure.lead.note}`)
    );
    leadPill.append(av, leadInfo);

    summaryCol.append(
      el('div', 'eyebrow mono', `${tenure.worldLabel} · ${tenure.status}`),
      title,
      el('p', 'tenure-summary', tenure.summary),
      leadPill
    );
    heroRow.append(summaryCol);
    tenureModalBody.append(heroRow);

    // Core Team Roster
    const rosterSec = el('section');
    rosterSec.append(el('h2', 'modal-section-title mono', '01 / CORE TEAM ROSTER'));
    const rosterGrid = el('div', 'modal-roster-grid');
    tenure.coreTeam.forEach((m) => {
      const card = el('div', 'roster-card');
      card.append(
        el('strong', '', m.name),
        el('span', '', m.role),
        el('small', 'mono', m.domain.toUpperCase())
      );
      rosterGrid.append(card);
    });
    rosterSec.append(rosterGrid);
    tenureModalBody.append(rosterSec);

    // Full Events & Achievements
    const eventsSec = el('section');
    eventsSec.append(el('h2', 'modal-section-title mono', '02 / MAJOR EVENTS & ACTIVITIES'));
    const eventsGrid = el('div', 'modal-events-grid');
    tenure.events.forEach((ev) => {
      const ec = el('article', 'modal-event-card');
      ec.append(
        el('span', 'mono', `${ev.date.toUpperCase()} · ${ev.type.toUpperCase()}`),
        el('h4', '', ev.title),
        el('p', '', ev.description)
      );
      eventsGrid.append(ec);
    });
    eventsSec.append(eventsGrid);
    tenureModalBody.append(eventsSec);

    const achSec = el('section');
    achSec.append(el('h2', 'modal-section-title mono', '03 / CHAPTER ACHIEVEMENTS'));
    const achBox = el('div', 'tenure-box');
    const achList = el('ul', 'tenure-list');
    tenure.achievements.forEach((a) => achList.append(el('li', '', a)));
    achBox.append(achList);
    achSec.append(achBox);
    tenureModalBody.append(achSec);

    // Interactive Photo Gallery + Inline Lightbox Preview
    const galSec = el('section');
    galSec.append(el('h2', 'modal-section-title mono', '04 / PHOTO GALLERY (SELECT AN ITEM TO PREVIEW)'));

    const lightbox = el('div', 'gallery-lightbox');
    lightbox.hidden = true;
    const lbStage = el('div', 'gallery-lightbox-stage');
    const lbCaption = el('p', 'tenure-summary');
    const lbClose = el('button', 'modal-step-btn', 'Close preview ×');
    lbClose.type = 'button';
    lbClose.addEventListener('click', () => {
      lightbox.hidden = true;
    });
    lightbox.append(lbStage, lbCaption, lbClose);

    const galGrid = el('div', 'modal-gallery-grid');
    tenure.gallery.forEach((item) => {
      const btn = el('button', 'gallery-card');
      btn.type = 'button';

      const thumb = el('div', 'gallery-thumb');
      if (item.src) {
        const img = el('img');
        img.src = item.src;
        img.alt = item.caption;
        img.loading = 'lazy';
        thumb.append(img);
      } else {
        thumb.append(art(item.icon));
      }
      thumb.append(el('span', 'gallery-tag mono', item.tag));

      btn.append(thumb, el('div', 'gallery-caption', item.caption));
      btn.addEventListener('click', () => {
        sound('coin');
        lbStage.replaceChildren();
        if (item.src) {
          const fullImg = el('img');
          fullImg.src = item.src;
          fullImg.alt = item.caption;
          lbStage.append(fullImg);
        } else {
          lbStage.append(art(item.icon));
        }
        lbCaption.textContent = `${item.tag} · ${item.caption}`;
        lightbox.hidden = false;
        lightbox.scrollIntoView({ behavior: paused ? 'instant' : 'smooth', block: 'nearest' });
      });
      galGrid.append(btn);
    });

    galSec.append(galGrid, lightbox);
    tenureModalBody.append(galSec);
  }

  function openTenureModal(tenureId) {
    const idx = data.completedTenures.findIndex((t) => t.id === tenureId);
    if (idx === -1 || !tenureDialog) return;
    sound('warp');
    renderTenureModal(idx);
    tenureDialog.showModal();
    tenureDialog.querySelector('.close-dialog')?.focus();
  }

  modalPrev?.addEventListener('click', () => {
    if (currentTenureIdx > 0) {
      sound('coin');
      renderTenureModal(currentTenureIdx - 1);
      tenureModalBody.scrollTop = 0;
    }
  });

  modalNext?.addEventListener('click', () => {
    if (currentTenureIdx < data.completedTenures.length - 1) {
      sound('coin');
      renderTenureModal(currentTenureIdx + 1);
      tenureModalBody.scrollTop = 0;
    }
  });

  // Mystery Question Blocks & Upcoming Tenure Modal
  document.querySelectorAll('.q-block-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound('coin');
      burst(btn);
      btn.classList.add('bumped');
      setTimeout(() => btn.classList.remove('bumped'), 260);
      toast(btn.dataset.mystery || 'Level 04 mystery block unlocked!');
    });
  });

  const upcomingDialog = $('upcoming-dialog');
  const upcomingModalBody = $('upcoming-modal-body');

  function openUpcomingModal() {
    if (!upcomingDialog || !upcomingModalBody) return;
    const up = data.upcomingTenure;
    sound('win');
    upcomingModalBody.replaceChildren();

    const title = el('h1', 'modal-title', `${up.year} – ${up.heading}`);
    title.id = 'upcoming-modal-title';

    const header = el('div');
    header.append(
      el('div', 'eyebrow mono', `${up.worldLabel} · STATUS: ${up.status}`),
      title,
      el('p', 'tenure-summary', up.description),
      el('p', 'tenure-summary', up.note)
    );

    const tracksSec = el('section');
    tracksSec.append(el('h2', 'modal-section-title mono', 'OPEN COMMUNITY DOMAINS TO EXPLORE'));
    const tracksList = el('div', 'tracks-list');
    up.openTracks.forEach((tr) => {
      const box = el('div', 'track-mini');
      const strong = el('strong', '', tr.name);
      strong.style.color = tr.color;
      box.append(strong, el('p', '', tr.summary));
      tracksList.append(box);
    });
    tracksSec.append(tracksList);

    const checkSec = el('section');
    checkSec.append(el('h2', 'modal-section-title mono', 'HOW TO PREPARE FOR LEVEL 04'));
    const box = el('div', 'tenure-box');
    const ul = el('ul', 'tenure-list');
    up.checkpoints.forEach((cp) => ul.append(el('li', '', cp)));
    box.append(ul);
    checkSec.append(box);

    const linksRow = el('div', 'tenure-card-actions');
    const officialBtn = el('a', 'primary');
    officialBtn.href = data.chapter.officialUrl;
    officialBtn.target = '_blank';
    officialBtn.rel = 'noopener noreferrer';
    officialBtn.append(el('span', 'question-mini', '?'), document.createTextNode(' Official GDG Chapter '), el('span', '', '↗'));

    const linkedinBtn = el('a', 'secondary-pill mono');
    linkedinBtn.href = data.chapter.linkedinUrl;
    linkedinBtn.target = '_blank';
    linkedinBtn.rel = 'noopener noreferrer';
    linkedinBtn.textContent = 'FOLLOW ON LINKEDIN ↗';

    linksRow.append(officialBtn, linkedinBtn);
    upcomingModalBody.append(header, tracksSec, checkSec, linksRow);

    upcomingDialog.showModal();
    upcomingDialog.querySelector('.close-dialog')?.focus();
  }

  $('explore-upcoming-btn')?.addEventListener('click', openUpcomingModal);

  // Dialog close buttons & light-dismiss fallback for browsers lacking <dialog closedby="any">
  document.querySelectorAll('dialog.tenure-modal').forEach((dialog) => {
    dialog.querySelector('.close-dialog')?.addEventListener('click', () => dialog.close());
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) dialog.close();
      });
    }
  });

  // Optional scroll reveal matching reference site
  if ('IntersectionObserver' in window && !reduced.matches) {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.06 }
    );
    document.querySelectorAll('.section-head, .world-map-wrap, .tenure-card, .upcoming-grid').forEach((node) => {
      node.classList.add('reveal-ready');
      observer.observe(node);
    });
  }
})();
