/* portfolio motion script */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var selectors = [
    ".section-head",
    ".portrait",
    ".prose",
    ".looking",
    ".card",
    ".work-card",
    ".tool-group",
    ".timeline li",
    ".side-block",
    ".contact-panel",
    ".cv-block h3",
    ".cv-card",
    ".footer-brand"
  ];

  var targets = Array.prototype.slice.call(
    document.querySelectorAll(selectors.join(", "))
  );

  targets.forEach(function (el) {
    el.classList.add("reveal");
  });

  // Stagger items that share a parent (cards in a grid, timeline entries...).
  targets.forEach(function (el) {
    var parent = el.parentNode;
    if (!parent) return;
    var siblings = Array.prototype.filter.call(parent.children, function (child) {
      return child.classList.contains("reveal");
    });
    var index = siblings.indexOf(el);
    var step = Math.min(Math.max(index, 0), 5);
    el.style.setProperty("--reveal-delay", (step * 65) + "ms");
  });

  if (reduceMotion || !("IntersectionObserver" in window)) {
    targets.forEach(function (el) {
      el.classList.add("in-view");
    });
    return;
  }

  var observer = new IntersectionObserver(function (entries, obs) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        obs.unobserve(entry.target);
      }
    });
  }, {
    rootMargin: "0px 0px -8% 0px",
    threshold: 0.08
  });

  targets.forEach(function (el) {
    observer.observe(el);
  });
})();

