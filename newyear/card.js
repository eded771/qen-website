/* qen.us 2027 New Year Greeting Card — logic (US English only; no Korean hardcoded in file).
   User runtime input (?from name, ?msg blessing) may be any language; rendered via textContent only. */
'use strict';

const DEFAULT_CONFIG = {
  occasion: "newyear",
  introVideo: "assets/intro.mp4",
  introPoster: "assets/intro_poster.jpg",
  fireworksVideo: "assets/fireworks.mp4",
  background: "assets/bg.jpg",
  backgroundOff: "assets/bg_off.jpg",
  songs: [
    { id: "1", label: "Midnight Piano", file: "assets/song1.mp3" },
    { id: "2", label: "Grand Orchestra", file: "assets/song2.mp3" },
    { id: "3", label: "Golden Chimes", file: "assets/song3.mp3" }
  ],
  palette: { base: "#070b18", accent1: "#8cb4ff", gold: "#ffd54a", text: "#fff6df" },
  trigger: { object: "fireworks", hint: "Tap to count down" },
  secondTrigger: { object: "spark", hint: "Tap the spark to burst the fireworks!" },
  sparkTopPct: 41.0,
  lightUp: true,
  shootingStar: true,
  title: "Happy New Year 2027",
  blessingDefault: "Wishing you a year of peace, joy, and bright new beginnings.",
  signature: "With love, {name}",
  maxName: 20,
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
  if (/[\u0900-\u097f]/.test(s)) return "hi";
  return "latin_custom";
}

function getCardBaseParams(songIdVal, msgVal) {
  const sid = String(songIdVal || "1");
  const songObj = getSongObj(sid);
  const cleanedMsg = clean(msgVal, CONFIG.maxMsg);
  return {
    occasion: CONFIG.occasion || "newyear",
    song_id: sid,
    song_label: songObj ? songObj.label : "Song " + sid,
    msg_lang: detectMsgLang(cleanedMsg),
    has_custom_msg: Boolean(cleanedMsg),
    ui_lang: (navigator.language || "unknown").slice(0, 10)
  };
}

function getStudioEventParams() {
  const msgEl = $("stMsg");
  return getCardBaseParams(selectedSongId, msgEl ? msgEl.value : "");
}

const params = new URLSearchParams(location.search);
let fromName = clean(params.get("from"), DEFAULT_CONFIG.maxName) || "Friend";
let customMsg = clean(params.get("msg"), DEFAULT_CONFIG.maxMsg);
let selectedSongId = params.get("song") || "1";
let isStudioMode = params.get("make") === "1";

/* ================= Audio: Clean BGM + 3-stage New Year SFX ================= */
const bgm = $("bgm");
bgm.loop = true;
const introVideo = $("introVideo");
const fwVideo = $("fwVideo");
const soundToggle = $("soundToggle");
const replayBtn = $("replayBtn");
let isMuted = false;
let userMuted = false;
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
  g.gain.exponentialRampToValueAtTime(peak, startTime + 0.015);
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

function playFireworkBloom(ctxObj, startTime, peak) {
  const { ac, master } = ctxObj;
  /* deep punchy bass thump */
  const sub = ac.createOscillator();
  const sg = ac.createGain();
  sub.type = "sine";
  sub.frequency.setValueAtTime(125, startTime);
  sub.frequency.exponentialRampToValueAtTime(38, startTime + 0.34);
  sg.gain.setValueAtTime(0.0001, startTime);
  sg.gain.exponentialRampToValueAtTime(peak * 0.95, startTime + 0.018);
  sg.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.38);
  sub.connect(sg).connect(master);
  sub.start(startTime);
  sub.stop(startTime + 0.42);

  /* crisp firework crackle burst */
  const dur = 0.68;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.pow(1 - i / len, 1.85);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const src = ac.createBufferSource();
  src.buffer = buf;

  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(1350, startTime);
  bp.frequency.exponentialRampToValueAtTime(280, startTime + dur);
  bp.Q.value = 0.9;

  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, startTime);
  g.gain.exponentialRampToValueAtTime(peak, startTime + 0.018);
  g.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);

  src.connect(bp).connect(g).connect(master);
  src.start(startTime);
}

