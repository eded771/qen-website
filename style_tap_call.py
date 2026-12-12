with open("ten.html", "r", encoding="utf-8") as f:
    html = f.read()

old = 'const right=r[1]?`<a href="tel:+1${String(r[1]).replace(/\\D/g,"").slice(-10)}">${fmt(r[1])}</a>`'
new = 'const right=r[1]?`<a class="tap-call" href="tel:+1${String(r[1]).replace(/\\D/g,"").slice(-10)}" title="Tap to call">&#128222; ${fmt(r[1])}</a>`'

btn_css = """
  a.tap-call {
    display: inline-block;
    padding: 6px 12px;
    background: #eef6ff;
    border: 1.5px solid #1a73e8;
    border-radius: 8px;
    color: #0b57d0;
    font-weight: 700;
    text-decoration: none;
    white-space: nowrap;
  }
  a.tap-call:hover, a.tap-call:active {
    background: #1a73e8;
    color: #ffffff;
  }
"""

if old in html:
    html = html.replace(old, new, 1)
    if "a.tap-call" not in html and "</style>" in html:
        html = html.replace("</style>", btn_css + "\n</style>", 1)
    with open("ten.html", "w", encoding="utf-8") as f:
        f.write(html)
    print("Updated ten.html with big Tap-to-Call buttons!")
else:
    print("Line already updated or format differs.")
