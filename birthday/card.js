/* qen.us Birthday Greeting Card — logic (US English only; no Korean hardcoded in file).
   User runtime input (?from, ?to, ?msg) may be any language; rendered via textContent only. */
'use strict';

const DEFAULT_CONFIG = {
  occasion: "birthday",
  introVideo: "assets/intro.mp4?v=20261224d",
  introPoster: "assets/intro_poster.jpg?v=20261224d",
  introLoopStart: 1.45,
  introLoopEnd: 3.60,
  openVideo: "assets/open.mp4",
  finaleVideo: "assets/finale.mp4",
  openPauseAt: 3.2,
  background: "assets/bg.jpg",
  backgroundOff: "assets/bg_off.jpg",
  songs: [
    { id: "1", label: "Candlelight Music Box", file: "assets/song1.mp3?v=20261224c" },
    { id: "2", label: "Midnight Velvet Piano", file: "assets/song2.mp3?v=20261224c" },
    { id: "3", label: "Golden Celebration Chimes", file: "assets/song3.mp3?v=20261224c" }
  ],
  palette: { base: "#12091d", accent1: "#ff7aa2", gold: "#ffd54a", text: "#fff7f0" },
  trigger: { object: "gift", hint: "Tap the gift to open" },
  secondTrigger: { object: "spark", hint: "Tap the spark to make a wish!" },
  starTopPct: 30.0,
  lightUp: true,
  shootingStar: true,
  title: "Happy Birthday!",
  blessingDefault: "Wishing you a year filled with joy, laughter, and bright moments.",
  signature: "With love, {name}",
  maxName: 20,
  maxTo: 20,
  maxMsg: 60,
  homeUrl: "../index.html"
};

let CONFIG = structuredClone(DEFAULT_CONFIG);
const BAD_WORDS = ["fuck", "shit", "bitch", "asshole"];
const reduceMotion = matchMedia("(prefers-reduced-motion:reduce)").matches;
const $ = (id) => document.getElementById(id);

function clean(v, max) {
  let s = (v || "").toString().slice(0, max).trim();
  for (const w of BAD_WORDS) s = s.replace(new RegExp(w, "ig"), "*".repeat(w.length));
  return s;
}

function trackEvent(name, eventParams) {
  if (typeof gtag === "function") {
    gtag("event", name, eventParams || {});
  }
}

function detectMsgLang(msg) {
  const s = (msg || "").trim();
  if (!s) return "default_en";
  if (/[\uac00-\ud7af\u3131-\u318e]/.test(s)) return "ko";
  if (/[\u3040-\u30ff]/.test(s)) return "ja";
  if (/[\u4e00-\u9fff]/.test(s)) return "zh";
  if (/[\u0600-\u06ff]/.test(s)) return "ar";
  if (/[\u0400-\u04ff]/.test(s)) return "cyrillic";
  return "latin_custom";
}

function getSongObj(id) {
  return (CONFIG.songs || []).find((s) => s.id === String(id)) || (CONFIG.songs && CONFIG.songs[0]);
}

function getStudioEventParams() {
  const msgEl = $("stMsg");
  const msgVal = clean(msgEl ? msgEl.value : "", CONFIG.maxMsg);
  const songObj = getSongObj(selectedSongId);
  return {
    occasion: CONFIG.occasion || "birthday",
    song_id: String(selectedSongId || "1"),
    song_label: songObj ? songObj.label : "Song " + String(selectedSongId || "1"),
    msg_lang: detectMsgLang(msgVal),
    has_custom_msg: Boolean(msgVal),
    ui_lang: (navigator.language || "unknown").slice(0, 10)
  };
}

const params = new URLSearchParams(location.search);
let fromName = clean(params.get("from"), DEFAULT_CONFIG.maxName) || "Friend";
let toName = clean(params.get("to"), DEFAULT_CONFIG.maxTo);
let customMsg = clean(params.get("msg"), DEFAULT_CONFIG.maxMsg);
let selectedSongId = params.get("song") || "1";
let isStudioMode = params.get("make") === "1";

/* ================= Audio: BGM + Web Audio Celebration SFX ================= */
const bgm = $("bgm");
bgm.loop = true;
const introVideo = $("introVideo");
const openVideo = $("openVideo");
const finaleVideo = $("finaleVideo");
const soundToggle = $("soundToggle");
const replayBtn = $("replayBtn");
const makeOwnBtn = $("makeOwnBtn");

let isMuted = false;
let bgmStarted = false;
let bgmFadeTimer = null;
let stateTimers = [];
let hasGesture = false;
let sfxAc = null;
let sfxMaster = null;

function addStateTimer(fn, ms) {
  const id = setTimeout(fn, ms);
  stateTimers.push(id);
  return id;
}
function clearStateTimers() {
  while (stateTimers.length) clearTimeout(stateTimers.pop());
}

