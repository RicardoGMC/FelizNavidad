(() => {
  'use strict';

  const STORAGE_KEY = 'navidad_equipo_wishes_v2';
  const CHEERS_KEY = 'navidad_equipo_cheers_v2';

  /* =========================================================================
     1. CANVAS SNOWFALL, GOLDEN STARDUST & FIREWORKS ENGINE
     ========================================================================= */
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');

  const snowModes = [
    { id: 'gentle', label: 'Nieve: Suave', count: 85, speed: 0.85, gold: false },
    { id: 'blizzard', label: 'Nieve: Intensa', count: 175, speed: 1.65, gold: false },
    { id: 'golden', label: 'Nieve: Dorada', count: 110, speed: 1.0, gold: true }
  ];
  let snowModeIndex = 0;
  let flakes = [];
  let sparks = [];
  let mouseWind = 0;
  let targetWind = 0;

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function createFlake(randomY = false) {
    const mode = snowModes[snowModeIndex];
    const depth = Math.random();
    return {
      x: Math.random() * canvas.width,
      y: randomY ? Math.random() * canvas.height : -12,
      r: 1.2 + depth * 3.2,
      vy: (0.45 + depth * 1.25) * mode.speed,
      vx: (Math.random() - 0.5) * 0.6,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.3 + depth * 0.6,
      isGold: mode.gold && Math.random() > 0.32
    };
  }

  function syncFlakeCount() {
    const desired = snowModes[snowModeIndex].count;
    while (flakes.length < desired) {
      flakes.push(createFlake(true));
    }
    if (flakes.length > desired) {
      flakes.length = desired;
    }
    const mode = snowModes[snowModeIndex];
    flakes.forEach((f) => {
      f.isGold = mode.gold && Math.random() > 0.32;
    });
  }

  function launchFirework(x, y, palette) {
    const colors = palette || ['#ffe28a', '#f5c84c', '#ef476f', '#2ec4b6', '#ffffff'];
    const particleCount = 46;
    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.2;
      const speed = 1.6 + Math.random() * 4.8;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 1.6 + Math.random() * 2.4,
        alpha: 1,
        decay: 0.014 + Math.random() * 0.014,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
  }

  function celebrateFireworksShow() {
    const w = canvas.width;
    const h = canvas.height;
    const bursts = [
      { x: w * 0.25, y: h * 0.28, delay: 0 },
      { x: w * 0.72, y: h * 0.24, delay: 220 },
      { x: w * 0.5, y: h * 0.2, delay: 440 },
      { x: w * 0.36, y: h * 0.34, delay: 680 },
      { x: w * 0.65, y: h * 0.32, delay: 880 }
    ];
    bursts.forEach((b) => {
      setTimeout(() => {
        launchFirework(b.x, b.y);
        playSparkleChime();
      }, b.delay);
    });
  }

  function renderCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    mouseWind += (targetWind - mouseWind) * 0.05;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.phase += 0.016;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.phase) * 0.45 + mouseWind * (f.r * 0.28);

      if (f.y > canvas.height + 12) {
        flakes[i] = createFlake(false);
        continue;
      }
      if (f.x > canvas.width + 12) f.x = -10;
      if (f.x < -12) f.x = canvas.width + 10;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      if (f.isGold) {
        ctx.fillStyle = `rgba(247, 206, 92, ${f.alpha})`;
      } else {
        ctx.fillStyle = `rgba(235, 245, 255, ${f.alpha})`;
      }
      ctx.fill();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.055; // gravity
      s.vx *= 0.985;
      s.alpha -= s.decay;

      if (s.alpha <= 0) {
        sparks.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = s.color;
      ctx.fill();
      ctx.restore();
    }

    requestAnimationFrame(renderCanvas);
  }

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('pointermove', (e) => {
    const ratio = (e.clientX / Math.max(1, window.innerWidth)) - 0.5;
    targetWind = ratio * 1.4;
  });

  resizeCanvas();
  syncFlakeCount();
  requestAnimationFrame(renderCanvas);

  const btnSnow = document.getElementById('btn-snow');
  const snowLabel = document.getElementById('snow-label');
  btnSnow.addEventListener('click', () => {
    snowModeIndex = (snowModeIndex + 1) % snowModes.length;
    snowLabel.textContent = snowModes[snowModeIndex].label;
    syncFlakeCount();
  });

  document.getElementById('btn-fireworks').addEventListener('click', celebrateFireworksShow);

  /* =========================================================================
     2. WEB AUDIO API HOLIDAY MUSIC BOX SYNTHESIZER (NO EXTERNAL FILES NEEDED)
     ========================================================================= */
  let audioCtx = null;
  let isMusicPlaying = false;
  let melodyTimer = null;
  let noteStep = 0;

  // Gentle music-box rendition of "We Wish You a Merry Christmas" & "Noche de Paz"
  const N = {
    G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33,
    E5: 659.25, F5: 698.46, FS5: 739.99, G5: 783.99, A5: 880.0
  };

  const holidayMelody = [
    // We Wish You a Merry Christmas
    [N.D5, 420], [N.G5, 420], [N.G5, 220], [N.A5, 220], [N.G5, 220], [N.FS5, 220],
    [N.E5, 420], [N.E5, 420], [N.E5, 420],
    [N.A5, 420], [N.A5, 220], [N.B4 * 2, 220], [N.A5, 220], [N.G5, 220],
    [N.FS5, 420], [N.D5, 420], [N.D5, 420],
    [N.B4 * 2, 420], [N.B4 * 2, 220], [N.C5 * 2, 220], [N.B4 * 2, 220], [N.A5, 220],
    [N.G5, 420], [N.E5, 420], [N.D5, 220], [N.D5, 220],
    [N.E5, 420], [N.A5, 420], [N.FS5, 420], [N.G5, 840],
    // Noche de Paz (Silent Night motif)
    [N.D5, 620], [N.E5, 240], [N.D5, 440], [N.B4, 900],
    [N.D5, 620], [N.E5, 240], [N.D5, 440], [N.B4, 900],
    [N.A5, 820], [N.A5, 420], [N.FS5, 920],
    [N.G5, 820], [N.G5, 420], [N.D5, 950]
  ];

  function ensureAudio() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playMusicBoxNote(freq, durationMs, volume = 0.075) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const overtone = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = audioCtx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (durationMs / 1000) * 1.45);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    overtone.start(now);
    const stopTime = now + (durationMs / 1000) * 1.5;
    osc.stop(stopTime);
    overtone.stop(stopTime);
  }

  function playSparkleChime() {
    if (!isMusicPlaying && !audioCtx) return;
    ensureAudio();
    if (!audioCtx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => playMusicBoxNote(f, 260, 0.045), idx * 55);
    });
  }

  function scheduleNextMelodyNote() {
    if (!isMusicPlaying) return;
    const [freq, dur] = holidayMelody[noteStep];
    playMusicBoxNote(freq, dur);
    noteStep = (noteStep + 1) % holidayMelody.length;
    melodyTimer = setTimeout(scheduleNextMelodyNote, dur);
  }

  const btnMusic = document.getElementById('btn-music');
  const musicLabel = document.getElementById('music-label');

  btnMusic.addEventListener('click', () => {
    ensureAudio();
    isMusicPlaying = !isMusicPlaying;
    btnMusic.setAttribute('aria-pressed', String(isMusicPlaying));
    musicLabel.textContent = isMusicPlaying ? 'Pausar' : 'Melodía';
    if (isMusicPlaying) {
      scheduleNextMelodyNote();
    } else if (melodyTimer) {
      clearTimeout(melodyTimer);
    }
  });

  /* =========================================================================
     3. SMART LIVE COUNTDOWN (CHRISTMAS & NEW YEAR)
     ========================================================================= */
  let countdownMode = 'christmas';
  const cdTitle = document.getElementById('countdown-title');
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMins = document.getElementById('cd-mins');
  const cdSecs = document.getElementById('cd-secs');
  const cdStatus = document.getElementById('countdown-status');
  const cdTabs = document.querySelectorAll('.cd-tab');

  function detectInitialCountdownMode() {
    const now = new Date();
    const m = now.getMonth();
    const d = now.getDate();
    if (m === 11 && d > 25) {
      setCountdownMode('newyear');
    }
  }

  function setCountdownMode(mode) {
    countdownMode = mode;
    cdTabs.forEach((tab) => {
      const active = tab.dataset.target === mode;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    updateCountdown();
  }

  cdTabs.forEach((tab) => {
    tab.addEventListener('click', () => setCountdownMode(tab.dataset.target));
  });

  function pad2(n) {
    return String(Math.max(0, n)).padStart(2, '0');
  }

  function updateCountdown() {
    const now = new Date();
    const year = now.getFullYear();
    let target;

    if (countdownMode === 'christmas') {
      const isChristmasDay = now.getMonth() === 11 && now.getDate() === 25;
      if (isChristmasDay) {
        cdTitle.textContent = '¡Hoy celebramos la Navidad!';
        cdDays.textContent = '00';
        cdHours.textContent = '00';
        cdMins.textContent = '00';
        cdSecs.textContent = '00';
        cdStatus.hidden = false;
        cdStatus.textContent = '🎄 ¡Feliz Navidad! Que disfrutes un día maravilloso lleno de paz y alegría.';
        return;
      }
      target = new Date(year, 11, 25, 0, 0, 0);
      if (now > target) {
        target = new Date(year + 1, 11, 25, 0, 0, 0);
      }
      cdTitle.textContent = 'Cuenta regresiva para Navidad';
      cdStatus.hidden = true;
    } else {
      const isNewYearsDay = now.getMonth() === 0 && now.getDate() === 1;
      if (isNewYearsDay) {
        cdTitle.textContent = `¡Bienvenido ${year}!`;
        cdDays.textContent = '00';
        cdHours.textContent = '00';
        cdMins.textContent = '00';
        cdSecs.textContent = '00';
        cdStatus.hidden = false;
        cdStatus.textContent = '🥂 ¡Feliz Año Nuevo para todo el equipo!';
        return;
      }
      target = new Date(year + 1, 0, 1, 0, 0, 0);
      cdTitle.textContent = `Cuenta regresiva para Año Nuevo ${year + 1}`;
      cdStatus.hidden = true;
    }

    const diff = Math.max(0, target - now);
    const totalSecs = Math.floor(diff / 1000);
    const days = Math.floor(totalSecs / 86400);
    const hours = Math.floor((totalSecs % 86400) / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;

    cdDays.textContent = pad2(days);
    cdHours.textContent = pad2(hours);
    cdMins.textContent = pad2(mins);
    cdSecs.textContent = pad2(secs);
  }

  detectInitialCountdownMode();
  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* =========================================================================
     4. INTERACTIVE CHRISTMAS TREE & WISH WALL (SHARED MULTI-DEVICE SYNC)
     ========================================================================= */
  const isLocalFile = window.location.protocol === 'file:';

  // Scenic coordinates on the pine tree for newly created ornaments
  const treeSpots = [
    { x: 210, y: 212 }, { x: 168, y: 148 }, { x: 244, y: 148 },
    { x: 160, y: 222 }, { x: 256, y: 220 }, { x: 144, y: 292 },
    { x: 204, y: 282 }, { x: 262, y: 286 }, { x: 178, y: 342 },
    { x: 234, y: 338 }, { x: 132, y: 374 }, { x: 192, y: 382 },
    { x: 248, y: 378 }, { x: 288, y: 368 }, { x: 210, y: 134 },
    { x: 115, y: 356 }
  ];

  function loadLocalWishesFallback() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const custom = JSON.parse(raw);
      return Array.isArray(custom) ? custom : [];
    } catch {
      return [];
    }
  }

  function saveLocalWishFallback(wish) {
    try {
      const custom = loadLocalWishesFallback();
      custom.push(wish);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(custom.slice(-50)));
    } catch {
      // Ignore storage errors
    }
  }

  function loadCheersMap() {
    try {
      const raw = localStorage.getItem(CHEERS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveCheersMap(map) {
    try {
      localStorage.setItem(CHEERS_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage errors
    }
  }

  let wishes = isLocalFile ? loadLocalWishesFallback() : [];
  let recentOptimistic = new Map(); // id -> { wish, expiresAt }
  let cheersMap = loadCheersMap();
  let selectedWishId = wishes.length > 0 ? wishes[wishes.length - 1].id : null;
  let pendingTreeCoords = null;

  const ornamentsLayer = document.getElementById('ornaments-layer');
  const popover = document.getElementById('ornament-popover');
  const popoverDot = document.getElementById('popover-dot');
  const popoverAuthor = document.getElementById('popover-author');
  const popoverTag = document.getElementById('popover-tag');
  const popoverMessage = document.getElementById('popover-message');
  const wishesGrid = document.getElementById('wishes-grid');

  function updateEmptyPopoverState() {
    popoverDot.style.background = '#f5c84c';
    popoverDot.style.color = '#f5c84c';
    popoverAuthor.textContent = 'Árbol listo para decorar';
    popoverTag.textContent = '0 esferas';
    popoverMessage.textContent = 'Aún no hay esferas en el árbol. Toca una rama o escribe tu deseo en el formulario para colgar la primera.';
  }

  function selectOrnament(wish, animate = true) {
    if (!wish) {
      updateEmptyPopoverState();
      return;
    }
    selectedWishId = wish.id;
    popoverDot.style.background = wish.color;
    popoverDot.style.color = wish.color;
    popoverAuthor.textContent = wish.author;
    popoverTag.textContent = `${wishes.length} ${wishes.length === 1 ? 'esfera' : 'esferas'}`;
    popoverMessage.textContent = wish.text;

    if (animate) {
      popover.classList.remove('flash');
      void popover.offsetWidth;
      popover.classList.add('flash');
    }

    document.querySelectorAll('.tree-ornament').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.id === wish.id);
    });
  }

  function renderTreeOrnaments(newestId = null) {
    const svgNS = 'http://www.w3.org/2000/svg';
    ornamentsLayer.innerHTML = '';

    if (pendingTreeCoords) {
      const marker = document.createElementNS(svgNS, 'circle');
      marker.setAttribute('class', 'pending-spot-ring');
      marker.setAttribute('cx', String(pendingTreeCoords.x));
      marker.setAttribute('cy', String(pendingTreeCoords.y));
      marker.setAttribute('r', '13');
      ornamentsLayer.appendChild(marker);
    }

    wishes.forEach((wish) => {
      const g = document.createElementNS(svgNS, 'g');
      g.setAttribute('class', `tree-ornament${wish.id === selectedWishId ? ' is-selected' : ''}${wish.id === newestId ? ' ornament-pop-in' : ''}`);
      g.dataset.id = wish.id;
      g.style.transformOrigin = `${wish.x}px ${wish.y}px`;

      // Cap
      const cap = document.createElementNS(svgNS, 'rect');
      cap.setAttribute('x', String(wish.x - 3));
      cap.setAttribute('y', String(wish.y - 14));
      cap.setAttribute('width', '6');
      cap.setAttribute('height', '4');
      cap.setAttribute('rx', '1');
      cap.setAttribute('fill', '#fde68a');

      // Outer subtle glow
      const halo = document.createElementNS(svgNS, 'circle');
      halo.setAttribute('cx', String(wish.x));
      halo.setAttribute('cy', String(wish.y));
      halo.setAttribute('r', '15');
      halo.setAttribute('fill', wish.color);
      halo.setAttribute('opacity', '0.24');

      // Main sphere
      const ball = document.createElementNS(svgNS, 'circle');
      ball.setAttribute('class', 'ornament-main');
      ball.setAttribute('cx', String(wish.x));
      ball.setAttribute('cy', String(wish.y));
      ball.setAttribute('r', '10.5');
      ball.setAttribute('fill', wish.color);

      // Specular shine
      const shine = document.createElementNS(svgNS, 'circle');
      shine.setAttribute('cx', String(wish.x - 3.4));
      shine.setAttribute('cy', String(wish.y - 3.6));
      shine.setAttribute('r', '3.1');
      shine.setAttribute('fill', 'rgba(255,255,255,0.68)');

      g.appendChild(halo);
      g.appendChild(cap);
      g.appendChild(ball);
      g.appendChild(shine);

      g.addEventListener('click', (e) => {
        e.stopPropagation();
        selectOrnament(wish, true);
        ensureAudio();
        if (audioCtx) playMusicBoxNote(659.25, 240, 0.05);
      });

      ornamentsLayer.appendChild(g);
    });
  }

  function renderWishesWall() {
    wishesGrid.innerHTML = '';

    if (wishes.length === 0) {
      const emptyBox = document.createElement('div');
      emptyBox.className = 'wishes-empty';
      emptyBox.innerHTML = `
        <span class="wishes-empty-icon" aria-hidden="true">🎄</span>
        <p>Aún no has colgado ninguna esfera. ¡Agrega tu primer deseo en el árbol para inaugurarlo!</p>
        <a href="#arbol-section" class="btn btn-glass">✨ Colgar mi primera esfera</a>
      `;
      wishesGrid.appendChild(emptyBox);
      return;
    }

    const ordered = [...wishes].reverse();

    ordered.forEach((wish) => {
      const card = document.createElement('article');
      card.className = `wish-card${wish.featured ? ' featured' : ''}`;

      const top = document.createElement('div');
      top.className = 'wish-card-top';

      const orb = document.createElement('span');
      orb.className = 'wish-orb';
      orb.style.background = wish.color;
      orb.style.color = wish.color;

      const author = document.createElement('span');
      author.className = 'wish-author';
      author.textContent = wish.author;

      top.appendChild(orb);
      top.appendChild(author);

      const text = document.createElement('p');
      text.className = 'wish-text';
      text.textContent = `“${wish.text}”`;

      const footer = document.createElement('div');
      footer.className = 'wish-card-footer';

      const tag = document.createElement('span');
      tag.className = 'wish-tag';
      tag.textContent = wish.tag || 'Deseo Navideño';

      const hasCheeredLocally = Boolean(cheersMap[wish.id]);
      const totalCheers = isLocalFile
        ? (wish.cheers || 1) + (cheersMap[wish.id] || 0)
        : (wish.cheers || 1);

      const cheerBtn = document.createElement('button');
      cheerBtn.type = 'button';
      cheerBtn.className = `cheer-btn${hasCheeredLocally ? ' cheered' : ''}`;
      cheerBtn.innerHTML = `<span aria-hidden="true">❤️</span> <span>${totalCheers}</span>`;
      cheerBtn.setAttribute('aria-label', `Enviar cariño al deseo de ${wish.author}`);

      cheerBtn.addEventListener('click', async (e) => {
        cheersMap[wish.id] = (cheersMap[wish.id] || 0) + 1;
        saveCheersMap(cheersMap);
        if (!isLocalFile) {
          wish.cheers = (wish.cheers || 1) + 1;
        }
        const rect = cheerBtn.getBoundingClientRect();
        launchFirework(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
          [wish.color, '#ffe28a', '#ffffff']
        );
        if (e.isTrusted) {
          ensureAudio();
          if (audioCtx) playMusicBoxNote(783.99, 200, 0.04);
        }
        renderWishesWall();

        if (!isLocalFile) {
          try {
            await fetch('/api/wishes', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'cheer', wishId: wish.id })
            });
          } catch {
            // Keep optimistic cheer visible
          }
        }
      });

      footer.appendChild(tag);
      footer.appendChild(cheerBtn);

      card.appendChild(top);
      card.appendChild(text);
      card.appendChild(footer);
      wishesGrid.appendChild(card);
    });
  }

  // Click directly on pine foliage to pick exact ornament coordinates!
  const treeSvg = document.getElementById('christmas-tree');
  const treeFoliage = document.getElementById('tree-foliage');
  const treeHint = document.getElementById('tree-hint');
  const authorInput = document.getElementById('wish-author');
  const wishInput = document.getElementById('wish-text');

  treeFoliage.addEventListener('click', (e) => {
    const pt = treeSvg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const svgP = pt.matrixTransform(treeSvg.getScreenCTM().inverse());
    pendingTreeCoords = {
      x: Math.round(Math.min(325, Math.max(95, svgP.x))),
      y: Math.round(Math.min(400, Math.max(115, svgP.y)))
    };
    renderTreeOrnaments();
    launchFirework(e.clientX, e.clientY, ['#ffe28a', selectedColor]);
    treeHint.textContent = '📍 ¡Punto elegido en el árbol! Completa tu deseo en el formulario para colgar tu esfera ahí.';
    if (!authorInput.value.trim()) {
      authorInput.focus();
    } else {
      wishInput.focus();
    }
  });

  // Tree Star Magic Burst
  const treeStar = document.getElementById('tree-star');
  function triggerStarBurst() {
    const rect = treeStar.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    launchFirework(cx, cy, ['#fff6cc', '#f5c84c', '#ffffff', '#ffd166']);
    playSparkleChime();
  }

  treeStar.addEventListener('click', triggerStarBurst);
  treeStar.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerStarBurst();
    }
  });
  document.getElementById('btn-star-magic').addEventListener('click', triggerStarBurst);

  // Tree Fairy Light Palettes
  const lightPalettes = {
    warm: ['#ffe599', '#ffd166', '#fff3cc', '#f5c84c'],
    festive: ['#ef476f', '#ffd166', '#2ec4b6', '#60a5fa', '#c084fc'],
    aurora: ['#2ec4b6', '#6ee7b7', '#38bdf8', '#c084fc']
  };

  function applyTreeLights(mode) {
    const colors = lightPalettes[mode] || lightPalettes.warm;
    document.querySelectorAll('.tree-light').forEach((bulb, idx) => {
      const c = colors[idx % colors.length];
      bulb.style.fill = c;
      bulb.style.color = c;
    });
  }

  document.querySelectorAll('.light-btn[data-lights]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.light-btn[data-lights]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      applyTreeLights(btn.dataset.lights);
    });
  });

  // Ornament Form & Swatches
  let selectedColor = '#f5c84c';
  const swatches = document.querySelectorAll('.swatch');
  swatches.forEach((sw) => {
    sw.addEventListener('click', () => {
      swatches.forEach((s) => {
        s.classList.remove('active');
        s.setAttribute('aria-checked', 'false');
      });
      sw.classList.add('active');
      sw.setAttribute('aria-checked', 'true');
      selectedColor = sw.dataset.color;
    });
  });

  const charCount = document.getElementById('char-count');
  wishInput.addEventListener('input', () => {
    charCount.textContent = `${wishInput.value.length} / 150`;
  });

  const ornamentForm = document.getElementById('ornament-form');
  const ornamentSubmitBtn = ornamentForm.querySelector('button[type="submit"]');
  const formFeedback = document.getElementById('form-feedback');
  let isSubmittingWish = false;

  async function syncSharedWishes(isInitial = false) {
    if (isLocalFile) return;
    try {
      const res = await fetch(isInitial ? '/api/wishes?fresh=1' : '/api/wishes', {
        cache: 'no-store'
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data.wishes)) return;

      const now = Date.now();
      const serverIds = new Set(data.wishes.map((w) => w.id));
      const merged = [...data.wishes];

      for (const [id, entry] of recentOptimistic.entries()) {
        if (serverIds.has(id) || now > entry.expiresAt) {
          recentOptimistic.delete(id);
        } else {
          merged.push(entry.wish);
        }
      }

      const prevIds = new Set(wishes.map((w) => w.id));
      const newestIncoming = merged.filter((w) => !prevIds.has(w.id));
      const changedCount =
        merged.length !== wishes.length ||
        merged.some((w, idx) => !wishes[idx] || w.id !== wishes[idx].id || w.cheers !== wishes[idx].cheers);

      if (!changedCount && !isInitial) return;

      wishes = merged;
      const popId = (!isInitial && newestIncoming.length > 0)
        ? newestIncoming[newestIncoming.length - 1].id
        : null;

      if (!selectedWishId && wishes.length > 0) {
        selectedWishId = wishes[wishes.length - 1].id;
      }

      renderTreeOrnaments(popId);
      const activeWish = wishes.find((w) => w.id === selectedWishId) || wishes[wishes.length - 1] || null;
      selectOrnament(activeWish, Boolean(popId));
      renderWishesWall();
    } catch {
      // Silent retry on next poll if offline
    }
  }

  ornamentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmittingWish) return;

    const author = authorInput.value.trim();
    const text = wishInput.value.trim();

    if (!author || !text) {
      formFeedback.style.color = '#fda4af';
      formFeedback.textContent = 'Por favor escribe tu nombre y tu deseo navideño.';
      return;
    }

    const spot = pendingTreeCoords || treeSpots[wishes.length % treeSpots.length];
    const chosenColor = selectedColor;
    pendingTreeCoords = null;

    isSubmittingWish = true;
    ornamentSubmitBtn.disabled = true;
    formFeedback.style.color = '#fde68a';
    formFeedback.textContent = 'Guardando tu esfera en el árbol compartido...';

    let savedWish = null;

    if (isLocalFile) {
      savedWish = {
        id: `w-${Date.now()}`,
        author,
        tag: 'Deseo Navideño',
        color: chosenColor,
        text,
        x: spot.x,
        y: spot.y,
        cheers: 1
      };
      saveLocalWishFallback(savedWish);
    } else {
      try {
        const res = await fetch('/api/wishes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'create',
            author,
            text,
            color: chosenColor,
            x: spot.x,
            y: spot.y
          })
        });
        const payload = await res.json();
        if (!res.ok || !payload.wish) {
          throw new Error(payload.error || 'Error al guardar');
        }
        savedWish = payload.wish;
        recentOptimistic.set(savedWish.id, {
          wish: savedWish,
          expiresAt: Date.now() + 20000
        });
      } catch (err) {
        isSubmittingWish = false;
        ornamentSubmitBtn.disabled = false;
        formFeedback.style.color = '#fda4af';
        formFeedback.textContent = err.message || 'No se pudo conectar para guardar la esfera.';
        return;
      }
    }

    isSubmittingWish = false;
    ornamentSubmitBtn.disabled = false;

    wishes.push(savedWish);
    renderTreeOrnaments(savedWish.id);
    selectOrnament(savedWish, true);
    renderWishesWall();

    const treeRect = treeSvg.getBoundingClientRect();
    launchFirework(
      treeRect.left + (savedWish.x / 420) * treeRect.width,
      treeRect.top + (savedWish.y / 500) * treeRect.height,
      [chosenColor, '#ffe28a', '#ffffff']
    );
    playSparkleChime();

    wishInput.value = '';
    charCount.textContent = '0 / 150';
    treeHint.textContent = '✨ ¡Tu esfera ya brilla en el árbol para todos los dispositivos!';
    formFeedback.style.color = '#6ee7b7';
    formFeedback.textContent = '¡Listo! Tu deseo ya es visible para todo el equipo.';
    setTimeout(() => {
      formFeedback.textContent = '';
    }, 4500);
  });

  applyTreeLights('warm');
  renderTreeOrnaments();
  selectOrnament(wishes.length > 0 ? wishes[wishes.length - 1] : null, false);
  renderWishesWall();

  if (!isLocalFile) {
    syncSharedWishes(true);
    setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncSharedWishes(false);
      }
    }, 8000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        syncSharedWishes(false);
      }
    });
  }

  /* =========================================================================
     5. INTERACTIVE SURPRISE GIFT BOX
     ========================================================================= */
  const giftSurprises = [
    {
      icon: '🌟',
      title: 'Claridad y Nuevos Logros',
      message: 'Que el próximo año traiga proyectos que te apasionen, ideas brillantes y la satisfacción de ver cada esfuerzo convertido en éxito.'
    },
    {
      icon: '🕊️',
      title: 'Serenidad y Tiempo de Calidad',
      message: 'Que nunca falten las pausas reparadoras, las conversaciones sinceras y la paz de disfrutar lo verdaderamente importante junto a los tuyos.'
    },
    {
      icon: '🚀',
      title: 'Impulso y Crecimiento',
      message: 'Que cada desafío del nuevo año se transforme en aprendizaje valioso y abra puertas que superen tus mejores expectativas.'
    },
    {
      icon: '🥂',
      title: 'Alegría Compartida',
      message: 'Que tengas decenas de motivos para brindar, reír a carcajadas y celebrar tanto las grandes metas como las pequeñas victorias diarias.'
    },
    {
      icon: '💚',
      title: 'Salud, Energía y Bienestar',
      message: 'Que la vitalidad y el equilibrio te acompañen los 365 días del año que comienza, llenando tu hogar de armonía.'
    },
    {
      icon: '✨',
      title: 'Compañerismo que Inspira',
      message: 'Que sigamos construyendo un ambiente donde el respeto, el buen humor y la colaboración hagan más liviano cualquier camino.'
    }
  ];

  let lastGiftIdx = -1;
  const giftBtn = document.getElementById('gift-box-btn');
  const giftVisual = document.getElementById('gift-visual');
  const giftCtaPill = document.getElementById('gift-cta-pill');
  const giftCardReveal = document.getElementById('gift-card-reveal');
  const giftIcon = document.getElementById('gift-icon');
  const giftTitle = document.getElementById('gift-title');
  const giftMessage = document.getElementById('gift-message');
  const btnNextGift = document.getElementById('btn-next-gift');

  function openRandomGift() {
    let idx = Math.floor(Math.random() * giftSurprises.length);
    if (idx === lastGiftIdx) {
      idx = (idx + 1) % giftSurprises.length;
    }
    lastGiftIdx = idx;
    const item = giftSurprises[idx];

    giftVisual.classList.add('is-open');
    giftCtaPill.textContent = '✨ ¡Regalo abierto! Toca para otra sorpresa';

    giftIcon.textContent = item.icon;
    giftTitle.textContent = item.title;
    giftMessage.textContent = item.message;

    giftCardReveal.hidden = false;
    giftCardReveal.style.animation = 'none';
    void giftCardReveal.offsetWidth;
    giftCardReveal.style.animation = '';

    const rect = giftVisual.getBoundingClientRect();
    launchFirework(rect.left + rect.width / 2, rect.top + 30);
    ensureAudio();
    playSparkleChime();
  }

  giftBtn.addEventListener('click', openRandomGift);
  btnNextGift.addEventListener('click', openRandomGift);

  /* =========================================================================
     6. PERSONALIZED DEDICATION & SHAREABLE LINK GENERATOR (?para=...)
     ========================================================================= */
  const toneTemplates = {
    gratitud: [
      'Gracias por tu entrega, tu buena disposición y por sumar siempre con una actitud positiva. Que esta Navidad te regale descanso y momentos memorables junto a quienes más quieres.',
      'Trabajar codo a codo este año ha sido un verdadero privilegio. Gracias por cada aporte y por hacer la diferencia día a día. ¡Muy Feliz Navidad y un gran Año Nuevo!',
      'En estas fiestas quiero agradecerte la confianza, el profesionalismo y la calidez humana que entregas en cada jornada. ¡Que tengas una Navidad extraordinaria!'
    ],
    exito: [
      'Que lo logrado este año sea solo el punto de partida para todo lo bueno que viene. ¡Feliz Navidad y que el próximo año esté lleno de metas cumplidas!',
      'Brindo por cada reto que superamos este año y por las grandes oportunidades que nos esperan en el siguiente. ¡Felices Fiestas y mucho éxito!',
      'Que la energía de estas fiestas renueve tus fuerzas y que el nuevo año multiplique tus proyectos, aprendizajes y alegrías.'
    ],
    paz: [
      'Que la magia de la Navidad llene tu hogar de serenidad, salud y abrazos sinceros, y que el nuevo año llegue colmado de bendiciones para ti y tu familia.',
      'Te deseo unos días llenos de calma, unión familiar y alegría genuina. Que la luz de esta Navidad te acompañe durante todo el año que comienza.',
      'Que estas fiestas sean una pausa cálida para reconectar, agradecer y recargar el corazón junto a tus seres queridos. ¡Muy Feliz Navidad!'
    ],
    alegria: [
      'Que en esta Navidad abunden las risas, la buena mesa y los momentos inolvidables, y que empecemos el próximo año con el mejor ánimo. ¡Felices Fiestas!',
      '¡Hora de celebrar todo el camino recorrido este año! Que disfrutes unas fiestas increíbles, llenas de música, alegría y buenos momentos.',
      'Que nunca nos falte el buen humor ni las ganas de celebrar juntos cada logro. ¡Te deseo una Navidad radiante y un Año Nuevo espectacular!'
    ]
  };

  let currentTone = 'gratitud';
  let phraseIndices = { gratitud: 0, exito: 0, paz: 0, alegria: 0 };

  const recipientInput = document.getElementById('card-recipient');
  const senderInput = document.getElementById('card-sender');
  const previewTo = document.getElementById('preview-to');
  const previewBody = document.getElementById('preview-body');
  const previewFrom = document.getElementById('preview-from');
  const copyCardLabel = document.getElementById('copy-card-label');
  const shareUrlLabel = document.getElementById('share-url-label');

  function updatePostcardPreview() {
    const recipient = recipientInput.value.trim();
    const sender = senderInput.value.trim() || 'Grupo Doria Medina';
    const list = toneTemplates[currentTone] || toneTemplates.gratitud;
    const msg = list[phraseIndices[currentTone] % list.length];

    previewTo.textContent = recipient ? `Hola, ${recipient}:` : 'Querido equipo:';
    previewBody.textContent = msg;
    previewFrom.textContent = sender;
  }

  recipientInput.addEventListener('input', updatePostcardPreview);
  senderInput.addEventListener('input', updatePostcardPreview);

  document.querySelectorAll('.tone-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tone-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentTone = btn.dataset.tone;
      updatePostcardPreview();
    });
  });

  document.getElementById('btn-new-phrase').addEventListener('click', () => {
    phraseIndices[currentTone] = (phraseIndices[currentTone] + 1) % toneTemplates[currentTone].length;
    updatePostcardPreview();
  });

  document.getElementById('btn-copy-card').addEventListener('click', async () => {
    const fullText = `${previewTo.textContent}\n\n${previewBody.textContent}\n\nCon los mejores deseos,\n${previewFrom.textContent}`;
    try {
      await navigator.clipboard.writeText(fullText);
      copyCardLabel.textContent = '¡Mensaje Copiado!';
      setTimeout(() => {
        copyCardLabel.textContent = 'Copiar Texto';
      }, 2600);
    } catch {
      copyCardLabel.textContent = 'Selecciona y copia el texto';
    }
  });

  document.getElementById('btn-share-url').addEventListener('click', async () => {
    const url = new URL(window.location.href);
    const recipient = recipientInput.value.trim();
    const sender = senderInput.value.trim() || 'Grupo Doria Medina';

    if (recipient) {
      url.searchParams.set('para', recipient);
    } else {
      url.searchParams.delete('para');
    }
    url.searchParams.set('tono', currentTone);
    if (sender !== 'Grupo Doria Medina') {
      url.searchParams.set('de', sender);
    } else {
      url.searchParams.delete('de');
    }

    const shareLink = url.toString();
    try {
      await navigator.clipboard.writeText(shareLink);
      shareUrlLabel.textContent = '¡Enlace Copiado!';
      setTimeout(() => {
        shareUrlLabel.textContent = 'Copiar Enlace Personalizado';
      }, 2800);
    } catch {
      window.prompt('Copia este enlace personalizado:', shareLink);
    }
  });

  // Check URL parameters on page load for personalized greeting!
  function applyUrlPersonalization() {
    const params = new URLSearchParams(window.location.search);
    const para = params.get('para');
    const de = params.get('de');
    const tono = params.get('tono');

    if (tono && toneTemplates[tono]) {
      currentTone = tono;
      document.querySelectorAll('.tone-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.tone === tono);
      });
    }

    if (de && de.trim()) {
      senderInput.value = de.trim().slice(0, 45);
    }

    if (para && para.trim()) {
      const cleanPara = para.trim().slice(0, 45);
      recipientInput.value = cleanPara;
      const banner = document.getElementById('personal-banner');
      const bannerText = document.getElementById('personal-banner-text');
      const senderName = (de && de.trim()) ? de.trim().slice(0, 45) : 'Grupo Doria Medina';
      bannerText.textContent = `Saludo especial para ${cleanPara} • De parte de ${senderName}`;
      banner.hidden = false;
      setTimeout(celebrateFireworksShow, 650);
    }

    updatePostcardPreview();
  }

  applyUrlPersonalization();

  /* =========================================================================
     7. SCROLL REVEAL OBSERVER
     ========================================================================= */
  const revealEls = document.querySelectorAll('.reveal-on-scroll');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
})();
