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
    '    <a class="qen-quick-btn" href="deals-top10.html">Amazon &amp; Walmart Deals</a>' +
    '    <a class="qen-quick-btn" href="beauty-top10.html">K-Beauty Top 10</a>' +
    '    <a class="qen-quick-btn" href="services-top10.html">Local Services / Termite</a>' +
    '    <a class="qen-quick-btn" href="jobs-top10.html">All 31 Jobs Top 10</a>' +
    '    <a class="qen-quick-btn" href="cities.html">50 US States</a>' +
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

  themeBtn.addEventListener("click", function () {
    var isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
    } catch (e) {}
    syncThemeLabel();
  });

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
      return { label: "Amazon & Walmart Deals", url: "deals-top10.html" };
    }
    if (/beauty|k-beauty|skincare|cosmetic|makeup/.test(s)) {
      return { label: "K-Beauty Top 10", url: "beauty-top10.html" };
    }
    if (/service|termite|pest|orkin|home|repair|local/.test(s)) {
      return { label: "Local Services / Termite", url: "services-top10.html" };
    }
    if (/job|career|work|hire|salary|resume/.test(s)) {
      return { label: "All 31 Jobs Top 10", url: "jobs-top10.html" };
    }
    if (/city|cities|state|states|us|map/.test(s)) {
      return { label: "50 US States", url: "cities.html" };
    }
    return {
      label: 'Search results for "' + q + '"',
      url: "index.html?q=" + encodeURIComponent(q)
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