function playTapSfx() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const now = ctxObj.ac.currentTime + 0.005;
  playBellNote(ctxObj, 1318.51, now, 0.32, 0.14);
  playBellNote(ctxObj, 1760.0, now + 0.04, 0.26, 0.18);
}

function playSparkReadySfx() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const now = ctxObj.ac.currentTime + 0.01;
  playBellNote(ctxObj, 1567.98, now, 0.38, 0.55);
  playBellNote(ctxObj, 2093.0, now + 0.09, 0.36, 0.72);
}

function getSongObj(id) {
  return (CONFIG.songs || []).find((s) => s.id === String(id)) || (CONFIG.songs && CONFIG.songs[0]);
}

function startBgm(songId) {
  const s = getSongObj(songId || selectedSongId);
  if (!s) return;
  if (bgm.getAttribute("src") !== s.file) {
    bgm.src = s.file;
  }
  if (isMuted) return;
  bgm.volume = 0.25;
  bgm.play().then(() => {
    bgmStarted = true;
    clearInterval(bgmFadeTimer);
    let v = 0.25;
    bgmFadeTimer = setInterval(() => {
      v = Math.min(0.60, v + 0.05);
      bgm.volume = v;
      if (v >= 0.60) clearInterval(bgmFadeTimer);
    }, 80);
  }).catch(() => {});
}

soundToggle.addEventListener("click", () => {
  hasGesture = true;
  if (state === "intro" && introVideo && introVideo.muted && !userMuted) {
    userMuted = false;
    isMuted = false;
    soundToggle.textContent = "🔊";
    introVideo.muted = false;
    if (introVideo.paused) introVideo.play().catch(() => {});
    playTapSfx();
    return;
  }
  userMuted = !userMuted;
  isMuted = userMuted;
  soundToggle.textContent = isMuted ? "🔇" : "🔊";
  bgm.muted = isMuted;
  if (fwVideo) fwVideo.muted = isMuted;
  if (introVideo) {
    introVideo.muted = isMuted;
    if (!isMuted && state === "intro" && introVideo.paused) {
      introVideo.play().catch(() => {});
    }
  }
  if (sfxMaster && sfxAc) {
    sfxMaster.gain.setTargetAtTime(isMuted ? 0 : 1.0, sfxAc.currentTime, 0.02);
  }
  if (!isMuted) {
    playTapSfx();
    if (bgmStarted && bgm.paused) bgm.play().catch(() => {});
  }
});

/* 1) soft chime when card opens */
function playAppearSfx() {
  if (isMuted) return;
  if (!hasGesture && !(navigator.userActivation && navigator.userActivation.hasBeenActive)) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const now = ctxObj.ac.currentTime + 0.02;
  playBellNote(ctxObj, 987.77, now, 0.22, 0.50);
  playBellNote(ctxObj, 1479.98, now + 0.12, 0.20, 0.65);
}

/* 1b) crisp warm countdown tick for 3..2..1 */
function playCountdownTickSfx(num) {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const now = ctxObj.ac.currentTime + 0.01;
  const freqs = { 5: 659.25, 4: 698.46, 3: 783.99, 2: 880.0, 1: 987.77 };
  playBellNote(ctxObj, freqs[num] || 783.99, now, 0.42, 0.36);
}

/* 2) rising firework launch glide + spark chime */
function playRocketLaunchSfx() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const { ac, master } = ctxObj;
  const now = ac.currentTime + 0.01;

  const glide = ac.createOscillator();
  const gg = ac.createGain();
  glide.type = "sine";
  glide.frequency.setValueAtTime(480, now);
  glide.frequency.exponentialRampToValueAtTime(1520, now + 0.34);
  gg.gain.setValueAtTime(0.0001, now);
  gg.gain.exponentialRampToValueAtTime(0.32, now + 0.05);
  gg.gain.exponentialRampToValueAtTime(0.0007, now + 0.38);
  glide.connect(gg).connect(master);
  glide.start(now);
  glide.stop(now + 0.42);
}

