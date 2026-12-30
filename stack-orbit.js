/* Lightweight interactive 3D planetary Stack Arsenal powered by local Three.js */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const bootOrbit = () => {
  const mount = document.getElementById('orbitCanvasMount');
  const stage = document.getElementById('orbitStage');
  const viewport = document.getElementById('orbitViewport') || stage;
  const labelsLayer = document.getElementById('orbitLabels');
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

  if (!mount || !stage || !labelsLayer || window.WIZN_ORBIT_READY) return;

  const DATA = window.WIZN_DATA;
  if (!DATA || !Array.isArray(DATA.skills)) {
    window.setTimeout(bootOrbit, 120);
    return;
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lang = document.documentElement.lang === 'id' ? 'id' : 'en';

  const PLANET_DEFS = [
    {
      key: 'programming',
      num: '01',
      en: 'Programming',
      id: 'Pemrograman',
      descEn: 'Core languages powering interfaces, APIs, Android, and scripting.',
      descId: 'Bahasa inti untuk antarmuka, API, Android, dan skrip.',
      color: '#e07a5f',
      accent: '#f4a261',
      bandColors: ['#b8543d', '#e07a5f', '#f4b183', '#8c3d2d'],
      radius: 1.28,
      orbitRadius: 6.2,
      orbitSpeed: 0.24,
      orbitTilt: 0.08,
      phase: 0.35,
      ring: false,
      satKind: 'moon'
    },
    {
      key: 'frontend',
      num: '02',
      en: 'Frontend',
      id: 'Frontend',
      descEn: 'Responsive component systems, editorial layouts, and fast builds.',
      descId: 'Sistem komponen responsif, tata letak editorial, dan build cepat.',
      color: '#2fa89b',
      accent: '#6ee7d8',
      bandColors: ['#175953', '#2fa89b', '#69d2c5', '#1d7d72'],
      radius: 1.12,
      orbitRadius: 9.4,
      orbitSpeed: 0.19,
      orbitTilt: -0.06,
      phase: 1.85,
      ring: true,
      ringInner: 1.5,
      ringOuter: 1.98,
      satKind: 'moon'
    },
    {
      key: 'backend',
      num: '03',
      en: 'Backend',
      id: 'Backend',
      descEn: 'REST APIs, webhook handlers, sessions, and local storage concepts.',
      descId: 'REST API, penerima webhook, sesi, dan penyimpanan lokal.',
      color: '#5b8def',
      accent: '#93c5fd',
      bandColors: ['#2a4c91', '#5b8def', '#89b4fa', '#1e3566'],
      radius: 1.24,
      orbitRadius: 12.8,
      orbitSpeed: 0.145,
      orbitTilt: 0.1,
      phase: 3.3,
      ring: true,
      ringInner: 1.62,
      ringOuter: 2.2,
      satKind: 'mixed'
    },
    {
      key: 'ai',
      num: '04',
      en: 'AI & Automation',
      id: 'AI & Otomasi',
      descEn: 'Gemini API integration, local models, and workflow orchestration.',
      descId: 'Integrasi API Gemini, model lokal, dan orkestrasi otomasi.',
      color: '#a78bfa',
      accent: '#ddd6fe',
      bandColors: ['#4c3599', '#7c5ce0', '#a78bfa', '#342469'],
      radius: 1.2,
      orbitRadius: 16.2,
      orbitSpeed: 0.115,
      orbitTilt: -0.09,
      phase: 4.75,
      ring: true,
      ringInner: 1.55,
      ringOuter: 2.08,
      dualRing: true,
      satKind: 'satellite'
    },
    {
      key: 'infra',
      num: '05',
      en: 'Infra & Tools',
      id: 'Infra & Alat',
      descEn: 'Version control, deployments, DNS, SSH, and container panels.',
      descId: 'Kontrol versi, deployment, DNS, SSH, dan panel kontainer.',
      color: '#e9c46a',
      accent: '#fde68a',
      bandColors: ['#9d7a2d', '#d9b154', '#f2d98c', '#6e5620'],
      radius: 1.26,
      orbitRadius: 19.6,
      orbitSpeed: 0.088,
      orbitTilt: 0.07,
      phase: 5.72,
      ring: true,
      ringInner: 1.66,
      ringOuter: 2.38,
      satKind: 'mixed'
    }
  ];

  // Software WebGL probe (only scales rendering cost, never alters content/logic)
  const isSoftwareGl = (() => {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  })();

  const hasWebGL = (() => {
    try {
      const c = document.createElement('canvas');
      return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch {
      return false;
    }
  })();

  if (!hasWebGL) {
    window.WIZN_ORBIT_READY = false;
    window.dispatchEvent(new Event('wizn:orbit-fallback'));
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false
    });
  } catch {
    window.WIZN_ORBIT_READY = false;
    window.dispatchEvent(new Event('wizn:orbit-fallback'));
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = false;
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1012');
  scene.fog = new THREE.FogExp2('#0c1012', 0.011);

  // Studio environment reflections (safely guarded for restricted WebGL contexts)
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  } catch {
    // Lighting rig still illuminates planets clearly without PMREM
  }

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.2, 220);
  const DEFAULT_CAM_POS = new THREE.Vector3(0, 15.8, 33.5);
  const DEFAULT_CAM_TARGET = new THREE.Vector3(0, 0, 0);
  camera.position.copy(DEFAULT_CAM_POS);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 4.6;
  controls.maxDistance = 68;
  controls.maxPolarAngle = Math.PI * 0.88;
  controls.minPolarAngle = Math.PI * 0.12;
  controls.target.copy(DEFAULT_CAM_TARGET);

  // Balanced 3-point + solar lighting
  const hemi = new THREE.HemisphereLight('#a9c8e8', '#1f2326', 0.55);
  scene.add(hemi);

  const sunLight = new THREE.PointLight('#fff1d6', 2.8, 120, 0.45);
  sunLight.position.set(0, 0, 0);
  scene.add(sunLight);

  const keyLight = new THREE.DirectionalLight('#fff5e6', 1.15);
  keyLight.position.set(22, 34, 24);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#2fa89b', 0.85);
  rimLight.position.set(-28, -10, -24);
  scene.add(rimLight);

  // Procedural CanvasTexture builders (SRGBColorSpace, max anisotropy)
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const texturesToDispose = [];
  const geometriesToDispose = [];
  const materialsToDispose = [];

  const trackGeo = (g) => { geometriesToDispose.push(g); return g; };
  const trackMat = (m) => { materialsToDispose.push(m); return m; };
  const trackTex = (t) => { texturesToDispose.push(t); return t; };

  const createSunTexture = () => {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(0.5, '#fef08a');
    grad.addColorStop(1, '#d97706');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      const r = 6 + Math.random() * 24;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const bright = i % 3 === 0;
      g.addColorStop(0, bright ? 'rgba(255,252,225,0.48)' : 'rgba(217,119,6,0.34)');
      g.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return trackTex(tex);
  };

  const createPlanetTexture = (bands, seed) => {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, bands[3]);
    grad.addColorStop(0.28, bands[0]);
    grad.addColorStop(0.52, bands[1]);
    grad.addColorStop(0.75, bands[2]);
    grad.addColorStop(1, bands[3]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle atmospheric/continental bands
    for (let i = 0; i < 18; i++) {
      const y = (i / 18) * 256;
      const h = 4 + ((i * 37 + seed * 19) % 14);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, y, 512, h);
    }
    for (let i = 0; i < 42; i++) {
      const x = ((i * 97 + seed * 53) % 512);
      const y = ((i * 61 + seed * 29) % 256);
      const rx = 14 + ((i * 17) % 34);
      const ry = 5 + ((i * 11) % 12);
      ctx.fillStyle = i % 3 === 0 ? bands[2] : bands[3];
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return trackTex(tex);
  };

  const createRingTexture = (hex) => {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 16;
    const ctx = cv.getContext('2d');
    const c = new THREE.Color(hex);
    for (let x = 0; x < 256; x++) {
      const t = x / 255;
      const alpha = Math.sin(t * Math.PI) * (0.18 + 0.55 * (0.5 + 0.5 * Math.sin(t * 28))) * (t > 0.42 && t < 0.49 ? 0.15 : 1);
      ctx.fillStyle = `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, ${alpha.toFixed(3)})`;
      ctx.fillRect(x, 0, 1, 16);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return trackTex(tex);
  };

  // Lightweight starfield (single Points object)
  const starCount = 460;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 52 + Math.random() * 75;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) * 0.72;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = trackMat(new THREE.PointsMaterial({
    color: '#e5e7eb',
    size: 0.24,
    transparent: true,
    opacity: 0.62,
    sizeAttenuation: true,
    depthWrite: false
  }));
  scene.add(new THREE.Points(starGeo, starMat));

  // Central Sun: WiznAlgo Core (composite 4-part group)
  const sunGroup = new THREE.Group();
  const sunCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.35, 32, 24)),
    trackMat(new THREE.MeshBasicMaterial({ map: createSunTexture() }))
  );
  sunGroup.add(sunCore);

  const sunCorona = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.95, 24, 18)),
    trackMat(new THREE.MeshBasicMaterial({
      color: '#2fa89b',
      transparent: true,
      opacity: 0.14,
      side: THREE.BackSide,
      depthWrite: false
    }))
  );
  sunGroup.add(sunCorona);

  const sunRingA = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(3.45, 0.032, 10, 72)),
    trackMat(new THREE.MeshStandardMaterial({
      color: '#2fa89b',
      metalness: 0.85,
      roughness: 0.24,
      emissive: '#134e4a',
      emissiveIntensity: 0.45
    }))
  );
  sunRingA.rotation.x = Math.PI * 0.44;
  sunGroup.add(sunRingA);

  const sunRingB = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.05, 0.018, 8, 72)),
    trackMat(new THREE.MeshStandardMaterial({
      color: '#e9c46a',
      metalness: 0.9,
      roughness: 0.22
    }))
  );
  sunRingB.rotation.x = Math.PI * 0.6;
  sunRingB.rotation.y = Math.PI * 0.22;
  sunGroup.add(sunRingB);

  scene.add(sunGroup);

  // Reusable satellite builder (solar-wing probe vs cratered moon)
  const sharedSatBodyGeo = trackGeo(new THREE.OctahedronGeometry(0.16, 0));
  const sharedSatWingGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.03, 0.14));
  const sharedMoonGeo = trackGeo(new THREE.SphereGeometry(0.2, 18, 14));
  const sharedWingMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#2fa89b',
    metalness: 0.85,
    roughness: 0.2,
    emissive: '#0f3d38',
    emissiveIntensity: 0.35
  }));

  const createSatelliteMesh = (skill, def, index) => {
    const isProbe = skill.tier === 'exploring' || def.satKind === 'satellite' && index % 2 === 1;
    const holder = new THREE.Group();
    const scale = skill.tier === 'project' ? 1.18 : skill.tier === 'familiar' ? 0.98 : 0.88;

    const colorHex = skill.tier === 'project'
      ? def.accent
      : skill.tier === 'familiar'
        ? '#cbd5e1'
        : '#67e8f9';

    if (isProbe) {
      const body = new THREE.Mesh(
        sharedSatBodyGeo,
        trackMat(new THREE.MeshStandardMaterial({
          color: '#e2e8f0',
          metalness: 0.92,
          roughness: 0.18,
          emissive: colorHex,
          emissiveIntensity: 0.25
        }))
      );
      const wing = new THREE.Mesh(sharedSatWingGeo, sharedWingMat);
      holder.add(body, wing);
      holder.scale.setScalar(scale * 0.95);
    } else {
      const moon = new THREE.Mesh(
        sharedMoonGeo,
        trackMat(new THREE.MeshStandardMaterial({
          color: colorHex,
          metalness: skill.tier === 'project' ? 0.35 : 0.15,
          roughness: skill.tier === 'project' ? 0.42 : 0.68,
          emissive: colorHex,
          emissiveIntensity: skill.tier === 'project' ? 0.18 : 0.08
        }))
      );
      holder.add(moon);
      holder.scale.setScalar(scale);
    }

    // Invisible larger hit proxy for effortless clicking
    const hit = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.46, 8, 8)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hit.userData = { type: 'moon', domainKey: def.key, skill };
    holder.add(hit);

    return { holder, hit, isProbe };
  };

  // Build planets, orbits, moons, and crisp DOM projected labels
  const planetRecords = [];
  const clickableMeshes = [];
  const domLabels = [];

  const createLabelEl = (cls, text, onClick) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls;
    btn.textContent = text;
    if (onClick) btn.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    labelsLayer.appendChild(btn);
    return btn;
  };

  // Central sun label
  const sunLabelEl = createLabelEl('orbit-pin orbit-pin-sun mono', 'WIZNALGO', () => resetView());
  domLabels.push({ el: sunLabelEl, type: 'sun' });

  PLANET_DEFS.forEach((def, idx) => {
    const skills = DATA.skills.filter((s) => s.cat === def.key);

    // Main orbit ring around sun
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.z = def.orbitTilt;
    const orbitPts = [];
    const segs = 128;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      orbitPts.push(new THREE.Vector3(Math.cos(a) * def.orbitRadius, 0, Math.sin(a) * def.orbitRadius));
    }
    const orbitGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(orbitPts));
    const orbitMat = trackMat(new THREE.LineBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: 0.28
    }));
    const orbitLine = new THREE.Line(orbitGeo, orbitMat);
    orbitGroup.add(orbitLine);
    scene.add(orbitGroup);

    // Planet group positioned along its orbit
    const planetRoot = new THREE.Group();
    orbitGroup.add(planetRoot);

    const planetBodyGroup = new THREE.Group();
    planetRoot.add(planetBodyGroup);

    // Primary planet sphere with procedural surface
    const surface = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(def.radius, 32, 24)),
      trackMat(new THREE.MeshStandardMaterial({
        map: createPlanetTexture(def.bandColors, idx + 1),
        roughness: 0.56,
        metalness: 0.14
      }))
    );
    planetBodyGroup.add(surface);

    // Atmosphere rim shell
    const atmos = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(def.radius * 1.13, 24, 18)),
      trackMat(new THREE.MeshBasicMaterial({
        color: def.accent,
        transparent: true,
        opacity: 0.11,
        side: THREE.BackSide,
        depthWrite: false
      }))
    );
    planetBodyGroup.add(atmos);

    // Optional planetary rings
    if (def.ring) {
      const rGeo = trackGeo(new THREE.RingGeometry(def.ringInner, def.ringOuter, 64));
      const uv = rGeo.attributes.uv;
      const pos = rGeo.attributes.position;
      for (let i = 0; i < uv.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const dist = Math.hypot(vx, vy);
        uv.setXY(i, (dist - def.ringInner) / (def.ringOuter - def.ringInner), 0.5);
      }
      const rMat = trackMat(new THREE.MeshBasicMaterial({
        map: createRingTexture(def.accent),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      }));
      const ringMesh = new THREE.Mesh(rGeo, rMat);
      ringMesh.rotation.x = Math.PI * 0.44;
      planetBodyGroup.add(ringMesh);

      if (def.dualRing) {
        const ring2 = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(def.radius * 1.55, 0.016, 8, 64)),
          trackMat(new THREE.MeshStandardMaterial({
            color: def.accent,
            metalness: 0.85,
            roughness: 0.25
          }))
        );
        ring2.rotation.x = -Math.PI * 0.36;
        ring2.rotation.y = Math.PI * 0.22;
        planetBodyGroup.add(ring2);
      }
    }

    // Invisible click target slightly larger than sphere
    const hitSphere = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(def.radius * 1.48, 12, 12)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitSphere.userData = { type: 'planet', domainKey: def.key };
    planetRoot.add(hitSphere);
    clickableMeshes.push(hitSphere);

    // Moon / Satellite system orbiting this planet
    const moons = [];
    const count = skills.length;
    skills.forEach((skill, sIdx) => {
      const baseDist = def.radius + 1.05 + (sIdx % 3) * 0.42 + Math.floor(sIdx / 3) * 0.24;
      const tiltX = ((sIdx % 2 === 0 ? 1 : -1) * (0.14 + (sIdx % 3) * 0.14));
      const tiltZ = ((sIdx % 3) - 1) * 0.18;

      const moonOrbit = new THREE.Group();
      moonOrbit.rotation.x = tiltX;
      moonOrbit.rotation.z = tiltZ;

      const mPts = [];
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        mPts.push(new THREE.Vector3(Math.cos(a) * baseDist, 0, Math.sin(a) * baseDist));
      }
      const mLineMat = trackMat(new THREE.LineBasicMaterial({
        color: def.accent,
        transparent: true,
        opacity: 0.14
      }));
      const mLine = new THREE.Line(trackGeo(new THREE.BufferGeometry().setFromPoints(mPts)), mLineMat);
      moonOrbit.add(mLine);

      const { holder, hit } = createSatelliteMesh(skill, def, sIdx);
      moonOrbit.add(holder);
      clickableMeshes.push(hit);
      planetRoot.add(moonOrbit);

      const labelEl = createLabelEl(
        'orbit-pin orbit-pin-moon mono',
        skill.name,
        () => openSlide(def.key, sIdx)
      );
      labelEl.dataset.tier = skill.tier;
      labelEl.hidden = true;
      domLabels.push({ el: labelEl, type: 'moon', domainKey: def.key, skill });

      moons.push({
        skill,
        holder,
        mLineMat,
        labelEl,
        baseDist,
        speed: 0.42 + (sIdx % 4) * 0.14,
        phase: (sIdx / Math.max(1, count)) * Math.PI * 2
      });
    });

    const pLabelEl = createLabelEl(
      'orbit-pin orbit-pin-planet',
      '',
      () => handlePlanetClick(def.key)
    );
    pLabelEl.style.setProperty('--p-color', def.color);
    domLabels.push({ el: pLabelEl, type: 'planet', domainKey: def.key });

    planetRecords.push({
      def,
      skills,
      orbitGroup,
      orbitMat,
      planetRoot,
      planetBodyGroup,
      angle: def.phase,
      moons,
      labelEl: pLabelEl,
      moonSpread: 1
    });
  });

  // Interaction & Camera transition state
  let activeDomain = null; // null = overview
  let selectedSkill = null;
  let slideOpen = false;
  let slideIndex = 0;
  let pseudoFullscreen = false;
  let isPaused = prefersReducedMotion;
  let isVisible = true;
  let hoverDomain = null;
  let transitionActive = false;
  let camGoalPos = DEFAULT_CAM_POS.clone();
  let camGoalTarget = DEFAULT_CAM_TARGET.clone();

  // Pre-allocated math helpers (zero GC in loop)
  const _worldPos = new THREE.Vector3();
  const _proj = new THREE.Vector3();
  const _offset = new THREE.Vector3();
  const _mouse = new THREE.Vector2();
  const _raycaster = new THREE.Raycaster();
  const _prevPlanetPos = new THREE.Vector3();
  const _deltaVec = new THREE.Vector3();

  const updateLabelsCopy = () => {
    planetRecords.forEach((rec) => {
      rec.labelEl.textContent = '';
      const dot = document.createElement('span');
      dot.className = 'pin-dot';
      rec.labelEl.appendChild(dot);
      const name = document.createElement('span');
      name.textContent = lang === 'id' ? rec.def.id : rec.def.en;
      rec.labelEl.appendChild(name);
      const cnt = document.createElement('small');
      cnt.className = 'mono';
      cnt.textContent = String(rec.skills.length);
      rec.labelEl.appendChild(cnt);
    });

    const inFs = isStageFullscreen();
    if (fsLabel) {
      fsLabel.textContent = inFs
        ? (lang === 'id' ? 'Keluar' : 'Exit Full')
        : (lang === 'id' ? 'Layar Penuh' : 'Full Screen');
    }
    if (fsBtn) {
      fsBtn.setAttribute('aria-pressed', inFs ? 'true' : 'false');
    }

    if (hintText) {
      hintText.textContent = lang === 'id'
        ? 'Seret putar · Scroll zoom · Klik planet'
        : 'Drag to orbit · Scroll to zoom · Click a planet';
    }
    const pauseLabel = isPaused
      ? (lang === 'id' ? 'Putar' : 'Orbit')
      : (lang === 'id' ? 'Jeda' : 'Pause');
    if (pauseBtn) pauseBtn.textContent = pauseLabel;
    if (splitPauseBtn) splitPauseBtn.textContent = pauseLabel;
    if (resetBtn) {
      resetBtn.textContent = lang === 'id' ? 'Reset' : 'Reset';
    }
    if (dockToggle) {
      const collapsed = dockEl?.classList.contains('is-collapsed');
      dockToggle.textContent = collapsed
        ? (lang === 'id' ? '▴ Tampilkan Kontrol' : '▴ Show Controls')
        : (lang === 'id' ? '▾ Sembunyikan Kontrol' : '▾ Hide Controls');
    }
    renderDomainBar();
    renderDetail();
    renderReel();
  };

  const tierText = (tier) => {
    if (lang === 'id') return tier === 'project' ? 'Proyek nyata' : tier === 'familiar' ? 'Familiar' : 'Eksplorasi';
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
        ? (lang === 'id' ? 'Keluar' : 'Exit Full')
        : (lang === 'id' ? 'Layar Penuh' : 'Full Screen');
    }
    if (fsBtn) fsBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    window.setTimeout(() => handleResize(), 30);
    window.setTimeout(() => handleResize(), 200);
  };

  const enterFullscreen = async () => {
    pseudoFullscreen = true;
    syncFullscreenState();
    if (typeof stage.requestFullscreen === 'function') {
      try {
        await stage.requestFullscreen();
      } catch {
        // Sandboxed iframe fallback stays active via pseudoFullscreen
      }
    }
  };

  const exitFullscreen = async () => {
    pseudoFullscreen = false;
    if (document.fullscreenElement === stage && typeof document.exitFullscreen === 'function') {
      try {
        await document.exitFullscreen();
      } catch {
        // noop
      }
    }
    syncFullscreenState();
  };

  const toggleFullscreen = () => {
    if (isStageFullscreen()) exitFullscreen();
    else enterFullscreen();
  };

  const renderDomainBar = () => {
    if (!domainBar) return;
    domainBar.textContent = '';

    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = `orbit-dom-btn${activeDomain === null ? ' is-active' : ''}`;
    allBtn.textContent = lang === 'id' ? 'Semua' : 'All Planets';
    allBtn.addEventListener('click', () => resetView());
    domainBar.appendChild(allBtn);

    planetRecords.forEach((rec) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `orbit-dom-btn${activeDomain === rec.def.key ? ' is-active' : ''}`;
      btn.style.setProperty('--dom-color', rec.def.color);
      const sw = document.createElement('span');
      sw.className = 'dom-swatch';
      btn.appendChild(sw);
      btn.appendChild(document.createTextNode(lang === 'id' ? rec.def.id : rec.def.en));
      btn.addEventListener('click', () => focusDomain(rec.def.key));
      domainBar.appendChild(btn);
    });
  };

  const renderDetail = () => {
    if (!detailBox) return;
    detailBox.textContent = '';

    if (!activeDomain) {
      detailBox.hidden = true;
      return;
    }

    const rec = planetRecords.find((r) => r.def.key === activeDomain);
    if (!rec) {
      detailBox.hidden = true;
      return;
    }

    detailBox.hidden = false;

    const head = document.createElement('div');
    head.className = 'orbit-detail-head';

    const titleRow = document.createElement('div');
    titleRow.className = 'orbit-detail-title-row';
    const kicker = document.createElement('span');
    kicker.className = 'orbit-detail-kicker mono';
    kicker.textContent = `${rec.def.num} · ${rec.skills.length} ${lang === 'id' ? 'satelit' : 'moons'}`;
    const title = document.createElement('h3');
    title.style.color = rec.def.accent;
    title.textContent = lang === 'id' ? rec.def.id : rec.def.en;
    titleRow.append(kicker, title);

    const actions = document.createElement('div');
    actions.className = 'orbit-detail-actions';

    const slideBtn = document.createElement('button');
    slideBtn.type = 'button';
    slideBtn.className = 'orbit-ctrl-btn is-accent mono';
    slideBtn.textContent = lang === 'id' ? 'Mode Slide ▸' : 'Slide Mode ▸';
    slideBtn.addEventListener('click', () => {
      const idx = Math.max(0, rec.skills.findIndex((s) => s.name === selectedSkill?.name));
      openSlide(rec.def.key, idx);
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'orbit-ctrl-btn mono';
    closeBtn.textContent = lang === 'id' ? '← Semua' : '← All';
    closeBtn.addEventListener('click', () => resetView());

    actions.append(slideBtn, closeBtn);
    head.append(titleRow, actions);
    detailBox.appendChild(head);

    const chipRow = document.createElement('div');
    chipRow.className = 'orbit-moon-row';
    rec.skills.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `orbit-moon-chip${selectedSkill?.name === s.name ? ' is-selected' : ''}`;
      btn.dataset.tier = s.tier;
      btn.textContent = s.name;
      btn.addEventListener('click', () => openSlide(rec.def.key, idx));
      chipRow.appendChild(btn);
    });
    detailBox.appendChild(chipRow);
  };

  const renderReel = (direction = 0) => {
    if (!splitPanel) return;
    const isSplit = Boolean(activeDomain);
    stage.classList.toggle('is-split', isSplit);
    splitPanel.hidden = !isSplit;
    if (!isSplit) return;

    const rec = planetRecords.find((r) => r.def.key === activeDomain);
    if (!rec || !rec.skills.length) {
      stage.classList.remove('is-split');
      splitPanel.hidden = true;
      return;
    }

    const total = rec.skills.length;
    slideIndex = ((slideIndex % total) + total) % total;
    const prevIdx = (slideIndex - 1 + total) % total;
    const nextIdx = (slideIndex + 1) % total;
    const skill = rec.skills[slideIndex];
    const prevSkill = rec.skills[prevIdx];
    const nextSkill = rec.skills[nextIdx];
    selectedSkill = skill;

    splitPanel.style.setProperty('--slide-color', rec.def.color);
    splitPanel.style.setProperty('--slide-accent', rec.def.accent);

    if (slideDomain) {
      slideDomain.textContent = `${rec.def.num} · ${(lang === 'id' ? rec.def.id : rec.def.en).toUpperCase()}`;
    }
    if (slideCounter) {
      slideCounter.textContent = `${String(slideIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    }
    if (slideTier) {
      slideTier.className = `orbit-slide-tier mono tier-${skill.tier}`;
      slideTier.textContent = tierText(skill.tier);
    }
    if (slideTitle) slideTitle.textContent = skill.name;
    if (slideNote) slideNote.textContent = lang === 'id' ? skill.noteId : skill.noteEn;

    if (reelPrevItem) {
      reelPrevItem.hidden = total < 2;
      if (reelPrevName) reelPrevName.textContent = prevSkill?.name || '';
      if (reelPrevTier) reelPrevTier.textContent = prevSkill ? tierText(prevSkill.tier) : '';
      reelPrevItem.setAttribute('aria-label', `${lang === 'id' ? 'Sebelumnya' : 'Previous'}: ${prevSkill?.name || ''}`);
    }
    if (reelNextItem) {
      reelNextItem.hidden = total < 2;
      if (reelNextName) reelNextName.textContent = nextSkill?.name || '';
      if (reelNextTier) reelNextTier.textContent = nextSkill ? tierText(nextSkill.tier) : '';
      reelNextItem.setAttribute('aria-label', `${lang === 'id' ? 'Berikutnya' : 'Next'}: ${nextSkill?.name || ''}`);
    }

    if (slidePrev) slidePrev.textContent = lang === 'id' ? '↑ Sebelumnya' : '↑ Prev';
    if (slideNext) slideNext.textContent = lang === 'id' ? 'Berikutnya ↓' : 'Next ↓';
    if (slideClose) slideClose.setAttribute('aria-label', lang === 'id' ? 'Kembali ke semua planet' : 'Back to all planets');

    if (slideDots) {
      slideDots.textContent = '';
      rec.skills.forEach((s, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `orbit-slide-dot${i === slideIndex ? ' is-active' : ''}`;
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
    const rec = planetRecords.find((r) => r.def.key === domainKey);
    if (!rec || !rec.skills.length) return;
    const sameDomain = activeDomain === domainKey;
    const dir = idx >= slideIndex ? 1 : -1;
    slideIndex = ((idx % rec.skills.length) + rec.skills.length) % rec.skills.length;
    selectedSkill = rec.skills[slideIndex];
    slideOpen = true;
    if (!sameDomain) {
      focusDomain(domainKey, slideIndex);
    } else {
      renderReel(dir);
    }
  };

  const closeSlide = () => resetView();

  const stepSlide = (delta) => {
    if (!activeDomain) return;
    slideIndex += delta;
    renderReel(delta >= 0 ? 1 : -1);
  };

  const focusDomain = (key, startIdx = 0) => {
    const rec = planetRecords.find((r) => r.def.key === key);
    if (!rec) return;
    const wasSplit = Boolean(activeDomain);
    activeDomain = key;
    slideOpen = true;
    slideIndex = Math.max(0, Math.min(rec.skills.length - 1, startIdx));
    selectedSkill = rec.skills[slideIndex] || null;
    updateLabelsCopy();
    if (!wasSplit) {
      handleResize();
      window.setTimeout(() => handleResize(), 40);
      window.setTimeout(() => handleResize(), 220);
    }
    rec.planetRoot.getWorldPosition(_worldPos);
    camGoalTarget.copy(_worldPos);
    const out = _worldPos.clone().normalize();
    if (out.lengthSq() < 0.01) out.set(0, 0, 1);
    camGoalPos.copy(_worldPos).addScaledVector(out, 5.6).add(new THREE.Vector3(0, 2.3, 0));
    transitionActive = true;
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
    camGoalTarget.copy(DEFAULT_CAM_TARGET);
    camGoalPos.copy(DEFAULT_CAM_POS);
    transitionActive = true;
    updateLabelsCopy();
    handleResize();
    window.setTimeout(() => handleResize(), 40);
  };

  controls.addEventListener('start', () => {
    transitionActive = false;
  });

  fsBtn?.addEventListener('click', toggleFullscreen);
  slideClose?.addEventListener('click', closeSlide);
  slidePrev?.addEventListener('click', () => stepSlide(-1));
  slideNext?.addEventListener('click', () => stepSlide(1));
  reelPrevItem?.addEventListener('click', () => stepSlide(-1));
  reelNextItem?.addEventListener('click', () => stepSlide(1));

  // Mouse wheel navigation inside the right vertical reel
  let lastReelWheel = 0;
  splitPanel?.addEventListener('wheel', (e) => {
    if (!activeDomain) return;
    if (Math.abs(e.deltaY) < 12) return;
    e.preventDefault();
    const now = performance.now();
    if (now - lastReelWheel < 210) return;
    lastReelWheel = now;
    stepSlide(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  // Touch swipe up/down or left/right inside reel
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
    if (Math.abs(dy) > 36 && Math.abs(dy) >= Math.abs(dx)) {
      stepSlide(dy < 0 ? 1 : -1);
    } else if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      stepSlide(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement !== stage && pseudoFullscreen) {
      pseudoFullscreen = false;
    }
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

  dockToggle?.addEventListener('click', () => {
    dockEl?.classList.toggle('is-collapsed');
    updateLabelsCopy();
  });

  const togglePause = () => {
    isPaused = !isPaused;
    updateLabelsCopy();
  };
  pauseBtn?.addEventListener('click', togglePause);
  splitPauseBtn?.addEventListener('click', togglePause);

  resetBtn?.addEventListener('click', () => resetView());

  // Pointer raycasting (distinguish click vs drag)
  let downX = 0;
  let downY = 0;
  let lastMoveCast = 0;

  const updatePointer = (ev) => {
    const rect = renderer.domElement.getBoundingClientRect();
    _mouse.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    _mouse.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  };

  renderer.domElement.addEventListener('pointerdown', (ev) => {
    downX = ev.clientX;
    downY = ev.clientY;
  });

  renderer.domElement.addEventListener('pointermove', (ev) => {
    const now = performance.now();
    if (now - lastMoveCast < 45) return;
    lastMoveCast = now;
    updatePointer(ev);
    _raycaster.setFromCamera(_mouse, camera);
    const hits = _raycaster.intersectObjects(clickableMeshes, false);
    if (hits.length) {
      const ud = hits[0].object.userData;
      hoverDomain = ud.domainKey || null;
      renderer.domElement.style.cursor = 'pointer';
    } else {
      hoverDomain = null;
      renderer.domElement.style.cursor = 'grab';
    }
  });

  renderer.domElement.addEventListener('pointerup', (ev) => {
    if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return;
    updatePointer(ev);
    _raycaster.setFromCamera(_mouse, camera);
    const hits = _raycaster.intersectObjects(clickableMeshes, false);
    if (!hits.length) return;
    const ud = hits[0].object.userData;
    if (ud.type === 'moon' && ud.skill) {
      const rec = planetRecords.find((r) => r.def.key === ud.domainKey);
      const idx = rec ? Math.max(0, rec.skills.findIndex((s) => s.name === ud.skill.name)) : 0;
      openSlide(ud.domainKey, idx);
    } else if (ud.type === 'planet' && ud.domainKey) {
      handlePlanetClick(ud.domainKey);
    }
  });

  // Resize observer keeps canvas razor-sharp inside full stage or split viewport
  const handleResize = () => {
    const r = viewport.getBoundingClientRect();
    const w = Math.max(200, Math.floor(r.width));
    const h = Math.max(200, Math.floor(r.height));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  handleResize();
  const resizeObs = 'ResizeObserver' in window ? new ResizeObserver(handleResize) : null;
  resizeObs?.observe(viewport);
  resizeObs?.observe(stage);
  window.addEventListener('resize', handleResize);

  // Project 3D positions onto DOM pins relative to viewport
  const syncDomPins = () => {
    const w = viewport.clientWidth;
    const h = viewport.clientHeight;
    if (!w || !h) return;

    // Sun pin
    _worldPos.set(0, 2.8, 0).project(camera);
    const sunOnScreen = _worldPos.z < 1 && Math.abs(_worldPos.x) < 1.15 && Math.abs(_worldPos.y) < 1.15;
    sunLabelEl.hidden = !sunOnScreen || Boolean(activeDomain);
    if (!sunLabelEl.hidden) {
      const sx = (_worldPos.x * 0.5 + 0.5) * w;
      const sy = (-_worldPos.y * 0.5 + 0.5) * h;
      sunLabelEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }

    planetRecords.forEach((rec) => {
      const isFocused = activeDomain === rec.def.key;
      const dim = Boolean(activeDomain) && !isFocused;

      rec.planetRoot.getWorldPosition(_proj);
      _proj.y += rec.def.radius + 0.6;
      _proj.project(camera);
      const vis = _proj.z < 1 && Math.abs(_proj.x) < 1.08 && Math.abs(_proj.y) < 1.08 && !dim;
      rec.labelEl.hidden = !vis;
      rec.labelEl.classList.toggle('is-focused', isFocused);
      rec.labelEl.classList.toggle('is-dim', dim);
      if (vis) {
        const px = (_proj.x * 0.5 + 0.5) * w;
        const py = (-_proj.y * 0.5 + 0.5) * h;
        rec.labelEl.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }

      rec.moons.forEach((m) => {
        if (!isFocused) {
          m.labelEl.hidden = true;
          return;
        }
        m.holder.getWorldPosition(_proj);
        _proj.y += 0.36;
        _proj.project(camera);
        const mVis = _proj.z < 1 && Math.abs(_proj.x) < 1.08 && Math.abs(_proj.y) < 1.08;
        m.labelEl.hidden = !mVis;
        m.labelEl.classList.toggle('is-selected', selectedSkill?.name === m.skill.name);
        if (mVis) {
          const mx = (_proj.x * 0.5 + 0.5) * w;
          const my = (-_proj.y * 0.5 + 0.5) * h;
          m.labelEl.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      });
    });
  };

  // Update positions and render loop with software WebGL pacing
  let frameId = 0;
  let lastTs = performance.now();
  let isDisposed = false;
  let contextLost = false;

  const afterDraw = (cb) => {
    const gl = renderer.getContext();
    if (!gl || !gl.fenceSync) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    let sync = null;
    try {
      sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    } catch {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    let checks = 0;
    const poll = () => {
      if (isDisposed || !isVisible || contextLost) {
        if (sync) { try { gl.deleteSync(sync); } catch { /* noop */ } }
        frameId = 0;
        return;
      }
      checks += 1;
      const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (st === gl.UNSIGNALED && checks < 14) {
        frameId = window.setTimeout(poll, 8);
      } else {
        if (sync) { try { gl.deleteSync(sync); } catch { /* noop */ } }
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 8);
  };

  const stepScene = (dt) => {
    const moveSpeed = isPaused ? 0 : dt;

    sunCore.rotation.y += moveSpeed * 0.12;
    sunRingA.rotation.z += moveSpeed * 0.25;
    sunRingB.rotation.z -= moveSpeed * 0.18;

    planetRecords.forEach((rec) => {
      const isFocused = activeDomain === rec.def.key;
      const isHover = hoverDomain === rec.def.key;

      // Capture old position so focused camera tracks planet smoothly
      if (isFocused) rec.planetRoot.getWorldPosition(_prevPlanetPos);

      // Slow planet orbit slightly while inspecting it closely
      const orbitMul = isFocused ? 0.16 : 1.0;
      rec.angle += moveSpeed * rec.def.orbitSpeed * orbitMul;

      rec.planetRoot.position.set(
        Math.cos(rec.angle) * rec.def.orbitRadius,
        0,
        Math.sin(rec.angle) * rec.def.orbitRadius
      );
      rec.planetBodyGroup.rotation.y += moveSpeed * 0.35;

      // Gentle scale feedback on hover or focus
      const targetScale = isFocused ? 1.12 : isHover ? 1.08 : 1.0;
      const nextScale = THREE.MathUtils.damp(rec.planetBodyGroup.scale.x, targetScale, 8, dt);
      rec.planetBodyGroup.scale.setScalar(nextScale);

      // Brighten orbit line on hover/focus
      const targetOrbitOp = isFocused ? 0.78 : isHover ? 0.56 : activeDomain ? 0.11 : 0.28;
      rec.orbitMat.opacity = THREE.MathUtils.damp(rec.orbitMat.opacity, targetOrbitOp, 8, dt);

      // Fan out moons generously when this planet is clicked!
      const targetSpread = isFocused ? 1.48 : 1.0;
      rec.moonSpread = THREE.MathUtils.damp(rec.moonSpread, targetSpread, 5.5, dt);

      rec.moons.forEach((m) => {
        m.phase += moveSpeed * m.speed * (isFocused ? 0.52 : 1.0);
        const d = m.baseDist * rec.moonSpread;
        m.holder.position.set(Math.cos(m.phase) * d, 0, Math.sin(m.phase) * d);
        m.holder.rotation.y += moveSpeed * 0.9;
        const targetMOp = isFocused ? 0.48 : 0.1;
        m.mLineMat.opacity = THREE.MathUtils.damp(m.mLineMat.opacity, targetMOp, 6, dt);
      });

      // Keep camera & target riding along with the focused orbiting planet
      if (isFocused) {
        rec.planetRoot.getWorldPosition(_worldPos);
        _deltaVec.subVectors(_worldPos, _prevPlanetPos);
        if (transitionActive) {
          camGoalTarget.copy(_worldPos);
          camGoalPos.add(_deltaVec);
        } else {
          controls.target.add(_deltaVec);
          camera.position.add(_deltaVec);
        }
      }
    });

    // Smooth damped camera fly-to when switching planets
    if (transitionActive) {
      const k = 1 - Math.exp(-5.0 * dt);
      controls.target.lerp(camGoalTarget, k);
      camera.position.lerp(camGoalPos, k);
      if (
        controls.target.distanceTo(camGoalTarget) < 0.04 &&
        camera.position.distanceTo(camGoalPos) < 0.08
      ) {
        controls.target.copy(camGoalTarget);
        camera.position.copy(camGoalPos);
        transitionActive = false;
      }
    }

    controls.update();
    syncDomPins();
  };

  const tick = (now = performance.now()) => {
    if (isDisposed || !isVisible || contextLost) {
      frameId = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    stepScene(dt);
    renderer.render(scene, camera);

    if (isSoftwareGl) afterDraw(() => tick(performance.now()));
    else frameId = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (frameId || isDisposed || contextLost || !isVisible) return;
    lastTs = performance.now();
    tick(lastTs);
  };

  // Pause rendering when off-screen
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        isVisible = entry.isIntersecting;
        if (isVisible) startLoop();
        else if (frameId) {
          cancelAnimationFrame(frameId);
          clearTimeout(frameId);
          frameId = 0;
        }
      });
    }, { threshold: 0.05 });
    io.observe(stage);
  }

  // WebGL context safety
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    contextLost = true;
    if (frameId) { cancelAnimationFrame(frameId); clearTimeout(frameId); frameId = 0; }
    if (fallbackBox) fallbackBox.hidden = false;
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    if (fallbackBox) fallbackBox.hidden = true;
    startLoop();
  });

  // Expose minimal API so main script stays cleanly synced
  window.WIZN_ORBIT = {
    focusDomain: (key) => { if (key === 'all') resetView(); else focusDomain(key); },
    resetView,
    refreshSize: () => { handleResize(); startLoop(); },
    setLanguage: (nextLang) => {
      lang = nextLang === 'id' ? 'id' : 'en';
      updateLabelsCopy();
    }
  };

  // Initial sync & kick off
  window.WIZN_ORBIT_READY = true;
  updateLabelsCopy();
  stepScene(0.016);
  try {
    renderer.render(scene, camera);
  } catch {
    window.WIZN_ORBIT_READY = false;
    return;
  }
  startLoop();

  // Dispose cleanly on unload
  window.addEventListener('beforeunload', () => {
    isDisposed = true;
    if (frameId) { cancelAnimationFrame(frameId); clearTimeout(frameId); }
    resizeObs?.disconnect();
    controls.dispose();
    geometriesToDispose.forEach((g) => g.dispose());
    materialsToDispose.forEach((m) => m.dispose());
    texturesToDispose.forEach((t) => t.dispose());
    scene.environment?.dispose?.();
    renderer.dispose();
  });
};

bootOrbit();