function getSfxCtx() {
  if (isMuted) return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!sfxAc || sfxAc.state === "closed") {
      sfxAc = new AC();
      sfxMaster = sfxAc.createGain();
      sfxMaster.gain.value = isMuted ? 0 : 1.0;
      sfxMaster.connect(sfxAc.destination);
    }
    if (sfxAc.state === "suspended") {
      sfxAc.resume().catch(() => {});
    }
    return { ac: sfxAc, master: sfxMaster };
  } catch (e) {
    return null;
  }
}

function playBellNote(ctxObj, freq, startTime, peak, dur) {
  const { ac, master } = ctxObj;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, startTime);
  g.gain.exponentialRampToValueAtTime(peak, startTime + 0.014);
  g.gain.exponentialRampToValueAtTime(0.0007, startTime + dur);
  osc.connect(g).connect(master);
  osc.start(startTime);
  osc.stop(startTime + dur + 0.06);

  const over = ac.createOscillator();
  const og = ac.createGain();
  over.type = "sine";
  over.frequency.value = freq * 2;
  og.gain.setValueAtTime(0.0001, startTime);
  og.gain.exponentialRampToValueAtTime(peak * 0.24, startTime + 0.012);
  og.gain.exponentialRampToValueAtTime(0.0005, startTime + dur * 0.55);
  over.connect(og).connect(master);
  over.start(startTime);
  over.stop(startTime + dur * 0.65);
}

function startBgm(songId) {
  const s = getSongObj(songId || selectedSongId);
  if (!s) return;
  if (bgm.getAttribute("src") !== s.file) {
    bgm.src = s.file;
  }
  if (isMuted) return;
  bgm.volume = 0.04;
  bgm.play().then(() => {
    bgmStarted = true;
    clearInterval(bgmFadeTimer);
    let v = 0.04;
    bgmFadeTimer = setInterval(() => {
      v = Math.min(0.76, v + 0.04);
      bgm.volume = v;
      if (v >= 0.76) clearInterval(bgmFadeTimer);
    }, 90);
  }).catch(() => {});
}

soundToggle.addEventListener("click", () => {
  hasGesture = true;
  isMuted = !isMuted;
  soundToggle.textContent = isMuted ? "\uD83D\uDD07" : "\uD83D\uDD0A";
  bgm.muted = isMuted;
  if (sfxMaster && sfxAc) {
    sfxMaster.gain.setTargetAtTime(isMuted ? 0 : 1.0, sfxAc.currentTime, 0.02);
  }
  if (!isMuted) {
    playTapSfx();
    if (bgmStarted && bgm.paused) bgm.play().catch(() => {});
  }
});

function playTapSfx() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const now = ctxObj.ac.currentTime + 0.005;
  playBellNote(ctxObj, 1174.66, now, 0.24, 0.14);
  playBellNote(ctxObj, 1567.98, now + 0.045, 0.20, 0.18);
}

function playGiftOpenSfx() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const now = ctxObj.ac.currentTime + 0.02;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    playBellNote(ctxObj, f, now + i * 0.11, 0.22, 0.65);
  });
}

function playSparkReadySfx() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const now = ctxObj.ac.currentTime + 0.01;
  playBellNote(ctxObj, 1318.51, now, 0.26, 0.55);
  playBellNote(ctxObj, 1760.0, now + 0.10, 0.26, 0.72);
}

function playWishSparkSfx() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const { ac, master } = ctxObj;
  const now = ac.currentTime + 0.01;

  const glide = ac.createOscillator();
  const gg = ac.createGain();
  glide.type = "sine";
  glide.frequency.setValueAtTime(660, now);
  glide.frequency.exponentialRampToValueAtTime(1760, now + 0.45);
  gg.gain.setValueAtTime(0.0001, now);
  gg.gain.exponentialRampToValueAtTime(0.24, now + 0.06);
  gg.gain.exponentialRampToValueAtTime(0.0007, now + 0.52);
  glide.connect(gg).connect(master);
  glide.start(now);
  glide.stop(now + 0.58);

  playBellNote(ctxObj, 1567.98, now + 0.32, 0.25, 0.70);
  playBellNote(ctxObj, 2093.0, now + 0.44, 0.24, 0.85);
}

function playCelebrateSfx() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const now = ctxObj.ac.currentTime + 0.02;
  const chord = [783.99, 987.77, 1174.66, 1567.98, 1975.53, 2093.0];
  chord.forEach((f, i) => {
    playBellNote(ctxObj, f, now + i * 0.12, 0.24, 0.95);
  });
}

/* ================= Canvas particles & candle-light glints ================= */
const cv = $("fx"), ctx = cv.getContext("2d");
let W = 390, H = 844, dpr = 1;