/* 3) midnight celebration bells + loud firework boom */
function playCelebrateSfx() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const now = ctxObj.ac.currentTime + 0.01;

  playFireworkBloom(ctxObj, now, 0.78);
  playFireworkBloom(ctxObj, now + 0.38, 0.62);
  playFireworkBloom(ctxObj, now + 0.85, 0.56);

  const notes = [1046.5, 1318.51, 1567.98, 2093.0, 1975.53, 2093.0];
  notes.forEach((f, i) => {
    playBellNote(ctxObj, f, now + 0.06 + i * 0.16, 0.38, 0.95);
  });
}

/* ================= Canvas: Bokeh lights, rising rocket, champagne sparks & glints ================= */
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
const dotGold = sprite("rgba(255,213,90,1)");
const dotWarm = sprite("rgba(255,248,220,1)");
const dotBlue = sprite("rgba(165,198,255,1)");

let bokeh = [], embers = [], bursts = [], glints = [], skyRockets = [], rocket = null;
let embersOn = false;
let loopTimer = null;
let sweepActive = false, sweepStart = 0, glintStart = 0;
const SWEEP_MS = reduceMotion ? 300 : 2800;

function getPhotoRect() {
  const ratio = 1080 / 1920;
  const viewRatio = W / H;
  let x, y, w, h;
  if (viewRatio > ratio) {
    w = W; h = W / ratio; x = 0; y = (H - h) / 2;
  } else {
    h = H; w = H * ratio; x = (W - w) / 2; y = 0;
  }
  return { x, y, w, h };
}

function initParticles() {
  resize();
  const n = reduceMotion ? 36 : 72;
  bokeh = Array.from({ length: n }, () => {
    const big = Math.random() < 0.28;
    const warm = Math.random() < 0.55;
    return {
      x: Math.random() * W,
      y: Math.random() * H * 0.78,
      r: big ? 6 + Math.random() * 8 : 1.4 + Math.random() * 2.4,
      baseO: big ? 0.08 + Math.random() * 0.09 : 0.24 + Math.random() * 0.32,
      phase: Math.random() * Math.PI * 2,
      speed: 0.001 + Math.random() * 0.002,
      vy: -(0.08 + Math.random() * 0.16),
      vx: (Math.random() - 0.5) * 0.12,
      img: warm ? dotGold : dotBlue
    };
  });
}

function launchRocket() {
  if (!CONFIG.shootingStar) return;
  playRocketLaunchSfx();
  const rect = getPhotoRect();
  const targetX = rect.x + rect.w * 0.50;
  const targetY = rect.y + rect.h * ((CONFIG.sparkTopPct || 41.0) / 100);
  const startX = rect.x + rect.w * 0.50;
  const startY = rect.y + rect.h * 0.71;
  rocket = {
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

function spawnChampagneBurst(cx, cy, count, power) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
    const spd = power * (0.42 + Math.random() * 0.72);
    bursts.push({
      x: cx, y: cy,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life: 0,
      maxLife: 54 + Math.random() * 34,
      r: 1.7 + Math.random() * 2.3,
      warm: Math.random() < 0.35
    });
  }
  /* crisp center flash glint on burst */
  glints.push({
    x: cx,
    y: cy,
    triggerT: performance.now() - sweepStart,
    size: 11 + Math.random() * 5
  });
}

function launchLoopFirework() {
  if (state !== "revealed" || document.hidden) return;
  const rect = getPhotoRect();
  const sx = rect.x + rect.w * (0.24 + Math.random() * 0.52);
  const sy = rect.y + rect.h * 0.66;
  const tx = sx + (Math.random() - 0.5) * rect.w * 0.16;
  const ty = rect.y + rect.h * (0.25 + Math.random() * 0.24);
  skyRockets.push({
    x: sx, y: sy, sx, sy, tx, ty,
    p: 0,
    speed: 0.024 + Math.random() * 0.01,
    trail: [],
    count: reduceMotion ? 14 : 26 + Math.floor(Math.random() * 14),
    power: 2.3 + Math.random() * 1.1
  });
}

function scheduleFireworkLoop() {
  clearTimeout(loopTimer);
  if (state !== "revealed") return;
  const delay = reduceMotion ? 2600 : 1150 + Math.random() * 1050;
  loopTimer = setTimeout(() => {
    if (state !== "revealed") return;
    launchLoopFirework();
    if (!reduceMotion && Math.random() < 0.35) {
      addStateTimer(() => { if (state === "revealed") launchLoopFirework(); }, 340);
    }
    scheduleFireworkLoop();
  }, delay);
}

