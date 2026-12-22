/* qen.us Greeting Card — template logic (US English only; no Korean hardcoded in file).
   User runtime input (?from name, ?msg blessing) may be any language; rendered via textContent only. */
'use strict';

const DEFAULT_CONFIG = {
  occasion: "christmas",
  background: "assets/bg.jpg",
  backgroundOff: "assets/bg_off.jpg",
  songs: [
    { id: "1", label: "Silent Night (Piano)", file: "assets/song1.mp3" },
    { id: "2", label: "Warm Glow (Ambient)", file: "assets/song2.mp3" },
    { id: "3", label: "Winter Hope (Strings)", file: "assets/song3.mp3" }
  ],
  palette: { base: "#0a1430", accent1: "#2ec4b6", gold: "#ffd54a", text: "#eaf2ff" },
  trigger: { object: "gift", hint: "Tap the gift" },
  secondTrigger: { object: "star", hint: "Tap the star to light the tree" },
  starTopPct: 28.9,
  lightUp: true,
  shootingStar: true,
  title: "Merry Christmas & Happy New Year 2027",
  blessingDefault: "Wishing you a season overflowing with joy, blessed with Christ by your side.",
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
  return "latin_custom";
}

function getStudioEventParams() {
  const msgEl = $("stMsg");
  const msgVal = clean(msgEl ? msgEl.value : "", CONFIG.maxMsg);
  const songObj = getSongObj(selectedSongId);
  return {
    occasion: CONFIG.occasion || "christmas",
    song_id: String(selectedSongId || "1"),
    song_label: songObj ? songObj.label : "Song " + String(selectedSongId || "1"),
    msg_lang: detectMsgLang(msgVal),
    has_custom_msg: Boolean(msgVal),
    ui_lang: (navigator.language || "unknown").slice(0, 10)
  };
}

const params = new URLSearchParams(location.search);
let fromName = clean(params.get("from"), DEFAULT_CONFIG.maxName) || "Friend";
let customMsg = clean(params.get("msg"), DEFAULT_CONFIG.maxMsg);
let selectedSongId = params.get("song") || "1";
let isStudioMode = params.get("make") === "1";

/* ================= Audio: Clean BGM + 3 soft bell SFX ================= */
const bgm = $("bgm");
bgm.loop = true;
const soundToggle = $("soundToggle");
const replayBtn = $("replayBtn");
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

  /* subtle octave shimmer so soft sine bells remain clear over BGM */
  const over = ac.createOscillator();
  const og = ac.createGain();
  over.type = "sine";
  over.frequency.value = freq * 2;
  og.gain.setValueAtTime(0.0001, startTime);
  og.gain.exponentialRampToValueAtTime(peak * 0.22, startTime + 0.012);
  og.gain.exponentialRampToValueAtTime(0.0005, startTime + dur * 0.55);
  over.connect(og).connect(master);
  over.start(startTime);
  over.stop(startTime + dur * 0.65);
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
  bgm.volume = 0.02;
  bgm.play().then(() => {
    bgmStarted = true;
    clearInterval(bgmFadeTimer);
    let v = 0.02;
    bgmFadeTimer = setInterval(() => {
      v = Math.min(0.8, v + 0.03);
      bgm.volume = v;
      if (v >= 0.8) clearInterval(bgmFadeTimer);
    }, 100);
  }).catch(() => {});
}

soundToggle.addEventListener("click", () => {
  hasGesture = true;
  isMuted = !isMuted;
  soundToggle.textContent = isMuted ? "🔇" : "🔊";
  bgm.muted = isMuted;
  if (sfxMaster && sfxAc) {
    sfxMaster.gain.setTargetAtTime(isMuted ? 0 : 1.0, sfxAc.currentTime, 0.02);
  }
  if (!isMuted && bgmStarted && bgm.paused) {
    bgm.play().catch(() => {});
  }
});