function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = cv.clientWidth || innerWidth;
  H = cv.clientHeight || innerHeight;
  cv.width = W * dpr;
  cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize);

function sprite(color) {
  const s = 40, c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d"), grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, color);
  grd.addColorStop(0.35, color.replace("1)", ".55)"));
  grd.addColorStop(1, color.replace("1)", "0)"));
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  return c;
}
const dotGold = sprite("rgba(255,220,130,1)");
const dotRose = sprite("rgba(255,148,186,1)");
const dotWarm = sprite("rgba(255,248,220,1)");

let bokeh = [], embers = [], glints = [], shoot = null;
let embersOn = false;
let sweepActive = false, sweepStart = 0;
const SWEEP_MS = reduceMotion ? 300 : 2200;

function initParticles() {
  resize();
  const n = reduceMotion ? 34 : 76;
  bokeh = Array.from({ length: n }, () => {
    const big = Math.random() < 0.34;
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      r: big ? 6 + Math.random() * 10 : 1.4 + Math.random() * 2.4,
      o: big ? 0.08 + Math.random() * 0.1 : 0.24 + Math.random() * 0.34,
      vy: -(0.14 + Math.random() * 0.3),
      vx: (Math.random() - 0.5) * 0.2,
      rose: Math.random() < 0.34
    };
  });
}

function getBgImgRect() {
  const ratio = 9 / 16;
  const viewRatio = W / H;
  let x, y, w, h;
  if (viewRatio > ratio) {
    w = W; h = W / ratio; x = 0; y = (H - h) / 2;
  } else {
    h = H; w = H * ratio; x = (W - w) / 2; y = 0;
  }
  return { x, y, w, h };
}

function fireShootingStar() {
  if (!CONFIG.shootingStar) return;
  const rect = getBgImgRect();
  const targetX = rect.x + rect.w * 0.50;
  const targetY = rect.y + rect.h * 0.34;
  const startX = W * 0.50;
  const startY = H * 0.29;
  shoot = {
    x: startX, y: startY,
    sx: startX, sy: startY,
    tx: targetX, ty: targetY,
    p: 0, trail: []
  };
}