function scheduleFireworkGlints() {
  glints = [];
  glintStart = performance.now();
  const rect = getPhotoRect();
  const centers = [
    { nx: 0.53, ny: 0.44, r: 0.14, t: 80 },
    { nx: 0.37, ny: 0.38, r: 0.12, t: 420 },
    { nx: 0.69, ny: 0.47, r: 0.11, t: 740 },
    { nx: 0.39, ny: 0.54, r: 0.10, t: 1020 },
    { nx: 0.61, ny: 0.56, r: 0.10, t: 1260 }
  ];
  centers.forEach((c) => {
    const cx = rect.x + rect.w * c.nx;
    const cy = rect.y + rect.h * c.ny;
    for (let k = 0; k < 6; k++) {
      const ang = (Math.PI * 2 * k) / 6 + Math.random() * 0.5;
      const dist = rect.w * c.r * (0.35 + Math.random() * 0.65);
      glints.push({
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist,
        triggerT: c.t + k * 75,
        size: 5 + Math.random() * 5.5
      });
    }
  });
}

function startPhotoSweep() {
  const bgOn = $("bgOn");
  if (!CONFIG.lightUp) {
    bgOn.classList.add("full");
    return;
  }
  bgOn.classList.remove("full");
  bgOn.style.setProperty("--sweep", "24%");
  bgOn.classList.add("lit");
  sweepStart = performance.now();
  sweepActive = true;
  scheduleFireworkGlints();

  const rect = getPhotoRect();
  spawnChampagneBurst(rect.x + rect.w * 0.52, rect.y + rect.h * 0.44, reduceMotion ? 16 : 36, 3.2);
  addStateTimer(() => {
    if (state === "revealed") {
      spawnChampagneBurst(rect.x + rect.w * 0.37, rect.y + rect.h * 0.38, reduceMotion ? 12 : 28, 2.8);
    }
  }, 380);
  addStateTimer(() => {
    if (state === "revealed") {
      spawnChampagneBurst(rect.x + rect.w * 0.68, rect.y + rect.h * 0.47, reduceMotion ? 12 : 28, 2.6);
    }
  }, 760);
}