/* 1) gentle chime when the gift appears (plays after user gesture / replay / preview) */
function playGiftAppearSfx() {
  if (isMuted) return;
  if (!hasGesture && !(navigator.userActivation && navigator.userActivation.hasBeenActive)) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const now = ctxObj.ac.currentTime + 0.02;
  playBellNote(ctxObj, 1046.5, now, 0.25, 0.52);
  playBellNote(ctxObj, 1567.98, now + 0.12, 0.23, 0.68);
}

/* 2) gentle shooting-star glide + sparkle as the star arcs across the sky */
function playShootingStarSfx() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const { ac, master } = ctxObj;
  const now = ac.currentTime + 0.02;

  /* soft falling sine glide ("whoosh" arc) */
  const glide = ac.createOscillator();
  const gg = ac.createGain();
  glide.type = "sine";
  glide.frequency.setValueAtTime(1760, now);
  glide.frequency.exponentialRampToValueAtTime(880, now + 0.56);
  gg.gain.setValueAtTime(0.0001, now);
  gg.gain.exponentialRampToValueAtTime(0.28, now + 0.07);
  gg.gain.exponentialRampToValueAtTime(0.0007, now + 0.64);
  glide.connect(gg).connect(master);
  glide.start(now);
  glide.stop(now + 0.72);

  /* two gentle high sine chimes ("sparkle" on arrival) */
  playBellNote(ctxObj, 1567.98, now + 0.42, 0.26, 0.72);
  playBellNote(ctxObj, 2093.0, now + 0.56, 0.22, 0.80);
}

/* 3) gentle top-to-bottom twinkle chime as the tree lights up (soft sine bells, not harsh) */
function playLightupChime() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const notes = [1046.5, 1318.5, 1567.98, 2093, 1760, 1318.5];
  const now = ctxObj.ac.currentTime + 0.05;
  const step = Math.max(0.12, (SWEEP_MS / 1000) / (notes.length + 1));
  notes.forEach((f, i) => {
    playBellNote(ctxObj, f, now + i * step, 0.26, 0.90);
  });
}

/* ================= Canvas particles & crisp star glints ================= */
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
const dotWhite = sprite("rgba(255,255,255,1)");
const dotGold = sprite("rgba(255,220,130,1)");
const dotWarm = sprite("rgba(255,248,220,1)");

let snow = [], embers = [], glints = [], shoot = null;
let embersOn = false;
let sweepActive = false, sweepStart = 0;
const SWEEP_MS = reduceMotion ? 300 : 3400;

function initParticles() {
  resize();
  const n = reduceMotion ? 150 : 340;
  snow = Array.from({ length: n }, () => {
    const big = Math.random() < 0.3;
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      r: big ? 4.5 + Math.random() * 6.5 : 1.1 + Math.random() * 2.1,
      o: big ? 0.12 + Math.random() * 0.12 : 0.42 + Math.random() * 0.4,
      vy: big ? 0.18 + Math.random() * 0.25 : 0.42 + Math.random() * 0.6,
      vx: (Math.random() - 0.5) * 0.25
    };
  });
}

function getTreeImgRect() {
  const Z = 1.2; /* tree zoom — keep in sync with .bg-layer size (120%) in card.css */
  const SY = 0.04; /* downward shift — keep in sync with .bg-layer top */
  const ratio = 1080 / 1920;
  const viewRatio = W / H;
  let x, y, w, h;
  if (viewRatio > ratio) {
    w = W; h = W / ratio; x = 0; y = (H - h) / 2;
  } else {
    h = H; w = H * ratio; x = (W - w) / 2; y = 0;
  }
  const cx = W / 2, cy = H / 2;
  x = cx - (cx - x) * Z;
  y = cy - (cy - y) * Z + SY * H;
  return { x, y, w: w * Z, h: h * Z };
}