function drawGlint(x, y, size, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#fff8dc";
  ctx.beginPath();
  const inner = size * 0.18;
  ctx.moveTo(0, -size);
  ctx.lineTo(inner, -inner);
  ctx.lineTo(size, 0);
  ctx.lineTo(inner, inner);
  ctx.lineTo(0, size);
  ctx.lineTo(-inner, inner);
  ctx.lineTo(-size, 0);
  ctx.lineTo(-inner, -inner);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function scheduleCandleGlints() {
  glints = [];
  const rect = getBgImgRect();
  const candleSpots = [
    { xn: 0.36, yn: 0.39, d: 140, s: 11 },
    { xn: 0.43, yn: 0.38, d: 280, s: 12 },
    { xn: 0.50, yn: 0.36, d: 60, s: 15 },
    { xn: 0.58, yn: 0.38, d: 240, s: 12 },
    { xn: 0.65, yn: 0.39, d: 390, s: 11 }
  ];
  candleSpots.forEach((c) => {
    glints.push({
      x: rect.x + rect.w * c.xn,
      y: rect.y + rect.h * c.yn,
      triggerT: c.d,
      size: c.s
    });
  });
  for (let i = 0; i < 10; i++) {
    glints.push({
      x: rect.x + rect.w * (0.26 + Math.random() * 0.48),
      y: rect.y + rect.h * (0.20 + Math.random() * 0.32),
      triggerT: 500 + i * 110,
      size: 4 + Math.random() * 4.5
    });
  }
}

function startPhotoSweep() {
  const bgOn = $("bgOn");
  if (!CONFIG.lightUp) {
    bgOn.classList.add("full");
    return;
  }
  bgOn.classList.remove("full");
  bgOn.style.setProperty("--sweep", "20%");
  bgOn.classList.add("lit");
  sweepStart = performance.now();
  sweepActive = true;
  scheduleCandleGlints();
}

function draw(t) {
  ctx.clearRect(0, 0, W, H);

  if (sweepActive) {
    const elapsed = performance.now() - sweepStart;
    const raw = Math.min(1, elapsed / SWEEP_MS);
    const eased = 1 - Math.pow(1 - raw, 1.85);
    const pct = 20 + eased * 92;
    $("bgOn").style.setProperty("--sweep", pct.toFixed(2) + "%");
    if (raw >= 1) {
      sweepActive = false;
      $("bgOn").classList.add("full");
    }
  }

  /* floating champagne & rose-gold bokeh */
  for (const f of bokeh) {
    f.y += f.vy;
    f.x += f.vx + Math.sin((t + f.y) / 1100) * 0.12;
    if (f.y < -24) { f.y = H + 24; f.x = Math.random() * W; }
    ctx.globalAlpha = f.o * (embersOn ? 1.25 : 0.72);
    const img = f.rose ? dotRose : dotGold;
    ctx.drawImage(img, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
  }

  /* warm candle embers rising after reveal */
  if (embersOn) {
    if (embers.length < (reduceMotion ? 8 : 24) && Math.random() < 0.26) {
      embers.push({
        x: W * 0.5 + (Math.random() - 0.5) * W * 0.44,
        y: H * 0.48 + Math.random() * H * 0.16,
        r: 1.5 + Math.random() * 2.1,
        o: 0.46 + Math.random() * 0.34,
        vy: 0.28 + Math.random() * 0.42
      });
    }
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i];
      e.y -= e.vy;
      e.o -= 0.0045;
      if (e.o <= 0) { embers.splice(i, 1); continue; }
      ctx.globalAlpha = e.o;
      ctx.drawImage(dotWarm, e.x - e.r, e.y - e.r, e.r * 2, e.r * 2);
    }
  }

  /* wish spark gliding to center candle */
  if (shoot) {
    shoot.p += 0.032;
    const ease = 1 - Math.pow(1 - Math.min(1, shoot.p), 3);
    shoot.x = shoot.sx + (shoot.tx - shoot.sx) * ease + Math.sin(ease * Math.PI) * 12;
    shoot.y = shoot.sy + (shoot.ty - shoot.sy) * ease;
    shoot.trail.push({ x: shoot.x, y: shoot.y });
    if (shoot.trail.length > 16) shoot.trail.shift();

    const fade = shoot.p > 0.85 ? Math.max(0, (1 - shoot.p) / 0.15) : 1;
    for (let i = 0; i < shoot.trail.length; i++) {
      const pt = shoot.trail[i], a = (i / shoot.trail.length) * fade * 0.72;
      ctx.globalAlpha = a;
      ctx.drawImage(dotGold, pt.x - 3, pt.y - 3, 6, 6);
    }
    ctx.globalAlpha = fade;
    ctx.drawImage(dotWarm, shoot.x - 9, shoot.y - 9, 18, 18);
    drawGlint(shoot.x, shoot.y, 10, fade);
    if (shoot.p >= 1) shoot = null;
  }

  /* candle ignition glints */
  if (glints.length) {
    const elapsed = performance.now() - sweepStart;
    let alive = false;
    for (const g of glints) {
      const age = elapsed - g.triggerT;
      if (age < 0) { alive = true; continue; }
      if (age > 700) continue;
      alive = true;
      const pulse = Math.sin((age / 700) * Math.PI);
      drawGlint(g.x, g.y, g.size * (0.6 + 0.45 * pulse), pulse * 0.92);
    }
    if (!alive) glints = [];
  }

  ctx.globalAlpha = 1;
  requestAnimationFrame(draw);
}

/* ================= State machine ================= */
let state = "intro";
let starShown = false;
let finaleShown = false;
let openFailed = false;
let finaleFailed = false;

const card = $("card"), share = $("share"), hint = $("hint"), trigger = $("trigger"), star = $("star");
const senderTop = $("senderTop"), studio = $("studio"), studioBackdrop = $("studioBackdrop");