function draw(t) {
  ctx.clearRect(0, 0, W, H);

  if (sweepActive) {
    const elapsed = performance.now() - sweepStart;
    const raw = Math.min(1, elapsed / SWEEP_MS);
    const eased = 1 - Math.pow(1 - raw, 1.85);
    const pct = 24 + eased * 86;
    $("bgOn").style.setProperty("--sweep", pct.toFixed(2) + "%");
    if (raw >= 1) {
      sweepActive = false;
      $("bgOn").classList.add("full");
    }
  }

  /* soft midnight bokeh lights */
  for (const b of bokeh) {
    b.y += b.vy;
    b.x += b.vx + Math.sin((t + b.y) / 1400) * 0.08;
    if (b.y < -20) { b.y = H * 0.78; b.x = Math.random() * W; }
    const pulse = 0.65 + 0.35 * Math.sin(t * b.speed + b.phase);
    ctx.globalAlpha = b.baseO * pulse;
    ctx.drawImage(b.img, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
  }

  /* champagne starburst sparks */
  for (let i = bursts.length - 1; i >= 0; i--) {
    const p = bursts[i];
    p.life += 1;
    p.vx *= 0.964;
    p.vy = p.vy * 0.964 + 0.032;
    p.x += p.vx;
    p.y += p.vy;
    const a = Math.max(0, 1 - p.life / p.maxLife);
    if (a <= 0) { bursts.splice(i, 1); continue; }
    ctx.globalAlpha = a * 0.88;
    ctx.drawImage(p.warm ? dotWarm : dotGold, p.x - p.r * 1.4, p.y - p.r * 1.4, p.r * 2.8, p.r * 2.8);
  }

  /* continuous infinite sky firework rockets */
  for (let i = skyRockets.length - 1; i >= 0; i--) {
    const rk = skyRockets[i];
    rk.p += rk.speed;
    const ease = 1 - Math.pow(1 - Math.min(1, rk.p), 2.3);
    rk.x = rk.sx + (rk.tx - rk.sx) * ease;
    rk.y = rk.sy + (rk.ty - rk.sy) * ease;
    rk.trail.push({ x: rk.x, y: rk.y });
    if (rk.trail.length > 14) rk.trail.shift();
    for (let j = 0; j < rk.trail.length; j++) {
      const pt = rk.trail[j];
      ctx.globalAlpha = (j / rk.trail.length) * 0.65;
      ctx.drawImage(dotGold, pt.x - 2.4, pt.y - 2.4, 4.8, 4.8);
    }
    ctx.globalAlpha = 0.92;
    ctx.drawImage(dotWarm, rk.x - 6, rk.y - 6, 12, 12);
    if (rk.p >= 1) {
      spawnChampagneBurst(rk.tx, rk.ty, rk.count, rk.power);
      skyRockets.splice(i, 1);
    }
  }

  /* slow rising gold embers after reveal */
  if (embersOn) {
    if (embers.length < (reduceMotion ? 10 : 26) && Math.random() < 0.28) {
      embers.push({
        x: W * 0.5 + (Math.random() - 0.5) * W * 0.68,
        y: H * 0.66 + Math.random() * H * 0.14,
        r: 1.7 + Math.random() * 2.2,
        o: 0.42 + Math.random() * 0.35,
        vy: 0.28 + Math.random() * 0.42
      });
    }
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i];
      e.y -= e.vy;
      e.o -= 0.0042;
      if (e.o <= 0) { embers.splice(i, 1); continue; }
      ctx.globalAlpha = e.o;
      ctx.drawImage(dotGold, e.x - e.r, e.y - e.r, e.r * 2, e.r * 2);
    }
  }

  /* rising firework rocket */
  if (rocket) {
    rocket.p += 0.028;
    const ease = 1 - Math.pow(1 - Math.min(1, rocket.p), 2.6);
    rocket.x = rocket.sx + (rocket.tx - rocket.sx) * ease + Math.sin(ease * Math.PI) * 14;
    rocket.y = rocket.sy + (rocket.ty - rocket.sy) * ease;
    rocket.trail.push({ x: rocket.x, y: rocket.y });
    if (rocket.trail.length > 22) rocket.trail.shift();

    const fade = rocket.p > 0.85 ? Math.max(0, (1 - rocket.p) / 0.15) : 1;
    for (let i = 0; i < rocket.trail.length; i++) {
      const pt = rocket.trail[i], a = (i / rocket.trail.length) * fade * 0.78;
      ctx.globalAlpha = a;
      ctx.drawImage(dotGold, pt.x - 3.2, pt.y - 3.2, 6.4, 6.4);
    }
    ctx.globalAlpha = fade;
    ctx.drawImage(dotWarm, rocket.x - 10, rocket.y - 10, 20, 20);
    drawGlint(rocket.x, rocket.y, 10, fade);
    if (rocket.p >= 1) rocket = null;
  }

  /* crisp 4-point star glints on firework tips */
  if (glints.length) {
    const elapsed = performance.now() - glintStart;
    let alive = false;
    for (const g of glints) {
      const age = elapsed - g.triggerT;
      if (age < 0) { alive = true; continue; }
      if (age > 700) continue;
      alive = true;
      const pulse = Math.sin((age / 700) * Math.PI);
      drawGlint(g.x, g.y, g.size * (0.6 + 0.4 * pulse), pulse * 0.9);
    }
    if (!alive) {
      glints = [];
      if (state === "intro" && !reduceMotion) scheduleFireworkGlints();
    }
  }

  ctx.globalAlpha = 1;
  requestAnimationFrame(draw);
}

