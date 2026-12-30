(() => {
  'use strict';

  const DATA = window.WIZN_DATA;
  if (!DATA) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const state = {
    lang: 'en',
    portraitColor: false,
    openServiceIdx: 0,
    activeJourneyIdx: 0,
    skillCat: 'all',
    skillTier: 'all',
    projectFilter: 'all',
    projectView: 'deck',
    deckOrder: DATA.projects.map((p) => p.id),
    isShuffling: false,
    activeDossierId: null,
    activeDossierTab: 'overview',
    tvLayers: { swings: true, lines: true, zones: true }
  };

  /* ---------- Safe DOM helpers ---------- */
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  };

  const t = (obj, base) => {
    const key = state.lang === 'id' ? `${base}Id` : `${base}En`;
    return obj[key] ?? obj[`${base}En`] ?? '';
  };

  const setSafeHTML = (node, raw) => {
    node.textContent = '';
    const tokens = String(raw).split(/(<em>.*?<\/em>|<span class="block">.*?<\/span>)/g);
    tokens.forEach((tok) => {
      if (!tok) return;
      const em = tok.match(/^<em>(.*?)<\/em>$/);
      if (em) {
        node.appendChild(el('em', '', em[1]));
        return;
      }
      const blk = tok.match(/^<span class="block">(.*?)<\/span>$/);
      if (blk) {
        const span = el('span', 'block');
        setSafeHTML(span, blk[1]);
        node.appendChild(span);
        return;
      }
      node.appendChild(document.createTextNode(tok));
    });
  };

  const yearNode = document.getElementById('year');
  if (yearNode) yearNode.textContent = String(new Date().getFullYear());

  /* ---------- Preloader Curtain & Guaranteed Scroll-to-Top on Reload ---------- */
  let userScrolledAfterLoad = false;
  const markUserScrollIntent = () => { userScrolledAfterLoad = true; };
  window.addEventListener('wheel', markUserScrollIntent, { once: true, passive: true });
  window.addEventListener('touchmove', markUserScrollIntent, { once: true, passive: true });
  window.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', ' ', 'End', 'Home'].includes(e.key)) {
      userScrolledAfterLoad = true;
    }
  }, { once: true, passive: true });
  document.addEventListener('click', (e) => {
    if (e.target?.closest?.('a[href^="#"]')) userScrolledAfterLoad = true;
  }, { passive: true });

  const forceScrollTop = () => {
    try {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    } catch {
      window.scrollTo(0, 0);
    }
  };

  const guardTopIfUntouched = () => {
    if (!userScrolledAfterLoad && window.scrollY > 0) {
      forceScrollTop();
    }
  };

  // Clear any stale hash & pin at top across initial lifecycle events
  if (window.location.hash) {
    try {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch { /* noop */ }
  }
  forceScrollTop();
  window.addEventListener('load', guardTopIfUntouched, { once: true });
  window.addEventListener('pageshow', guardTopIfUntouched);
  window.addEventListener('beforeunload', forceScrollTop);

  // Guard against late async scroll restoration right after curtain rises (never fights user wheel/touch/keys)
  const onLateScroll = () => {
    if (!userScrolledAfterLoad) forceScrollTop();
  };
  window.addEventListener('scroll', onLateScroll, { passive: true });
  window.setTimeout(() => {
    window.removeEventListener('scroll', onLateScroll);
  }, 2400);

  const preloader = document.getElementById('preloader');
  const preloaderFill = document.getElementById('preloaderFill');
  const preloaderPct = document.getElementById('preloaderPct');

  const releasePreloaderLock = () => {
    forceScrollTop();
    document.documentElement.classList.remove('is-preloading');
    forceScrollTop();
    requestAnimationFrame(guardTopIfUntouched);
  };

  if (preloader && !prefersReducedMotion) {
    let pct = 0;
    const step = () => {
      pct = Math.min(100, pct + (pct < 70 ? 7 : 9));
      if (preloaderFill) preloaderFill.style.width = `${pct}%`;
      if (preloaderPct) preloaderPct.textContent = `${String(pct).padStart(2, '0')}%`;
      if (pct < 100) {
        window.setTimeout(step, 48);
      } else {
        window.setTimeout(() => {
          releasePreloaderLock();
          preloader.classList.add('is-done');
          window.setTimeout(() => {
            preloader.remove();
            guardTopIfUntouched();
          }, 800);
        }, 160);
      }
    };
    requestAnimationFrame(step);
  } else if (preloader) {
    releasePreloaderLock();
    preloader.remove();
  } else {
    releasePreloaderLock();
  }

  /* ---------- Header, Mobile Nav, Progress, Scroll Spy, Back to Top ---------- */
  const readingProgress = document.getElementById('readingProgress');
  const backTop = document.getElementById('backTop');
  const mainNav = document.getElementById('mainNav');
  const menuToggle = document.getElementById('menuToggle');

  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      const open = mainNav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    mainNav.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        mainNav.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  const siteHeader = document.getElementById('siteHeader');
  const navGlassIndicator = document.getElementById('navGlassIndicator');
  const navLinks = Array.from(document.querySelectorAll('#mainNav a[href^="#"]'));
  const darkBands = Array.from(document.querySelectorAll('section.band-dark'));
  let hoveredNavLink = null;
  let activeNavLink = null;

  const navWaterCanvas = document.getElementById('navWaterCanvas');
  const navWaterCtx = navWaterCanvas?.getContext('2d');
  const navRipples = [];
  const navWakeDrops = [];
  const navBead = {
    x: 0, vx: 0, tx: 0,
    w: 0, vw: 0, tw: 0,
    ready: false,
    visible: false
  };
  let navWaterW = 0;
  let navWaterH = 0;
  let navLastPtrX = -999;
  let navLastPtrY = -999;
  let navLastRippleAt = 0;
  let navWaterRaf = 0;
  let navWaterTime = 0;

  const resizeNavWater = () => {
    if (!navWaterCanvas || !mainNav || !navWaterCtx) return;
    if (window.innerWidth <= 820) return;
    const r = mainNav.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    navWaterW = Math.max(1, Math.round(r.width));
    navWaterH = Math.max(1, Math.round(r.height));
    navWaterCanvas.width = Math.round(navWaterW * dpr);
    navWaterCanvas.height = Math.round(navWaterH * dpr);
    navWaterCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const spawnNavRipple = (x, y, maxR = 46, strength = 1, delay = 0) => {
    if (prefersReducedMotion || window.innerWidth <= 820) return;
    navRipples.push({ x, y, r: 2, maxR, alpha: 0.72 * strength, speed: 1.05 + 0.35 * strength, delay });
    if (navRipples.length > 18) navRipples.shift();
  };

  const stepNavWater = () => {
    navWaterRaf = 0;
    if (!mainNav || window.innerWidth <= 820) return;

    navWaterTime += 0.018;

    // Damped spring water-bead physics for organic glide + surface-tension squash/stretch
    if (navGlassIndicator) {
      if (navBead.visible && navBead.ready) {
        const k = 0.22;
        const damp = 0.7;
        navBead.vx = (navBead.vx + (navBead.tx - navBead.x) * k) * damp;
        navBead.vw = (navBead.vw + (navBead.tw - navBead.w) * k) * damp;
        navBead.x += navBead.vx;
        navBead.w += navBead.vw;

        const speed = Math.abs(navBead.vx);
        const stretch = prefersReducedMotion ? 0 : Math.min(0.14, speed * 0.012);
        const sx = 1 + stretch;
        const sy = 1 / (1 + stretch * 0.72);
        navGlassIndicator.style.width = `${Math.max(16, navBead.w).toFixed(1)}px`;
        navGlassIndicator.style.transform = `translate3d(${navBead.x.toFixed(1)}px, 0, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
        navGlassIndicator.classList.toggle('is-moving', speed > 0.35);

        // Emit subtle trailing micro-droplets while gliding briskly
        if (speed > 1.8 && !prefersReducedMotion && Math.random() < 0.38) {
          const tailX = navBead.vx > 0 ? navBead.x + 6 : navBead.x + navBead.w - 6;
          navWakeDrops.push({
            x: tailX,
            y: navWaterH * (0.3 + Math.random() * 0.4),
            vx: -navBead.vx * 0.14 + (Math.random() - 0.5) * 0.4,
            vy: (Math.random() - 0.5) * 0.35,
            r: 1.4 + Math.random() * 2.1,
            alpha: 0.72
          });
          if (navWakeDrops.length > 14) navWakeDrops.shift();
        }
      }
    }

    // Draw live water surface shimmer, capillary ripples & micro-beads inside capsule
    if (navWaterCtx && navWaterW > 2 && navWaterH > 2 && !prefersReducedMotion) {
      const onDark = !!siteHeader?.classList.contains('is-on-dark');
      const c = navWaterCtx;
      c.clearRect(0, 0, navWaterW, navWaterH);

      // Clip cleanly to capsule pill silhouette
      const rad = navWaterH * 0.5;
      c.save();
      c.beginPath();
      c.roundRect(0.5, 0.5, navWaterW - 1, navWaterH - 1, rad);
      c.clip();

      // 1. Slow undulating sunlight caustic bands across shallow clear water
      for (let i = 0; i < 3; i++) {
        const cx = ((Math.sin(navWaterTime * (0.42 + i * 0.17) + i * 2.1) * 0.5 + 0.5) * (navWaterW + 80)) - 40;
        const cy = navWaterH * (0.32 + Math.cos(navWaterTime * 0.55 + i * 1.6) * 0.18);
        const rx = 56 + i * 18;
        const grad = c.createRadialGradient(cx, cy, 2, cx, cy, rx);
        if (onDark) {
          grad.addColorStop(0, i === 1 ? 'rgba(47, 168, 155, 0.14)' : 'rgba(255, 255, 255, 0.11)');
          grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.03)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
          grad.addColorStop(0, i === 1 ? 'rgba(47, 168, 155, 0.16)' : 'rgba(255, 255, 255, 0.42)');
          grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.09)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }
        c.fillStyle = grad;
        c.beginPath();
        c.ellipse(cx, cy, rx, navWaterH * 0.65, Math.sin(navWaterTime * 0.3 + i) * 0.18, 0, Math.PI * 2);
        c.fill();
      }

      // 2. Subtle animated meniscus sheen wave along the bottom curve
      c.beginPath();
      c.moveTo(0, navWaterH);
      for (let x = 0; x <= navWaterW; x += 12) {
        const y = navWaterH - 6 + Math.sin(x * 0.035 + navWaterTime * 1.6) * 1.8 + Math.cos(x * 0.018 - navWaterTime * 1.1) * 1.1;
        c.lineTo(x, y);
      }
      c.lineTo(navWaterW, navWaterH);
      c.closePath();
      c.fillStyle = onDark ? 'rgba(47, 168, 155, 0.12)' : 'rgba(47, 168, 155, 0.075)';
      c.fill();

      // 3. Expanding concentric capillary ripples (bright crest + dark trough + caustic hint)
      for (let i = navRipples.length - 1; i >= 0; i--) {
        const rp = navRipples[i];
        if (rp.delay > 0) {
          rp.delay -= 1;
          continue;
        }
        rp.r += rp.speed;
        rp.alpha *= 0.942;
        if (rp.r >= rp.maxR || rp.alpha < 0.018) {
          navRipples.splice(i, 1);
          continue;
        }
        // Subtle dark refraction trough just outside crest
        c.beginPath();
        c.ellipse(rp.x, rp.y, rp.r + 1.8, (rp.r + 1.8) * 0.72, 0, 0, Math.PI * 2);
        c.strokeStyle = onDark
          ? `rgba(0, 0, 0, ${(rp.alpha * 0.42).toFixed(3)})`
          : `rgba(17, 19, 20, ${(rp.alpha * 0.22).toFixed(3)})`;
        c.lineWidth = 1.6;
        c.stroke();

        // Crisp bright water highlight crest
        c.beginPath();
        c.ellipse(rp.x, rp.y, rp.r, rp.r * 0.72, 0, 0, Math.PI * 2);
        c.strokeStyle = onDark
          ? `rgba(235, 255, 252, ${(rp.alpha * 0.62).toFixed(3)})`
          : `rgba(255, 255, 255, ${(rp.alpha * 0.92).toFixed(3)})`;
        c.lineWidth = 1.3;
        c.stroke();

        // Subtle inner teal chromatic echo
        if (rp.r > 7) {
          c.beginPath();
          c.ellipse(rp.x, rp.y, rp.r - 3.2, (rp.r - 3.2) * 0.72, 0, 0, Math.PI * 2);
          c.strokeStyle = `rgba(47, 168, 155, ${(rp.alpha * (onDark ? 0.45 : 0.34)).toFixed(3)})`;
          c.lineWidth = 0.9;
          c.stroke();
        }
      }

      // 4. Tiny trailing optical wake micro-beads
      for (let i = navWakeDrops.length - 1; i >= 0; i--) {
        const d = navWakeDrops[i];
        d.x += d.vx;
        d.y += d.vy;
        d.vx *= 0.9;
        d.vy *= 0.9;
        d.alpha *= 0.92;
        if (d.alpha < 0.03) {
          navWakeDrops.splice(i, 1);
          continue;
        }
        c.beginPath();
        c.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        c.fillStyle = onDark
          ? `rgba(255, 255, 255, ${(d.alpha * 0.24).toFixed(3)})`
          : `rgba(255, 255, 255, ${(d.alpha * 0.65).toFixed(3)})`;
        c.fill();
        c.strokeStyle = onDark
          ? `rgba(255, 255, 255, ${(d.alpha * 0.48).toFixed(3)})`
          : `rgba(17, 19, 20, ${(d.alpha * 0.22).toFixed(3)})`;
        c.lineWidth = 0.7;
        c.stroke();
      }

      c.restore();
    }

    if (!prefersReducedMotion && window.innerWidth > 820) {
      navWaterRaf = requestAnimationFrame(stepNavWater);
    }
  };

  const ensureNavWaterLoop = () => {
    if (!navWaterRaf && window.innerWidth > 820 && !prefersReducedMotion) {
      navWaterRaf = requestAnimationFrame(stepNavWater);
    }
  };

  const positionNavGlass = (target = hoveredNavLink || activeNavLink) => {
    if (!navGlassIndicator || !mainNav) return;
    if (window.innerWidth <= 820 || !target) {
      navBead.visible = false;
      navGlassIndicator.classList.remove('is-visible');
      return;
    }
    const navRect = mainNav.getBoundingClientRect();
    const linkRect = target.getBoundingClientRect();
    if (!linkRect.width) {
      navBead.visible = false;
      navGlassIndicator.classList.remove('is-visible');
      return;
    }
    const nextX = linkRect.left - navRect.left;
    const nextW = linkRect.width;
    if (!navBead.ready) {
      navBead.x = nextX;
      navBead.w = nextW;
      navBead.ready = true;
    }
    navBead.tx = nextX;
    navBead.tw = nextW;
    navBead.visible = true;
    navGlassIndicator.classList.add('is-visible');
    if (prefersReducedMotion) {
      navBead.x = nextX;
      navBead.w = nextW;
      navGlassIndicator.style.width = `${nextW.toFixed(1)}px`;
      navGlassIndicator.style.transform = `translate3d(${nextX.toFixed(1)}px, 0, 0)`;
    } else {
      ensureNavWaterLoop();
    }
  };

  if (mainNav) {
    mainNav.addEventListener('pointermove', (e) => {
      if (window.innerWidth <= 820 || prefersReducedMotion) return;
      const r = mainNav.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      const now = performance.now();
      const dist = Math.hypot(px - navLastPtrX, py - navLastPtrY);
      if (dist > 14 && now - navLastRippleAt > 65) {
        navLastPtrX = px;
        navLastPtrY = py;
        navLastRippleAt = now;
        spawnNavRipple(px, py, 34, 0.72);
        ensureNavWaterLoop();
      }
    }, { passive: true });

    mainNav.addEventListener('pointerdown', (e) => {
      if (window.innerWidth <= 820 || prefersReducedMotion) return;
      const r = mainNav.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      spawnNavRipple(px, py, 58, 1.15, 0);
      spawnNavRipple(px, py, 44, 0.85, 7);
      ensureNavWaterLoop();
    }, { passive: true });
  }

  resizeNavWater();
  window.addEventListener('resize', resizeNavWater, { passive: true });
  ensureNavWaterLoop();

  const updateHeaderSurfaceTheme = () => {
    if (!siteHeader) return;
    const probeY = 40;
    const onDark = darkBands.some((sec) => {
      const r = sec.getBoundingClientRect();
      return r.top <= probeY && r.bottom >= probeY;
    });
    siteHeader.classList.toggle('is-on-dark', onDark);
  };

  const updateScrollUI = () => {
    const y = window.scrollY || 0;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (readingProgress) readingProgress.style.transform = `scaleX(${Math.min(1, y / max)})`;
    if (backTop) backTop.classList.toggle('is-visible', y > 480);
    updateHeaderSurfaceTheme();
    if (y < 140 && activeNavLink) {
      activeNavLink.classList.remove('is-active');
      activeNavLink = null;
      positionNavGlass();
    }
  };
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  window.addEventListener('resize', () => {
    updateHeaderSurfaceTheme();
    positionNavGlass();
  }, { passive: true });
  updateScrollUI();

  if (backTop) {
    backTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  }

  navLinks.forEach((link) => {
    link.addEventListener('mouseenter', () => {
      hoveredNavLink = link;
      positionNavGlass(link);
    });
    link.addEventListener('focus', () => {
      hoveredNavLink = link;
      positionNavGlass(link);
    });
  });
  mainNav?.addEventListener('mouseleave', () => {
    hoveredNavLink = null;
    positionNavGlass(activeNavLink);
  });

  const observedSections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (observedSections.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = `#${entry.target.id}`;
        navLinks.forEach((link) => {
          const isMatch = link.getAttribute('href') === id;
          link.classList.toggle('is-active', isMatch);
          if (isMatch) activeNavLink = link;
        });
        positionNavGlass();
      });
    }, { rootMargin: '-32% 0px -56% 0px', threshold: 0 });
    observedSections.forEach((s) => spy.observe(s));
  }
  requestAnimationFrame(() => positionNavGlass());

  /* ---------- Scroll Reveal ---------- */
  const revealNodes = document.querySelectorAll('.scroll-reveal');
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealNodes.forEach((n) => n.classList.add('is-visible'));
  } else {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealNodes.forEach((n) => obs.observe(n));
  }

  /* ---------- Hero Single Portrait: Seamless Paper Cutout + Realistic Optical Water Lens ---------- */
  const portraitStage = document.getElementById('portraitStage');
  const lensCanvas = document.getElementById('waterLensCanvas');
  const baseMonoImg = portraitStage?.querySelector('.portrait-base-mono');
  const lensCtx = lensCanvas?.getContext('2d');

  if (portraitStage && lensCanvas && baseMonoImg && lensCtx) {
    const colorImg = new Image();
    colorImg.crossOrigin = 'anonymous';
    colorImg.src = baseMonoImg.currentSrc || baseMonoImg.getAttribute('src') || '/src/assets/images/hero_wisnu_sameface_biker_1798550862588.jpg';

    let monoCutout = null;
    let colorCutout = null;
    let cutoutReady = false;

    // One-time studio plaster wall knockout (preserves 100% of Wisnu's face, hair, jacket, hand & WIZNALGO. wall)
    const buildSeamlessCutout = (img) => {
      if (!img || !img.naturalWidth || cutoutReady) return;
      try {
        const mw = Math.min(img.naturalWidth, 720);
        const mh = Math.round(img.naturalHeight * (mw / img.naturalWidth));
        const total = mw * mh;

        const cCanvas = document.createElement('canvas');
        cCanvas.width = mw;
        cCanvas.height = mh;
        const cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
        cCtx.drawImage(img, 0, 0, mw, mh);

        const imgData = cCtx.getImageData(0, 0, mw, mh);
        const d = imgData.data;

        const bg = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const isWallCandidate = (idx) => {
          const r = d[idx];
          const g = d[idx + 1];
          const b = d[idx + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
          const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
          const sat = maxC - minC;
          const rb = r - b;
          // Studio plaster is light & neutral; skin (warm rb > 25), hair, jacket & dark wall are excluded
          return lum > 130 && sat < 38 && rb < 25 && rb > -22;
        };

        const maxWallY = Math.floor(mh * 0.665);
        const pushSeed = (x, y) => {
          const p = y * mw + x;
          if (bg[p]) return;
          if (isWallCandidate(p * 4)) {
            bg[p] = 1;
            queue[tail++] = p;
          }
        };

        // Pass 1: Flood-fill connected studio wall from top and upper left/right margins
        for (let x = 0; x < mw; x++) pushSeed(x, 0);
        const leftSeedH = Math.floor(mh * 0.64);
        const rightSeedH = Math.floor(mh * 0.60);
        for (let y = 1; y < leftSeedH; y++) pushSeed(0, y);
        for (let y = 1; y < rightSeedH; y++) pushSeed(mw - 1, y);

        while (head < tail) {
          const p = queue[head++];
          const px = p % mw;
          const py = (p - px) / mw;
          const pi = p * 4;
          const r0 = d[pi];
          const g0 = d[pi + 1];
          const b0 = d[pi + 2];

          const checkNeighbor = (nx, ny) => {
            if (nx < 0 || nx >= mw || ny < 0 || ny >= maxWallY) return;
            const np = ny * mw + nx;
            if (bg[np]) return;
            const ni = np * 4;
            if (!isWallCandidate(ni)) return;
            const diff = Math.abs(d[ni] - r0) + Math.abs(d[ni + 1] - g0) + Math.abs(d[ni + 2] - b0);
            if (diff < 40) {
              bg[np] = 1;
              queue[tail++] = np;
            }
          };

          checkNeighbor(px - 1, py);
          checkNeighbor(px + 1, py);
          checkNeighbor(px, py - 1);
          checkNeighbor(px, py + 1);
        }

        // Pass 2: Knock out the enclosed flat plaster triangle between left forearm & waist
        const xMin = Math.floor(mw * 0.54);
        const xMax = Math.floor(mw * 0.84);
        const yMin = Math.floor(mh * 0.46);
        const yMax = Math.floor(mh * 0.65);
        const minPocketArea = Math.round(total * 0.0022);
        const visitedPocket = new Uint8Array(total);
        const pocketList = [];

        const isStrictPlaster = (idx) => {
          const r = d[idx];
          const g = d[idx + 1];
          const b = d[idx + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
          const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
          return lum > 180 && (maxC - minC) < 24 && Math.abs(r - b) < 22;
        };

        for (let y = yMin; y < yMax; y++) {
          for (let x = xMin; x < xMax; x++) {
            const seedP = y * mw + x;
            if (bg[seedP] || visitedPocket[seedP] || !isStrictPlaster(seedP * 4)) continue;
            pocketList.length = 0;
            let ph = 0;
            visitedPocket[seedP] = 1;
            pocketList.push(seedP);
            while (ph < pocketList.length) {
              const cp = pocketList[ph++];
              const cx = cp % mw;
              const cy = (cp - cx) / mw;
              const step = (nx, ny) => {
                if (nx < xMin || nx >= xMax || ny < yMin || ny >= yMax) return;
                const np = ny * mw + nx;
                if (bg[np] || visitedPocket[np]) return;
                if (isStrictPlaster(np * 4)) {
                  visitedPocket[np] = 1;
                  pocketList.push(np);
                }
              };
              step(cx - 1, cy);
              step(cx + 1, cy);
              step(cx, cy - 1);
              step(cx, cy + 1);
            }
            if (pocketList.length >= minPocketArea) {
              for (let k = 0; k < pocketList.length; k++) bg[pocketList[k]] = 1;
            }
          }
        }

        // Pass 3: Smooth alpha edge feather around subject contours (zero interior softening)
        const rawAlpha = new Uint8Array(total);
        const isEdge = new Uint8Array(total);
        for (let y = 0; y < mh; y++) {
          for (let x = 0; x < mw; x++) {
            const p = y * mw + x;
            if (bg[p]) {
              rawAlpha[p] = 0;
              continue;
            }
            let bgCount = 0;
            for (let dy = -1; dy <= 1; dy++) {
              const ny = y + dy;
              if (ny < 0 || ny >= mh) continue;
              for (let dx = -1; dx <= 1; dx++) {
                const nx = x + dx;
                if (nx < 0 || nx >= mw || (dx === 0 && dy === 0)) continue;
                if (bg[ny * mw + nx]) bgCount++;
              }
            }
            if (bgCount > 0) {
              isEdge[p] = 1;
              rawAlpha[p] = Math.round(255 * Math.max(0.16, 1 - bgCount * 0.12));
            } else {
              rawAlpha[p] = 255;
            }
          }
        }

        // One light smoothing pass strictly on boundary pixels for clean hair/shoulder anti-aliasing
        const alpha = new Uint8Array(rawAlpha);
        for (let y = 1; y < mh - 1; y++) {
          for (let x = 1; x < mw - 1; x++) {
            const p = y * mw + x;
            if (!isEdge[p] && !bg[p]) continue;
            // Also soften 1px immediately outside boundary
            let sum = 0;
            for (let dy = -1; dy <= 1; dy++) {
              const row = (y + dy) * mw;
              for (let dx = -1; dx <= 1; dx++) {
                sum += rawAlpha[row + x + dx];
              }
            }
            const avg = Math.round(sum / 9);
            if (bg[p]) {
              if (avg > 45) alpha[p] = Math.min(90, Math.round(avg * 0.35));
            } else {
              alpha[p] = avg;
            }
          }
        }

        // Write true-color cutout (original pixels preserved 1:1)
        const cOut = cCtx.createImageData(mw, mh);
        const cd = cOut.data;
        const mCanvas = document.createElement('canvas');
        mCanvas.width = mw;
        mCanvas.height = mh;
        const mCtx = mCanvas.getContext('2d');
        const mOut = mCtx.createImageData(mw, mh);
        const md = mOut.data;

        for (let p = 0; p < total; p++) {
          const i = p * 4;
          const a = alpha[p];
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];

          cd[i] = r;
          cd[i + 1] = g;
          cd[i + 2] = b;
          cd[i + 3] = a;

          // Silver-gelatin warm paper monochrome for the default resting state
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const tone = Math.max(0, Math.min(1, (lum - 0.5) * 1.16 + 0.51));
          const gv = Math.round(tone * 255);
          md[i] = Math.min(255, gv + 2);
          md[i + 1] = gv;
          md[i + 2] = Math.max(0, gv - 3);
          md[i + 3] = a;
        }

        cCtx.putImageData(cOut, 0, 0);
        mCtx.putImageData(mOut, 0, 0);

        colorCutout = cCanvas;
        monoCutout = mCanvas;
        cutoutReady = true;
        portraitStage.classList.add('has-cutout');
        renderLens();
      } catch (err) {
        // Fallback safely if pixel read is ever blocked
        cutoutReady = false;
      }
    };

    const stateLens = {
      w: 480,
      h: 640,
      dpr: 1,
      active: false,
      targetX: -300,
      targetY: -300,
      x: -300,
      y: -300,
      vx: 0,
      vy: 0,
      radius: 0,
      targetRadius: 0,
      angle: 0,
      stretch: 0,
      trail: [],
      ripples: [],
      raf: 0,
      visible: true
    };

    // Reusable scratch canvas for soft evaporated damp-trail stamps (zero hard bubble edges)
    const trailScratch = document.createElement('canvas');
    const trailCtx = trailScratch.getContext('2d');

    const resizeLens = () => {
      const r = portraitStage.getBoundingClientRect();
      stateLens.dpr = Math.min(window.devicePixelRatio || 1, 2);
      stateLens.w = Math.max(120, Math.round(r.width));
      stateLens.h = Math.max(160, Math.round(r.height));
      lensCanvas.width = stateLens.w * stateLens.dpr;
      lensCanvas.height = stateLens.h * stateLens.dpr;
      lensCtx.setTransform(stateLens.dpr, 0, 0, stateLens.dpr, 0, 0);
      trailScratch.width = stateLens.w * stateLens.dpr;
      trailScratch.height = stateLens.h * stateLens.dpr;
      trailCtx.setTransform(stateLens.dpr, 0, 0, stateLens.dpr, 0, 0);
    };

    const getCoverRect = (iw, ih, zoom = 1.0, cx = stateLens.w * 0.5, cy = stateLens.h * 0.5) => {
      // Waist-up framing (sepinggang): 1.25x zoom anchored so face, jacket, hand & WIZNALGO. stay visible
      const BASE_ZOOM = 1.25;
      const FOCUS_X = 0.80;
      const FOCUS_Y = 0.38;
      const baseScale = Math.max(stateLens.w / iw, stateLens.h / ih) * BASE_ZOOM;
      const baseW = iw * baseScale;
      const baseH = ih * baseScale;
      const baseX = (stateLens.w - baseW) * FOCUS_X;
      const baseY = (stateLens.h - baseH) * FOCUS_Y;
      // Local optical magnification anchored dead-center around the drop center
      const dw = baseW * zoom;
      const dh = baseH * zoom;
      const ox = zoom > 1 ? (cx - baseX) * (1 - zoom) : 0;
      const oy = zoom > 1 ? (cy - baseY) * (1 - zoom) : 0;
      return { x: baseX + ox, y: baseY + oy, w: dw, h: dh };
    };

    const drawSource = (ctx, source, zoom = 1.0, cx = stateLens.w * 0.5, cy = stateLens.h * 0.5) => {
      const iw = source.width || source.naturalWidth || 900;
      const ih = source.height || source.naturalHeight || 1200;
      const rect = getCoverRect(iw, ih, zoom, cx, cy);
      ctx.drawImage(source, rect.x, rect.y, rect.w, rect.h);
    };

    // Organic multi-point droplet contour state (gravity sag + velocity capillary pinning)
    const DROP_PTS = 14;
    const dropNoise = Array.from({ length: DROP_PTS }, (_, i) => {
      const a = (i / DROP_PTS) * Math.PI * 2;
      // Fixed natural organic asymmetry (slight surface-tension irregularity, never robotic)
      return 1 + Math.sin(a * 3 + 0.65) * 0.036 + Math.cos(a * 5 - 1.1) * 0.022 + Math.sin(a * 2 + 2.1) * 0.026;
    });
    const dropOffsets = new Float32Array(DROP_PTS);
    const dropVels = new Float32Array(DROP_PTS);
    const refractScratch = document.createElement('canvas');
    const refractCtx = refractScratch.getContext('2d');

    const updateDropletPhysics = () => {
      const vx = stateLens.vx;
      const vy = stateLens.vy;
      const speed = Math.hypot(vx, vy);
      const moveAngle = speed > 0.25 ? Math.atan2(vy, vx) : stateLens.angle;

      for (let i = 0; i < DROP_PTS; i++) {
        const a = (i / DROP_PTS) * Math.PI * 2;
        const align = Math.cos(a - moveAngle); // +1 leading edge, -1 trailing tail
        // Leading edge flattens slightly under surface tension; trailing edge pins & pulls into a subtle teardrop tail
        let target = 0;
        if (speed > 0.2) {
          const pull = Math.min(0.28, speed * 0.018);
          target = align < 0 ? Math.pow(-align, 1.55) * pull : -Math.pow(align, 1.2) * (pull * 0.34);
        }
        const force = (target - dropOffsets[i]) * 0.16;
        dropVels[i] = (dropVels[i] + force) * 0.72;
        dropOffsets[i] += dropVels[i];
      }
    };

    // Realistic sessile water droplet path on vertical glass (quadratic Bezier C1 spline)
    const traceMeniscusPath = (ctx, cx, cy, r) => {
      const ptsX = new Float32Array(DROP_PTS);
      const ptsY = new Float32Array(DROP_PTS);

      for (let i = 0; i < DROP_PTS; i++) {
        const a = (i / DROP_PTS) * Math.PI * 2;
        const sinA = Math.sin(a);
        const cosA = Math.cos(a);
        // Natural gravity sag: lower lobe pools slightly fuller/wider, top slightly tapered
        const gravity = sinA > 0 ? (1 + sinA * 0.11) : (1 + sinA * 0.085);
        const widthBias = 1 + Math.max(0, sinA) * 0.075 * Math.abs(cosA);
        const rad = r * dropNoise[i] * (1 + dropOffsets[i]) * gravity * widthBias;
        ptsX[i] = cx + cosA * rad;
        ptsY[i] = cy + sinA * rad * (sinA > 0 ? 0.96 : 1.04);
      }

      ctx.beginPath();
      const lastX = (ptsX[DROP_PTS - 1] + ptsX[0]) * 0.5;
      const lastY = (ptsY[DROP_PTS - 1] + ptsY[0]) * 0.5;
      ctx.moveTo(lastX, lastY);
      for (let i = 0; i < DROP_PTS; i++) {
        const next = (i + 1) % DROP_PTS;
        const midX = (ptsX[i] + ptsX[next]) * 0.5;
        const midY = (ptsY[i] + ptsY[next]) * 0.5;
        ctx.quadraticCurveTo(ptsX[i], ptsY[i], midX, midY);
      }
      ctx.closePath();
    };

    const drawMicroBead = (b) => {
      if (b.r < 0.8 || b.alpha <= 0.02) return;
      lensCtx.save();
      lensCtx.globalAlpha = b.alpha;
      // tiny soft contact shadow beneath satellite bead
      lensCtx.fillStyle = 'rgba(14, 18, 20, 0.18)';
      lensCtx.beginPath();
      lensCtx.ellipse(b.x + 0.8, b.y + 1.4, b.r * 1.05, b.r * 0.92, 0, 0, Math.PI * 2);
      lensCtx.fill();

      // clear glass bead body
      const bg = lensCtx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 0, b.x, b.y, b.r * 1.15);
      bg.addColorStop(0, 'rgba(255,255,255,0.52)');
      bg.addColorStop(0.55, 'rgba(244,243,239,0.16)');
      bg.addColorStop(0.88, 'rgba(12,16,18,0.22)');
      bg.addColorStop(1, 'rgba(12,16,18,0.08)');
      lensCtx.fillStyle = bg;
      lensCtx.beginPath();
      lensCtx.ellipse(b.x, b.y, b.r, b.r * 1.08, b.rot, 0, Math.PI * 2);
      lensCtx.fill();

      // pinpoint window specular
      lensCtx.fillStyle = 'rgba(255,255,255,0.68)';
      lensCtx.beginPath();
      lensCtx.arc(b.x - b.r * 0.28, b.y - b.r * 0.32, Math.max(0.7, b.r * 0.22), 0, Math.PI * 2);
      lensCtx.fill();
      lensCtx.restore();
    };

    const drawWetPatch = (colorSrc, x, y, r, alpha) => {
      if (r < 4 || alpha <= 0.01) return;
      trailCtx.clearRect(0, 0, stateLens.w, stateLens.h);
      trailCtx.globalCompositeOperation = 'source-over';
      const g = trailCtx.createRadialGradient(x, y, r * 0.1, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${alpha})`);
      g.addColorStop(0.52, `rgba(0,0,0,${alpha * 0.55})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      trailCtx.fillStyle = g;
      trailCtx.beginPath();
      trailCtx.arc(x, y, r, 0, Math.PI * 2);
      trailCtx.fill();

      trailCtx.globalCompositeOperation = 'source-in';
      drawSource(trailCtx, colorSrc, 1.0, x, y);
      trailCtx.globalCompositeOperation = 'source-over';
      lensCtx.drawImage(trailScratch, 0, 0, stateLens.w, stateLens.h);
    };

    const drawRealisticDroplet = (colorSrc, cx, cy, r) => {
      if (r < 2) return;

      // 1. Asymmetric soft contact shadow pooling under gravity bottom lobe
      lensCtx.save();
      const shGrad = lensCtx.createRadialGradient(cx + 2.5, cy + 5.5, r * 0.18, cx + 2.5, cy + 5.5, r * 1.24);
      shGrad.addColorStop(0, 'rgba(12, 16, 18, 0.16)');
      shGrad.addColorStop(0.72, 'rgba(12, 16, 18, 0.075)');
      shGrad.addColorStop(1, 'rgba(12, 16, 18, 0)');
      lensCtx.fillStyle = shGrad;
      lensCtx.beginPath();
      lensCtx.ellipse(cx + 2.5, cy + 5.5, r * 1.22, r * 1.18, 0, 0, Math.PI * 2);
      lensCtx.fill();
      lensCtx.restore();

      // 2. Clipped full-color optical refraction interior
      lensCtx.save();
      traceMeniscusPath(lensCtx, cx, cy, r);
      lensCtx.clip();

      // Subtle clear transparency so hero plaster patina reads through empty areas
      lensCtx.fillStyle = 'rgba(244, 243, 239, 0.08)';
      lensCtx.fillRect(cx - r * 1.5, cy - r * 1.5, r * 3, r * 3);

      // Center optical image (crisp 1.03x magnification)
      drawSource(lensCtx, colorSrc, 1.03, cx, cy);

      // Curved meniscus rim bending (subtle stronger 1.085x magnification strictly near the outer ring)
      if (refractScratch.width !== lensCanvas.width || refractScratch.height !== lensCanvas.height) {
        refractScratch.width = lensCanvas.width;
        refractScratch.height = lensCanvas.height;
      }
      refractCtx.setTransform(stateLens.dpr, 0, 0, stateLens.dpr, 0, 0);
      refractCtx.clearRect(0, 0, stateLens.w, stateLens.h);
      refractCtx.globalCompositeOperation = 'source-over';
      const rimMask = refractCtx.createRadialGradient(cx, cy, r * 0.64, cx, cy, r * 1.08);
      rimMask.addColorStop(0, 'rgba(0,0,0,0)');
      rimMask.addColorStop(0.55, 'rgba(0,0,0,0.45)');
      rimMask.addColorStop(1, 'rgba(0,0,0,0.9)');
      refractCtx.fillStyle = rimMask;
      refractCtx.fillRect(cx - r * 1.5, cy - r * 1.5, r * 3, r * 3);
      refractCtx.globalCompositeOperation = 'source-in';
      drawSource(refractCtx, colorSrc, 1.085, cx, cy);
      refractCtx.globalCompositeOperation = 'source-over';
      lensCtx.drawImage(refractScratch, 0, 0, stateLens.w, stateLens.h);

      // Internal Fresnel meniscus shading (heavier at bottom gravity pool & right rim)
      const meniscusShade = lensCtx.createRadialGradient(cx - r * 0.06, cy - r * 0.08, r * 0.56, cx, cy + r * 0.04, r * 1.12);
      meniscusShade.addColorStop(0, 'rgba(0, 0, 0, 0)');
      meniscusShade.addColorStop(0.76, 'rgba(12, 16, 18, 0.05)');
      meniscusShade.addColorStop(0.94, 'rgba(10, 14, 16, 0.22)');
      meniscusShade.addColorStop(1, 'rgba(10, 14, 16, 0.34)');
      lensCtx.fillStyle = meniscusShade;
      lensCtx.fillRect(cx - r * 1.5, cy - r * 1.5, r * 3, r * 3);

      // Focused caustic light pooling subtly in lower-right belly
      const caustic = lensCtx.createRadialGradient(
        cx + r * 0.28, cy + r * 0.42, 0,
        cx + r * 0.28, cy + r * 0.42, r * 0.58
      );
      caustic.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
      caustic.addColorStop(0.5, 'rgba(255, 255, 255, 0.06)');
      caustic.addColorStop(1, 'rgba(255, 255, 255, 0)');
      lensCtx.fillStyle = caustic;
      lensCtx.fillRect(cx - r * 1.5, cy - r * 1.5, r * 3, r * 3);

      // Soft curved window specular reflection (elongated organic glow, not a plain circle/arc)
      lensCtx.save();
      lensCtx.translate(cx - r * 0.30, cy - r * 0.36);
      lensCtx.rotate(-0.68);
      const specMain = lensCtx.createRadialGradient(0, 0, 0, 0, 0, r * 0.34);
      specMain.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      specMain.addColorStop(0.45, 'rgba(255, 255, 255, 0.14)');
      specMain.addColorStop(1, 'rgba(255, 255, 255, 0)');
      lensCtx.fillStyle = specMain;
      lensCtx.scale(1.18, 0.62);
      lensCtx.beginPath();
      lensCtx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      lensCtx.fill();
      lensCtx.restore();

      // Secondary tiny upper pinpoint window glint
      lensCtx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      lensCtx.beginPath();
      lensCtx.arc(cx - r * 0.12, cy - r * 0.56, Math.max(1.2, r * 0.045), 0, Math.PI * 2);
      lensCtx.fill();
      lensCtx.restore();

      // 3. Razor-thin optical meniscus edge (dark gravity bottom edge + light upper-left Fresnel rim)
      lensCtx.save();
      traceMeniscusPath(lensCtx, cx, cy, r);
      const rim = lensCtx.createLinearGradient(cx - r * 0.85, cy - r, cx + r * 0.75, cy + r);
      rim.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
      rim.addColorStop(0.32, 'rgba(255, 255, 255, 0.08)');
      rim.addColorStop(0.7, 'rgba(12, 16, 18, 0.24)');
      rim.addColorStop(1, 'rgba(10, 14, 16, 0.30)');
      lensCtx.strokeStyle = rim;
      lensCtx.lineWidth = 1.1;
      lensCtx.stroke();
      lensCtx.restore();
    };

    const beads = [];

    const renderLens = () => {
      if (!stateLens.visible) { stateLens.raf = 0; return; }

      // Calm physical lag following cursor motion
      const dx = stateLens.targetX - stateLens.x;
      const dy = stateLens.targetY - stateLens.y;
      stateLens.vx = dx * 0.17;
      stateLens.vy = dy * 0.17;
      stateLens.x += stateLens.vx;
      stateLens.y += stateLens.vy;
      stateLens.radius += (stateLens.targetRadius - stateLens.radius) * 0.13;

      const speed = Math.hypot(stateLens.vx, stateLens.vy);
      if (speed > 0.3) {
        stateLens.angle = Math.atan2(stateLens.vy, stateLens.vx);
      }
      updateDropletPhysics();

      lensCtx.clearRect(0, 0, stateLens.w, stateLens.h);

      const activeMono = cutoutReady ? monoCutout : null;
      const activeColor = cutoutReady ? colorCutout : (colorImg.complete && colorImg.naturalWidth > 0 ? colorImg : null);

      // Draw crisp monochrome transparent cutout base directly onto hero patina canvas
      if (activeMono) {
        drawSource(lensCtx, activeMono, 1.0);
      }

      if (activeColor) {
        // Soft evaporating damp-film residue trail
        for (let i = stateLens.trail.length - 1; i >= 0; i--) {
          const d = stateLens.trail[i];
          d.r += 0.2;
          d.alpha *= 0.935;
          if (d.alpha < 0.016) {
            stateLens.trail.splice(i, 1);
            continue;
          }
          drawWetPatch(activeColor, d.x, d.y, d.r, d.alpha);
        }

        // Tiny realistic satellite micro-beads pinned along the path
        for (let i = beads.length - 1; i >= 0; i--) {
          const b = beads[i];
          b.alpha -= 0.0085;
          b.r *= 0.996;
          if (b.alpha <= 0.02 || b.r < 0.8) {
            beads.splice(i, 1);
            continue;
          }
          drawMicroBead(b);
        }

        // Subtle damped capillary click ripples
        for (let i = stateLens.ripples.length - 1; i >= 0; i--) {
          const rp = stateLens.ripples[i];
          rp.r += rp.v;
          rp.v *= 0.955;
          rp.alpha -= 0.018;
          if (rp.alpha <= 0.015) {
            stateLens.ripples.splice(i, 1);
            continue;
          }
          lensCtx.save();
          lensCtx.globalAlpha = rp.alpha;
          lensCtx.beginPath();
          lensCtx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          lensCtx.strokeStyle = 'rgba(14, 18, 20, 0.22)';
          lensCtx.lineWidth = 1;
          lensCtx.stroke();
          if (rp.r > 2) {
            lensCtx.beginPath();
            lensCtx.arc(rp.x, rp.y, rp.r - 1.5, 0, Math.PI * 2);
            lensCtx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
            lensCtx.lineWidth = 0.85;
            lensCtx.stroke();
          }
          lensCtx.restore();
        }

        // Primary organic sessile water droplet
        if (stateLens.radius > 2) {
          drawRealisticDroplet(activeColor, stateLens.x, stateLens.y, stateLens.radius);
        }
      }

      let maxDef = 0;
      for (let i = 0; i < DROP_PTS; i++) {
        const a = Math.abs(dropOffsets[i]) + Math.abs(dropVels[i]);
        if (a > maxDef) maxDef = a;
      }

      const stillMoving =
        stateLens.active ||
        stateLens.radius > 1.8 ||
        stateLens.trail.length > 0 ||
        beads.length > 0 ||
        stateLens.ripples.length > 0 ||
        speed > 0.15 ||
        maxDef > 0.004;

      if (stillMoving) {
        stateLens.raf = requestAnimationFrame(renderLens);
      } else {
        stateLens.raf = 0;
      }
    };

    const kickLens = () => {
      if (!stateLens.raf && stateLens.visible) {
        stateLens.raf = requestAnimationFrame(renderLens);
      }
    };

    let lastTrailAt = 0;
    let lastBeadAt = 0;
    const onLensMove = (e) => {
      const r = portraitStage.getBoundingClientRect();
      const nx = e.clientX - r.left;
      const ny = e.clientY - r.top;
      if (!stateLens.active) {
        stateLens.x = nx;
        stateLens.y = ny;
      }
      stateLens.active = true;
      portraitStage.classList.add('is-interacting');
      stateLens.targetX = nx;
      stateLens.targetY = ny;
      stateLens.targetRadius = Math.min(stateLens.w, stateLens.h) * 0.19;

      const now = performance.now();
      const spd = Math.hypot(stateLens.vx, stateLens.vy);
      if (now - lastTrailAt > 44 && spd > 1.4) {
        lastTrailAt = now;
        stateLens.trail.push({
          x: stateLens.x,
          y: stateLens.y,
          r: stateLens.radius * 0.78,
          alpha: 0.36
        });
        if (stateLens.trail.length > 9) stateLens.trail.shift();
      }
      // Occasional tiny realistic residual water bead trailing behind the moving drop
      if (now - lastBeadAt > 110 && spd > 2.4 && beads.length < 10) {
        lastBeadAt = now;
        const backAng = stateLens.angle + Math.PI + (Math.random() - 0.5) * 0.9;
        const dist = stateLens.radius * (0.72 + Math.random() * 0.28);
        beads.push({
          x: stateLens.x + Math.cos(backAng) * dist,
          y: stateLens.y + Math.sin(backAng) * dist,
          r: 1.8 + Math.random() * 3.2,
          alpha: 0.72,
          rot: (Math.random() - 0.5) * 0.4
        });
      }
      kickLens();
    };

    portraitStage.addEventListener('pointerenter', onLensMove);
    portraitStage.addEventListener('pointermove', onLensMove);
    portraitStage.addEventListener('pointerleave', () => {
      stateLens.active = false;
      stateLens.targetRadius = 0;
      kickLens();
    });
    portraitStage.addEventListener('pointerdown', (e) => {
      const r = portraitStage.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      stateLens.active = true;
      stateLens.x = px;
      stateLens.y = py;
      stateLens.targetX = px;
      stateLens.targetY = py;
      stateLens.targetRadius = Math.min(stateLens.w, stateLens.h) * 0.21;
      stateLens.ripples.push({ x: px, y: py, r: 16, v: 2.8, alpha: 0.72 });
      portraitStage.classList.add('is-interacting');
      kickLens();
    });

    const onImgReady = () => {
      resizeLens();
      buildSeamlessCutout(colorImg);
      renderLens();
    };
    if (colorImg.complete && colorImg.naturalWidth > 0) {
      onImgReady();
    } else {
      colorImg.addEventListener('load', onImgReady);
    }

    resizeLens();
    window.addEventListener('resize', () => { resizeLens(); renderLens(); });

    if ('IntersectionObserver' in window) {
      const lObs = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          stateLens.visible = en.isIntersecting;
          if (stateLens.visible) renderLens();
        });
      }, { threshold: 0.05 });
      lObs.observe(portraitStage);
    }
  }

  /* ---------- Shared Sticky Scroll-Hold Helpers ---------- */
  const isStickyHoldActive = () => window.innerWidth >= 1081 && window.innerHeight >= 620 && !prefersReducedMotion;
  const pad2 = (n) => String(n).padStart(2, '0');

  const getTrackScrollState = (sectionEl, totalSteps) => {
    const rect = sectionEl.getBoundingClientRect();
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    const raw = (0 - rect.top) / scrollable;
    const progress = Math.max(0, Math.min(1, raw));
    const scaled = progress * totalSteps;
    const activeIdx = Math.min(totalSteps - 1, Math.max(0, Math.floor(scaled)));
    const stepProgress = raw >= 1 ? 1 : raw <= 0 ? 0 : Math.max(0, Math.min(1, scaled - activeIdx));
    return { progress, activeIdx, stepProgress, inHold: raw >= 0 && raw <= 1 };
  };

  const scrollToTrackStep = (sectionEl, idx, totalSteps) => {
    const rect = sectionEl.getBoundingClientRect();
    const sectionTop = rect.top + (window.scrollY || 0);
    const scrollable = Math.max(0, rect.height - window.innerHeight);
    const targetFrac = (idx + 0.45) / Math.max(1, totalSteps);
    const targetY = sectionTop + scrollable * targetFrac;
    window.scrollTo({ top: targetY, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  /* ---------- 01 / Services & Core Focus Scroll-Hold Accordion ---------- */
  const aboutSection = document.getElementById('about');
  const servicesAccordion = document.getElementById('servicesAccordion');
  const focusCount = document.getElementById('focusCount');
  const aboutStepBar = document.getElementById('aboutStepBar');
  let aboutClickLockUntil = 0;
  let aboutScrollRaf = 0;

  const updateAboutChrome = (activeIdx, stepProgress = 0) => {
    const total = DATA.services.length || 1;
    const shownIdx = Math.max(0, activeIdx);
    if (focusCount) {
      focusCount.textContent = `${pad2(shownIdx + 1)} / ${pad2(total)}`;
    }
    if (aboutStepBar) {
      aboutStepBar.style.transform = `scaleX(${Math.max(0, Math.min(1, stepProgress)).toFixed(4)})`;
    }
  };

  const applyServiceHighlight = (activeIdx) => {
    if (!servicesAccordion) return;
    state.openServiceIdx = activeIdx;
    const items = servicesAccordion.querySelectorAll('.svc-acc-item');
    items.forEach((item, idx) => {
      const isOpen = idx === activeIdx;
      const isPassed = idx < activeIdx;
      item.classList.toggle('is-open', isOpen);
      item.classList.toggle('is-passed', isPassed);
      const trigger = item.querySelector('.svc-acc-trigger');
      const body = item.querySelector('.svc-acc-body');
      if (trigger) trigger.setAttribute('aria-expanded', String(isOpen));
      if (body) body.hidden = !isOpen;
    });
  };

  const updateAboutOnScroll = () => {
    aboutScrollRaf = 0;
    if (!aboutSection || !servicesAccordion) return;
    const total = DATA.services.length;
    if (!total) return;

    if (!isStickyHoldActive()) {
      updateAboutChrome(Math.max(0, state.openServiceIdx), 1);
      return;
    }

    const { activeIdx, stepProgress } = getTrackScrollState(aboutSection, total);
    if (aboutStepBar) {
      aboutStepBar.style.transform = `scaleX(${stepProgress.toFixed(4)})`;
    }
    if (performance.now() < aboutClickLockUntil) return;

    if (activeIdx !== state.openServiceIdx) {
      applyServiceHighlight(activeIdx);
    }
    updateAboutChrome(activeIdx, stepProgress);
  };

  const scheduleAboutScroll = () => {
    if (!aboutScrollRaf) aboutScrollRaf = requestAnimationFrame(updateAboutOnScroll);
  };

  const renderServices = () => {
    if (!servicesAccordion) return;
    servicesAccordion.textContent = '';

    DATA.services.forEach((svc, idx) => {
      const isOpen = idx === state.openServiceIdx;
      const isPassed = idx < state.openServiceIdx;
      const item = el('div', `svc-acc-item${isOpen ? ' is-open' : ''}${isPassed ? ' is-passed' : ''}`);

      const trigger = el('button', 'svc-acc-trigger');
      trigger.type = 'button';
      trigger.setAttribute('aria-expanded', String(isOpen));
      const left = el('span', 'svc-acc-left');
      left.appendChild(el('span', 'svc-acc-num mono', svc.num));
      left.appendChild(el('span', 'svc-acc-title', t(svc, 'title')));
      trigger.appendChild(left);
      trigger.appendChild(el('span', 'svc-acc-plus mono', '+'));

      trigger.addEventListener('click', () => {
        if (isStickyHoldActive() && aboutSection) {
          aboutClickLockUntil = performance.now() + 800;
          applyServiceHighlight(idx);
          updateAboutChrome(idx, 0.45);
          scrollToTrackStep(aboutSection, idx, DATA.services.length);
        } else {
          state.openServiceIdx = state.openServiceIdx === idx ? -1 : idx;
          renderServices();
        }
      });

      const body = el('div', 'svc-acc-body');
      body.hidden = !isOpen;
      body.appendChild(el('p', '', t(svc, 'deliver')));
      const limitP = el('p', '');
      limitP.appendChild(el('strong', '', state.lang === 'id' ? 'Batasan: ' : 'Scope limit: '));
      limitP.appendChild(document.createTextNode(t(svc, 'limit')));
      body.appendChild(limitP);

      const refBtn = el('button', 'svc-ref-btn mono', state.lang === 'id'
        ? `Buka studi kasus: ${svc.refLabel} ↗`
        : `Open dossier: ${svc.refLabel} ↗`);
      refBtn.type = 'button';
      refBtn.addEventListener('click', () => openCase(svc.refId));
      body.appendChild(refBtn);

      item.appendChild(trigger);
      item.appendChild(body);
      servicesAccordion.appendChild(item);
    });

    updateAboutChrome(Math.max(0, state.openServiceIdx), isStickyHoldActive() ? 0 : 1);
  };

  window.addEventListener('scroll', scheduleAboutScroll, { passive: true });
  window.addEventListener('resize', scheduleAboutScroll, { passive: true });

  /* ---------- 02 / Builder Journey Scroll-Hold Scrollytelling ---------- */
  const journeySection = document.getElementById('journey');
  const journeyIndex = document.getElementById('journeyIndex');
  const journeyList = document.getElementById('journeyList');
  const journeyCounter = document.getElementById('journeyCounter');
  const journeyStepBar = document.getElementById('journeyStepBar');
  const journeyStageStatus = document.getElementById('journeyStageStatus');
  const journeyPrevBtn = document.getElementById('journeyPrevBtn');
  const journeyNextBtn = document.getElementById('journeyNextBtn');
  let journeyClickLockUntil = 0;
  let journeyScrollRaf = 0;

  const updateJourneyChrome = (activeIdx, stepProgress = 0) => {
    const total = DATA.journey.length || 1;
    if (journeyCounter) {
      journeyCounter.textContent = `${pad2(activeIdx + 1)} / ${pad2(total)}`;
    }
    if (journeyStepBar) {
      journeyStepBar.style.transform = `scaleX(${Math.max(0, Math.min(1, stepProgress)).toFixed(4)})`;
    }
    if (journeyPrevBtn) journeyPrevBtn.disabled = activeIdx <= 0;
    if (journeyNextBtn) journeyNextBtn.disabled = activeIdx >= total - 1;
    if (journeyStageStatus) {
      if (activeIdx >= total - 1) {
        journeyStageStatus.textContent = state.lang === 'id'
          ? 'Fase terakhir — lanjut gulir ke Keahlian'
          : 'Final phase — scroll on to Stack Arsenal';
      } else {
        journeyStageStatus.textContent = state.lang === 'id'
          ? `Fase ${pad2(activeIdx + 1)} dari ${pad2(total)} — gulir untuk lanjut`
          : `Phase ${pad2(activeIdx + 1)} of ${pad2(total)} — scroll to continue`;
      }
    }
  };

  const applyJourneyHighlight = (activeIdx, progressRatio = null) => {
    if (!journeyIndex || !journeyList) return;
    state.activeJourneyIdx = activeIdx;

    const btns = journeyIndex.querySelectorAll('.journey-idx-btn');
    btns.forEach((btn, idx) => {
      const isActive = idx === activeIdx;
      const isPassed = idx < activeIdx;
      btn.classList.toggle('is-active', isActive);
      btn.classList.toggle('is-passed', isPassed);
      if (isActive) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });

    const entries = journeyList.querySelectorAll('.journey-entry');
    entries.forEach((entry, idx) => {
      entry.classList.toggle('is-highlighted', idx === activeIdx);
      entry.classList.toggle('is-passed', idx < activeIdx);
      const diff = idx - activeIdx;
      if (diff === 0) entry.dataset.rel = '0';
      else if (diff === -1) entry.dataset.rel = '-1';
      else if (diff === -2) entry.dataset.rel = '-2';
      else if (diff < -2) entry.dataset.rel = 'far-prev';
      else if (diff === 1) entry.dataset.rel = '1';
      else entry.dataset.rel = 'far-next';
    });

    if (progressRatio !== null) {
      journeyList.style.setProperty('--journey-progress', progressRatio.toFixed(4));
    }
  };

  const jumpToJourneyPhase = (idx) => {
    const clamped = Math.max(0, Math.min(DATA.journey.length - 1, idx));
    journeyClickLockUntil = performance.now() + 800;
    applyJourneyHighlight(clamped, (clamped + 0.5) / Math.max(1, DATA.journey.length));
    updateJourneyChrome(clamped, 0.45);
    if (isStickyHoldActive() && journeySection) {
      scrollToTrackStep(journeySection, clamped, DATA.journey.length);
    } else {
      const target = journeyList?.querySelector(`[data-journey-idx="${clamped}"]`);
      target?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
    }
  };

  journeyPrevBtn?.addEventListener('click', () => jumpToJourneyPhase(state.activeJourneyIdx - 1));
  journeyNextBtn?.addEventListener('click', () => jumpToJourneyPhase(state.activeJourneyIdx + 1));

  const updateJourneyOnScroll = () => {
    journeyScrollRaf = 0;
    if (!journeyList || !journeyIndex || !journeySection) return;
    const entries = journeyList.querySelectorAll('.journey-entry');
    if (!entries.length) return;

    if (isStickyHoldActive()) {
      const { progress, activeIdx, stepProgress } = getTrackScrollState(journeySection, entries.length);
      journeyList.style.setProperty('--journey-progress', progress.toFixed(4));
      if (journeyStepBar) {
        journeyStepBar.style.transform = `scaleX(${stepProgress.toFixed(4)})`;
      }
      if (performance.now() < journeyClickLockUntil) return;
      if (activeIdx !== state.activeJourneyIdx) {
        applyJourneyHighlight(activeIdx);
      }
      updateJourneyChrome(activeIdx, stepProgress);
      return;
    }

    // Mobile / tablet / reduced-motion: natural vertical timeline tracking
    const listRect = journeyList.getBoundingClientRect();
    const focalY = window.innerHeight * 0.42;
    const rawProgress = (focalY - listRect.top) / Math.max(1, listRect.height);
    const progress = Math.max(0, Math.min(1, rawProgress));
    journeyList.style.setProperty('--journey-progress', progress.toFixed(4));

    if (performance.now() < journeyClickLockUntil) return;

    let bestIdx = 0;
    let bestDist = Infinity;
    entries.forEach((entry, idx) => {
      const r = entry.getBoundingClientRect();
      const mid = r.top + r.height * 0.38;
      const dist = Math.abs(mid - focalY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });

    if (listRect.top > focalY) bestIdx = 0;
    else if (listRect.bottom < focalY + 80) bestIdx = entries.length - 1;

    if (bestIdx !== state.activeJourneyIdx) {
      applyJourneyHighlight(bestIdx);
    }
    updateJourneyChrome(bestIdx, 1);
  };

  const scheduleJourneyScroll = () => {
    if (!journeyScrollRaf) {
      journeyScrollRaf = requestAnimationFrame(updateJourneyOnScroll);
    }
  };

  const renderJourney = () => {
    if (!journeyIndex || !journeyList) return;
    journeyIndex.textContent = '';
    journeyList.textContent = '';

    DATA.journey.forEach((step, idx) => {
      const idxBtn = el('button', 'journey-idx-btn');
      idxBtn.type = 'button';
      idxBtn.appendChild(document.createTextNode(t(step, 'title')));
      idxBtn.appendChild(el('small', '', step.phase));
      idxBtn.addEventListener('click', () => jumpToJourneyPhase(idx));
      journeyIndex.appendChild(idxBtn);

      const entry = el('article', 'journey-entry');
      entry.dataset.journeyIdx = String(idx);
      entry.addEventListener('click', () => {
        if (isStickyHoldActive() && idx !== state.activeJourneyIdx) {
          jumpToJourneyPhase(idx);
        }
      });
      const top = el('div', 'journey-entry-top mono');
      top.appendChild(el('span', '', `Phase ${step.phase} · ${t(step, 'period')}`));
      entry.appendChild(top);
      entry.appendChild(el('h3', '', t(step, 'title')));
      entry.appendChild(el('p', '', t(step, 'summary')));
      entry.appendChild(el('div', 'journey-focus-line mono', `${state.lang === 'id' ? 'Fokus' : 'Focus'}: ${t(step, 'focus')}`));
      journeyList.appendChild(entry);
    });

    applyJourneyHighlight(state.activeJourneyIdx);
    updateJourneyChrome(state.activeJourneyIdx, 0);
    scheduleJourneyScroll();
  };

  window.addEventListener('scroll', scheduleJourneyScroll, { passive: true });
  window.addEventListener('resize', scheduleJourneyScroll, { passive: true });

  /* ---------- 03 / Stack Arsenal Domain Catalog Grid ---------- */
  const DOMAIN_META = [
    { key: 'programming', num: '01', en: 'Programming', id: 'Pemrograman', descEn: 'Core languages used for interfaces, APIs, Android, and scripting.', descId: 'Bahasa utama untuk antarmuka, API, Android, dan skrip.' },
    { key: 'frontend', num: '02', en: 'Frontend', id: 'Frontend', descEn: 'Responsive component systems, editorial layouts, and fast builds.', descId: 'Sistem komponen responsif, tata letak editorial, dan build cepat.' },
    { key: 'backend', num: '03', en: 'Backend', id: 'Backend', descEn: 'REST APIs, webhook handlers, sessions, and local storage concepts.', descId: 'REST API, penerima webhook, sesi, dan penyimpanan lokal.' },
    { key: 'ai', num: '04', en: 'AI & Automation', id: 'AI & Otomasi', descEn: 'Practical API integration, local models, and workflow exploration.', descId: 'Integrasi API praktis, model lokal, dan eksplorasi otomasi.' },
    { key: 'infra', num: '05', en: 'Infra & Tools', id: 'Infra & Alat', descEn: 'Source control, hosting environments, DNS, and server basics.', descId: 'Kontrol versi, lingkungan hosting, DNS, dan dasar server.' }
  ];

  const skillCatTabs = document.getElementById('skillCatTabs');
  const arsenalRows = document.getElementById('arsenalRows');

  const tierLabel = (tier) => {
    if (state.lang === 'id') {
      return tier === 'project' ? 'Proyek nyata' : tier === 'familiar' ? 'Familiar' : 'Eksplorasi';
    }
    return tier === 'project' ? 'Hands-on' : tier === 'familiar' ? 'Familiar' : 'Exploring';
  };

  const renderSkillTabs = () => {
    if (!skillCatTabs) return;
    skillCatTabs.textContent = '';

    const tabs = [
      { key: 'all', en: 'All', id: 'Semua', count: DATA.skills.length },
      ...DOMAIN_META.map((d) => ({
        key: d.key,
        en: d.en,
        id: d.id,
        count: DATA.skills.filter((s) => s.cat === d.key).length
      }))
    ];

    tabs.forEach((tab) => {
      const btn = el('button', `tab-btn${state.skillCat === tab.key ? ' is-active' : ''}`);
      btn.type = 'button';
      btn.appendChild(document.createTextNode(state.lang === 'id' ? tab.id : tab.en));
      btn.appendChild(el('span', '', String(tab.count)));
      btn.addEventListener('click', () => {
        state.skillCat = tab.key;
        renderSkillTabs();
        renderArsenal();
      });
      skillCatTabs.appendChild(btn);
    });
  };

  const renderArsenal = () => {
    if (!arsenalRows) return;
    arsenalRows.textContent = '';

    const domains = DOMAIN_META.filter((d) => state.skillCat === 'all' || d.key === state.skillCat);
    let renderedCount = 0;

    domains.forEach((d) => {
      const items = DATA.skills.filter((s) => s.cat === d.key && (state.skillTier === 'all' || s.tier === state.skillTier));
      if (!items.length) return;
      renderedCount += items.length;

      const row = el('div', 'arsenal-domain');
      const head = el('div', 'arsenal-domain-head');
      head.appendChild(el('span', 'arsenal-domain-num mono', `Domain ${d.num} · ${String(items.length).padStart(2, '0')} ${state.lang === 'id' ? 'alat' : 'tools'}`));
      head.appendChild(el('h3', '', state.lang === 'id' ? d.id : d.en));
      head.appendChild(el('p', '', state.lang === 'id' ? d.descId : d.descEn));
      row.appendChild(head);

      const grid = el('div', 'arsenal-grid');
      items.forEach((s) => {
        const tile = el('article', 'arsenal-tile');
        const top = el('div', 'arsenal-tile-top');
        top.appendChild(el('h4', '', s.name));
        top.appendChild(el('span', `tier-tag tier-${s.tier}`, tierLabel(s.tier)));
        tile.appendChild(top);
        tile.appendChild(el('p', '', t(s, 'note')));
        grid.appendChild(tile);
      });
      row.appendChild(grid);
      arsenalRows.appendChild(row);
    });

    if (!renderedCount) {
      arsenalRows.appendChild(el('div', 'arsenal-empty', state.lang === 'id'
        ? 'Tidak ada teknologi pada kombinasi filter ini. Pilih "Semua" level.'
        : 'No tools match this filter combination. Try selecting "All levels".'));
    }
  };

  document.querySelectorAll('.tier-chip[data-skill-tier]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.skillTier = btn.dataset.skillTier || 'all';
      document.querySelectorAll('.tier-chip[data-skill-tier]').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderArsenal();
    });
  });

  /* ---------- 03 / Stack Arsenal Mode Switch (3D Orbit <-> Catalog Grid) ---------- */
  const skillsOrbitShell = document.getElementById('skillsOrbitShell');
  const skillsCatalogShell = document.getElementById('skillsCatalogShell');
  document.querySelectorAll('.view-btn[data-skill-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.skillView || 'orbit';
      document.querySelectorAll('.view-btn[data-skill-view]').forEach((b) => b.classList.toggle('is-active', b === btn));
      const showOrbit = mode === 'orbit';
      if (skillsOrbitShell) skillsOrbitShell.hidden = !showOrbit;
      if (skillsCatalogShell) skillsCatalogShell.hidden = showOrbit;
      if (showOrbit) window.setTimeout(() => window.WIZN_ORBIT?.refreshSize?.(), 40);
    });
  });

  /* ---------- 04 / Selected Works: Shuffle Deck + Editorial Grid ---------- */
  const projectFilterTabs = document.getElementById('projectFilterTabs');
  const deckStage = document.getElementById('deckStage');
  const deckCounter = document.getElementById('deckCounter');
  const deckIndex = document.getElementById('deckIndex');
  const deckIndexCount = document.getElementById('deckIndexCount');
  const deckPrev = document.getElementById('deckPrev');
  const deckNext = document.getElementById('deckNext');
  const deckShuffle = document.getElementById('deckShuffle');
  const projectDeckShell = document.getElementById('projectDeckShell');
  const projectsGridView = document.getElementById('projectsGridView');
  const archiveCountLabel = document.getElementById('archiveCountLabel');

  const getFilteredIds = () => {
    const allowed = new Set(
      DATA.projects
        .filter((p) => state.projectFilter === 'all' || p.categories.includes(state.projectFilter))
        .map((p) => p.id)
    );
    return state.deckOrder.filter((id) => allowed.has(id));
  };

  const projectById = (id) => DATA.projects.find((p) => p.id === id);

  const renderProjectFilterTabs = () => {
    if (!projectFilterTabs) return;
    projectFilterTabs.textContent = '';

    const defs = [
      { key: 'all', en: 'All', id: 'Semua' },
      { key: 'business', en: 'Business', id: 'Bisnis' },
      { key: 'web', en: 'Web', id: 'Web' },
      { key: 'mobile', en: 'Android', id: 'Android' },
      { key: 'backend', en: 'Backend', id: 'Backend' },
      { key: 'tools', en: 'Tools & AI', id: 'Tools & AI' }
    ];

    defs.forEach((def) => {
      const count = DATA.projects.filter((p) => def.key === 'all' || p.categories.includes(def.key)).length;
      const btn = el('button', `tab-btn${state.projectFilter === def.key ? ' is-active' : ''}`);
      btn.type = 'button';
      btn.appendChild(document.createTextNode(state.lang === 'id' ? def.id : def.en));
      btn.appendChild(el('span', '', String(count)));
      btn.addEventListener('click', () => {
        state.projectFilter = def.key;
        renderProjectFilterTabs();
        runRiffleShuffle(false);
      });
      projectFilterTabs.appendChild(btn);
    });
  };

  const buildCardInner = (proj, isGrid = false) => {
    const frag = document.createDocumentFragment();

    const top = el('div', 'card-top mono');
    const nl = el('div', 'card-num-line');
    nl.appendChild(el('span', 'card-num', `${proj.num} / 12`));
    nl.appendChild(el('span', '', '·'));
    nl.appendChild(el('span', '', t(proj, 'kind')));
    top.appendChild(nl);
    top.appendChild(el('span', `card-status status-${proj.statusType}`, t(proj, 'status')));
    frag.appendChild(top);

    const body = el('div', 'card-body');
    body.appendChild(el('h3', '', proj.title));
    body.appendChild(el('p', 'card-summary', t(proj, 'summary')));
    if (!isGrid) {
      body.appendChild(el('p', 'card-note', t(proj, 'note')));
    }
    body.appendChild(el('div', 'card-tech-line', proj.tech.join(' · ')));
    frag.appendChild(body);

    const foot = el('div', 'card-foot');
    const links = el('div', 'card-links');
    const openBtn = el('button', 'card-action-btn', state.lang === 'id' ? 'Inspeksi Berkas →' : 'Inspect Dossier →');
    openBtn.type = 'button';
    openBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openCase(proj.id);
    });
    links.appendChild(openBtn);

    if (proj.live) {
      const a = el('a', 'card-ext-link', proj.id === 'swing-breakout' ? 'TradingView ↗' : (state.lang === 'id' ? 'Situs Live ↗' : 'Live Site ↗'));
      a.href = proj.live;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.addEventListener('click', (e) => e.stopPropagation());
      links.appendChild(a);
    }
    if (proj.repo && !proj.isPrivate) {
      const r = el('a', 'card-ext-link', 'GitHub ↗');
      r.href = proj.repo;
      r.target = '_blank';
      r.rel = 'noopener noreferrer';
      r.addEventListener('click', (e) => e.stopPropagation());
      links.appendChild(r);
    }
    if (proj.extraLink) {
      const ex = el('a', 'card-ext-link', `${t(proj.extraLink, 'label')} ↗`);
      ex.href = proj.extraLink.url;
      ex.target = '_blank';
      ex.rel = 'noopener noreferrer';
      ex.addEventListener('click', (e) => e.stopPropagation());
      links.appendChild(ex);
    }

    foot.appendChild(links);
    if (proj.isPrivate) {
      foot.appendChild(el('span', 'card-private', state.lang === 'id' ? 'Repo privat' : 'Private repo'));
    }
    frag.appendChild(foot);
    return frag;
  };

  const syncDeckHeight = () => {
    if (!deckStage || state.projectView !== 'deck') return;
    const topCard = deckStage.querySelector('.deck-card[data-depth="0"]');
    if (!topCard) return;
    deckStage.style.minHeight = `${Math.max(350, Math.ceil(topCard.offsetHeight)) + 48}px`;
  };

  let dragCleanup = null;
  const attachDrag = (card) => {
    if (dragCleanup) {
      dragCleanup();
      dragCleanup = null;
    }
    let startX = 0;
    let dx = 0;
    let dragging = false;
    let pointerId = null;

    const onDown = (e) => {
      if (state.isShuffling || e.button > 0 || e.target.closest('a, button')) return;
      dragging = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      dx = 0;
      card.classList.add('is-dragging');
      card.setPointerCapture?.(pointerId);
    };
    const onMove = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dx = e.clientX - startX;
      const rot = Math.max(-11, Math.min(11, dx * 0.04));
      card.style.transform = `translate3d(${dx}px, ${Math.min(14, Math.abs(dx) * 0.04)}px, 0) rotate(${rot}deg)`;
    };
    const onUp = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      card.classList.remove('is-dragging');
      card.style.transform = '';
      if (Math.abs(dx) > 90) dealStep(dx < 0 ? 1 : -1, dx < 0 ? 'left' : 'right');
      dx = 0;
    };

    card.addEventListener('pointerdown', onDown);
    card.addEventListener('pointermove', onMove);
    card.addEventListener('pointerup', onUp);
    card.addEventListener('pointercancel', onUp);
    dragCleanup = () => {
      card.removeEventListener('pointerdown', onDown);
      card.removeEventListener('pointermove', onMove);
      card.removeEventListener('pointerup', onUp);
      card.removeEventListener('pointercancel', onUp);
    };
  };

  const renderDeck = () => {
    if (!deckStage) return;
    const ids = getFilteredIds();
    deckStage.textContent = '';
    if (deckIndex) deckIndex.textContent = '';

    ids.forEach((id, idx) => {
      const proj = projectById(id);
      if (!proj) return;
      const card = el('article', `deck-card${proj.id === 'ceir-prime' ? ' is-flagship' : ''}`);
      card.dataset.projectId = proj.id;
      card.dataset.depth = String(Math.min(idx, 4));
      card.appendChild(buildCardInner(proj, false));

      if (idx === 0) attachDrag(card);
      else if (idx <= 2) card.addEventListener('click', () => bringProjectToFront(proj.id));
      deckStage.appendChild(card);

      if (deckIndex) {
        const jBtn = el('button', `deck-index-btn${idx === 0 ? ' is-active' : ''}`);
        jBtn.type = 'button';
        jBtn.appendChild(el('span', '', proj.num));
        jBtn.appendChild(document.createTextNode(proj.short));
        jBtn.addEventListener('click', () => bringProjectToFront(proj.id));
        deckIndex.appendChild(jBtn);
      }
    });

    const total = ids.length;
    if (deckCounter) deckCounter.textContent = total ? `01 / ${String(total).padStart(2, '0')}` : '00 / 00';
    if (deckIndexCount) deckIndexCount.textContent = state.lang === 'id' ? `${total} proyek` : `${total} entries`;
    if (archiveCountLabel) archiveCountLabel.textContent = state.lang === 'id' ? `${total} Studi Kasus` : `${total} Case Studies`;

    const dis = total < 2;
    if (deckPrev) deckPrev.disabled = dis;
    if (deckNext) deckNext.disabled = dis;
    if (deckShuffle) deckShuffle.disabled = dis;

    requestAnimationFrame(syncDeckHeight);
  };

  const renderGrid = () => {
    if (!projectsGridView) return;
    projectsGridView.textContent = '';
    getFilteredIds().forEach((id) => {
      const proj = projectById(id);
      if (!proj) return;
      const card = el('article', `grid-card${proj.id === 'ceir-prime' ? ' is-flagship' : ''}`);
      card.appendChild(buildCardInner(proj, true));
      projectsGridView.appendChild(card);
    });
  };

  const rotateFiltered = (dir) => {
    const ids = getFilteredIds();
    if (ids.length < 2) return;
    const rot = ids.slice();
    if (dir > 0) rot.push(rot.shift());
    else rot.unshift(rot.pop());
    const set = new Set(ids);
    let i = 0;
    state.deckOrder = state.deckOrder.map((id) => (set.has(id) ? rot[i++] : id));
  };

  const dealStep = (dir, side) => {
    if (state.isShuffling || !deckStage) return;
    if (getFilteredIds().length < 2) return;
    const topCard = deckStage.querySelector('.deck-card[data-depth="0"]');
    if (!topCard || prefersReducedMotion) {
      rotateFiltered(dir);
      renderDeck();
      return;
    }
    state.isShuffling = true;
    topCard.classList.add(side === 'left' ? 'is-exiting-left' : 'is-exiting-right');
    window.setTimeout(() => {
      rotateFiltered(dir);
      renderDeck();
      state.isShuffling = false;
    }, 320);
  };

  const bringProjectToFront = (id) => {
    if (state.isShuffling) return;
    const ids = getFilteredIds();
    const pos = ids.indexOf(id);
    if (pos <= 0) return;
    const reordered = ids.slice(pos).concat(ids.slice(0, pos));
    const set = new Set(ids);
    let i = 0;
    state.deckOrder = state.deckOrder.map((item) => (set.has(item) ? reordered[i++] : item));
    renderDeck();
  };

  const runRiffleShuffle = (randomize) => {
    if (state.isShuffling || !deckStage) return;
    const ids = getFilteredIds();
    if (ids.length < 2) {
      renderDeck();
      renderGrid();
      return;
    }

    const reorder = () => {
      if (!randomize) return;
      const copy = ids.slice();
      const prevTop = copy[0];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      if (copy.length > 1 && copy[0] === prevTop) [copy[0], copy[1]] = [copy[1], copy[0]];
      const set = new Set(ids);
      let k = 0;
      state.deckOrder = state.deckOrder.map((id) => (set.has(id) ? copy[k++] : id));
    };

    if (prefersReducedMotion || state.projectView !== 'deck') {
      reorder();
      renderDeck();
      renderGrid();
      return;
    }

    state.isShuffling = true;
    const cards = Array.from(deckStage.querySelectorAll('.deck-card')).slice(0, 5);
    cards.forEach((c, i) => c.classList.add(i % 2 === 0 ? 'is-riffle-left' : 'is-riffle-right'));

    window.setTimeout(() => {
      reorder();
      renderDeck();
      renderGrid();
      const nextCards = Array.from(deckStage.querySelectorAll('.deck-card')).slice(0, 5);
      nextCards.forEach((c, i) => c.classList.add(i % 2 === 0 ? 'is-riffle-cross-right' : 'is-riffle-cross-left'));
      window.setTimeout(() => {
        nextCards.forEach((c) => c.classList.remove('is-riffle-cross-left', 'is-riffle-cross-right'));
        state.isShuffling = false;
      }, 340);
    }, 250);
  };

  deckPrev?.addEventListener('click', () => dealStep(-1, 'right'));
  deckNext?.addEventListener('click', () => dealStep(1, 'left'));
  deckShuffle?.addEventListener('click', () => runRiffleShuffle(true));
  deckStage?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); dealStep(1, 'left'); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); dealStep(-1, 'right'); }
  });

  document.querySelectorAll('.view-btn[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.projectView = btn.dataset.view || 'deck';
      document.querySelectorAll('.view-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      if (projectDeckShell) projectDeckShell.hidden = state.projectView !== 'deck';
      if (projectsGridView) projectsGridView.hidden = state.projectView !== 'grid';
      if (state.projectView === 'deck') requestAnimationFrame(syncDeckHeight);
      else renderGrid();
    });
  });

  window.addEventListener('resize', () => {
    if (state.projectView === 'deck') syncDeckHeight();
  });

  /* ---------- 05 / TradingView Layers + 2x2 Public Repo Grid ---------- */
  const tvMap = {
    swings: document.getElementById('tvLayerSwings'),
    lines: document.getElementById('tvLayerLines'),
    zones: document.getElementById('tvLayerZones')
  };

  document.querySelectorAll('.tier-chip[data-tv-layer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.tvLayer;
      if (!key || !(key in state.tvLayers)) return;
      state.tvLayers[key] = !state.tvLayers[key];
      btn.classList.toggle('is-active', state.tvLayers[key]);
      tvMap[key]?.classList.toggle('is-hidden-layer', !state.tvLayers[key]);
    });
  });

  const publicRepoGrid = document.getElementById('publicRepoGrid');
  const renderPublicRepos = () => {
    if (!publicRepoGrid) return;
    publicRepoGrid.textContent = '';
    const repoIds = ['pik-r', 'batik-srigaya', 'wiznmusic', 'repo-manager'];
    repoIds.forEach((id, idx) => {
      const p = projectById(id);
      if (!p || !p.repo) return;
      const a = el('a', 'repo-card');
      a.href = p.repo;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';

      const top = el('div', 'repo-card-top');
      top.appendChild(el('span', 'repo-card-num mono', `0${idx + 1} · Public Repo`));
      top.appendChild(el('span', 'mono', '↗'));
      a.appendChild(top);
      a.appendChild(el('h4', '', p.short));
      a.appendChild(el('p', '', t(p, 'summary')));
      const foot = el('div', 'repo-card-foot mono');
      foot.appendChild(el('span', '', p.tech.slice(0, 3).join(' · ')));
      foot.appendChild(el('span', '', 'GitHub'));
      a.appendChild(foot);
      publicRepoGrid.appendChild(a);
    });
  };

  /* ---------- 06 / MINI ARCADE: BYTE RUNNER (HTML5 Canvas + Web Audio) ---------- */
  const canvas = document.getElementById('runnerCanvas');
  const ctx = canvas?.getContext('2d');
  const scoreEl = document.getElementById('gameScore');
  const bestEl = document.getElementById('gameBest');
  const speedEl = document.getElementById('gameSpeed');
  const sfxBtn = document.getElementById('gameSfxBtn');
  const startTopBtn = document.getElementById('gameStartTop');
  const playBtn = document.getElementById('gamePlayBtn');
  const retryBtn = document.getElementById('gameRetryBtn');
  const startOverlay = document.getElementById('gameStartOverlay');
  const overOverlay = document.getElementById('gameOverOverlay');
  const overStats = document.getElementById('gameOverStats');
  const touchDuck = document.getElementById('touchDuck');
  const touchJump = document.getElementById('touchJump');

  if (canvas && ctx) {
    const W = 1120;
    const H = 340;
    const GROUND_Y = 278;
    const BEST_KEY = 'wiznalgo_runner_best';

    let bestScore = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    if (bestEl) bestEl.textContent = String(bestScore).padStart(5, '0');

    let sfxOn = true;
    let audioCtx = null;
    const playTone = (freq, dur = 0.08, type = 'square', endFreq = null) => {
      if (!sfxOn) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, audioCtx.currentTime + dur);
        gain.gain.setValueAtTime(0.055, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + dur);
      } catch {
        // Ignore blocked audio
      }
    };

    const game = {
      status: 'idle', // idle | playing | paused | over
      score: 0,
      speed: 1.0,
      distance: 0,
      spawnTimer: 1.15,
      tokenTimer: 1.8,
      lastTime: 0,
      runPhase: 0,
      obstacles: [],
      tokens: [],
      particles: [],
      player: { x: 112, y: GROUND_Y - 52, w: 36, h: 52, vy: 0, grounded: true, ducking: false }
    };

    const syncHUD = () => {
      const s = Math.floor(game.score);
      if (scoreEl) scoreEl.textContent = String(s).padStart(5, '0');
      if (bestEl) bestEl.textContent = String(bestScore).padStart(5, '0');
      if (speedEl) speedEl.textContent = `${game.speed.toFixed(1)}x`;
      if (startTopBtn) {
        if (game.status === 'playing') startTopBtn.textContent = state.lang === 'id' ? 'Jeda' : 'Pause';
        else if (game.status === 'paused') startTopBtn.textContent = state.lang === 'id' ? 'Lanjut' : 'Resume';
        else startTopBtn.textContent = state.lang === 'id' ? 'Mulai' : 'Start';
      }
    };

    const spawnParticles = (x, y, color, count = 8) => {
      for (let i = 0; i < count; i++) {
        game.particles.push({
          x, y,
          vx: (Math.random() - 0.5) * 220,
          vy: (Math.random() - 0.7) * 220,
          life: 0.45 + Math.random() * 0.25,
          color
        });
      }
    };

    const resetGame = () => {
      game.status = 'playing';
      game.score = 0;
      game.speed = 1.0;
      game.distance = 0;
      game.spawnTimer = 0.9;
      game.tokenTimer = 1.3;
      game.obstacles = [];
      game.tokens = [];
      game.particles = [];
      game.player = { x: 112, y: GROUND_Y - 52, w: 36, h: 52, vy: 0, grounded: true, ducking: false };
      game.lastTime = performance.now();
      if (startOverlay) startOverlay.hidden = true;
      if (overOverlay) overOverlay.hidden = true;
      syncHUD();
      playTone(440, 0.09, 'triangle', 660);
    };

    const togglePause = () => {
      if (game.status === 'playing') {
        game.status = 'paused';
        syncHUD();
      } else if (game.status === 'paused') {
        game.status = 'playing';
        game.lastTime = performance.now();
        syncHUD();
      }
    };

    const doJump = () => {
      if (game.status === 'idle' || game.status === 'over') {
        resetGame();
        return;
      }
      if (game.status !== 'playing') return;
      if (game.player.grounded) {
        game.player.vy = -660;
        game.player.grounded = false;
        game.player.ducking = false;
        playTone(300, 0.11, 'square', 580);
      }
    };

    const setDuck = (active) => {
      if (game.status !== 'playing') return;
      game.player.ducking = active;
      if (active && !game.player.grounded) game.player.vy += 260;
    };

    const draw = () => {
      ctx.fillStyle = '#111314';
      ctx.fillRect(0, 0, W, H);

      // Subtle architectural grid scrolling
      const gridStep = 48;
      const offsetX = -(game.distance * 0.45) % gridStep;
      ctx.strokeStyle = 'rgba(47, 168, 155, 0.1)';
      ctx.lineWidth = 1;
      for (let x = offsetX; x < W; x += gridStep) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, GROUND_Y);
        ctx.stroke();
      }
      for (let y = 40; y < GROUND_Y; y += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Ground rule & tick marks
      ctx.strokeStyle = 'rgba(244, 243, 239, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(W, GROUND_Y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(244, 243, 239, 0.18)';
      ctx.lineWidth = 1;
      const tickOff = -(game.distance * 0.9) % 40;
      for (let x = tickOff; x < W; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, GROUND_Y + 6);
        ctx.lineTo(x + 12, GROUND_Y + 6);
        ctx.stroke();
      }

      // Tokens (<>)
      game.tokens.forEach((tk) => {
        ctx.save();
        ctx.fillStyle = 'rgba(47, 168, 155, 0.18)';
        ctx.strokeStyle = '#2fa89b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tk.x, tk.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#6ee7b7';
        ctx.font = '600 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('<>', tk.x, tk.y + 1);
        ctx.restore();
      });

      // Obstacles (BUG / ERR / 404)
      game.obstacles.forEach((ob) => {
        ctx.save();
        ctx.fillStyle = 'rgba(244, 114, 182, 0.08)';
        ctx.strokeStyle = ob.kind === 'BUG' ? '#fbbf24' : '#f87171';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 6) : ctx.rect(ob.x, ob.y, ob.w, ob.h);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = ob.kind === 'BUG' ? '#fde68a' : '#fecaca';
        ctx.font = '600 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ob.kind, ob.x + ob.w / 2, ob.y + ob.h / 2 + 1);
        ctx.restore();
      });

      // Player sprite (crisp minimal bot)
      const p = game.player;
      const drawH = p.ducking && p.grounded ? 30 : p.h;
      const drawY = p.ducking && p.grounded ? GROUND_Y - 30 : p.y;
      ctx.save();
      ctx.fillStyle = '#f4f3ef';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(p.x, drawY, p.w, drawH, 8);
      else ctx.rect(p.x, drawY, p.w, drawH);
      ctx.fill();

      // Visor / eyes
      ctx.fillStyle = '#111314';
      ctx.fillRect(p.x + 18, drawY + 10, 12, 8);
      ctx.fillStyle = '#2fa89b';
      ctx.fillRect(p.x + 21, drawY + 12, 6, 4);

      // Animated feet
      if (p.grounded && game.status === 'playing') {
        const legSwing = Math.sin(game.runPhase * 18) * 5;
        ctx.fillStyle = '#2fa89b';
        ctx.fillRect(p.x + 6 + legSwing, drawY + drawH - 2, 7, 5);
        ctx.fillRect(p.x + 22 - legSwing, drawY + drawH - 2, 7, 5);
      }
      ctx.restore();

      // Particles
      game.particles.forEach((pt) => {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = Math.max(0, pt.life * 2);
        ctx.fillRect(pt.x, pt.y, 4, 4);
      });
      ctx.globalAlpha = 1;

      if (game.status === 'paused') {
        ctx.fillStyle = 'rgba(17,19,20,0.55)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f4f3ef';
        ctx.font = '800 32px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', W / 2, H / 2);
      }
    };

    const hits = (a, b) => (
      a.x + 6 < b.x + b.w - 4 &&
      a.x + a.w - 6 > b.x + 4 &&
      a.y + 4 < b.y + b.h - 4 &&
      a.y + a.h - 4 > b.y + 4
    );

    const loop = (now) => {
      const rawDt = (now - (game.lastTime || now)) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      game.lastTime = now;

      if (game.status === 'playing') {
        game.speed = Math.min(2.3, 1 + game.score / 950);
        const vx = 410 * game.speed;
        game.distance += vx * dt;
        game.score += dt * 36 * game.speed;
        game.runPhase += dt * game.speed;

        // Physics
        const p = game.player;
        p.vy += 1780 * dt;
        p.y += p.vy * dt;
        if (p.y >= GROUND_Y - p.h) {
          p.y = GROUND_Y - p.h;
          p.vy = 0;
          p.grounded = true;
        }

        // Spawn obstacles
        game.spawnTimer -= dt;
        if (game.spawnTimer <= 0) {
          const roll = Math.random();
          if (roll < 0.28 && game.score > 90) {
            // High obstacle to duck under
            game.obstacles.push({ x: W + 30, y: GROUND_Y - 76, w: 50, h: 32, kind: '404' });
          } else if (roll < 0.65) {
            game.obstacles.push({ x: W + 30, y: GROUND_Y - 46, w: 46, h: 46, kind: 'ERR' });
          } else {
            game.obstacles.push({ x: W + 30, y: GROUND_Y - 38, w: 52, h: 38, kind: 'BUG' });
          }
          game.spawnTimer = Math.max(0.68, 1.38 - game.speed * 0.28) + Math.random() * 0.35;
        }

        // Spawn collectible tokens
        game.tokenTimer -= dt;
        if (game.tokenTimer <= 0) {
          const ty = Math.random() < 0.5 ? GROUND_Y - 110 : GROUND_Y - 62;
          game.tokens.push({ x: W + 40, y: ty });
          game.tokenTimer = 1.6 + Math.random() * 1.4;
        }

        // Move obstacles & collision
        const pBox = {
          x: p.x,
          y: p.ducking && p.grounded ? GROUND_Y - 30 : p.y,
          w: p.w,
          h: p.ducking && p.grounded ? 30 : p.h
        };

        for (let i = game.obstacles.length - 1; i >= 0; i--) {
          const ob = game.obstacles[i];
          ob.x -= vx * dt;
          if (hits(pBox, ob)) {
            game.status = 'over';
            const finalScore = Math.floor(game.score);
            if (finalScore > bestScore) {
              bestScore = finalScore;
              localStorage.setItem(BEST_KEY, String(bestScore));
            }
            if (overStats) overStats.textContent = `Score: ${finalScore} · Best: ${bestScore}`;
            if (overOverlay) overOverlay.hidden = false;
            spawnParticles(p.x + 18, pBox.y + 18, '#f87171', 14);
            playTone(190, 0.24, 'sawtooth', 85);
            syncHUD();
            break;
          }
          if (ob.x + ob.w < -20) game.obstacles.splice(i, 1);
        }

        // Move tokens & collect
        for (let i = game.tokens.length - 1; i >= 0; i--) {
          const tk = game.tokens[i];
          tk.x -= vx * dt;
          const tkBox = { x: tk.x - 16, y: tk.y - 16, w: 32, h: 32 };
          if (hits(pBox, tkBox)) {
            game.score += 25;
            spawnParticles(tk.x, tk.y, '#2fa89b', 8);
            playTone(620, 0.08, 'triangle', 920);
            game.tokens.splice(i, 1);
            continue;
          }
          if (tk.x < -30) game.tokens.splice(i, 1);
        }

        // Particles
        for (let i = game.particles.length - 1; i >= 0; i--) {
          const pt = game.particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          if (pt.life <= 0) game.particles.splice(i, 1);
        }

        syncHUD();
      }

      draw();
      requestAnimationFrame(loop);
    };

    playBtn?.addEventListener('click', resetGame);
    retryBtn?.addEventListener('click', resetGame);
    startTopBtn?.addEventListener('click', () => {
      if (game.status === 'idle' || game.status === 'over') resetGame();
      else togglePause();
    });
    sfxBtn?.addEventListener('click', () => {
      sfxOn = !sfxOn;
      sfxBtn.textContent = sfxOn ? 'SFX: ON' : 'SFX: OFF';
      sfxBtn.setAttribute('aria-pressed', String(sfxOn));
    });

    touchJump?.addEventListener('pointerdown', (e) => { e.preventDefault(); doJump(); });
    touchDuck?.addEventListener('pointerdown', (e) => { e.preventDefault(); setDuck(true); });
    touchDuck?.addEventListener('pointerup', () => setDuck(false));
    touchDuck?.addEventListener('pointerleave', () => setDuck(false));

    canvas.addEventListener('pointerdown', () => {
      if (game.status === 'playing') doJump();
    });

    document.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea, select')) return;
      if (e.key === 'p' || e.key === 'P') {
        if (game.status === 'playing' || game.status === 'paused') togglePause();
      }
      if (game.status !== 'playing') return;
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        doJump();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setDuck(true);
      }
    });

    document.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') setDuck(false);
    });

    draw();
    requestAnimationFrame(loop);
  }

  /* ---------- Tabbed 13-Item Project Dossier Modal ---------- */
  const caseDialog = document.getElementById('caseDialog');
  const caseDialogClose = document.getElementById('caseDialogClose');
  const caseDialogKicker = document.getElementById('caseDialogKicker');
  const caseDialogMark = document.getElementById('caseDialogMark');
  const caseDialogNumber = document.getElementById('caseDialogNumber');
  const caseDialogStatus = document.getElementById('caseDialogStatus');
  const caseDialogKind = document.getElementById('caseDialogKind');
  const caseDialogActions = document.getElementById('caseDialogActions');
  const caseDialogTitle = document.getElementById('caseDialogTitle');
  const caseDialogSummary = document.getElementById('caseDialogSummary');
  const caseDialogFlow = document.getElementById('caseDialogFlow');
  const caseDialogTech = document.getElementById('caseDialogTech');

  const dNodes = {
    overview: document.getElementById('dOverview'),
    background: document.getElementById('dBackground'),
    problem: document.getElementById('dProblem'),
    solution: document.getElementById('dSolution'),
    contribution: document.getElementById('dContribution'),
    architecture: document.getElementById('dArchitecture'),
    implementation: document.getElementById('dImplementation'),
    evidence: document.getElementById('dEvidence'),
    status: document.getElementById('dStatus'),
    limitations: document.getElementById('dLimitations'),
    lessons: document.getElementById('dLessons')
  };

  const setDossierTab = (tabName) => {
    state.activeDossierTab = tabName;
    document.querySelectorAll('.dossier-tab[data-dossier-tab]').forEach((tab) => {
      const active = tab.dataset.dossierTab === tabName;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.dossier-pane[data-dossier-pane]').forEach((pane) => {
      pane.hidden = pane.dataset.dossierPane !== tabName;
    });
  };

  const populateCaseModal = (proj) => {
    if (!proj) return;
    if (caseDialogKicker) caseDialogKicker.textContent = `${state.lang === 'id' ? 'Berkas Proyek' : 'Project Dossier'} · ${proj.short}`;
    if (caseDialogMark) caseDialogMark.textContent = proj.mark;
    if (caseDialogNumber) caseDialogNumber.textContent = `${proj.num} / 12`;
    if (caseDialogStatus) caseDialogStatus.textContent = t(proj, 'status');
    if (caseDialogKind) caseDialogKind.textContent = t(proj, 'kind');
    if (caseDialogTitle) caseDialogTitle.textContent = proj.title;
    if (caseDialogSummary) caseDialogSummary.textContent = t(proj, 'summary');

    if (caseDialogActions) {
      caseDialogActions.textContent = '';
      if (proj.live) {
        const a = el('a', 'primary-action', proj.id === 'swing-breakout' ? 'TradingView ↗' : (state.lang === 'id' ? 'Buka Live ↗' : 'Live Site ↗'));
        a.href = proj.live;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        caseDialogActions.appendChild(a);
      }
      if (proj.repo && !proj.isPrivate) {
        const r = el('a', '', state.lang === 'id' ? 'Kode GitHub ↗' : 'GitHub ↗');
        r.href = proj.repo;
        r.target = '_blank';
        r.rel = 'noopener noreferrer';
        caseDialogActions.appendChild(r);
      }
      if (proj.extraLink) {
        const ex = el('a', '', `${t(proj.extraLink, 'label')} ↗`);
        ex.href = proj.extraLink.url;
        ex.target = '_blank';
        ex.rel = 'noopener noreferrer';
        caseDialogActions.appendChild(ex);
      }
      if (proj.isPrivate) {
        caseDialogActions.appendChild(el('span', 'card-private', state.lang === 'id' ? 'Repositori privat' : 'Private repository'));
      }
    }

    const d = proj.dossier;
    if (dNodes.overview) dNodes.overview.textContent = t(d, 'overview');
    if (dNodes.background) dNodes.background.textContent = t(d, 'background');
    if (dNodes.problem) dNodes.problem.textContent = t(d, 'problem');
    if (dNodes.solution) dNodes.solution.textContent = t(d, 'solution');
    if (dNodes.contribution) dNodes.contribution.textContent = t(d, 'contribution');
    if (dNodes.architecture) dNodes.architecture.textContent = t(d, 'architecture');
    if (dNodes.implementation) dNodes.implementation.textContent = t(d, 'impl');
    if (dNodes.evidence) dNodes.evidence.textContent = t(d, 'evidence');
    if (dNodes.status) dNodes.status.textContent = `${t(proj, 'status')} — ${t(proj, 'note')}`;
    if (dNodes.limitations) dNodes.limitations.textContent = t(d, 'limitations');
    if (dNodes.lessons) dNodes.lessons.textContent = t(d, 'lessons');

    if (caseDialogFlow) {
      caseDialogFlow.textContent = '';
      (d.flow || []).forEach((s, i) => {
        const box = el('div', 'flow-step');
        box.appendChild(el('small', '', `0${i + 1}`));
        box.appendChild(document.createTextNode(s));
        caseDialogFlow.appendChild(box);
      });
    }

    if (caseDialogTech) {
      caseDialogTech.textContent = '';
      proj.tech.forEach((tech) => caseDialogTech.appendChild(el('span', '', tech)));
    }
  };

  function openCase(id) {
    const proj = projectById(id);
    if (!proj || !caseDialog) return;
    state.activeDossierId = id;
    populateCaseModal(proj);
    setDossierTab('overview');
    if (typeof caseDialog.showModal === 'function') caseDialog.showModal();
    else caseDialog.setAttribute('open', '');
  }

  document.querySelectorAll('.dossier-tab[data-dossier-tab]').forEach((tab) => {
    tab.addEventListener('click', () => setDossierTab(tab.dataset.dossierTab || 'overview'));
  });
  caseDialogClose?.addEventListener('click', () => caseDialog?.close());
  caseDialog?.addEventListener('click', (e) => {
    if (e.target === caseDialog) caseDialog.close();
  });
  caseDialog?.addEventListener('close', () => { state.activeDossierId = null; });

  /* ---------- Copy Buttons + Inquiry Form ---------- */
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy || '';
      let ok = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(value);
          ok = true;
        }
      } catch {
        ok = false;
      }
      if (!ok) {
        const tmp = document.createElement('textarea');
        tmp.value = value;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        try { ok = document.execCommand('copy'); } catch { ok = false; }
        document.body.removeChild(tmp);
      }
      if (ok) {
        btn.classList.add('is-copied');
        btn.textContent = state.lang === 'id' ? 'Disalin' : 'Copied';
        window.setTimeout(() => {
          btn.classList.remove('is-copied');
          btn.textContent = state.lang === 'id' ? 'Salin' : 'Copy';
        }, 1600);
      }
    });
  });

  const inqName = document.getElementById('inqName');
  const inqEmail = document.getElementById('inqEmail');
  const inqCategory = document.getElementById('inqCategory');
  const inqMessage = document.getElementById('inqMessage');
  const formFeedback = document.getElementById('formFeedback');
  const sendWaBtn = document.getElementById('sendWaBtn');
  const sendEmailBtn = document.getElementById('sendEmailBtn');

  const safeNav = (href, newTab) => {
    const a = document.createElement('a');
    a.href = href;
    if (newTab) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const validateBrief = () => {
    const name = inqName?.value.trim() || '';
    const email = inqEmail?.value.trim() || '';
    const category = inqCategory?.value || 'General Discussion';
    const message = inqMessage?.value.trim() || '';
    if (!name || !email || !message) {
      if (formFeedback) {
        formFeedback.classList.add('is-error');
        formFeedback.textContent = state.lang === 'id'
          ? 'Lengkapi nama, email, dan pesan singkat terlebih dahulu.'
          : 'Please complete your name, email, and brief message first.';
      }
      return null;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (formFeedback) {
        formFeedback.classList.add('is-error');
        formFeedback.textContent = state.lang === 'id' ? 'Format email belum valid.' : 'Please enter a valid email address.';
      }
      return null;
    }
    return { name, email, category, message };
  };

  sendWaBtn?.addEventListener('click', () => {
    const d = validateBrief();
    if (!d) return;
    const text = `Hello WiznAlgo,\nName: ${d.name}\nEmail: ${d.email}\nCategory: ${d.category}\n\n${d.message}`;
    if (formFeedback) {
      formFeedback.classList.remove('is-error');
      formFeedback.textContent = state.lang === 'id' ? 'Membuka draf WhatsApp...' : 'Opening WhatsApp draft...';
    }
    safeNav(`https://wa.me/6282233412942?text=${encodeURIComponent(text)}`, true);
  });

  sendEmailBtn?.addEventListener('click', () => {
    const d = validateBrief();
    if (!d) return;
    const subject = `[WiznAlgo Inquiry] ${d.category} — ${d.name}`;
    const body = `Name: ${d.name}\nEmail: ${d.email}\nCategory: ${d.category}\n\n${d.message}`;
    if (formFeedback) {
      formFeedback.classList.remove('is-error');
      formFeedback.textContent = state.lang === 'id' ? 'Membuka aplikasi email...' : 'Opening email draft...';
    }
    safeNav(`mailto:wisnutugas123@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, false);
  });

  /* ---------- Language Toggle ---------- */
  const languageToggle = document.getElementById('languageToggle');
  const applyLanguage = () => {
    document.documentElement.lang = state.lang;
    languageToggle?.classList.toggle('is-id', state.lang === 'id');
    document.querySelectorAll('[data-en][data-id]').forEach((node) => {
      const raw = state.lang === 'id' ? node.getAttribute('data-id') : node.getAttribute('data-en');
      if (raw === null) return;
      if (raw.includes('<em>') || raw.includes('<span class="block">')) setSafeHTML(node, raw);
      else node.textContent = raw;
    });
    if (inqMessage) {
      inqMessage.placeholder = state.lang === 'id'
        ? 'Ceritakan kebutuhan, tujuan, dan estimasi waktu Anda...'
        : 'Tell me what you want to build, your goal, and timeline...';
    }
    renderServices();
    renderJourney();
    scheduleAboutScroll();
    requestAnimationFrame(() => {
      resizeNavWater();
      positionNavGlass();
      updateHeaderSurfaceTheme();
    });
    renderSkillTabs();
    renderArsenal();
    window.WIZN_ORBIT?.setLanguage?.(state.lang);
    renderProjectFilterTabs();
    renderDeck();
    renderGrid();
    renderPublicRepos();
    if (state.activeDossierId) {
      const openProj = projectById(state.activeDossierId);
      if (openProj) populateCaseModal(openProj);
    }
  };

  languageToggle?.addEventListener('click', () => {
    state.lang = state.lang === 'en' ? 'id' : 'en';
    applyLanguage();
  });

  /* ---------- Custom Desktop Hollow Colored-Edge Cursor + Click Ring Burst ---------- */
  const CLICK_RING_COLORS = ['#2fa89b', '#60a5fa', '#a78bfa', '#f59e0b'];
  let clickColorIdx = 0;

  if (finePointer && !prefersReducedMotion) {
    const cursor = document.getElementById('customCursor');
    const cursorLabel = document.getElementById('cursorLabel');
    if (cursor) {
      let cx = -100, cy = -100, rx = -100, ry = -100, raf = null;
      const tick = () => {
        rx += (cx - rx) * 0.17;
        ry += (cy - ry) * 0.17;
        cursor.style.setProperty('--cx', `${cx.toFixed(1)}px`);
        cursor.style.setProperty('--cy', `${cy.toFixed(1)}px`);
        cursor.style.setProperty('--rx', `${rx.toFixed(1)}px`);
        cursor.style.setProperty('--ry', `${ry.toFixed(1)}px`);
        raf = requestAnimationFrame(tick);
      };
      document.addEventListener('pointermove', (e) => {
        cx = e.clientX;
        cy = e.clientY;
        cursor.classList.add('is-active');
        const target = e.target;
        let label = '';
        if (target.closest?.('.deck-card[data-depth="0"]')) {
          label = target.closest('a, button') ? 'OPEN' : 'DRAG';
        } else if (target.closest?.('#arcadeViewport')) {
          label = 'PLAY';
        } else if (target.closest?.('.orbit-canvas-mount, .orbit-pin-planet')) {
          label = 'ORBIT';
        } else if (target.closest?.('.repo-card, .grid-card, .c-card-link')) {
          label = 'VIEW';
        }
        if (cursorLabel) cursorLabel.textContent = label;
        cursor.classList.toggle('has-label', Boolean(label));
        cursor.classList.toggle('is-hovering', Boolean(target.closest?.('a, button, input, select, textarea, .deck-card[data-depth="0"], .orbit-pin')));
        if (!raf) raf = requestAnimationFrame(tick);
      }, { passive: true });

      document.addEventListener('pointerdown', (e) => {
        const hue = CLICK_RING_COLORS[clickColorIdx++ % CLICK_RING_COLORS.length];
        cursor.style.setProperty('--click-color', hue);
        cursor.style.setProperty('--ring-color', hue);
        cursor.classList.add('is-clicking');
        window.setTimeout(() => cursor.classList.remove('is-clicking'), 240);

        // Spawn hollow colored expanding click ring at cursor
        const ring = el('span', 'cursor-click-ring');
        ring.style.left = `${e.clientX}px`;
        ring.style.top = `${e.clientY}px`;
        ring.style.setProperty('--click-color', hue);
        document.body.appendChild(ring);
        window.setTimeout(() => ring.remove(), 600);
      }, { passive: true });

      document.addEventListener('pointerleave', () => cursor.classList.remove('is-active'));
    }
  }

  /* ---------- Interactive Pointer Effects (Spotlight, Tilt, Magnetic, Parallax, Ripple) ---------- */
  if (finePointer && !prefersReducedMotion) {
    const spotSelector = '.arsenal-tile, .grid-card, .repo-card, .c-card, .quick-card, .tv-panel, .brief-form';
    const tiltSelector = '.grid-card, .repo-card, .c-card';

    document.addEventListener('pointermove', (e) => {
      const spot = e.target.closest?.(spotSelector);
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty('--spot-x', `${(e.clientX - r.left).toFixed(1)}px`);
        spot.style.setProperty('--spot-y', `${(e.clientY - r.top).toFixed(1)}px`);
        spot.style.setProperty('--spot-o', '1');
      }

      const tilt = e.target.closest?.(tiltSelector);
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        tilt.classList.add('tilt-live');
        tilt.style.setProperty('--tilt-x', `${(-py * 4.5).toFixed(2)}deg`);
        tilt.style.setProperty('--tilt-y', `${(px * 5.2).toFixed(2)}deg`);
      }

      const mag = e.target.closest?.('.magnetic');
      if (mag) {
        const r = mag.getBoundingClientRect();
        const mx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        const my = (e.clientY - (r.top + r.height / 2)) * 0.22;
        mag.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0)`;
      }
    }, { passive: true });

    document.addEventListener('pointerout', (e) => {
      const spot = e.target.closest?.(spotSelector);
      if (spot && !spot.contains(e.relatedTarget)) {
        spot.style.setProperty('--spot-o', '0');
      }
      const tilt = e.target.closest?.(tiltSelector);
      if (tilt && !tilt.contains(e.relatedTarget)) {
        tilt.style.setProperty('--tilt-x', '0deg');
        tilt.style.setProperty('--tilt-y', '0deg');
      }
      const mag = e.target.closest?.('.magnetic');
      if (mag && !mag.contains(e.relatedTarget)) {
        mag.style.transform = '';
      }
    }, { passive: true });

  }

  // Click ripple feedback on primary interactive buttons
  document.addEventListener('pointerdown', (e) => {
    if (prefersReducedMotion) return;
    const btn = e.target.closest?.('.btn, .header-cta, .card-action-btn, .ctrl-btn');
    if (!btn || btn.disabled) return;
    const r = btn.getBoundingClientRect();
    const size = Math.max(r.width, r.height);
    const rip = el('span', 'click-ripple');
    rip.style.width = `${size}px`;
    rip.style.height = `${size}px`;
    rip.style.left = `${e.clientX - r.left - size / 2}px`;
    rip.style.top = `${e.clientY - r.top - size / 2}px`;
    btn.appendChild(rip);
    window.setTimeout(() => rip.remove(), 540);
  });

  /* ---------- Hero Entrance, Count-Up Stats, Lottie & Rough Notation ---------- */
  const heroRoot = document.getElementById('home');
  const markHeroReady = () => {
    heroRoot?.classList.add('hero-is-ready');
    // Trigger Rough Notation after hero text settles
    if (window.RoughNotation?.annotate && !prefersReducedMotion) {
      window.setTimeout(() => {
        document.querySelectorAll('[data-rough]').forEach((node) => {
          try {
            const ann = window.RoughNotation.annotate(node, {
              type: node.getAttribute('data-rough') || 'underline',
              color: '#2fa89b',
              strokeWidth: 4,
              padding: 2,
              animationDuration: 720
            });
            ann.show();
          } catch {
            // Ignore gracefully
          }
        });
      }, 320);
    }
  };
  window.setTimeout(markHeroReady, prefersReducedMotion ? 0 : 880);

  // Animated tabular count-up
  const countNodes = document.querySelectorAll('[data-count]');
  const animateCount = (node) => {
    const target = Number(node.dataset.count || 0);
    const pad = Number(node.dataset.pad || 0);
    if (prefersReducedMotion || !target) {
      node.textContent = String(target).padStart(pad, '0');
      return;
    }
    const start = performance.now();
    const dur = 850;
    const stepCount = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(eased * target);
      node.textContent = String(val).padStart(pad, '0');
      if (p < 1) requestAnimationFrame(stepCount);
    };
    requestAnimationFrame(stepCount);
  };

  if (countNodes.length && 'IntersectionObserver' in window) {
    const cObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        cObs.unobserve(entry.target);
      });
    }, { threshold: 0.4 });
    countNodes.forEach((n) => cObs.observe(n));
  }

  // Hero Lottie orbit animation
  const heroLottie = document.getElementById('heroLottie');
  if (heroLottie && window.lottie?.loadAnimation && !prefersReducedMotion) {
    try {
      const anim = window.lottie.loadAnimation({
        container: heroLottie,
        renderer: 'svg',
        loop: true,
        autoplay: true,
        path: 'assets/orbit-lottie.json'
      });
      anim.addEventListener('DOMLoaded', () => {
        const fb = heroLottie.querySelector('.lottie-fallback');
        if (fb) fb.style.display = 'none';
      });
    } catch {
      // Fallback SVG remains active
    }
  }

  /* ---------- Interactive Ambient 2D Canvas Mesh (Dark About & Contact Bands) ---------- */
  const initAmbientCanvas = (canvasId, sectionId) => {
    if (prefersReducedMotion) return;
    const cv = document.getElementById(canvasId);
    const sec = document.getElementById(sectionId);
    const c = cv?.getContext('2d');
    if (!cv || !sec || !c) return;

    let w = 0, h = 0, dpr = 1, active = false, rafId = null;
    const pointer = { x: -999, y: -999 };
    const nodes = [];

    const resize = () => {
      const r = sec.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, Math.floor(r.width));
      h = Math.max(1, Math.floor(r.height));
      cv.width = w * dpr;
      cv.height = h * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = w < 640 ? 22 : 44;
      nodes.length = 0;
      for (let i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.36,
          vy: (Math.random() - 0.5) * 0.36
        });
      }
    };

    const renderFrame = () => {
      if (!active) { rafId = null; return; }
      c.clearRect(0, 0, w, h);

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;

        // Soft pointer attraction ring
        const dxp = pointer.x - a.x;
        const dyp = pointer.y - a.y;
        const dp = Math.hypot(dxp, dyp);
        if (dp < 170) {
          c.strokeStyle = `rgba(47, 168, 155, ${((1 - dp / 170) * 0.42).toFixed(3)})`;
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(a.x, a.y);
          c.lineTo(pointer.x, pointer.y);
          c.stroke();
        }

        // Neighbor links
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 130) {
            c.strokeStyle = `rgba(244, 243, 239, ${((1 - dist / 130) * 0.08).toFixed(3)})`;
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(a.x, a.y);
            c.lineTo(b.x, b.y);
            c.stroke();
          }
        }

        c.fillStyle = dp < 170 ? 'rgba(47, 168, 155, 0.8)' : 'rgba(244, 243, 239, 0.24)';
        c.beginPath();
        c.arc(a.x, a.y, dp < 170 ? 2.2 : 1.4, 0, Math.PI * 2);
        c.fill();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    sec.addEventListener('pointermove', (e) => {
      const r = sec.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    }, { passive: true });

    sec.addEventListener('pointerleave', () => {
      pointer.x = -999;
      pointer.y = -999;
    });

    resize();
    window.addEventListener('resize', resize);

    if ('IntersectionObserver' in window) {
      const visObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          active = entry.isIntersecting;
          if (active && !rafId) rafId = requestAnimationFrame(renderFrame);
        });
      }, { threshold: 0.05 });
      visObs.observe(sec);
    } else {
      active = true;
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  initAmbientCanvas('aboutCanvas', 'aboutStickyStage');
  initAmbientCanvas('contactCanvas', 'contact');

  /* ---------- Guaranteed 3D-Projected Planetary Stack Fallback Engine ---------- */
  const initOrbitFallbackEngine = () => {
    if (window.WIZN_ORBIT_READY) return;
    const stage = document.getElementById('orbitStage');
    const viewport = document.getElementById('orbitViewport') || stage;
    const cv = document.getElementById('orbitFallbackCanvas');
    const labelsLayer = document.getElementById('orbitLabels');
    const mount = document.getElementById('orbitCanvasMount');
    const dockEl = document.getElementById('orbitDock');
    const dockToggle = document.getElementById('orbitDockToggle');
    const domainBar = document.getElementById('orbitDomainBar');
    const pauseBtn = document.getElementById('orbitPauseBtn');
    const splitPauseBtn = document.getElementById('orbitSplitPauseBtn');
    const resetBtn = document.getElementById('orbitResetBtn');
    const detailBox = document.getElementById('orbitDetail');
    const fallbackBox = document.getElementById('orbitFallback');
    const hintText = document.getElementById('orbitHintText');
    const fsBtn = document.getElementById('orbitFullscreenBtn');
    const fsLabel = document.getElementById('orbitFullscreenLabel');
    const splitPanel = document.getElementById('orbitSplitPanel');
    const slideDomain = document.getElementById('orbitSlideDomain');
    const slideCounter = document.getElementById('orbitSlideCounter');
    const slideClose = document.getElementById('orbitSlideClose');
    const reelWrap = document.getElementById('orbitReel');
    const reelActive = document.getElementById('orbitReelActive');
    const reelPrevItem = document.getElementById('orbitReelPrevItem');
    const reelPrevName = document.getElementById('orbitReelPrevName');
    const reelPrevTier = document.getElementById('orbitReelPrevTier');
    const reelNextItem = document.getElementById('orbitReelNextItem');
    const reelNextName = document.getElementById('orbitReelNextName');
    const reelNextTier = document.getElementById('orbitReelNextTier');
    const slideTier = document.getElementById('orbitSlideTier');
    const slideTitle = document.getElementById('orbitSlideTitle');
    const slideNote = document.getElementById('orbitSlideNote');
    const slidePrev = document.getElementById('orbitSlidePrev');
    const slideNext = document.getElementById('orbitSlideNext');
    const slideDots = document.getElementById('orbitSlideDots');
    const ctx = cv?.getContext('2d');
    if (!stage || !cv || !ctx || !labelsLayer || !DATA?.skills) return;

    if (mount) mount.style.display = 'none';
    if (fallbackBox) fallbackBox.hidden = true;
    cv.hidden = false;

    const DEFS = [
      { key: 'programming', num: '01', en: 'Programming', id: 'Pemrograman', descEn: 'Core languages powering interfaces, APIs, Android, and scripting.', descId: 'Bahasa inti untuk antarmuka, API, Android, dan skrip.', color: '#e07a5f', accent: '#f4a261', orbit: 82, speed: 0.32, angle: 0.25, r: 16, ring: false },
      { key: 'frontend', num: '02', en: 'Frontend', id: 'Frontend', descEn: 'Responsive component systems, editorial layouts, and fast builds.', descId: 'Sistem komponen responsif, tata letak editorial, dan build cepat.', color: '#2fa89b', accent: '#6ee7d8', orbit: 122, speed: 0.25, angle: 1.75, r: 14, ring: true },
      { key: 'backend', num: '03', en: 'Backend', id: 'Backend', descEn: 'REST APIs, webhook handlers, sessions, and local storage concepts.', descId: 'REST API, penerima webhook, sesi, dan penyimpanan lokal.', color: '#5b8def', accent: '#93c5fd', orbit: 164, speed: 0.19, angle: 3.1, r: 15, ring: true },
      { key: 'ai', num: '04', en: 'AI & Automation', id: 'AI & Otomasi', descEn: 'Gemini API integration, local models, and workflow orchestration.', descId: 'Integrasi API Gemini, model lokal, dan orkestrasi otomasi.', color: '#a78bfa', accent: '#ddd6fe', orbit: 206, speed: 0.14, angle: 4.5, r: 15, ring: true },
      { key: 'infra', num: '05', en: 'Infra & Tools', id: 'Infra & Alat', descEn: 'Version control, deployments, DNS, SSH, and container panels.', descId: 'Kontrol versi, deployment, DNS, SSH, dan panel kontainer.', color: '#e9c46a', accent: '#fde68a', orbit: 248, speed: 0.1, angle: 5.5, r: 16, ring: true }
    ];

    const stars = Array.from({ length: 120 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: 0.6 + Math.random() * 1.4,
      o: 0.2 + Math.random() * 0.55
    }));

    const planets = DEFS.map((d) => ({
      ...d,
      skills: DATA.skills.filter((s) => s.cat === d.key),
      moons: DATA.skills.filter((s) => s.cat === d.key).map((s, i, arr) => ({
        skill: s,
        angle: (i / Math.max(1, arr.length)) * Math.PI * 2,
        speed: 0.55 + (i % 3) * 0.18,
        dist: 48 + (i % 2) * 18 + Math.floor(i / 2) * 11,
        tilt: ((i % 3) - 1) * 0.28,
        sx: 0, sy: 0
      })),
      sx: 0, sy: 0, sr: d.r
    }));

    let activeDomain = null;
    let selectedSkill = null;
    let slideOpen = false;
    let slideIndex = 0;
    let pseudoFullscreen = false;
    let paused = prefersReducedMotion;
    let tilt = 0.44;
    let yaw = 0;
    let zoom = 1;
    let targetZoom = 1;
    let dragging = false;
    let lastX = 0, lastY = 0, moved = 0;
    let w = 800, h = 540, dpr = 1;

    const tierText = (tier) => {
      if (state.lang === 'id') return tier === 'project' ? 'Proyek nyata' : tier === 'familiar' ? 'Familiar' : 'Eksplorasi';
      return tier === 'project' ? 'Hands-on' : tier === 'familiar' ? 'Familiar' : 'Exploring';
    };

    const isStageFullscreen = () => (
      document.fullscreenElement === stage || pseudoFullscreen
    );

    const syncFullscreenState = () => {
      const active = isStageFullscreen();
      stage.classList.toggle('is-fullscreen', active);
      document.body.classList.toggle('orbit-fs-open', active);
      if (fsLabel) {
        fsLabel.textContent = active
          ? (state.lang === 'id' ? 'Keluar' : 'Exit Full')
          : (state.lang === 'id' ? 'Layar Penuh' : 'Full Screen');
      }
      if (fsBtn) fsBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      window.setTimeout(() => resize(), 30);
      window.setTimeout(() => resize(), 200);
    };

    const enterFullscreen = async () => {
      pseudoFullscreen = true;
      syncFullscreenState();
      if (typeof stage.requestFullscreen === 'function') {
        try { await stage.requestFullscreen(); } catch { /* iframe fallback stays active */ }
      }
    };

    const exitFullscreen = async () => {
      pseudoFullscreen = false;
      if (document.fullscreenElement === stage && typeof document.exitFullscreen === 'function') {
        try { await document.exitFullscreen(); } catch { /* noop */ }
      }
      syncFullscreenState();
    };

    const toggleFullscreen = () => {
      if (isStageFullscreen()) exitFullscreen();
      else enterFullscreen();
    };

    const renderReel = (direction = 0) => {
      if (!splitPanel) return;
      const isSplit = Boolean(activeDomain);
      stage.classList.toggle('is-split', isSplit);
      splitPanel.hidden = !isSplit;
      if (!isSplit) return;
      const p = planets.find((it) => it.key === activeDomain);
      if (!p || !p.skills.length) {
        stage.classList.remove('is-split');
        splitPanel.hidden = true;
        return;
      }

      const total = p.skills.length;
      slideIndex = ((slideIndex % total) + total) % total;
      const prevIdx = (slideIndex - 1 + total) % total;
      const nextIdx = (slideIndex + 1) % total;
      const skill = p.skills[slideIndex];
      const prevSkill = p.skills[prevIdx];
      const nextSkill = p.skills[nextIdx];
      selectedSkill = skill;

      splitPanel.style.setProperty('--slide-color', p.color);
      splitPanel.style.setProperty('--slide-accent', p.accent);
      if (slideDomain) slideDomain.textContent = `${p.num} · ${(state.lang === 'id' ? p.id : p.en).toUpperCase()}`;
      if (slideCounter) slideCounter.textContent = `${String(slideIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
      if (slideTier) {
        slideTier.className = `orbit-slide-tier mono tier-${skill.tier}`;
        slideTier.textContent = tierText(skill.tier);
      }
      if (slideTitle) slideTitle.textContent = skill.name;
      if (slideNote) slideNote.textContent = state.lang === 'id' ? skill.noteId : skill.noteEn;
      if (reelPrevItem) {
        reelPrevItem.hidden = total < 2;
        if (reelPrevName) reelPrevName.textContent = prevSkill?.name || '';
        if (reelPrevTier) reelPrevTier.textContent = prevSkill ? tierText(prevSkill.tier) : '';
        reelPrevItem.setAttribute('aria-label', `${state.lang === 'id' ? 'Sebelumnya' : 'Previous'}: ${prevSkill?.name || ''}`);
      }
      if (reelNextItem) {
        reelNextItem.hidden = total < 2;
        if (reelNextName) reelNextName.textContent = nextSkill?.name || '';
        if (reelNextTier) reelNextTier.textContent = nextSkill ? tierText(nextSkill.tier) : '';
        reelNextItem.setAttribute('aria-label', `${state.lang === 'id' ? 'Berikutnya' : 'Next'}: ${nextSkill?.name || ''}`);
      }
      if (slidePrev) slidePrev.textContent = state.lang === 'id' ? '↑ Sebelumnya' : '↑ Prev';
      if (slideNext) slideNext.textContent = state.lang === 'id' ? 'Berikutnya ↓' : 'Next ↓';
      if (slideClose) slideClose.setAttribute('aria-label', state.lang === 'id' ? 'Kembali ke semua planet' : 'Back to all planets');

      if (slideDots) {
        slideDots.textContent = '';
        p.skills.forEach((s, i) => {
          const dot = el('button', `orbit-slide-dot${i === slideIndex ? ' is-active' : ''}`);
          dot.type = 'button';
          dot.setAttribute('role', 'tab');
          dot.setAttribute('aria-selected', i === slideIndex ? 'true' : 'false');
          dot.setAttribute('aria-label', `${i + 1}. ${s.name}`);
          dot.addEventListener('click', () => {
            const dir = i >= slideIndex ? 1 : -1;
            slideIndex = i;
            renderReel(dir);
          });
          slideDots.appendChild(dot);
        });
      }

      if (direction !== 0 && reelActive) {
        reelActive.classList.remove('is-step-next', 'is-step-prev');
        void reelActive.offsetWidth;
        reelActive.classList.add(direction > 0 ? 'is-step-next' : 'is-step-prev');
      }
    };

    const openSlide = (domainKey, idx = 0) => {
      const p = planets.find((it) => it.key === domainKey);
      if (!p || !p.skills.length) return;
      const sameDomain = activeDomain === domainKey;
      const dir = idx >= slideIndex ? 1 : -1;
      slideIndex = ((idx % p.skills.length) + p.skills.length) % p.skills.length;
      selectedSkill = p.skills[slideIndex];
      slideOpen = true;
      if (!sameDomain) focusDomain(domainKey, slideIndex);
      else renderReel(dir);
    };

    const closeSlide = () => resetView();

    const stepSlide = (delta) => {
      if (!activeDomain) return;
      slideIndex += delta;
      renderReel(delta >= 0 ? 1 : -1);
    };

    const renderDock = () => {
      const inFs = isStageFullscreen();
      if (fsLabel) {
        fsLabel.textContent = inFs
          ? (state.lang === 'id' ? 'Keluar' : 'Exit Full')
          : (state.lang === 'id' ? 'Layar Penuh' : 'Full Screen');
      }
      if (fsBtn) fsBtn.setAttribute('aria-pressed', inFs ? 'true' : 'false');
      if (hintText) {
        hintText.textContent = state.lang === 'id'
          ? 'Seret putar · Scroll zoom · Klik planet'
          : 'Drag to orbit · Scroll to zoom · Click a planet';
      }
      const pauseLabel = paused ? (state.lang === 'id' ? 'Putar' : 'Orbit') : (state.lang === 'id' ? 'Jeda' : 'Pause');
      if (pauseBtn) pauseBtn.textContent = pauseLabel;
      if (splitPauseBtn) splitPauseBtn.textContent = pauseLabel;
      if (resetBtn) resetBtn.textContent = 'Reset';
      if (dockToggle) {
        const collapsed = dockEl?.classList.contains('is-collapsed');
        dockToggle.textContent = collapsed
          ? (state.lang === 'id' ? '▴ Tampilkan Kontrol' : '▴ Show Controls')
          : (state.lang === 'id' ? '▾ Sembunyikan Kontrol' : '▾ Hide Controls');
      }
      if (domainBar) {
        domainBar.textContent = '';
        const allBtn = el('button', `orbit-dom-btn${!activeDomain ? ' is-active' : ''}`, state.lang === 'id' ? 'Semua' : 'All Planets');
        allBtn.type = 'button';
        allBtn.addEventListener('click', () => resetView());
        domainBar.appendChild(allBtn);
        planets.forEach((p) => {
          const btn = el('button', `orbit-dom-btn${activeDomain === p.key ? ' is-active' : ''}`);
          btn.type = 'button';
          btn.style.setProperty('--dom-color', p.color);
          btn.appendChild(el('span', 'dom-swatch'));
          btn.appendChild(document.createTextNode(state.lang === 'id' ? p.id : p.en));
          btn.addEventListener('click', () => focusDomain(p.key, 0));
          domainBar.appendChild(btn);
        });
      }
      if (detailBox) {
        detailBox.textContent = '';
        detailBox.hidden = true;
      }
      renderReel();
    };

    const focusDomain = (key, startIdx = 0) => {
      const wasSplit = Boolean(activeDomain);
      activeDomain = key;
      slideOpen = true;
      const p = planets.find((it) => it.key === key);
      slideIndex = p ? Math.max(0, Math.min(p.skills.length - 1, startIdx)) : 0;
      selectedSkill = p?.skills[slideIndex] || null;
      targetZoom = 1.45;
      renderDock();
      if (!wasSplit) {
        resize();
        window.setTimeout(() => resize(), 40);
        window.setTimeout(() => resize(), 220);
      }
    };

    const handlePlanetClick = (key) => {
      if (activeDomain === key) {
        stepSlide(1);
        return;
      }
      focusDomain(key, 0);
    };

    const resetView = () => {
      activeDomain = null;
      selectedSkill = null;
      slideOpen = false;
      slideIndex = 0;
      targetZoom = 1;
      renderDock();
      resize();
      window.setTimeout(() => resize(), 40);
    };

    labelsLayer.textContent = '';
    const sunLabel = el('button', 'orbit-pin orbit-pin-sun mono', 'WIZNALGO');
    sunLabel.type = 'button';
    sunLabel.addEventListener('click', resetView);
    labelsLayer.appendChild(sunLabel);

    const pLabels = planets.map((p) => {
      const btn = el('button', 'orbit-pin orbit-pin-planet');
      btn.type = 'button';
      btn.style.setProperty('--p-color', p.color);
      btn.addEventListener('click', () => handlePlanetClick(p.key));
      labelsLayer.appendChild(btn);
      return btn;
    });

    const syncLabelText = () => {
      planets.forEach((p, idx) => {
        const b = pLabels[idx];
        b.textContent = '';
        b.appendChild(el('span', 'pin-dot'));
        b.appendChild(el('span', '', state.lang === 'id' ? p.id : p.en));
        b.appendChild(el('small', 'mono', String(p.skills.length)));
      });
    };

    const resize = () => {
      const r = viewport.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(200, Math.round(r.width));
      h = Math.max(200, Math.round(r.height));
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(resize);
      ro.observe(viewport);
      ro.observe(stage);
    }
    window.addEventListener('resize', resize);

    fsBtn?.addEventListener('click', toggleFullscreen);
    slideClose?.addEventListener('click', closeSlide);
    slidePrev?.addEventListener('click', () => stepSlide(-1));
    slideNext?.addEventListener('click', () => stepSlide(1));
    reelPrevItem?.addEventListener('click', () => stepSlide(-1));
    reelNextItem?.addEventListener('click', () => stepSlide(1));

    let lastReelWheel = 0;
    splitPanel?.addEventListener('wheel', (e) => {
      if (!activeDomain || Math.abs(e.deltaY) < 12) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lastReelWheel < 210) return;
      lastReelWheel = now;
      stepSlide(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });

    let swipeStartX = 0;
    let swipeStartY = 0;
    reelWrap?.addEventListener('pointerdown', (e) => {
      swipeStartX = e.clientX;
      swipeStartY = e.clientY;
    }, { passive: true });
    reelWrap?.addEventListener('pointerup', (e) => {
      if (!activeDomain || e.target.closest('button')) return;
      const dx = e.clientX - swipeStartX;
      const dy = e.clientY - swipeStartY;
      if (Math.abs(dy) > 36 && Math.abs(dy) >= Math.abs(dx)) stepSlide(dy < 0 ? 1 : -1);
      else if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) stepSlide(dx < 0 ? 1 : -1);
    }, { passive: true });

    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement !== stage && pseudoFullscreen) pseudoFullscreen = false;
      syncFullscreenState();
    });

    document.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (activeDomain) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); stepSlide(1); }
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); stepSlide(-1); }
        else if (e.key === 'Escape') { e.preventDefault(); resetView(); }
        return;
      }
      if (e.key === 'Escape' && isStageFullscreen()) {
        e.preventDefault();
        exitFullscreen();
      }
    });

    dockToggle?.addEventListener('click', () => { dockEl?.classList.toggle('is-collapsed'); renderDock(); });
    const togglePause = () => { paused = !paused; renderDock(); };
    pauseBtn?.addEventListener('click', togglePause);
    splitPauseBtn?.addEventListener('click', togglePause);
    resetBtn?.addEventListener('click', resetView);

    cv.addEventListener('pointerdown', (e) => { dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      moved += Math.hypot(dx, dy);
      yaw += dx * 0.008;
      tilt = Math.max(0.18, Math.min(0.95, tilt + dy * 0.005));
      lastX = e.clientX; lastY = e.clientY;
    });
    window.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      if (moved > 8) return;
      const rect = cv.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (activeDomain) {
        const p = planets.find((it) => it.key === activeDomain);
        const mIdx = p?.moons.findIndex((m) => Math.hypot(px - m.sx, py - m.sy) < 22);
        if (p && mIdx >= 0) { openSlide(p.key, mIdx); return; }
        const cx = w * 0.5;
        const cy = h * 0.52;
        const pr = (p?.r || 16) * 2.55 * (Math.min(w, h) / 470 * zoom);
        if (p && Math.hypot(px - cx, py - cy) < Math.max(36, pr + 14)) {
          handlePlanetClick(p.key);
          return;
        }
      }
      const hitPlanet = planets.find((p) => Math.hypot(px - p.sx, py - p.sy) < Math.max(24, p.sr + 10));
      if (hitPlanet) handlePlanetClick(hitPlanet.key);
    });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      targetZoom = Math.max(0.75, Math.min(2.3, targetZoom - e.deltaY * 0.001));
    }, { passive: false });

    const drawSphere = (x, y, r, baseHex, accentHex) => {
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, accentHex);
      g.addColorStop(0.55, baseHex);
      g.addColorStop(1, '#090c0e');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const fitScale = () => Math.min(w, h) / 600 * zoom;
    const drawFrame = () => {
      zoom += (targetZoom - zoom) * 0.08;
      ctx.fillStyle = '#0c1012';
      ctx.fillRect(0, 0, w, h);

      stars.forEach((st) => {
        ctx.fillStyle = `rgba(229,231,235,${st.o})`;
        ctx.fillRect(st.x * w, st.y * h, st.s, st.s);
      });

      const cx = w * 0.5;
      const cy = activeDomain ? h * 0.52 : h * 0.44;
      const sc = activeDomain ? (Math.min(w, h) / 470 * zoom) : fitScale();

      if (activeDomain) {
        const p = planets.find((it) => it.key === activeDomain);
        sunLabel.hidden = true;
        pLabels.forEach((b) => { b.hidden = true; });
        if (p) {
          const pr = p.r * 2.55 * sc;
          p.moons.forEach((m) => {
            if (!paused) m.angle += 0.012 * m.speed;
            const rx = m.dist * 1.25 * sc;
            const ry = rx * Math.max(0.28, tilt * 0.72);
            ctx.strokeStyle = `${p.accent}55`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, m.tilt, 0, Math.PI * 2);
            ctx.stroke();

            const lx = Math.cos(m.angle) * rx;
            const ly = Math.sin(m.angle) * ry;
            const mx = cx + lx * Math.cos(m.tilt) - ly * Math.sin(m.tilt);
            const my = cy + lx * Math.sin(m.tilt) + ly * Math.cos(m.tilt);
            m.sx = mx; m.sy = my;
            const isSel = selectedSkill?.name === m.skill.name;
            drawSphere(mx, my, isSel ? 9 : 6.5, p.color, isSel ? '#ffffff' : p.accent);
            if (m.skill.tier === 'exploring') {
              ctx.strokeStyle = '#67e8f9';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(mx - 12, my);
              ctx.lineTo(mx + 12, my);
              ctx.stroke();
            }
            ctx.font = '500 10.5px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = isSel ? '#2fa89b' : '#e5e7eb';
            ctx.fillText(m.skill.name, mx, my - 12);
          });
          if (p.ring) {
            ctx.strokeStyle = `${p.accent}88`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(cx, cy, pr * 1.65, pr * 0.56, -0.18, 0, Math.PI * 2);
            ctx.stroke();
          }
          drawSphere(cx, cy, pr, p.color, p.accent);
        }
      } else {
        sunLabel.hidden = false;
        sunLabel.style.transform = `translate3d(${cx}px, ${cy - 34 * sc}px, 0) translate(-50%, -100%)`;
        const glow = ctx.createRadialGradient(cx, cy, 8 * sc, cx, cy, 62 * sc);
        glow.addColorStop(0, 'rgba(254,240,138,0.48)');
        glow.addColorStop(0.5, 'rgba(47,168,155,0.16)');
        glow.addColorStop(1, 'rgba(12,16,18,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, 62 * sc, 0, Math.PI * 2);
        ctx.fill();
        drawSphere(cx, cy, 26 * sc, '#f59e0b', '#fef08a');

        planets.forEach((p, idx) => {
          if (!paused) p.angle += 0.01 * p.speed;
          const rx = p.orbit * sc;
          const ry = rx * tilt;
          ctx.strokeStyle = `${p.color}55`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          const a = p.angle + yaw;
          const px = cx + Math.cos(a) * rx;
          const py = cy + Math.sin(a) * ry;
          const depth = 0.8 + (Math.sin(a) + 1) * 0.16;
          p.sx = px; p.sy = py; p.sr = p.r * sc * depth;
          if (p.ring) {
            ctx.strokeStyle = `${p.accent}88`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(px, py, p.sr * 1.65, p.sr * 0.52, -0.2, 0, Math.PI * 2);
            ctx.stroke();
          }
          drawSphere(px, py, p.sr, p.color, p.accent);
          const lbl = pLabels[idx];
          lbl.hidden = false;
          lbl.style.transform = `translate3d(${px.toFixed(1)}px, ${(py - p.sr - 8).toFixed(1)}px, 0) translate(-50%, -100%)`;
        });
      }
      requestAnimationFrame(drawFrame);
    };

    window.WIZN_ORBIT = {
      focusDomain: (k) => (k === 'all' ? resetView() : focusDomain(k)),
      resetView,
      refreshSize: resize,
      setLanguage: () => { syncLabelText(); renderDock(); }
    };
    window.WIZN_ORBIT_READY = true;
    syncLabelText();
    renderDock();
    requestAnimationFrame(drawFrame);
  };

  window.addEventListener('wizn:orbit-fallback', initOrbitFallbackEngine, { once: true });
  window.setTimeout(initOrbitFallbackEngine, 1400);

  /* ---------- Init ---------- */
  applyLanguage();
})();