function applyCardContent() {
  document.documentElement.style.setProperty("--base", CONFIG.palette.base);
  document.documentElement.style.setProperty("--accent1", CONFIG.palette.accent1);
  document.documentElement.style.setProperty("--gold", CONFIG.palette.gold);
  document.documentElement.style.setProperty("--text", CONFIG.palette.text);

  const bgOff = $("bgOff");
  const bgOn = $("bgOn");
  bgOff.onerror = () => { bgOff.style.display = "none"; };
  bgOn.onerror = () => { bgOn.style.display = "none"; };
  bgOff.src = CONFIG.backgroundOff || CONFIG.background;
  bgOn.src = CONFIG.background;

  senderTop.textContent = toName
    ? fromName + " sent " + toName + " a birthday card"
    : fromName + " sent you a birthday card";
  hint.textContent = CONFIG.trigger.hint;
  $("title").textContent = toName ? "Happy Birthday, " + toName + "!" : CONFIG.title;
  $("blessing").textContent = customMsg || CONFIG.blessingDefault;
  $("signature").textContent = CONFIG.signature.replace("{name}", fromName);
  $("backHome").href = CONFIG.homeUrl || "../index.html";

  if (introVideo && CONFIG.introVideo) {
    if (CONFIG.introPoster || CONFIG.backgroundOff) {
      introVideo.poster = CONFIG.introPoster || CONFIG.backgroundOff;
    }
    if (!isStudioMode && introVideo.getAttribute("src") !== CONFIG.introVideo) {
      introVideo.src = CONFIG.introVideo;
    }
    introVideo.onerror = () => { introVideo.style.display = "none"; };
  }
  if (openVideo && CONFIG.openVideo) {
    if (CONFIG.introPoster || CONFIG.backgroundOff) {
      openVideo.poster = CONFIG.introPoster || CONFIG.backgroundOff;
    }
    if (!isStudioMode && openVideo.getAttribute("src") !== CONFIG.openVideo) {
      openVideo.src = CONFIG.openVideo;
    }
    openVideo.onerror = () => {
      openFailed = true;
      openVideo.style.display = "none";
    };
  }
  if (finaleVideo && CONFIG.finaleVideo) {
    if (CONFIG.background) finaleVideo.poster = CONFIG.background;
    if (!isStudioMode && finaleVideo.getAttribute("src") !== CONFIG.finaleVideo) {
      finaleVideo.src = CONFIG.finaleVideo;
    }
    finaleVideo.onerror = () => {
      finaleFailed = true;
      finaleVideo.style.display = "none";
    };
  }

  const rect = getBgImgRect();
  const ax = rect.x + rect.w * 0.50;
  const ay = rect.y + rect.h * ((CONFIG.starTopPct || 30.0) / 100);
  star.style.left = (ax / W * 100).toFixed(2) + "%";
  star.style.top = (ay / H * 100).toFixed(2) + "%";
}

function showSparkTrigger() {
  if (state !== "starFalling" || starShown) return;
  starShown = true;
  if (openVideo && !openFailed) {
    try { openVideo.pause(); } catch (e) {}
  }
  playSparkReadySfx();
  star.hidden = false;
  hint.classList.add("star-hint");
  hint.textContent = CONFIG.secondTrigger.hint;
}

function enterFinaleReveal() {
  if (state !== "revealed" || finaleShown) return;
  finaleShown = true;

  if (finaleVideo && CONFIG.finaleVideo && !finaleFailed && finaleVideo.style.display !== "none") {
    try { finaleVideo.currentTime = 0; } catch (e) {}
    finaleVideo.muted = true;
    finaleVideo.play().catch(() => {});
    finaleVideo.classList.add("show");
  }

  if (introVideo) {
  introVideo.addEventListener("timeupdate", () => {
    if (state !== "intro") return;
    const loopEnd = Number(CONFIG.introLoopEnd) || 3.60;
    const loopStart = Number(CONFIG.introLoopStart) || 1.45;
    if (introVideo.currentTime >= loopEnd) {
      try { introVideo.currentTime = loopStart; } catch (e) {}
    }
  });
  introVideo.addEventListener("ended", () => {
    if (state !== "intro") return;
    const loopStart = Number(CONFIG.introLoopStart) || 1.45;
    try {
      introVideo.currentTime = loopStart;
      introVideo.play().catch(() => {});
    } catch (e) {}
  });
}

if (openVideo) {
    addStateTimer(() => {
      if (state === "revealed") {
        openVideo.classList.remove("show");
        try { openVideo.pause(); } catch (e) {}
      }
    }, 650);
  }

  startPhotoSweep();
  playCelebrateSfx();
  embersOn = true;

  addStateTimer(() => {
    if (state !== "revealed") return;
    card.classList.add("show");
    card.setAttribute("aria-hidden", "false");
  }, reduceMotion ? 150 : 350);

  addStateTimer(() => {
    if (state !== "revealed") return;
    share.classList.add("show");
    share.setAttribute("aria-hidden", "false");
  }, reduceMotion ? 350 : 800);
}

if (introVideo) {
  introVideo.addEventListener("timeupdate", () => {
    if (state !== "intro") return;
    const loopEnd = Number(CONFIG.introLoopEnd) || 3.60;
    const loopStart = Number(CONFIG.introLoopStart) || 1.45;
    if (introVideo.currentTime >= loopEnd) {
      try { introVideo.currentTime = loopStart; } catch (e) {}
    }
  });
  introVideo.addEventListener("ended", () => {
    if (state !== "intro") return;
    const loopStart = Number(CONFIG.introLoopStart) || 1.45;
    try {
      introVideo.currentTime = loopStart;
      introVideo.play().catch(() => {});
    } catch (e) {}
  });
}

if (openVideo) {
  openVideo.addEventListener("timeupdate", () => {
    if (state === "starFalling" && !starShown) {
      const pauseAt = Number(CONFIG.openPauseAt) || 3.2;
      if (openVideo.currentTime >= pauseAt) {
        showSparkTrigger();
      }
    }
  });
  openVideo.addEventListener("ended", () => {
    if (state === "revealed" && !finaleShown) {
      enterFinaleReveal();
    }
  });
}