/* ================= State machine ================= */
let state = "intro";
const card = $("card"), share = $("share"), hint = $("hint"), trigger = $("trigger"), star = $("star");
const senderTop = $("senderTop"), studio = $("studio"), studioBackdrop = $("studioBackdrop"), yearFlip = $("yearFlip");
const makeOwnBtn = $("makeOwnBtn"), studioClose = $("studioClose");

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

  senderTop.textContent = fromName + " sent you a New Year card";
  hint.textContent = CONFIG.trigger.hint;
  $("title").textContent = CONFIG.title;
  $("blessing").textContent = customMsg || CONFIG.blessingDefault;
  $("signature").textContent = CONFIG.signature.replace("{name}", fromName);
  $("backHome").href = CONFIG.homeUrl || "../index.html";

  if (introVideo && CONFIG.introVideo) {
    if (CONFIG.introPoster) introVideo.poster = CONFIG.introPoster;
    if (!isStudioMode && introVideo.getAttribute("src") !== CONFIG.introVideo) {
      introVideo.src = CONFIG.introVideo;
    }
    introVideo.onerror = () => {
      introVideo.style.display = "none";
      senderTop.classList.remove("video-mode");
      trigger.classList.remove("video-mode");
      hint.style.display = "";
    };
  }
  if (fwVideo && CONFIG.fireworksVideo) {
    if (CONFIG.background) fwVideo.poster = CONFIG.background;
    if (!isStudioMode && fwVideo.getAttribute("src") !== CONFIG.fireworksVideo) {
      fwVideo.src = CONFIG.fireworksVideo;
    }
    fwVideo.onerror = () => {
      fwVideo.style.display = "none";
    };
  }

  const rect = getPhotoRect();
  const ax = rect.x + rect.w * 0.50;
  const ay = rect.y + rect.h * ((CONFIG.sparkTopPct || 41.0) / 100);
  star.style.left = (ax / W * 100).toFixed(2) + "%";
  star.style.top = (ay / H * 100).toFixed(2) + "%";
}

function resetExperienceToIntro() {
  clearStateTimers();
  clearTimeout(loopTimer);
  clearInterval(bgmFadeTimer);
  bgm.pause();
  bgm.currentTime = 0;
  bgmStarted = false;

  state = "intro";
  embersOn = false;
  embers = [];
  bursts = [];
  skyRockets = [];
  sweepActive = false;
  glints = [];
  rocket = null;
  applyCardContent();

  const bgOn = $("bgOn");
  bgOn.classList.remove("lit", "full");
  bgOn.style.setProperty("--sweep", "-12%");
  if (fwVideo) {
    fwVideo.classList.remove("show");
    fwVideo.pause();
    try { fwVideo.currentTime = 0; } catch (e) {}
  }

  senderTop.classList.remove("hide");
  senderTop.classList.add("show");

  const hasVid = introVideo && CONFIG.introVideo && introVideo.style.display !== "none";
  if (hasVid) {
    senderTop.classList.add("video-mode");
    trigger.classList.add("video-mode");
    introVideo.classList.remove("hide");
    introVideo.currentTime = 0;
    const vidMuted = hasGesture ? userMuted : true;
    introVideo.muted = vidMuted;
    soundToggle.textContent = vidMuted ? "🔇" : "🔊";
    if (!isStudioMode) introVideo.play().catch(() => {});
    hint.style.display = "none";
  } else {
    senderTop.classList.remove("video-mode");
    trigger.classList.remove("video-mode");
    hint.style.display = "";
  }

  yearFlip.hidden = true;
  yearFlip.classList.remove("show", "counting", "flipping", "flipped", "hide");
  $("yearLabel").textContent = "COUNTDOWN TO 2027";
  $("countNum").textContent = "3";
  $("countNum").classList.remove("tick");

  replayBtn.hidden = true;
  trigger.style.display = "";
  if (makeOwnBtn) makeOwnBtn.hidden = false;
  star.hidden = true;
  star.style.display = "";
  hint.classList.remove("star-hint");
  hint.textContent = CONFIG.trigger.hint;

  card.classList.remove("show");
  card.setAttribute("aria-hidden", "true");
  share.classList.remove("show");
  share.setAttribute("aria-hidden", "true");

  if (!isStudioMode && !hasVid) {
    playAppearSfx();
  }
}