//********************************************************************* */
(() => {
  const canvas = document.getElementById("catGame");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const scoreEl = document.getElementById("catScore");

  const LOGICAL_HEIGHT = 170;
  const GROUND_Y = 142;
  const COLOR_PRIMARY = "#1b2a41";
  const COLOR_LIGHT = "#dbe4ee";
  const STORAGE_KEY = "wm_cat_runner_best_v1";

  const copyByLang = {
    en: {
      label: (scoreEl && scoreEl.dataset.label) || "Score",
      best: (scoreEl && scoreEl.dataset.best) || "Best",
      duck: "Duck",
      idleMobile: "Tap to jump · Duck button for bats",
      idleDesktop: "Click or SPACE to jump · ↓ / S to duck",
      overMobile: "Ghost cat KO! Tap to retry",
      overDesktop: "Ghost cat KO! Click or SPACE to retry"
    },
    es: {
      label: (scoreEl && scoreEl.dataset.label) || "Puntos",
      best: (scoreEl && scoreEl.dataset.best) || "Récord",
      duck: "Agacharse",
      idleMobile: "Toca para saltar · Botón agacharse para murciélagos",
      idleDesktop: "Clic o ESPACIO para saltar · ↓ / S para agacharse",
      overMobile: "¡Gato fantasma! Toca para reintentar",
      overDesktop: "¡Gato fantasma! Clic o ESPACIO para reintentar"
    }
  };

  function getCopy() {
    const lang = (document.documentElement.lang || "en").toLowerCase();
    return lang.startsWith("es") ? copyByLang.es : copyByLang.en;
  }

  function loadBestScore() {
    try {
      const saved = Number(window.localStorage.getItem(STORAGE_KEY));
      return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveBestScore(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(value));
    } catch (_) {
      // Ignore storage restrictions (private mode / policies).
    }
  }

  function renderScore() {
    if (!scoreEl) return;
    const t = getCopy();
    scoreEl.textContent = `${t.label}: ${String(score).padStart(4, "0")} · ${t.best}: ${String(highScore).padStart(4, "0")}`;
  }

  let duckBtn = document.getElementById("catDuckBtn");
  if (!duckBtn && canvas.parentElement) {
    const head = canvas.parentElement.querySelector(".cat-runner-head");
    if (head) {
      const t = getCopy();
      duckBtn = document.createElement("button");
      duckBtn.type = "button";
      duckBtn.id = "catDuckBtn";
      duckBtn.textContent = t.duck;
      duckBtn.style.cssText = [
        "padding:0.2rem 0.55rem",
        "font-size:0.78rem",
        "font-weight:600",
        "border-radius:6px",
        "border:1px solid rgba(27,42,65,0.25)",
        "background:#ffffff",
        "color:#1b2a41",
        "cursor:pointer",
        "touch-action:none"
      ].join(";");
      head.appendChild(duckBtn);
    }
  }

  let logicalWidth = 760;
  let state = "idle"; // idle | playing | dying | gameover
  let score = 0;
  let highScore = loadBestScore();
  let baseSpeed = 4.6;
  let speed = baseSpeed;
  let maxSpeed = 9.2;
  let lastSpeedMilestone = 0;
  let frame = 0;
  let deathFrame = 0;
  let obstacles = [];
  let nextSpawn = 75;
  let pendingDoubleQueue = [];
  let nightFactor = 0;
  let ducking = false;

  const cat = {
    x: 42,
    y: GROUND_Y,
    w: 34,
    h: 32,
    duckH: 18,
    vy: 0,
    gravity: 0.68,
    jumpForce: -11.6,
    grounded: true,
    ghostY: GROUND_Y,
    ghostAlpha: 1,
    ghostMorph: 0
  };

  const clouds = [
    { x: 140, y: 34, scale: 0.9, factor: 0.18 },
    { x: 420, y: 52, scale: 1.15, factor: 0.12 },
    { x: 660, y: 28, scale: 0.75, factor: 0.22 }
  ];

  const stars = [
    { x: 0.14, y: 26, r: 1.3 },
    { x: 0.28, y: 54, r: 1.0 },
    { x: 0.46, y: 22, r: 1.4 },
    { x: 0.63, y: 46, r: 1.1 },
    { x: 0.78, y: 24, r: 1.3 },
    { x: 0.91, y: 58, r: 1.0 }
  ];

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    logicalWidth = Math.max(280, Math.floor(rect.width));

    canvas.width = Math.round(logicalWidth * dpr);
    canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cat.x = logicalWidth < 480 ? 28 : 52;
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  renderScore();

  function resetGame() {
    score = 0;
    baseSpeed = logicalWidth < 480 ? 4.1 : 4.6;
    speed = baseSpeed;
    lastSpeedMilestone = 0;
    frame = 0;
    deathFrame = 0;
    obstacles = [];
    pendingDoubleQueue = [];
    nextSpawn = 70;
    nightFactor = 0;
    ducking = false;
    cat.y = GROUND_Y;
    cat.vy = 0;
    cat.grounded = true;
    cat.ghostY = GROUND_Y;
    cat.ghostAlpha = 1;
    cat.ghostMorph = 0;
    state = "playing";
    renderScore();
  }

  function jump() {
    if (state === "idle" || state === "gameover") {
      resetGame();
      return;
    }
    if (state === "playing" && cat.grounded) {
      ducking = false;
      cat.vy = cat.jumpForce;
      cat.grounded = false;
    }
  }

  function setDuck(active) {
    if (state !== "playing") {
      ducking = false;
      return;
    }
    ducking = active;
    if (active && !cat.grounded) {
      cat.vy = Math.max(cat.vy + 2.2, 6.5);
    }
  }

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp") {
      if (document.activeElement === canvas || state === "playing") {
        e.preventDefault();
        jump();
      }
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      if (state === "playing") {
        e.preventDefault();
        setDuck(true);
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowDown" || e.code === "KeyS") {
      setDuck(false);
    }
  });

  window.addEventListener("blur", () => {
    ducking = false;
  });

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    jump();
  });

  if (duckBtn) {
    duckBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      setDuck(true);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => {
      duckBtn.addEventListener(ev, () => setDuck(false));
    });
  }

  function buildObstacle(kind) {
    if (kind === "bat") {
      const baseTop = GROUND_Y - 40 + (Math.random() < 0.5 ? 0 : -4);
      return {
        kind: "bat",
        x: logicalWidth + 20,
        y: baseTop,
        w: 44,
        h: 22,
        phase: Math.random() * Math.PI * 2
      };
    }
    const tall = Math.random() > 0.5;
    const h = tall ? 46 : 35;
    return {
      kind: "mouse",
      x: logicalWidth + 20,
      y: GROUND_Y - h,
      w: 38,
      h
    };
  }

  function scheduleNextSpawn() {
    if (pendingDoubleQueue.length > 0) {
      const queuedKind = pendingDoubleQueue.shift();
      obstacles.push(buildObstacle(queuedKind));
      const tightGapFrames = Math.max(26, Math.round(165 / speed));
      nextSpawn = tightGapFrames + Math.floor(Math.random() * 10);
      return;
    }

    const canSpawnBat = score >= 50 && Math.random() < 0.34;
    const firstKind = canSpawnBat ? "bat" : "mouse";
    obstacles.push(buildObstacle(firstKind));

    if (score >= 120 && Math.random() < 0.24) {
      const secondKind = firstKind === "bat" ? "mouse" : (Math.random() < 0.55 ? "mouse" : "bat");
      pendingDoubleQueue.push(secondKind);
      nextSpawn = Math.max(28, Math.round(175 / speed));
      return;
    }

    const roll = Math.random();
    let multiplier = 1;
    if (roll < 0.25) multiplier = 0.72;
    else if (roll > 0.78) multiplier = 1.45;

    const baseGap = (logicalWidth < 480 ? 64 : 74) * multiplier;
    nextSpawn = Math.floor(baseGap + Math.random() * 48 - Math.min(speed * 1.4, 14));
  }

  function drawSky(tick, nf) {
    const r = Math.round(248 + (38 - 248) * nf);
    const g = Math.round(250 + (53 - 250) * nf);
    const b = Math.round(252 + (74 - 252) * nf);
    const bgColor = `rgb(${r}, ${g}, ${b})`;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, logicalWidth, LOGICAL_HEIGHT);

    if (nf > 0.05) {
      ctx.save();
      ctx.fillStyle = "#cbd5e1";
      stars.forEach((s, idx) => {
        const twinkle = 0.55 + 0.35 * Math.sin(tick * 0.05 + idx);
        ctx.globalAlpha = nf * twinkle * 0.75;
        ctx.beginPath();
        ctx.arc(s.x * logicalWidth, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    const celestialX = logicalWidth < 480 ? logicalWidth - 38 : logicalWidth - 68;

    const sunY = 34 - nf * 52;
    if (sunY > -20) {
      ctx.save();
      ctx.globalAlpha = (1 - nf) * 0.85;
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(celestialX, sunY, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const moonY = 34 + (1 - nf) * 52;
    if (nf > 0.05) {
      ctx.save();
      ctx.globalAlpha = nf * 0.85;
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(celestialX, moonY, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(celestialX + 5.5, moonY - 2.5, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = nf > 0.5 ? "rgba(203, 213, 225, 0.14)" : "rgba(27, 42, 65, 0.08)";
    const activeSpeed = state === "playing" ? speed : 0.6;
    clouds.forEach((c) => {
      c.x -= activeSpeed * c.factor;
      if (c.x < -70) {
        c.x = logicalWidth + 50;
        c.y = 22 + Math.random() * 34;
      }
      ctx.beginPath();
      ctx.arc(c.x, c.y, 12 * c.scale, 0, Math.PI * 2);
      ctx.arc(c.x + 12 * c.scale, c.y - 4 * c.scale, 14 * c.scale, 0, Math.PI * 2);
      ctx.arc(c.x + 25 * c.scale, c.y, 11 * c.scale, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawCrossEye(x, y, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x - 2.4, y - 2.4);
    ctx.lineTo(x + 2.4, y + 2.4);
    ctx.moveTo(x + 2.4, y - 2.4);
    ctx.lineTo(x - 2.4, y + 2.4);
    ctx.stroke();
    ctx.restore();
  }

  function drawGhostCat(x, bottomY, tick, isNight, morph) {
    const h = cat.h;
    const y = bottomY - h;
    const ghostColor = isNight ? "#f1f5f9" : "#334155";
    const haloColor = isNight ? "#fde68a" : "#d97706";
    const flap = Math.sin(tick * 0.22) * 5;
    const m = Math.min(1, Math.max(0, morph));

    ctx.save();
    ctx.globalAlpha = Math.max(0.32, cat.ghostAlpha);

    if (m > 0.15) {
      ctx.save();
      ctx.globalAlpha = m * 0.95;
      ctx.strokeStyle = haloColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x + 22, y - 8, 8.5, 2.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (m > 0.05) {
      const wingSpan = 9 * m;
      ctx.fillStyle = isNight ? "rgba(241,245,249,0.78)" : "rgba(100,116,139,0.65)";
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 14);
      ctx.quadraticCurveTo(x + 9 - wingSpan * 1.4, y + 3 + flap * m, x + 9 - wingSpan * 1.8, y + 15 + flap * 0.6 * m);
      ctx.quadraticCurveTo(x + 4, y + 20, x + 10, y + 19);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x + 33, y + 14);
      ctx.quadraticCurveTo(x + 33 + wingSpan * 1.4, y + 3 - flap * m, x + 33 + wingSpan * 1.8, y + 15 - flap * 0.6 * m);
      ctx.quadraticCurveTo(x + 38, y + 20, x + 32, y + 19);
      ctx.closePath();
      ctx.fill();
    }

    const wave = Math.sin(tick * 0.25) * 2.2 * m;
    ctx.fillStyle = ghostColor;
    ctx.beginPath();
    ctx.moveTo(x + 9, y + 27);
    ctx.lineTo(x + 9, y + 11);
    ctx.quadraticCurveTo(x + 9, y + 2, x + 21, y + 2);
    ctx.quadraticCurveTo(x + 33, y + 2, x + 33, y + 11);
    ctx.lineTo(x + 33, y + 27);
    ctx.lineTo(x + 28, y + 24 + wave);
    ctx.lineTo(x + 21, y + 28 - wave);
    ctx.lineTo(x + 14, y + 24 + wave);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + 11, y + 6);
    ctx.lineTo(x + 13, y - 3);
    ctx.lineTo(x + 18, y + 4);
    ctx.moveTo(x + 24, y + 4);
    ctx.lineTo(x + 29, y - 3);
    ctx.lineTo(x + 31, y + 6);
    ctx.fill();

    const eyeBg = isNight ? "#1e293b" : "#ffffff";
    drawCrossEye(x + 17.5, y + 13, eyeBg);
    drawCrossEye(x + 26.5, y + 13, eyeBg);

    ctx.restore();
  }

  function drawCat(x, bottomY, tick, isNight) {
    const isDucking = ducking && cat.grounded;
    const h = isDucking ? cat.duckH : cat.h;
    const y = bottomY - h;
    const bodyColor = isNight ? COLOR_LIGHT : COLOR_PRIMARY;
    const eyeColor = isNight ? "#1e293b" : "#ffffff";

    ctx.save();
    ctx.fillStyle = bodyColor;

    const tailWag = Math.sin(tick * 0.25) * 4;
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + 3, y + h * 0.62);
    ctx.quadraticCurveTo(x - 10, y + h * 0.35 + tailWag, x - 6, y + 2);
    ctx.stroke();

    if (isDucking) {
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 4, 34, 12, 6);
      ctx.fill();

      ctx.fillStyle = eyeColor;
      ctx.fillRect(x + 28, y + 8, 3, 2.5);

      ctx.fillStyle = bodyColor;
      ctx.fillRect(x + 7, y + 15, 5, 3);
      ctx.fillRect(x + 24, y + 15, 5, 3);
    } else {
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 12, 26, 16, 6);
      ctx.fill();

      ctx.beginPath();
      ctx.roundRect(x + 16, y + 2, 18, 16, 5);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x + 17, y + 4);
      ctx.lineTo(x + 20, y - 5);
      ctx.lineTo(x + 24, y + 3);
      ctx.moveTo(x + 27, y + 3);
      ctx.lineTo(x + 31, y - 5);
      ctx.lineTo(x + 33, y + 4);
      ctx.fill();

      ctx.fillStyle = eyeColor;
      ctx.fillRect(x + 27, y + 7, 3, 3);

      ctx.fillStyle = bodyColor;
      const step = cat.grounded ? Math.sin(tick * 0.35) * 4 : 3;
      ctx.fillRect(x + 6, y + 27, 4, 5 + step * 0.4);
      ctx.fillRect(x + 20, y + 27, 4, 5 - step * 0.4);
    }

    ctx.restore();
  }

  function drawBuffMouse(obs, tick, isNight) {
    const { x, h } = obs;
    const y = GROUND_Y - h;
    ctx.save();

    const walk = Math.sin(tick * 0.25) * 3;
    ctx.fillStyle = isNight ? "#94a3b8" : "#334155";
    ctx.fillRect(x + 11, y + h - 10, 5, 10 + walk * 0.3);
    ctx.fillRect(x + 22, y + h - 10, 5, 10 - walk * 0.3);

    ctx.fillStyle = isNight ? "#cbd5e1" : "#475569";
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 12);
    ctx.lineTo(x + 32, y + 12);
    ctx.lineTo(x + 26, y + h - 9);
    ctx.lineTo(x + 12, y + h - 9);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isNight ? "#94a3b8" : "#334155";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + 7, y + 14);
    ctx.lineTo(x + 1, y + 20);
    ctx.lineTo(x + 4, y + 11);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 31, y + 14);
    ctx.lineTo(x + 37, y + 20);
    ctx.lineTo(x + 34, y + 11);
    ctx.stroke();

    ctx.fillStyle = isNight ? "#e2e8f0" : "#64748b";
    ctx.beginPath();
    ctx.arc(x + 12, y + 6, 5.5, 0, Math.PI * 2);
    ctx.arc(x + 26, y + 6, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(x + 19, y + 9, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 7);
    ctx.lineTo(x + 18, y + 9);
    ctx.moveTo(x + 24, y + 7);
    ctx.lineTo(x + 20, y + 9);
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.arc(x + 15, y + 11, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 27, y + h - 11);
    ctx.quadraticCurveTo(x + 38, y + h - 16, x + 36, y + h - 4);
    ctx.stroke();

    ctx.restore();
  }

  function drawBat(obs, tick, isNight) {
    const bob = Math.sin(tick * 0.14 + obs.phase) * 2.5;
    const x = obs.x;
    const y = obs.y + bob;
    const w = obs.w;
    const wingY = Math.sin(tick * 0.36 + obs.phase) * 8;

    const wingColor = isNight ? "#cbd5e1" : "#334155";
    const bodyColor = isNight ? "#f8fafc" : "#1e293b";

    ctx.save();

    ctx.fillStyle = wingColor;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + 10);
    ctx.lineTo(x + w * 0.32, y + 2 + wingY * 0.6);
    ctx.lineTo(x + 2, y + 7 + wingY);
    ctx.lineTo(x + 10, y + 15 + wingY * 0.45);
    ctx.lineTo(x + 17, y + 13 + wingY * 0.35);
    ctx.lineTo(x + 22, y + 18);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + 10);
    ctx.lineTo(x + w * 0.68, y + 2 - wingY * 0.6);
    ctx.lineTo(x + w - 2, y + 7 - wingY);
    ctx.lineTo(x + w - 10, y + 15 - wingY * 0.45);
    ctx.lineTo(x + w - 17, y + 13 - wingY * 0.35);
    ctx.lineTo(x + w - 22, y + 18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 10);
    ctx.lineTo(x + 15, y + 3);
    ctx.lineTo(x + 19, y + 8);
    ctx.lineTo(x + 21, y + 8);
    ctx.lineTo(x + 25, y + 3);
    ctx.lineTo(x + 24, y + 10);
    ctx.ellipse(x + 20, y + 13, 5.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(x + 17.5, y + 11.5, 1.8, 1.8);
    ctx.fillRect(x + 21.2, y + 11.5, 1.8, 1.8);

    ctx.restore();
  }

  function update() {
    frame++;

    const targetNight = Math.floor(score / 250) % 2 === 1 ? 1 : 0;
    nightFactor += (targetNight - nightFactor) * 0.02;
    const isNight = nightFactor > 0.5;

    drawSky(frame, nightFactor);

    ctx.strokeStyle = isNight ? "rgba(219, 228, 238, 0.35)" : "rgba(27, 42, 65, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(logicalWidth, GROUND_Y);
    ctx.stroke();

    if (state === "playing") {
      cat.vy += cat.gravity;
      cat.y += cat.vy;
      if (cat.y >= GROUND_Y) {
        cat.y = GROUND_Y;
        cat.vy = 0;
        cat.grounded = true;
      }

      nextSpawn--;
      if (nextSpawn <= 0) {
        scheduleNextSpawn();
      }

      const catIsDucking = ducking && cat.grounded;
      const catBottom = cat.y;
      const catTop = cat.y - (catIsDucking ? cat.duckH : cat.h);
      const catLeft = cat.x + 6;
      const catRight = cat.x + (catIsDucking ? 34 : cat.w) - 6;

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.x -= o.kind === "bat" ? speed * 1.08 : speed;

        if (o.kind === "bat") {
          drawBat(o, frame, isNight);
        } else {
          drawBuffMouse(o, frame, isNight);
        }

        const obsLeft = o.x + 6;
        const obsRight = o.x + o.w - 6;
        const obsTop = o.y + 4;
        const obsBottom = o.kind === "bat" ? o.y + o.h - 2 : GROUND_Y;

        const hit =
          catLeft < obsRight &&
          catRight > obsLeft &&
          catBottom > obsTop &&
          catTop < obsBottom;

        if (hit) {
          state = "dying";
          deathFrame = 0;
          ducking = false;
          cat.ghostY = cat.y;
          cat.ghostAlpha = 1;
          cat.ghostMorph = 0;
          if (score > highScore) {
            highScore = score;
            saveBestScore(highScore);
          }
          renderScore();
        }

        if (o.x + o.w < -40) obstacles.splice(i, 1);
      }

      if (frame % 5 === 0) {
        score++;
        const milestone = Math.floor(score / 100);
        if (milestone > lastSpeedMilestone) {
          lastSpeedMilestone = milestone;
          speed = Math.min(maxSpeed, baseSpeed + milestone * 0.28);
        }
        renderScore();
      }

      drawCat(cat.x, cat.y, frame, isNight);
    } else if (state === "idle") {
      drawCat(cat.x, cat.y, frame, isNight);
      const t = getCopy();
      const isMobile = logicalWidth < 500;
      ctx.fillStyle = isNight ? COLOR_LIGHT : COLOR_PRIMARY;
      ctx.font = `600 ${isMobile ? 11.5 : 14}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(isMobile ? t.idleMobile : t.idleDesktop, logicalWidth / 2, 74);
    } else if (state === "dying") {
      deathFrame++;
      obstacles.forEach((o) => (o.kind === "bat" ? drawBat(o, frame, isNight) : drawBuffMouse(o, frame, isNight)));

      if (deathFrame > 14) {
        cat.ghostMorph = Math.min(1, cat.ghostMorph + 0.045);
        cat.ghostY = Math.max(48, cat.ghostY - 0.55);
        cat.ghostAlpha = Math.max(0.55, cat.ghostAlpha - 0.005);
      }
      drawGhostCat(cat.x, cat.ghostY, frame, isNight, cat.ghostMorph);

      if (deathFrame >= 78) {
        state = "gameover";
      }
    } else if (state === "gameover") {
      obstacles.forEach((o) => (o.kind === "bat" ? drawBat(o, frame, isNight) : drawBuffMouse(o, frame, isNight)));

      cat.ghostMorph = 1;
      cat.ghostY = Math.max(48, cat.ghostY - 0.25);
      drawGhostCat(cat.x, cat.ghostY, frame, isNight, cat.ghostMorph);

      const t = getCopy();
      const isMobile = logicalWidth < 500;
      ctx.fillStyle = isNight ? "rgba(38, 53, 74, 0.42)" : "rgba(248, 250, 252, 0.48)";
      ctx.fillRect(0, 0, logicalWidth, LOGICAL_HEIGHT);
      ctx.fillStyle = isNight ? "#f8fafc" : COLOR_PRIMARY;
      ctx.font = `700 ${isMobile ? 12.5 : 16}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(isMobile ? t.overMobile : t.overDesktop, logicalWidth / 2, 118);
    }

    requestAnimationFrame(update);
  }

  update();
})();