function resetExperienceToIntro() {
  clearStateTimers();
  clearInterval(bgmFadeTimer);
  bgm.pause();
  bgm.currentTime = 0;
  bgmStarted = false;

  state = "intro";
  starShown = false;
  finaleShown = false;
  embersOn = false;
  embers = [];
  sweepActive = false;
  glints = [];
  shoot = null;
  applyCardContent();

  const bgOn = $("bgOn");
  bgOn.classList.remove("lit", "full");
  bgOn.style.setProperty("--sweep", "-12%");

  if (introVideo && introVideo.style.display !== "none") {
    introVideo.classList.remove("hide");
    try { introVideo.currentTime = 0; } catch (e) {}
    if (!isStudioMode) introVideo.play().catch(() => {});
  }
  if (introVideo) {
  introVideo.addEventListener("timeupdate", () => {
    if (state !== "intro") return;
    const loopEnd = Number(CONFIG.introLoopEnd) || 3.60;
    const loopStart = Number(CONFIG.introLoopStart) || 1.45;
    if (introVideo.currentTime >= loopEnd) {
      try { introVideo.currentTime = loopStart; } catch (e) {}
    }
  });
  introVideo.addEventListener("ended", () => {
    if (state !== "intro") return;
    const loopStart = Number(CONFIG.introLoopStart) || 1.45;
    try {
      introVideo.currentTime = loopStart;
      introVideo.play().catch(() => {});
    } catch (e) {}
  });
}

if (openVideo) {
    openVideo.classList.remove("show");
    try { openVideo.pause(); openVideo.currentTime = 0; } catch (e) {}
  }
  if (finaleVideo) {
    finaleVideo.classList.remove("show");
    try { finaleVideo.pause(); finaleVideo.currentTime = 0; } catch (e) {}
  }

  senderTop.classList.remove("hide");
  senderTop.classList.add("show");

  replayBtn.hidden = true;
  makeOwnBtn.hidden = false;
  trigger.style.display = "";
  star.hidden = true;
  star.style.display = "";
  hint.style.display = "";
  hint.classList.remove("star-hint");
  hint.textContent = CONFIG.trigger.hint;

  card.classList.remove("show");
  card.setAttribute("aria-hidden", "true");
  share.classList.remove("show");
  share.setAttribute("aria-hidden", "true");
}

function toStarFalling() {
  if (state !== "intro") return;
  hasGesture = true;
  state = "starFalling";
  starShown = false;

  trackEvent("card_open", {
    occasion: CONFIG.occasion || "birthday",
    song_id: String(selectedSongId || "1"),
    has_custom_msg: Boolean(customMsg),
    has_from_name: Boolean(params.get("from"))
  });

  replayBtn.hidden = false;
  makeOwnBtn.hidden = true;
  trigger.style.display = "none";
  senderTop.classList.add("hide");
  hint.textContent = "";

  startBgm(selectedSongId);
  playTapSfx();
  playGiftOpenSfx();

  if (introVideo) {
    introVideo.classList.add("hide");
    addStateTimer(() => { if (state !== "intro") introVideo.pause(); }, 550);
  }

  const canPlayOpen = openVideo && CONFIG.openVideo && !openFailed && openVideo.style.display !== "none" && !reduceMotion;
  if (canPlayOpen) {
    if (openVideo.getAttribute("src") !== CONFIG.openVideo) {
      openVideo.src = CONFIG.openVideo;
    }
    try { openVideo.currentTime = 0; } catch (e) {}
    openVideo.muted = true;
    openVideo.classList.add("show");
    openVideo.play().catch(() => {
      addStateTimer(showSparkTrigger, 900);
    });
    /* Safety fallback in case timeupdate stalls */
    addStateTimer(() => {
      if (state === "starFalling" && !starShown) showSparkTrigger();
    }, 3900);
  } else {
    addStateTimer(showSparkTrigger, reduceMotion ? 200 : 850);
  }
}

function toRevealed() {
  if (state !== "starFalling") return;
  hasGesture = true;
  state = "revealed";
  finaleShown = false;

  trackEvent("card_candles_lit", {
    occasion: CONFIG.occasion || "birthday",
    song_id: String(selectedSongId || "1")
  });

  replayBtn.hidden = false;
  makeOwnBtn.hidden = true;
  star.style.display = "none";
  hint.style.display = "none";

  playTapSfx();
  playWishSparkSfx();
  fireShootingStar();

  if (finaleVideo && CONFIG.finaleVideo && !finaleFailed) {
    if (finaleVideo.getAttribute("src") !== CONFIG.finaleVideo) {
      finaleVideo.src = CONFIG.finaleVideo;
    }
    finaleVideo.load();
  }

  const canFinishOpen = openVideo && !openFailed && openVideo.style.display !== "none" && !reduceMotion;
  if (canFinishOpen) {
    const pauseAt = Number(CONFIG.openPauseAt) || 3.2;
    if (openVideo.currentTime < pauseAt - 0.15) {
      try { openVideo.currentTime = pauseAt; } catch (e) {}
    }
    openVideo.play().catch(() => {
      enterFinaleReveal();
    });
    /* Fallback timer if ended event does not fire */
    addStateTimer(() => {
      if (state === "revealed" && !finaleShown) enterFinaleReveal();
    }, 4300);
  } else {
    addStateTimer(enterFinaleReveal, reduceMotion ? 200 : 750);
  }
}