function fireShootingStar() {
  if (!CONFIG.shootingStar) return;
  playShootingStarSfx();
  const rect = getTreeImgRect();
  const targetX = rect.x + rect.w * 0.502;
  const targetY = rect.y + rect.h * ((CONFIG.starTopPct || 28.9) / 100);
  const startX = W * 0.90;
  const startY = H * 0.05;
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

function scheduleSweepGlints() {
  glints = [];
  const rect = getTreeImgRect();
  const centerX = rect.x + rect.w * 0.502;
  const rows = 15;
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1);
    const yn = 0.289 + t * (0.725 - 0.289);
    const halfW = rect.w * (0.025 + 0.215 * t);
    const count = i === 0 ? 1 : 2 + Math.floor(t * 2);
    for (let k = 0; k < count; k++) {
      const frac = count === 1 ? 0 : (k / (count - 1)) * 2 - 1;
      const gx = centerX + frac * halfW * (0.75 + Math.random() * 0.25);
      const gy = rect.y + rect.h * (yn + (Math.random() - 0.5) * 0.015);
      glints.push({
        x: gx,
        y: gy,
        triggerT: t * (SWEEP_MS * 0.85) + k * 28,
        size: i === 0 ? 14 : 4.5 + Math.random() * 4.5
      });
    }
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
  scheduleSweepGlints();
}

function draw(t) {
  ctx.clearRect(0, 0, W, H);

  /* drive smooth 60fps top-to-bottom real-photo reveal */
  if (sweepActive) {
    const elapsed = performance.now() - sweepStart;
    const raw = Math.min(1, elapsed / SWEEP_MS);
    const eased = 1 - Math.pow(1 - raw, 1.85);
    const pct = 22 + eased * 88; /* 22% (just above star) -> 110% (fully revealed down past snow) */
    $("bgOn").style.setProperty("--sweep", pct.toFixed(2) + "%");
    if (raw >= 1) {
      sweepActive = false;
      $("bgOn").classList.add("full");
    }
  }

  /* snow */
  for (const f of snow) {
    f.y += f.vy;
    f.x += f.vx + Math.sin((t + f.y) / 900) * 0.13;
    if (f.y > H + 20) { f.y = -20; f.x = Math.random() * W; }
    ctx.globalAlpha = f.o;
    ctx.drawImage(dotWhite, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
  }

  /* cozy settled snow glow building along the bottom & corners */
  {
    const bankH = H * 0.17;
    const by = H - bankH;
    const g = ctx.createLinearGradient(0, by, 0, H);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(246,251,255,0.30)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.fillRect(0, by, W, bankH);
    ctx.fillStyle = "rgba(255,255,255,0.20)";
    ctx.beginPath(); ctx.ellipse(W * 0.08, H * 1.03, W * 0.62, H * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(W * 0.92, H * 1.03, W * 0.62, H * 0.11, 0, 0, Math.PI * 2); ctx.fill();
  }

  /* subtle rising embers after reveal */
  if (embersOn) {
    if (embers.length < (reduceMotion ? 10 : 24) && Math.random() < 0.25) {
      embers.push({
        x: W * 0.5 + (Math.random() - 0.5) * W * 0.42,
        y: H * 0.68 + Math.random() * H * 0.16,
        r: 1.8 + Math.random() * 2.2,
        o: 0.45 + Math.random() * 0.35,
        vy: 0.26 + Math.random() * 0.4
      });
    }
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i];
      e.y -= e.vy;
      e.o -= 0.004;
      if (e.o <= 0) { embers.splice(i, 1); continue; }
      ctx.globalAlpha = e.o;
      ctx.drawImage(dotGold, e.x - e.r, e.y - e.r, e.r * 2, e.r * 2);
    }
  }

  /* shooting star gliding to apex */
  if (shoot) {
    shoot.p += 0.022;
    const ease = 1 - Math.pow(1 - Math.min(1, shoot.p), 3);
    shoot.x = shoot.sx + (shoot.tx - shoot.sx) * ease;
    shoot.y = shoot.sy + (shoot.ty - shoot.sy) * ease - Math.sin(ease * Math.PI) * 28;
    shoot.trail.push({ x: shoot.x, y: shoot.y });
    if (shoot.trail.length > 20) shoot.trail.shift();

    const fade = shoot.p > 0.85 ? Math.max(0, (1 - shoot.p) / 0.15) : 1;
    for (let i = 0; i < shoot.trail.length; i++) {
      const pt = shoot.trail[i], a = (i / shoot.trail.length) * fade * 0.7;
      ctx.globalAlpha = a;
      ctx.drawImage(dotGold, pt.x - 3, pt.y - 3, 6, 6);
    }
    ctx.globalAlpha = fade;
    ctx.drawImage(dotWarm, shoot.x - 9, shoot.y - 9, 18, 18);
    drawGlint(shoot.x, shoot.y, 9, fade);
    if (shoot.p >= 1) shoot = null;
  }

  /* crisp 4-point star glints catching newly lit bulbs during sweep */
  if (glints.length) {
    const elapsed = performance.now() - sweepStart;
    let alive = false;
    for (const g of glints) {
      const age = elapsed - g.triggerT;
      if (age < 0) { alive = true; continue; }
      if (age > 650) continue;
      alive = true;
      const pulse = Math.sin((age / 650) * Math.PI);
      drawGlint(g.x, g.y, g.size * (0.6 + 0.4 * pulse), pulse * 0.88);
    }
    if (!alive) glints = [];
  }

  ctx.globalAlpha = 1;
  requestAnimationFrame(draw);
}