function toStarFalling() {
  if (state !== "intro") return;
  hasGesture = true;
  isMuted = userMuted;
  soundToggle.textContent = isMuted ? "🔇" : "🔊";
  state = "starFalling";
  trackEvent("card_open", {
    ...getCardBaseParams(selectedSongId, customMsg),
    has_from_name: Boolean(params.get("from"))
  });
  replayBtn.hidden = false;
  trigger.style.display = "none";
  if (makeOwnBtn) makeOwnBtn.hidden = true;
  senderTop.classList.add("hide");

  if (introVideo) {
    introVideo.classList.add("hide");
    addStateTimer(() => { if (state !== "intro") introVideo.pause(); }, 650);
  }
  hint.style.display = "";

  startBgm(selectedSongId);
  playTapSfx();
  if (fwVideo && CONFIG.fireworksVideo && fwVideo.style.display !== "none") {
    if (fwVideo.getAttribute("src") !== CONFIG.fireworksVideo) {
      fwVideo.src = CONFIG.fireworksVideo;
    }
    fwVideo.load();
  }

  const countNum = $("countNum");
  const yearLabel = $("yearLabel");
  const stepMs = reduceMotion ? 140 : 400;
  const nums = [3, 2, 1];

  yearLabel.textContent = "COUNTDOWN TO 2027";
  countNum.textContent = String(nums[0]);
  yearFlip.hidden = false;
  yearFlip.classList.remove("flipping", "flipped", "hide");
  yearFlip.classList.add("counting");
  requestAnimationFrame(() => {
    yearFlip.classList.add("show");
    countNum.classList.add("tick");
    playCountdownTickSfx(nums[0]);
    launchRocket();
  });

  hint.textContent = "";

  nums.slice(1).forEach((n, idx) => {
    addStateTimer(() => {
      if (state !== "starFalling") return;
      countNum.classList.remove("tick");
      void countNum.offsetWidth;
      countNum.textContent = String(n);
      countNum.classList.add("tick");
      playCountdownTickSfx(n);
      launchRocket();
    }, stepMs * (idx + 1));
  });

  const launchAt = stepMs * nums.length;
  addStateTimer(() => {
    if (state !== "starFalling") return;
    yearLabel.textContent = "HAPPY NEW YEAR";
    yearFlip.classList.remove("counting");
    yearFlip.classList.add("flipping", "flipped");
    playSparkReadySfx();
    star.hidden = false;
    hint.classList.add("star-hint");
    hint.textContent = CONFIG.secondTrigger.hint;
  }, launchAt);
}

function toRevealed() {
  if (state !== "starFalling") return;
  hasGesture = true;
  state = "revealed";
  replayBtn.hidden = false;
  star.style.display = "none";
  if (makeOwnBtn) makeOwnBtn.hidden = true;
  hint.style.display = "none";
  yearFlip.classList.add("hide");
  addStateTimer(() => { yearFlip.hidden = true; }, 480);

  startPhotoSweep();
  playTapSfx();
  playCelebrateSfx();
  embersOn = true;
  if (fwVideo && CONFIG.fireworksVideo && fwVideo.style.display !== "none") {
    if (fwVideo.getAttribute("src") !== CONFIG.fireworksVideo) {
      fwVideo.src = CONFIG.fireworksVideo;
    }
    try { fwVideo.currentTime = 0; } catch (e) {}
    fwVideo.muted = isMuted;
    fwVideo.volume = 0.95;
    fwVideo.play().catch(() => {});
    fwVideo.classList.add("show");
  } else {
    scheduleFireworkLoop();
  }

  addStateTimer(() => {
    card.classList.add("show");
    card.setAttribute("aria-hidden", "false");
  }, reduceMotion ? 200 : 900);

  addStateTimer(() => {
    share.classList.add("show");
    share.setAttribute("aria-hidden", "false");
  }, reduceMotion ? 450 : 1350);
}

trigger.addEventListener("click", toStarFalling);
star.addEventListener("click", toRevealed);
replayBtn.addEventListener("click", () => {
  hasGesture = true;
  playTapSfx();
  resetExperienceToIntro();
});

/* ================= URL Builder & Share ================= */
function buildCardUrl(nameVal, msgVal, songVal) {
  const name = clean(nameVal, CONFIG.maxName);
  const msg = clean(msgVal, CONFIG.maxMsg);
  const u = new URL(location.origin + location.pathname);
  if (name) u.searchParams.set("from", name);
  if (msg) u.searchParams.set("msg", msg);
  if (songVal && String(songVal) !== "1") u.searchParams.set("song", String(songVal));
  return u.toString();
}

