(function () {
  var THEME_KEY = "qen_theme";
  var savedTheme = null;
  try {
    savedTheme = localStorage.getItem(THEME_KEY);
  } catch (e) {}
  if (savedTheme === "dark") {
    document.documentElement.classList.add("dark");
  }

  if (document.getElementById("qen-chat-btn")) return;

  var style = document.createElement("style");
  style.textContent =
    '#qen-chat-btn {' +
    '  position: fixed; right: 20px; bottom: 20px; z-index: 9998;' +
    '  background: #1a56db; color: #fff; border: none; border-radius: 9999px;' +
    '  padding: 11px 18px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;' +
    '  font-size: 14px; font-weight: 600; cursor: pointer;' +
    '  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22);' +
    '  display: flex; align-items: center; gap: 6px;' +
    '  transition: transform 0.15s ease, background 0.15s ease;' +
    '}' +
    '#qen-chat-btn:hover { background: #1e40af; transform: translateY(-2px); }' +
    '#qen-chat-box {' +
    '  position: fixed; right: 20px; bottom: 76px; width: 330px; max-width: calc(100vw - 32px);' +
    '  background: #fff; border: 1px solid #e5e7eb; border-radius: 14px;' +
    '  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18); z-index: 9999;' +
    '  display: none; flex-direction: column; overflow: hidden;' +
    '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;' +
    '}' +
    '#qen-chat-box.open { display: flex; }' +
    '.qen-chat-header {' +
    '  background: #1a56db; color: #fff; padding: 12px 16px;' +
    '  display: flex; align-items: center; justify-content: space-between;' +
    '}' +
    '.qen-chat-header-title { font-size: 14px; font-weight: 700; }' +
    '.qen-chat-header-sub { font-size: 11px; opacity: 0.85; }' +
    '.qen-chat-close {' +
    '  background: none; border: none; color: #fff; font-size: 20px;' +
    '  line-height: 1; cursor: pointer; padding: 0 4px;' +
    '}' +
    '.qen-chat-body {' +
    '  padding: 14px; max-height: 310px; overflow-y: auto; background: #f9fafb;' +
    '  display: flex; flex-direction: column; gap: 10px; font-size: 13px; color: #111827;' +
    '}' +
    '.qen-msg-bot {' +
    '  background: #fff; border: 1px solid #e5e7eb; border-radius: 10px 10px 10px 2px;' +
    '  padding: 9px 12px; align-self: flex-start; max-width: 90%; line-height: 1.45;' +
    '}' +
    '.qen-msg-user {' +
    '  background: #1a56db; color: #fff; border-radius: 10px 10px 2px 10px;' +
    '  padding: 8px 12px; align-self: flex-end; max-width: 85%; line-height: 1.4;' +
    '}' +
    '.qen-quick-list { display: flex; flex-wrap: wrap; gap: 6px; }' +
    '.qen-quick-btn {' +
    '  display: inline-block; background: #eff6ff; color: #1d4ed8;' +
    '  border: 1px solid #bfdbfe; border-radius: 9999px; padding: 5px 10px;' +
    '  font-size: 12px; font-weight: 600; text-decoration: none; transition: background 0.15s;' +
    '}' +
    '.qen-quick-btn:hover { background: #dbeafe; }' +
    '.qen-chat-link {' +
    '  display: inline-block; margin-top: 6px; color: #1a56db;' +
    '  font-weight: 600; text-decoration: underline;' +
    '}' +
    '.qen-chat-footer {' +
    '  display: flex; border-top: 1px solid #e5e7eb; background: #fff; padding: 8px; gap: 6px;' +
    '}' +
    '#qen-chat-input {' +
    '  flex: 1; border: 1px solid #d1d5db; border-radius: 8px; padding: 7px 10px;' +
    '  font-size: 13px; outline: none;' +
    '}' +
    '#qen-chat-input:focus { border-color: #1a56db; }' +
    '#qen-chat-send {' +
    '  background: #1a56db; color: #fff; border: none; border-radius: 8px;' +
    '  padding: 7px 12px; font-size: 13px; font-weight: 600; cursor: pointer;' +
    '}' +
    '#qen-chat-send:hover { background: #1e40af; }' +
    '#qen-theme-toggle {' +
    '  background: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 9999px;' +
    '  padding: 4px 10px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;' +
    '  font-size: 12px; font-weight: 600; cursor: pointer; line-height: 1.3;' +
    '  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;' +
    '}' +
    '#qen-theme-toggle.qen-theme-fixed {' +
    '  position: fixed; top: 14px; right: 16px; z-index: 9998;' +
    '  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);' +
    '}' +
    '#qen-theme-toggle:hover { opacity: 0.9; }' +
    'html.dark #qen-theme-toggle {' +
    '  background: #111111 !important; color: #ffffff !important; border-color: #333333 !important;' +
    '}' +
    '.qen-mode-btn {' +
    '  background: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 9999px;' +
    '  padding: 6px 14px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;' +
    '  font-size: 13px; font-weight: 600; cursor: pointer; line-height: 1.2;' +
    '  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;' +
    '}' +
    '.qen-mode-btn:hover { opacity: 0.9; }' +
    '.qen-mode-btn[aria-pressed="true"] {' +
    '  background: #1a56db !important; color: #ffffff !important; border-color: #1a56db !important;' +
    '}' +
    'html.dark .qen-mode-btn {' +
    '  background: #161920 !important; color: #e2e8f0 !important; border-color: #334155 !important;' +
    '}' +
    'html.dark .qen-mode-btn[aria-pressed="true"] {' +
    '  background: #2563eb !important; color: #ffffff !important; border-color: #3b82f6 !important;' +
    '}' +
    '#qen-global-header {' +
    '  display: flex; align-items: center; justify-content: center; gap: 18px;' +
    '  width: 100%; box-sizing: border-box; padding: 10px 16px; margin-bottom: 12px;' +
    '  background: #f8fafc; border-bottom: 1px solid #e2e8f0;' +
    '  font-family: Arial, Helvetica, sans-serif;' +
    '}' +
    '#qen-global-header .qen-global-logo {' +
    '  font-size: 24px; font-weight: bold; color: #551a8b !important;' +
    '  text-decoration: none; letter-spacing: -0.3px; line-height: 1;' +
    '}' +
    '#qen-global-header .qen-global-logo:hover { text-decoration: none; opacity: 0.85; }' +
    'html.dark #qen-global-header {' +
    '  background: #0d0f13 !important; border-bottom-color: #2c313c !important;' +
    '}' +
    'html.dark #qen-global-header .qen-global-logo { color: #ffffff !important; }' +
    '@media print { #qen-global-header { display: none !important; } }' +
    'html.dark, html.dark body {' +
    '  background-color: #000000 !important; color: #ffffff !important;' +
    '}' +
    'html.dark a, html.dark h1, html.dark h2, html.dark h3, html.dark h4,' +
    'html.dark p, html.dark span, html.dark li, html.dark td, html.dark th,' +
    'html.dark label, html.dark small, html.dark strong {' +
    '  color: #ffffff !important;' +
    '}' +
    'html.dark .card, html.dark .box, html.dark .panel, html.dark .modal,' +
    'html.dark .dropdown, html.dark .cat, html.dark .section, html.dark .hero,' +
    'html.dark .svc-cat, html.dark .job-cat, html.dark .deal-cat, html.dark .beauty-cat,' +
    'html.dark .deal-card, html.dark .state-box, html.dark .ten-card,' +
    'html.dark .item, html.dark .list-item, html.dark .qen-card, html.dark .qen-box,' +
    'html.dark [class*="card"], html.dark [class*="box"],' +
    'html.dark header, html.dark nav, html.dark footer, html.dark aside,' +
    'html.dark #qen-chat-box, html.dark .qen-msg-bot, html.dark .qen-chat-footer {' +
    '  background-color: #111111 !important; color: #ffffff !important; border-color: #333333 !important;' +
    '}' +
    'html.dark [style*="background:#fff"], html.dark [style*="background: #fff"], html.dark [style*="background:#fafafa"], html.dark .svc-btn, html.dark .job-btn, html.dark .deal-btn, html.dark .beauty-btn { background: #111111 !important; color: #ffffff !important; }' +
    'html.dark .qen-chat-body { background-color: #000000 !important; color: #ffffff !important; }' +
    'html.dark .qen-quick-btn {' +
    '  background-color: #111111 !important; color: #ffffff !important; border-color: #333333 !important;' +
    '}' +
    'html.dark input, html.dark select, html.dark textarea {' +
    '  background-color: #000000 !important; color: #ffffff !important; border-color: #333333 !important;' +
    '}' +
    'html.dark table, html.dark th, html.dark td, html.dark hr {' +
    '  border-color: #333333 !important;' +
    '}' +
    'html.dark .acct, html.dark .acct .sep { color: #ffffff !important; }';
  document.head.appendChild(style);

  var btn = document.createElement("button");
  btn.id = "qen-chat-btn";
  btn.type = "button";
  btn.setAttribute("aria-label", "Open QEN.US Help");
  btn.textContent = "💬 QEN.US Help";

  var box = document.createElement("div");
  box.id = "qen-chat-box";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "QEN.US Message us");
  box.innerHTML =
    '<div class="qen-chat-header">' +
    '  <div>' +
    '    <div class="qen-chat-header-title">QEN.US Message us</div>' +
    '    <div class="qen-chat-header-sub">Quick guide &amp; search</div>' +
    '  </div>' +
    '  <button class="qen-chat-close" id="qen-chat-close" type="button" aria-label="Close">&times;</button>' +
    '</div>' +
    '<div class="qen-chat-body" id="qen-chat-body">' +
    '  <div class="qen-msg-bot">Hi! Pick a topic below or type a keyword to find what you need on QEN.US.</div>' +
    '  <div class="qen-quick-list">' +
    '    <a class="qen-quick-btn" href="/deals-top10.html">Amazon &amp; Walmart Deals</a>' +
    '    <a class="qen-quick-btn" href="/beauty-top10.html">K-Beauty Top 10</a>' +
    '    <a class="qen-quick-btn" href="/services-top10.html">Local Services / Termite</a>' +
    '    <a class="qen-quick-btn" href="/jobs-top10.html">All 31 Jobs Top 10</a>' +
    '    <a class="qen-quick-btn" href="/cities.html">50 US States</a>' +
    '  </div>' +
    '</div>' +
    '<form class="qen-chat-footer" id="qen-chat-form">' +
    '  <input id="qen-chat-input" type="text" placeholder="Type a keyword (e.g. deals, termite, jobs)..." autocomplete="off" />' +
    '  <button id="qen-chat-send" type="submit">Send</button>' +
    '</form>';

  document.body.appendChild(btn);
  document.body.appendChild(box);

  var themeBtn = document.createElement("button");
  themeBtn.id = "qen-theme-toggle";
  themeBtn.type = "button";
  themeBtn.setAttribute("aria-label", "Toggle Night or Day mode");

  function syncThemeLabel() {
    var isDark = document.documentElement.classList.contains("dark");
    themeBtn.textContent = isDark ? "☀️ Day" : "🌙 Night";
  }
  syncThemeLabel();

  // ---- Global night-mode contrast guard ----
  // Night mode forces most text to white, but many pages have their own light
  // cards/buttons. This scans the rendered page and fixes any element whose
  // background is still light, then fixes any text whose contrast is too low.
  var QEN_MARK = "data-qen-css";
  var SKIP_TAGS = { IMG: 1, SVG: 1, VIDEO: 1, CANVAS: 1, IFRAME: 1, PICTURE: 1, SOURCE: 1, SCRIPT: 1, STYLE: 1, path: 1 };
  function parseRGB(c) {
    var m = c && c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    var p = m[1].split(",").map(parseFloat);
    if (p.length > 3 && p[3] < 0.5) return null;
    return p;
  }
  function relLum(p) {
    var a = [p[0], p[1], p[2]].map(function (v) {
      v = v / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  function contrast(l1, l2) {
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function remember(el) {
    if (!el.hasAttribute(QEN_MARK)) el.setAttribute(QEN_MARK, el.style.cssText || "");
  }
  function effectiveBg(el) {
    while (el && el.nodeType === 1) {
      var p = parseRGB(getComputedStyle(el).backgroundColor);
      if (p) return relLum(p);
      el = el.parentElement;
    }
    return 0;
  }
  function hasOwnText(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.nodeValue.trim()) return true;
    }
    return false;
  }
  function fixContrast() {
    if (!document.documentElement.classList.contains("dark") || !document.body) return;
    var els = document.body.getElementsByTagName("*");
    var i, el, cs, p;
    for (i = 0; i < els.length; i++) {
      el = els[i];
      if (SKIP_TAGS[el.tagName] || el.id === "qen-theme-toggle" || el.id === "qen-chat-btn" || el.id === "qen-global-header" || (el.classList && (el.classList.contains("qen-mode-btn") || el.classList.contains("qen-global-logo")))) continue;
      p = parseRGB(getComputedStyle(el).backgroundColor);
      if (p && relLum(p) > 0.6) {
        remember(el);
        el.style.setProperty("background-color", "#161920", "important");
        el.style.setProperty("border-color", "#2c313c", "important");
      }
    }
    for (i = 0; i < els.length; i++) {
      el = els[i];
      if (SKIP_TAGS[el.tagName] || el.id === "qen-theme-toggle" || el.id === "qen-chat-btn" || el.id === "qen-global-header" || (el.classList && (el.classList.contains("qen-mode-btn") || el.classList.contains("qen-global-logo"))) || !hasOwnText(el)) continue;
      cs = getComputedStyle(el);
      p = parseRGB(cs.color);
      if (!p) continue;
      var bg = effectiveBg(el);
      if (contrast(relLum(p), bg) < 3) {
        remember(el);
        el.style.setProperty("color", contrast(1, bg) >= contrast(0, bg) ? "#ffffff" : "#000000", "important");
      }
    }
  }
  function clearContrast() {
    var marked = document.querySelectorAll("[" + QEN_MARK + "]");
    for (var i = 0; i < marked.length; i++) {
      marked[i].style.cssText = marked[i].getAttribute(QEN_MARK);
      marked[i].removeAttribute(QEN_MARK);
    }
  }
  var fixTimer = null;
  function scheduleFix() {
    clearTimeout(fixTimer);
    fixTimer = setTimeout(fixContrast, 60);
  }
  if (window.MutationObserver) {
    new MutationObserver(scheduleFix).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  window.addEventListener("load", scheduleFix);
  window.addEventListener("popstate", scheduleFix);
  scheduleFix();

  // ---- Global top header bar (Night — QEN.US — Day) & duplicate cleanup ----
  var hasInlineModeBar = document.querySelectorAll(".qen-mode-btn[data-theme]").length > 0;
  function isDuplicateHomeLink(a) {
    if (!a || a.tagName !== "A") return false;
    var href = (a.getAttribute("href") || "").trim().toLowerCase();
    var isRoot = /^(?:\.\.\/|\.\/|\/)?(?:index\.html)?$/.test(href);
    if (!isRoot) return false;
    if (a.classList.contains("logo") || a.classList.contains("brand")) return true;
    var txt = (a.textContent || "").replace(/[←‹«\s]/g, "").toLowerCase();
    return /^(?:qen\.us|qen\.ushome|backtoqen\.us|backtoqen\.ushome|backtohome|home)$/.test(txt);
  }
  function hasVisibleContent(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.nodeValue.trim()) return true;
      if (n.nodeType === 1 && getComputedStyle(n).display !== "none" && n.offsetParent !== null) return true;
    }
    return false;
  }
  if (!hasInlineModeBar && !document.getElementById("qen-global-header")) {
    var hdr = document.createElement("div");
    hdr.id = "qen-global-header";
    hdr.setAttribute("role", "banner");
    hdr.innerHTML =
      '<button type="button" class="qen-mode-btn" data-theme="dark" aria-label="Switch to Night mode">🌙 Night</button>' +
      '<a class="qen-global-logo" href="/index.html">QEN.US</a>' +
      '<button type="button" class="qen-mode-btn" data-theme="light" aria-label="Switch to Day mode">☀️ Day</button>';
    document.body.insertBefore(hdr, document.body.firstChild);

    // Remove duplicate top-level home/logo links (keep breadcrumbs & bottom nav)
    var topContainers = document.querySelectorAll(".topbar, .top, .head, .crumb");
    for (var tc = 0; tc < topContainers.length; tc++) {
      var boxEl = topContainers[tc];
      if (boxEl.closest && boxEl.closest("#qen-global-header")) continue;
      var links = boxEl.querySelectorAll("a");
      for (var li = 0; li < links.length; li++) {
        if (isDuplicateHomeLink(links[li])) {
          links[li].parentNode.removeChild(links[li]);
        }
      }
      if (boxEl.classList.contains("crumb")) {
        while (boxEl.firstChild && boxEl.firstChild.nodeType === 3 && /^\s*(?:>|»|›|\/)?\s*$/.test(boxEl.firstChild.nodeValue)) {
          boxEl.removeChild(boxEl.firstChild);
        }
        if (boxEl.firstChild && boxEl.firstChild.nodeType === 3) {
          boxEl.firstChild.nodeValue = boxEl.firstChild.nodeValue.replace(/^\s*(?:>|»|›|\/)\s*/, "");
        }
      }
    }
    // Standalone top back link (e.g. about.html)
    var topBack = document.querySelectorAll("body > a.back");
    for (var tb = 0; tb < topBack.length; tb++) {
      if (isDuplicateHomeLink(topBack[tb])) {
        topBack[tb].parentNode.removeChild(topBack[tb]);
      }
    }
    // Hide any top bar containers left completely empty
    var maybeEmpty = document.querySelectorAll(".topbar, .top, .head");
    for (var me = 0; me < maybeEmpty.length; me++) {
      if (!hasVisibleContent(maybeEmpty[me])) {
        maybeEmpty[me].style.display = "none";
      }
    }
  }

  var modeBtns = document.querySelectorAll(".qen-mode-btn[data-theme]");
  function syncModeBtns() {
    var isDark = document.documentElement.classList.contains("dark");
    for (var i = 0; i < modeBtns.length; i++) {
      var isActive = (modeBtns[i].getAttribute("data-theme") === "dark") === isDark;
      modeBtns[i].setAttribute("aria-pressed", isActive ? "true" : "false");
    }
  }
  function applyTheme(mode) {
    var isDark = mode === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    try {
      localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
    } catch (e) {}
    syncThemeLabel();
    syncModeBtns();
    if (isDark) {
      fixContrast();
      setTimeout(fixContrast, 250);
    } else {
      clearContrast();
    }
  }
  syncModeBtns();
  for (var m = 0; m < modeBtns.length; m++) {
    modeBtns[m].addEventListener("click", function () {
      applyTheme(this.getAttribute("data-theme"));
    });
  }

  themeBtn.addEventListener("click", function () {
    var next = document.documentElement.classList.contains("dark") ? "light" : "dark";
    applyTheme(next);
  });

  if (modeBtns.length === 0) {
    var acctBar = document.querySelector(".acct");
    if (acctBar) {
      var sep = document.createElement("span");
      sep.className = "sep";
      sep.textContent = "|";
      acctBar.appendChild(sep);
      acctBar.appendChild(themeBtn);
    } else {
      themeBtn.className = "qen-theme-fixed";
      document.body.appendChild(themeBtn);
    }
  }

  var closeBtn = document.getElementById("qen-chat-close");
  var form = document.getElementById("qen-chat-form");
  var input = document.getElementById("qen-chat-input");
  var body = document.getElementById("qen-chat-body");

  btn.addEventListener("click", function () {
    box.classList.toggle("open");
    if (box.classList.contains("open")) input.focus();
  });

  closeBtn.addEventListener("click", function () {
    box.classList.remove("open");
  });

  function resolveRoute(q) {
    var s = q.toLowerCase();
    if (/deal|amazon|walmart|shop|coupon|price/.test(s)) {
      return { label: "Amazon & Walmart Deals", url: "/deals-top10.html" };
    }
    if (/beauty|k-beauty|skincare|cosmetic|makeup/.test(s)) {
      return { label: "K-Beauty Top 10", url: "/beauty-top10.html" };
    }
    if (/service|termite|pest|orkin|home|repair|local/.test(s)) {
      return { label: "Local Services / Termite", url: "/services-top10.html" };
    }
    if (/job|career|work|hire|salary|resume/.test(s)) {
      return { label: "All 31 Jobs Top 10", url: "/jobs-top10.html" };
    }
    if (/city|cities|state|states|us|map/.test(s)) {
      return { label: "50 US States", url: "/cities.html" };
    }
    return {
      label: 'Search results for "' + q + '"',
      url: "/index.html?q=" + encodeURIComponent(q)
    };
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value.trim();
    if (!q) return;

    var userMsg = document.createElement("div");
    userMsg.className = "qen-msg-user";
    userMsg.textContent = q;
    body.appendChild(userMsg);

    var match = resolveRoute(q);
    var botMsg = document.createElement("div");
    botMsg.className = "qen-msg-bot";
    botMsg.textContent = "Here is the best match for you: ";
    var link = document.createElement("a");
    link.className = "qen-chat-link";
    link.href = match.url;
    link.textContent = match.label + " →";
    botMsg.appendChild(document.createElement("br"));
    botMsg.appendChild(link);
    body.appendChild(botMsg);

    input.value = "";
    body.scrollTop = body.scrollHeight;
  });
})();