/* ================= State machine ================= */
let state = "intro";
const card = $("card"), share = $("share"), hint = $("hint"), trigger = $("trigger"), star = $("star");
const senderTop = $("senderTop"), studio = $("studio");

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

  senderTop.textContent = fromName + " sent you a card";
  hint.textContent = CONFIG.trigger.hint;
  $("title").textContent = CONFIG.title;
  $("blessing").textContent = customMsg || CONFIG.blessingDefault;
  $("signature").textContent = CONFIG.signature.replace("{name}", fromName);
  $("backHome").href = CONFIG.homeUrl || "../index.html";

  const _tr = getTreeImgRect();
  const _ax = _tr.x + _tr.w * 0.502;
  const _ay = _tr.y + _tr.h * ((CONFIG.starTopPct || 28.9) / 100);
  star.style.left = (_ax / W * 100).toFixed(2) + "%";
  star.style.top = (_ay / H * 100).toFixed(2) + "%";
}

function resetExperienceToIntro() {
  clearStateTimers();
  clearInterval(bgmFadeTimer);
  bgm.pause();
  bgm.currentTime = 0;
  bgmStarted = false;

  state = "intro";
  embersOn = false;
  embers = [];
  sweepActive = false;
  glints = [];
  shoot = null;
  applyCardContent();

  const bgOn = $("bgOn");
  bgOn.classList.remove("lit", "full");
  bgOn.style.setProperty("--sweep", "-12%");

  senderTop.classList.remove("hide");
  senderTop.classList.add("show");

  replayBtn.hidden = true;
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

  if (!isStudioMode) {
    playGiftAppearSfx();
  }
}

function toStarFalling() {
  if (state !== "intro") return;
  hasGesture = true;
  state = "starFalling";
  trackEvent("card_open", {
    occasion: CONFIG.occasion || "christmas",
    song_id: String(selectedSongId || "1"),
    has_custom_msg: Boolean(customMsg),
    has_from_name: Boolean(params.get("from"))
  });
  replayBtn.hidden = false;
  trigger.style.display = "none";
  senderTop.classList.add("hide");

  startBgm(selectedSongId);
  fireShootingStar();

  hint.textContent = "";
  addStateTimer(() => {
    star.hidden = false;
    hint.classList.add("star-hint");
    hint.textContent = CONFIG.secondTrigger.hint;
  }, reduceMotion ? 200 : 900);
}