trigger.addEventListener("click", toStarFalling);
star.addEventListener("click", toRevealed);
replayBtn.addEventListener("click", () => {
  hasGesture = true;
  playTapSfx();
  resetExperienceToIntro();
});

/* ================= URL Builder & Share ================= */
function buildCardUrl(nameVal, msgVal, songVal, toVal) {
  const name = clean(nameVal, CONFIG.maxName);
  const to = clean(toVal, CONFIG.maxTo);
  const msg = clean(msgVal, CONFIG.maxMsg);
  const u = new URL(location.origin + location.pathname);
  if (name) u.searchParams.set("from", name);
  if (to) u.searchParams.set("to", to);
  if (msg) u.searchParams.set("msg", msg);
  if (songVal && String(songVal) !== "1") u.searchParams.set("song", String(songVal));
  return u.toString();
}

function showToast(el, txt) {
  el.textContent = txt;
  el.hidden = false;
}

$("create").addEventListener("click", () => {
  hasGesture = true;
  playTapSfx();
  const val = clean($("nameInput").value, CONFIG.maxName);
  if (!val) {
    $("nameInput").focus();
    showToast($("toast"), "Please enter your name first.");
    return;
  }
  $("shareBtns").hidden = false;
  showToast($("toast"), "Your card link is ready below.");
  trackEvent("card_share", {
    occasion: CONFIG.occasion || "birthday",
    method: "quick_send",
    song_id: "1"
  });
});

async function handleShare(url, toastEl) {
  if (navigator.share) {
    try {
      await navigator.share({ title: CONFIG.title, text: "A Birthday card for you", url });
      return;
    } catch (e) { /* user cancelled */ }
  }
  await navigator.clipboard.writeText(url);
  showToast(toastEl, "Link copied! Paste it anywhere.");
}

$("shareBtn").addEventListener("click", () => {
  hasGesture = true;
  playTapSfx();
  trackEvent("card_share", {
    occasion: CONFIG.occasion || "birthday",
    method: "quick_share",
    song_id: "1"
  });
  handleShare(buildCardUrl($("nameInput").value, "", "1", ""), $("toast"));
});
$("copyBtn").addEventListener("click", async () => {
  hasGesture = true;
  playTapSfx();
  trackEvent("card_share", {
    occasion: CONFIG.occasion || "birthday",
    method: "quick_copy",
    song_id: "1"
  });
  await navigator.clipboard.writeText(buildCardUrl($("nameInput").value, "", "1", ""));
  showToast($("toast"), "Link copied! Paste it anywhere.");
});

/* ================= Studio Mode (?make=1) ================= */
let previewAudio = new Audio();
let previewingId = null;

function stopPreviewAudio() {
  previewAudio.pause();
  previewAudio.currentTime = 0;
  previewingId = null;
  renderSongList();
}

function renderSongList() {
  const list = $("songList");
  list.innerHTML = "";
  (CONFIG.songs || []).forEach((s) => {
    const row = document.createElement("div");
    row.className = "song-item" + (String(s.id) === String(selectedSongId) ? " active" : "");

    const pickBtn = document.createElement("button");
    pickBtn.type = "button";
    pickBtn.className = "song-pick";
    pickBtn.setAttribute("role", "radio");
    pickBtn.setAttribute("aria-checked", String(s.id) === String(selectedSongId) ? "true" : "false");

    const dot = document.createElement("span");
    dot.className = "song-dot";
    const lbl = document.createElement("span");
    lbl.textContent = s.label;
    pickBtn.append(dot, lbl);

    pickBtn.addEventListener("click", () => {
      hasGesture = true;
      playTapSfx();
      selectedSongId = String(s.id);
      renderSongList();
    });

    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "song-play";
    const isPlaying = previewingId === String(s.id);
    playBtn.textContent = isPlaying ? "Stop" : "Listen";
    playBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      hasGesture = true;
      playTapSfx();
      selectedSongId = String(s.id);
      if (isPlaying) {
        stopPreviewAudio();
      } else {
        previewAudio.src = s.file;
        previewAudio.volume = 0.8;
        previewingId = String(s.id);
        previewAudio.play().catch(() => {});
        renderSongList();
      }
    });

    row.append(pickBtn, playBtn);
    list.appendChild(row);
  });
}