function showToast(el, txt) {
  el.textContent = txt;
  el.hidden = false;
}

/* Quick share inside card (Name only) */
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
    method: "quick_send",
    ...getCardBaseParams("1", "")
  });
});

async function handleShare(url, toastEl) {
  if (navigator.share) {
    try {
      await navigator.share({ title: CONFIG.title, text: "A Happy New Year 2027 card for you", url });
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
    method: "quick_share",
    ...getCardBaseParams("1", "")
  });
  handleShare(buildCardUrl($("nameInput").value, "", "1"), $("toast"));
});
$("copyBtn").addEventListener("click", async () => {
  hasGesture = true;
  playTapSfx();
  trackEvent("card_share", {
    method: "quick_copy",
    ...getCardBaseParams("1", "")
  });
  await navigator.clipboard.writeText(buildCardUrl($("nameInput").value, "", "1"));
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
        previewAudio.volume = 0.75;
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
  if (fwVideo) fwVideo.pause();
  replayBtn.hidden = true;
  if (studioBackdrop) {
    studioBackdrop.hidden = false;
    studioBackdrop.setAttribute("aria-hidden", "false");
  }
  studio.hidden = false;
  studio.setAttribute("aria-hidden", "false");
  if (params.get("from")) $("stName").value = clean(params.get("from"), CONFIG.maxName);
  if (params.get("msg")) $("stMsg").value = clean(params.get("msg"), CONFIG.maxMsg);
  $("stCount").textContent = ($("stMsg").value.length) + "/" + CONFIG.maxMsg;
  renderSongList();
}

function closeStudio(resumeCard) {
  stopPreviewAudio();
  isStudioMode = false;
  if (studioBackdrop) {
    studioBackdrop.hidden = true;
    studioBackdrop.setAttribute("aria-hidden", "true");
  }
  studio.hidden = true;
  studio.setAttribute("aria-hidden", "true");
  if (resumeCard) {
    if (state === "intro") {
      resetExperienceToIntro();
    } else if (state === "revealed") {
      replayBtn.hidden = false;
      if (fwVideo && fwVideo.classList.contains("show")) {
        fwVideo.play().catch(() => {});
      }
    }
  }
}

$("stMsg").addEventListener("input", () => {
  $("stCount").textContent = $("stMsg").value.length + "/" + CONFIG.maxMsg;
});

if (makeOwnBtn) {
  makeOwnBtn.addEventListener("click", () => {
    hasGesture = true;
    playTapSfx();
    bgm.pause();
    openStudio();
  });
}

if (studioClose) {
  studioClose.addEventListener("click", () => {
    hasGesture = true;
    playTapSfx();
    closeStudio(true);
  });
}

if (studioBackdrop) {
  studioBackdrop.addEventListener("click", (e) => {
    if (e.target === studioBackdrop) {
      hasGesture = true;
      playTapSfx();
      closeStudio(true);
    }
  });
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isStudioMode) {
    playTapSfx();
    closeStudio(true);
  }
});

$("openStudio").addEventListener("click", (e) => {
  e.preventDefault();
  hasGesture = true;
  playTapSfx();
  bgm.pause();
  openStudio();
});

$("stPreview").addEventListener("click", () => {
  hasGesture = true;
  playTapSfx();
  fromName = clean($("stName").value, CONFIG.maxName) || "Friend";
  customMsg = clean($("stMsg").value, CONFIG.maxMsg);
  closeStudio(false);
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
  handleShare(buildCardUrl($("stName").value, $("stMsg").value, selectedSongId), $("stToast"));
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
  await navigator.clipboard.writeText(buildCardUrl($("stName").value, $("stMsg").value, selectedSongId));
  showToast($("stToast"), "Link copied! Paste it anywhere.");
});

/* ================= Boot ================= */
async function boot() {
  try {
    const res = await fetch("config.json?v=20261223e", { cache: "no-cache" });
    if (res.ok) {
      const loaded = await res.json();
      CONFIG = { ...DEFAULT_CONFIG, ...loaded, palette: { ...DEFAULT_CONFIG.palette, ...(loaded.palette || {}) } };
      fromName = clean(params.get("from"), CONFIG.maxName) || "Friend";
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