function toRevealed() {
  if (state !== "starFalling") return;
  hasGesture = true;
  state = "revealed";
  trackEvent("card_tree_lit", {
    occasion: CONFIG.occasion || "christmas",
    song_id: String(selectedSongId || "1")
  });
  replayBtn.hidden = false;
  star.style.display = "none";
  hint.style.display = "none";

  startPhotoSweep();
  playLightupChime();
  embersOn = true;

  addStateTimer(() => {
    card.classList.add("show");
    card.setAttribute("aria-hidden", "false");
  }, reduceMotion ? 250 : 3400);

  addStateTimer(() => {
    share.classList.add("show");
    share.setAttribute("aria-hidden", "false");
  }, reduceMotion ? 600 : 3950);
}

trigger.addEventListener("click", toStarFalling);
star.addEventListener("click", toRevealed);
replayBtn.addEventListener("click", () => {
  hasGesture = true;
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
  const val = clean($("nameInput").value, CONFIG.maxName);
  if (!val) {
    $("nameInput").focus();
    showToast($("toast"), "Please enter your name first.");
    return;
  }
  $("shareBtns").hidden = false;
  showToast($("toast"), "Your card link is ready below.");
  trackEvent("card_share", {
    occasion: CONFIG.occasion || "christmas",
    method: "quick_send",
    song_id: "1"
  });
});

async function handleShare(url, toastEl) {
  if (navigator.share) {
    try {
      await navigator.share({ title: CONFIG.title, text: "A Christmas card for you", url });
      return;
    } catch (e) { /* user cancelled */ }
  }
  await navigator.clipboard.writeText(url);
  showToast(toastEl, "Link copied! Paste it anywhere.");
}

$("shareBtn").addEventListener("click", () => {
  trackEvent("card_share", {
    occasion: CONFIG.occasion || "christmas",
    method: "quick_share",
    song_id: "1"
  });
  handleShare(buildCardUrl($("nameInput").value, "", "1"), $("toast"));
});
$("copyBtn").addEventListener("click", async () => {
  trackEvent("card_share", {
    occasion: CONFIG.occasion || "christmas",
    method: "quick_copy",
    song_id: "1"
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
  replayBtn.hidden = true;
  studio.hidden = false;
  studio.setAttribute("aria-hidden", "false");
  if (params.get("from")) $("stName").value = clean(params.get("from"), CONFIG.maxName);
  if (params.get("msg")) $("stMsg").value = clean(params.get("msg"), CONFIG.maxMsg);
  $("stCount").textContent = ($("stMsg").value.length) + "/" + CONFIG.maxMsg;
  renderSongList();
}

function closeStudio() {
  stopPreviewAudio();
  isStudioMode = false;
  studio.hidden = true;
  studio.setAttribute("aria-hidden", "true");
}

$("stMsg").addEventListener("input", () => {
  $("stCount").textContent = $("stMsg").value.length + "/" + CONFIG.maxMsg;
});

$("openStudio").addEventListener("click", (e) => {
  e.preventDefault();
  bgm.pause();
  openStudio();
});

$("stPreview").addEventListener("click", () => {
  hasGesture = true;
  fromName = clean($("stName").value, CONFIG.maxName) || "Friend";
  customMsg = clean($("stMsg").value, CONFIG.maxMsg);
  closeStudio();
  resetExperienceToIntro();
});

$("stCreate").addEventListener("click", () => {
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
  trackEvent("card_share", {
    method: "studio_share",
    ...getStudioEventParams()
  });
  handleShare(buildCardUrl($("stName").value, $("stMsg").value, selectedSongId), $("stToast"));
});
$("stCopyBtn").addEventListener("click", async () => {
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
    const res = await fetch("config.json", { cache: "no-cache" });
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