function openStudio() {
  isStudioMode = true;
  if (introVideo) introVideo.pause();
  if (openVideo) openVideo.pause();
  if (finaleVideo) finaleVideo.pause();
  replayBtn.hidden = true;
  studioBackdrop.hidden = false;
  studioBackdrop.setAttribute("aria-hidden", "false");
  studio.hidden = false;
  studio.setAttribute("aria-hidden", "false");
  if (params.get("from")) $("stName").value = clean(params.get("from"), CONFIG.maxName);
  if (params.get("to")) $("stTo").value = clean(params.get("to"), CONFIG.maxTo);
  if (params.get("msg")) $("stMsg").value = clean(params.get("msg"), CONFIG.maxMsg);
  $("stCount").textContent = ($("stMsg").value.length) + "/" + CONFIG.maxMsg;
  renderSongList();
}

function closeStudio() {
  stopPreviewAudio();
  isStudioMode = false;
  studioBackdrop.hidden = true;
  studioBackdrop.setAttribute("aria-hidden", "true");
  studio.hidden = true;
  studio.setAttribute("aria-hidden", "true");
  if (state === "intro" && introVideo && introVideo.style.display !== "none") {
    introVideo.play().catch(() => {});
  }
}

$("stMsg").addEventListener("input", () => {
  $("stCount").textContent = $("stMsg").value.length + "/" + CONFIG.maxMsg;
});

$("openStudio").addEventListener("click", (e) => {
  e.preventDefault();
  hasGesture = true;
  playTapSfx();
  bgm.pause();
  openStudio();
});

makeOwnBtn.addEventListener("click", () => {
  hasGesture = true;
  playTapSfx();
  bgm.pause();
  openStudio();
});

$("studioClose").addEventListener("click", () => {
  hasGesture = true;
  playTapSfx();
  closeStudio();
});

studioBackdrop.addEventListener("click", (e) => {
  if (e.target === studioBackdrop) {
    hasGesture = true;
    closeStudio();
  }
});

$("stPreview").addEventListener("click", () => {
  hasGesture = true;
  playTapSfx();
  fromName = clean($("stName").value, CONFIG.maxName) || "Friend";
  toName = clean($("stTo").value, CONFIG.maxTo);
  customMsg = clean($("stMsg").value, CONFIG.maxMsg);
  closeStudio();
  resetExperienceToIntro();
});

$("stCreate").addEventListener("click", () => {
  hasGesture = true;
  playTapSfx();
  const val = clean($("stName").value, CONFIG.maxName);
  if (!val) {
    $("stName").focus();
    showToast($("stToast"), "Please enter your name first.");
    return;
  }
  $("stShareBtns").hidden = false;
  showToast($("stToast"), "Your custom card link is ready below.");
  trackEvent("card_create", {
    action: "create_link",
    ...getStudioEventParams()
  });
});

$("stShareBtn").addEventListener("click", () => {
  hasGesture = true;
  playTapSfx();
  trackEvent("card_share", {
    method: "studio_share",
    ...getStudioEventParams()
  });
  handleShare(buildCardUrl($("stName").value, $("stMsg").value, selectedSongId, $("stTo").value), $("stToast"));
});
$("stCopyBtn").addEventListener("click", async () => {
  hasGesture = true;
  playTapSfx();
  const studioParams = getStudioEventParams();
  trackEvent("card_create", {
    action: "copy_link",
    ...studioParams
  });
  trackEvent("card_share", {
    method: "studio_copy",
    ...studioParams
  });
  await navigator.clipboard.writeText(buildCardUrl($("stName").value, $("stMsg").value, selectedSongId, $("stTo").value));
  showToast($("stToast"), "Link copied! Paste it anywhere.");
});

/* ================= Boot ================= */
async function boot() {
  try {
    const res = await fetch("config.json?v=20261224d", { cache: "no-cache" });
    if (res.ok) {
      const loaded = await res.json();
      CONFIG = { ...DEFAULT_CONFIG, ...loaded, palette: { ...DEFAULT_CONFIG.palette, ...(loaded.palette || {}) } };
      fromName = clean(params.get("from"), CONFIG.maxName) || "Friend";
      toName = clean(params.get("to"), CONFIG.maxTo);
      customMsg = clean(params.get("msg"), CONFIG.maxMsg);
    }
  } catch (e) { /* file:// fallback uses DEFAULT_CONFIG */ }

  initParticles();
  requestAnimationFrame(draw);
  resetExperienceToIntro();

  if (isStudioMode) {
    openStudio();
  }
}

boot();
