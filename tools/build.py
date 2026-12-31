#!/usr/bin/env python3
"""SlitArt static site builder.

Reads  assets/data/works.json + assets/data/logo.json
Writes index.html, works.html, works/*.html, about.html, 404.html

Usage:  python3 tools/build.py
"""
import json
import pathlib
import random

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://slitart.github.io"
WORK_SRC = json.loads((ROOT / "assets/data/works.json").read_text(encoding="utf-8"))
LOGO = json.loads((ROOT / "assets/data/logo.json").read_text(encoding="utf-8"))
# keep authoring order, newest first by id
WORKS = sorted(WORK_SRC, key=lambda w: w["id"])
THEMES = [
    ("all", "全部", "ALL"),
    ("time", "时间", "TIME"),
    ("crowd", "人群", "CROWD"),
    ("space", "归属", "BELONGING"),
    ("brand", "品牌", "BRAND"),
]

# ---------------------------------------------------------------------------
# shared fragments
# ---------------------------------------------------------------------------

THEME_INIT = """<script>document.documentElement.classList.add('js');(function(){try{var t=localStorage.getItem('slitart-theme');if(t==='light')document.documentElement.setAttribute('data-theme','light');}catch(e){}})();</script>"""

NAV = [
    ("works.html", "WORKS", "作品", "works", False),
    ("index.html#propositions", "PROPOSITIONS", "命题", "props", False),
    ("about.html", "ABOUT", "关于", "about", False),
    ("brand.html", "BRAND VI", "品牌", "brand", False),
    ("https://github.com/slitart", "GITHUB", "", "github", True),
]


def wordmark_svg(cls="wordmark"):
    vb = " ".join(str(v) for v in LOGO["viewBox"])
    sx, sy, sw, sh = LOGO["slit"]
    return (
        f'<svg class="{cls}" viewBox="{vb}" role="img" aria-label="SlitArt" xmlns="http://www.w3.org/2000/svg">'
        f'<path class="letters" d="{LOGO["letters"]}"/>'
        f'<rect class="slit" x="{sx}" y="{sy}" width="{sw}" height="{sh}"/></svg>'
    )


def ghost_wordmark():
    vb = " ".join(str(v) for v in LOGO["viewBox"])
    sx, sy, sw, sh = LOGO["slit"]
    return (
        f'<svg viewBox="{vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
        f'<path fill="currentColor" opacity=".14" d="{LOGO["letters"]}"/>'
        f'<rect fill="#FF3B1F" opacity=".8" x="{sx}" y="{sy}" width="{sw}" height="{sh}"/></svg>'
    )


def header(active, root=""):
    links = []
    for href, en, zh, key, ext in NAV:
        cur = ' aria-current="page"' if key == active else ""
        if ext:
            links.append(
                f'<a class="nav-ext" href="{href}" target="_blank" rel="noopener"{cur}>{en} <span aria-hidden="true">↗</span></a>'
            )
        else:
            zh_html = f'<span class="zh">{zh}</span>' if zh else ""
            links.append(f'<a href="{root}{href}"{cur}>{en}{zh_html}</a>')
    nav_html = "\n        ".join(links)
    return f'''<header class="site-header" id="siteHeader">
  <div class="wrap">
    <a class="brand" href="{root}index.html" aria-label="SlitArt 首页">{wordmark_svg()}</a>
    <nav class="site-nav" id="siteNav" aria-label="主导航">
        {nav_html}
    </nav>
    <div class="header-tools">
      <button class="icon-btn theme-btn" id="themeBtn" type="button" aria-label="切换明暗主题" title="切换明暗主题（墨 / 纸）">
        <svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg>
        <svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"/></svg>
      </button>
      <button class="menu-btn" id="menuBtn" type="button" aria-label="打开菜单" aria-controls="siteNav" aria-expanded="false"><span></span><span></span></button>
    </div>
  </div>
</header>'''


def footer(root=""):
    works_links = "\n          ".join(
        f'<li><a href="{root}works/{w["slug"]}.html"><span>W—{w["id"]}</span>{w["title"]}</a></li>' for w in WORKS
    )
    return f'''<footer class="site-footer">
  <div class="wrap">
    <div class="foot-cta">
      <h2 class="reveal">有一条缝，<br>留给你<span class="serif">。</span></h2>
      <div class="foot-cta__right reveal">
        <p>展览、委托创作、品牌联名、开源共建——我们都在 GitHub 上。</p>
        <a class="btn btn--signal" href="https://github.com/slitart" target="_blank" rel="noopener">FIND US ON GITHUB <span class="arr">↗</span></a>
      </div>
    </div>
    <div class="foot-cols">
      <div class="foot-col">
        <h4>SlitArt</h4>
        <p>以「缝」为方法的数字艺术实践。在一条缝里，看见另一个尺度。</p>
      </div>
      <div class="foot-col">
        <h4>作品 / Works</h4>
        <ul>
          {works_links}
        </ul>
      </div>
      <div class="foot-col">
        <h4>站点 / Site</h4>
        <ul>
          <li><a href="{root}works.html">作品集</a></li>
          <li><a href="{root}about.html">关于</a></li>
          <li><a href="{root}brand.html">品牌规范 VI</a></li>
        </ul>
      </div>
      <div class="foot-col">
        <h4>连接 / Connect</h4>
        <ul>
          <li><a href="https://github.com/slitart" target="_blank" rel="noopener">GitHub ↗</a></li>
          <li><a href="https://github.com/slitart/slitart.github.io" target="_blank" rel="noopener">本站源码 ↗</a></li>
        </ul>
      </div>
    </div>
    <div class="foot-mark" aria-hidden="true">{ghost_wordmark()}</div>
    <div class="foot-base mono">
      <span>© <span data-year>2026</span> SLITART</span>
      <span>以开源方式制作 · 字体 SIL OFL</span>
      <span>V1.0 — 2026.12</span>
    </div>
  </div>
</footer>'''


def head(title, desc, root="", page=""):
    canonical = f"{SITE}/{page}"
    return f'''<!DOCTYPE html>
<html lang="zh-CN" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#0b0b0d">
<link rel="canonical" href="{canonical}">
<link rel="icon" href="{root}assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{root}assets/img/apple-touch-icon.png">
<meta property="og:site_name" content="SlitArt">
<meta property="og:type" content="website">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{SITE}/assets/img/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="{root}assets/fonts/SpaceGrotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{root}assets/fonts/JetBrainsMono.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{root}assets/css/slit.css">
{THEME_INIT}
</head>'''


def scripts(root=""):
    return f'''<script src="{root}assets/js/pieces.js" defer></script>
<script src="{root}assets/js/site.js" defer></script>'''


# ---------------------------------------------------------------------------
# proposition diagrams (inline SVG, generated deterministically)
# ---------------------------------------------------------------------------

def art_time():
    return '''<svg viewBox="0 0 240 92" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g stroke="currentColor" stroke-opacity=".3"><path d="M8 76H226"/><path d="M20 76v5M44 76v5M68 76v5M92 76v5M116 76v5M140 76v5M164 76v5M188 76v5M212 76v5"/></g>
  <path d="M14 72Q120-10 226 72" stroke="#FFB224" stroke-width="1.2" stroke-dasharray="2 5" stroke-linecap="round"/>
  <rect x="80" y="4" width="14" height="84" fill="#FF3B1F" opacity=".12"/>
  <path d="M87 6V88" stroke="#FF3B1F" stroke-width="1.6"/>
  <circle cx="87" cy="44" r="5" fill="#FF3B1F"/>
  <circle cx="87" cy="44" r="10" stroke="#FF3B1F" stroke-opacity=".4"/>
  <path d="M226 76l-7-3.5v7L226 76Z" fill="currentColor" fill-opacity=".55"/>
  <text x="8" y="16" font-family="'JetBrains Mono',monospace" font-size="8" fill="currentColor" fill-opacity=".5" letter-spacing="1.5">t →</text>
  <text x="176" y="16" font-family="'JetBrains Mono',monospace" font-size="8" fill="currentColor" fill-opacity=".5" letter-spacing="1.5">1 DAY</text>
</svg>'''


def art_crowd():
    rnd = random.Random(11)
    parts = []
    # group 1: one dot
    parts.append('<circle cx="16" cy="46" r="8" stroke="#FF3B1F" stroke-opacity=".8"/><circle cx="16" cy="46" r="3.2" fill="#F2EFE8"/>')
    groups = [(62, 3, 9.5), (112, 5, 6.2), (162, 7, 4.4), (206, 9, 3.4)]
    for ci, (cx, n, sp) in enumerate(groups):
        start = cx - (n - 1) * sp / 2
        for r in range(n):
            for c in range(n):
                x = start + c * sp
                y = 46 - (n - 1) * sp / 2 + r * sp
                if ci == 3:
                    x = cx - (n - 1) * sp / 2 + c * sp
                h = rnd.random()
                if h > 0.9:
                    col, op = "#FF3B1F", ".95"
                elif h > 0.8:
                    col, op = "#33E6C8", ".8"
                else:
                    col, op = "#F2EFE8", f"{0.35 + h * 0.55:.2f}"
                rad = max(1.1, sp * 0.22)
                parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rad:.1f}" fill="{col}" fill-opacity="{op}"/>')
    for x in (36, 88, 138, 188):
        parts.append(f'<path d="M{x} 46l6-4v8l-6-4Z" fill="currentColor" fill-opacity=".4"/>')
    return '<svg viewBox="0 0 240 92" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + "".join(parts) + "</svg>"


def art_space():
    rnd = random.Random(5)
    parts = ['<defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC24D"/><stop offset=".5" stop-color="#FF3B1F"/><stop offset="1" stop-color="#8B5CFF"/></linearGradient></defs>']
    parts.append('<rect x="186" y="4" width="24" height="84" fill="url(#pg)" opacity=".14"/>')
    parts.append('<rect x="197" y="6" width="2" height="80" fill="url(#pg)"/>')
    for i in range(26):
        x = 8 + rnd.random() * 150
        y = 8 + rnd.random() * 76
        called = rnd.random() < 0.42
        if called:
            ty = 12 + rnd.random() * 68
            mx = (x + 198) / 2
            my = min(y, ty) - 10 - rnd.random() * 10
            parts.append(f'<path d="M{x:.1f} {y:.1f}Q{mx:.1f} {my:.1f} 197 {ty:.1f}" stroke="#FFB224" stroke-opacity=".35" stroke-width=".8" fill="none"/>')
            parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{1.6 + rnd.random() * 1.4:.1f}" fill="#FFB224" fill-opacity=".95"/>')
        else:
            parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{1.3 + rnd.random() * 1.3:.1f}" fill="#F2EFE8" fill-opacity="{0.3 + rnd.random() * 0.4:.2f}"/>')
    for ty in (16, 30, 41, 55, 68, 78):
        parts.append(f'<circle cx="198" cy="{ty}" r="2" fill="#FFF3DC"/>')
    return '<svg viewBox="0 0 240 92" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + "".join(parts) + "</svg>"


PROP_ARTS = {"time": art_time, "crowd": art_crowd, "space": art_space}
PROP_TEXT = {
    "time": ("时间", "SUPER-ZOOM IN TIME", "把一秒钟拉成一张图，把一百年压成一帧。时间不是一条线，而是一根可以被拉伸的轴。", "one-day"),
    "crowd": ("人群", "SUPER-ZOOM IN NUMBER", "从一个人拉远到十万人。数量改变之后，「我」变成了分布，而每一个点仍然是一个人。", "one-hundred-thousand"),
    "space": ("归属", "BELONGING IN DIGITAL SPACE", "光点走进一条发光的缝，成为它的一部分。归属不是被安排的位置，而是慢慢融入空间本身。", "into-the-slit"),
}


def card(w, root="", extra_cls=""):
    layout_cls = "is-wide" if w.get("layout") == "wide" else "is-narrow"
    return f'''<a class="work-card reveal {layout_cls} {extra_cls}" href="{root}works/{w["slug"]}.html" data-theme="{w["theme"]}">
  <div class="work-cover">
    <canvas data-piece="{w["piece"]}" data-mode="card" aria-hidden="true"></canvas>
    <div class="work-scan" aria-hidden="true"></div>
    <div class="work-top"><span class="mono mono">W—{w["id"]}</span><span class="chip chip--{w["theme"]}">{w["themeZh"]}</span></div>
    <div class="work-bottom">
      <div><h3 class="work-title">{w["title"]}</h3><span class="work-en">{w["titleEn"]}</span></div>
      <span class="work-arrow" aria-hidden="true">↗</span>
      <p class="work-desc">{w["card"]}</p>
    </div>
  </div>
  <div class="work-card__meta mono"><span>W—{w["id"]} · {w["themeEn"]}</span><span>{w["year"]}</span></div>
</a>'''


# ---------------------------------------------------------------------------
# stage + controls per piece
# ---------------------------------------------------------------------------

def stage_block(w):
    pid = w["id"]
    piece = w["piece"]
    if piece == "slitday":
        return f'''<div class="stage stage--drag" style="--ar:16/10">
      <canvas data-piece="slitday" data-mode="stage" data-interactive="1" aria-label="实时生成作品《一天》：一条竖缝扫过一天的场景，横轴是时间"></canvas>
      <div class="stage__slitline" aria-hidden="true"></div>
      <div class="stage__hud mono">
        <div class="row"><span>W—{pid} / SLIT-SCAN</span><span>起点 <b data-hud="clock">—</b></span></div>
        <div class="row"><span>横轴 = 时间</span><span>跨度 <b data-hud="span">1.00 天</b></span></div>
      </div>
    </div>
    <div class="controls">
      <div class="control">
        <label class="mono" for="spanRange">时间跨度 / SPAN</label>
        <div>
          <input id="spanRange" type="range" min="0" max="1000" step="1" value="282" aria-label="时间跨度">
          <div class="control-scale mono"><span>1 小时</span><span>1 天</span><span>10 年</span></div>
        </div>
        <output id="spanOut" for="spanRange">1.00 天</output>
      </div>
      <div class="controls__side"><span class="controls__hint mono">拖动画面 · 拉伸时间</span></div>
    </div>'''
    if piece == "hundred":
        return f'''<div class="stage" style="--ar:16/10">
      <canvas data-piece="hundred" data-mode="stage" data-interactive="1" aria-label="实时生成作品《十万人》：从一个人拉远到十万个点"></canvas>
      <div class="stage__hud mono">
        <div class="row"><span>W—{pid} / ONE HUNDRED THOUSAND</span><span>视野 <b data-hud="count">1</b> 人</span></div>
        <div class="row"><span data-hud="hover">NO. —</span><span>EVERY DOT IS A PERSON</span></div>
      </div>
    </div>
    <div class="controls">
      <div class="control">
        <label class="mono" for="zoomRange">缩放 / ZOOM</label>
        <div>
          <input id="zoomRange" type="range" min="0" max="1000" step="1" value="0" aria-label="缩放视野，从 1 人到 100,000 人">
          <div class="control-scale mono"><span>1 人</span><span>1,000 人</span><span>100,000 人</span></div>
        </div>
        <output id="zoomOut" for="zoomRange">1 人</output>
      </div>
      <div class="controls__side"><button class="btn btn--sm" type="button" data-reset="hundred">重播 <span class="arr">↻</span></button></div>
    </div>'''
    if piece == "intoslit":
        return f'''<div class="stage" style="--ar:16/10">
      <canvas data-piece="intoslit" data-mode="stage" data-interactive="1" aria-label="实时生成作品《入缝》：光点游荡并被发光的缝吸引、融入"></canvas>
      <div class="stage__hud mono">
        <div class="row"><span>W—{pid} / INTO THE SLIT</span><span>已融入 <b data-hud="absorbed">0</b></span></div>
        <div class="row"><span>移动指针，光会跟随</span><span>实时 · 无终点</span></div>
      </div>
    </div>
    <div class="controls controls--simple">
      <span class="mono mono--dim">无参数 · 作品自己运行</span>
      <button class="btn btn--sm" type="button" data-reset="intoslit">重新开始 <span class="arr">↻</span></button>
    </div>'''
    # selfscan
    return f'''<div class="stage" style="--ar:16/10">
      <canvas data-piece="selfscan" data-mode="stage" aria-label="实时生成作品《自画像》：用狭缝扫描的方式扫描 SlitArt 字标"></canvas>
      <div class="stage__hud mono">
        <div class="row"><span>W—{pid} / SELF-SCAN</span><span>SCAN <b data-hud="scan">0.00</b></span></div>
        <div class="row"><span>每个列像素来自名字上的不同位置</span><span>RGB SPLIT ±</span></div>
      </div>
    </div>
    <div class="controls controls--simple">
      <span class="mono mono--dim">实时扫描 · 无需操作</span>
      <span class="controls__hint mono">SOURCE — SLITART</span>
    </div>'''


# ---------------------------------------------------------------------------
# pages
# ---------------------------------------------------------------------------

def build_index():
    props = []
    for i, key in enumerate(["time", "crowd", "space"]):
        title, en, text, slug = PROP_TEXT[key]
        w = [x for x in WORKS if x["slug"] == slug][0]
        props.append(f'''<article class="prop reveal" style="--d:{i * 90}ms">
      <div class="prop__top mono"><span class="p-idx">P—0{i + 1}</span><span>{w["themeEn"]}</span></div>
      <div class="prop__body">
        <div class="prop__art" aria-hidden="true">{PROP_ARTS[key]()}</div>
        <h3>{title}<span class="en">{en}</span></h3>
        <p>{text}</p>
        <a class="link-arrow" href="works/{slug}.html">W—{w["id"]} {w["title"]} <span class="arr">↗</span></a>
      </div>
    </article>''')
    cards = "\n".join(card(w, "") for w in WORKS)
    body = f'''{head("SlitArt — 在一条缝里，看见另一个尺度", "SlitArt 是一个以「缝」为方法的数字艺术品牌：时间维度的超级缩放、用户数量维度的超级缩放、数字世界的归属感与空间融入。", "", "")}
<body class="page-home">
<a class="skip" href="#main">跳到主要内容</a>
{header("", "")}
<main id="main">
  <section class="hero" aria-label="SlitArt">
    <canvas class="hero__canvas" id="heroCanvas" data-piece="slitday" data-mode="hero" data-interactive="1" aria-label="实时生成作品《一天》：拖动画面可以拉伸时间"></canvas>
    <div class="hero__scrim" aria-hidden="true"></div>
    <div class="hero__grain" aria-hidden="true"></div>
    <div class="hero__top wrap">
      <span class="mono">SLITART — 数字艺术实践</span>
      <span class="mono">EST. 2024 / 实时生成 / 开放运行</span>
    </div>
    <div class="hero__inner wrap">
      <div class="hero__eyebrow mono">
        <span class="dot" aria-hidden="true"></span><span>W—001《一天》· 实时生成</span><span aria-hidden="true">/</span><span>拖动画面 = 拉伸时间</span>
      </div>
      <h1>
        <span class="ln"><span style="--d:.1s">在一条缝里，</span></span>
        <span class="ln"><span style="--d:.22s">看见 <em>another scale</em><i class="cursor" aria-hidden="true"></i></span></span>
      </h1>
      <div class="hero__foot">
        <p class="hero__sub">SlitArt 用「缝」做方法：把时间拉开，把人群叠成点，把数字空间留给每一个到来的人。</p>
        <div class="hero__cta">
          <a class="btn btn--signal" href="works.html">进入作品集 <span class="arr">↗</span></a>
          <a class="btn btn--ghost" href="brand.html">品牌规范 <span class="arr">↗</span></a>
        </div>
      </div>
      <div class="hero__hud mono">
        <span>T <b id="hudClock">04:00</b> · 缝位 <b>0.500</b></span>
        <span class="hint"><i aria-hidden="true"></i>拖动画面，把一天拉开</span>
        <span>跨度 <b id="hudSpan">1.00 天</b></span>
      </div>
    </div>
    <div class="hero__slit" aria-hidden="true"><span class="mono">SLIT / 缝</span></div>
  </section>

  <section class="section" id="propositions">
    <div class="wrap">
      <div class="sec-head reveal">
        <div>
          <div class="sec-head__idx mono">01 / 三个命题</div>
          <h2>我们只做三件事，<br>它们共用一条缝。</h2>
        </div>
        <div class="sec-head__aside"><span class="mono mono--faint">THREE PROPOSITIONS</span></div>
      </div>
      <div class="props">
{chr(10).join(props)}
      </div>
    </div>
  </section>

  <section class="section section--tight" id="works">
    <div class="wrap">
      <div class="sec-head reveal">
        <div>
          <div class="sec-head__idx mono">02 / 作品选</div>
          <h2>四件开馆习作<span class="serif">Opening Studies</span></h2>
        </div>
        <div class="sec-head__aside"><a class="link-arrow" href="works.html">全部作品 <span class="arr">↗</span></a></div>
      </div>
      <div class="works-grid">
{cards}
      </div>
    </div>
  </section>

  <section class="band-invert" aria-label="立场">
    <div class="wrap band-invert__inner">
      <div class="mono reveal" style="margin-bottom:28px">03 / 立场 — POSITION</div>
      <blockquote class="reveal">数字世界不缺内容，<br>缺的是<em>切换尺度</em>的那条缝。</blockquote>
      <div class="band-foot reveal">
        <p>我们来自互联网与开源。我们相信作品应该像代码一样可以被打开、分叉、运行——所以 SlitArt 的每一件作品都在浏览器里实时生成，没有服务器，没有秘密。</p>
        <a class="link-arrow" href="about.html">关于 SlitArt <span class="arr">↗</span></a>
      </div>
    </div>
  </section>
</main>
{footer("")}
<noscript><div class="wrap"><p class="mono mono--faint" style="padding:24px 0">启用 JavaScript 以观看实时生成的作品。</p></div></noscript>
{scripts("")}
</body>
</html>
'''
    (ROOT / "index.html").write_text(body, encoding="utf-8")


def build_works():
    counts = {"all": len(WORKS)}
    for k, _, _ in THEMES:
        counts[k] = len([w for w in WORKS if k == "all" or w["theme"] == k])
    btns = []
    for i, (key, zh, en) in enumerate(THEMES):
        pressed = "true" if i == 0 else "false"
        btns.append(
            f'<button class="filter-btn" type="button" data-filter="{key}" aria-pressed="{pressed}">{zh} {en}<sup>{counts[key]:02d}</sup></button>'
        )
    cards = "\n".join(card(w, "") for w in WORKS)
    body = f'''{head("作品集 Works — SlitArt", "SlitArt 作品集：时间、人群、归属三个命题下的实时生成作品。", "", "works.html")}
<body class="page-works">
<a class="skip" href="#main">跳到主要内容</a>
{header("works", "")}
<main id="main">
  <div class="wrap page-head">
    <div class="crumb mono"><a href="index.html">首页</a><span class="sep">/</span><span>作品集</span></div>
    <h1>作品<span class="serif">Works</span></h1>
    <div class="page-head__row">
      <p class="lead reveal">四件开馆习作：时间、人群、归属各一件，外加一次对自己的扫描。全部在浏览器里实时生成——打开即是原件。</p>
      <div class="reveal"><span class="mono mono--faint">W—001 → W—004 / 2026 / 持续更新</span></div>
    </div>
  </div>
  <div class="wrap">
    <div class="filter-bar" id="filterBar" role="group" aria-label="按命题筛选">
      {chr(10).join("      " + b for b in btns).strip()}
      <span class="filter-count">显示 <span id="workCount">{len(WORKS)}</span> / {len(WORKS)} 件</span>
    </div>
  </div>
  <div class="wrap">
    <div class="works-grid works-grid--page" id="worksGrid">
{cards}
    </div>
  </div>
</main>
{footer("")}
<script>window.SLITART_COUNTS = {json.dumps(counts)};</script>
{scripts("")}
</body>
</html>
'''
    (ROOT / "works.html").write_text(body, encoding="utf-8")


def build_work(w, idx):
    prev_w = WORKS[(idx - 1) % len(WORKS)]
    next_w = WORKS[(idx + 1) % len(WORKS)]
    body = f'''{head(f'{w["title"]} {w["titleEn"]} · W—{w["id"]} — SlitArt', w["lead"], "../", f'works/{w["slug"]}.html')}
<body class="page-work">
<a class="skip" href="#main">跳到主要内容</a>
{header("works", "../")}
<main id="main">
  <article>
    <header class="wrap work-hero">
      <div class="crumb mono"><a href="../index.html">首页</a><span class="sep">/</span><a href="../works.html">作品集</a><span class="sep">/</span><span>W—{w["id"]}</span></div>
      <div class="work-hero__grid">
        <div>
          <div class="work-hero__tags"><span class="mono mono--dim">W—{w["id"]}</span><span class="chip chip--{w["theme"]}">{w["themeZh"]} · {w["themeEn"]}</span></div>
          <h1>{w["title"]}</h1>
          <span class="work-en-big">{w["titleEn"]}</span>
        </div>
        <p class="work-hero__intro">{w["lead"]}</p>
      </div>
    </header>
    <section class="wrap stage-wrap" aria-label="实时作品">
      {stage_block(w)}
    </section>
    <section class="wrap work-body">
      <div class="work-body__statement">
        <h2>{w["headline"]}</h2>
        <p>{w["statement"][0]}</p>
        <p>{w["statement"][1]}</p>
      </div>
      <aside>
        <dl class="meta-table">
          <div><dt>编号</dt><dd>W—{w["id"]}</dd></div>
          <div><dt>命题</dt><dd>{w["themeZh"]} · {w["themeEn"]}</dd></div>
          <div><dt>年份</dt><dd>{w["year"]}</dd></div>
          <div><dt>媒介</dt><dd>{w["medium"]}</dd></div>
          <div><dt>运行</dt><dd>无后端 · 无依赖 · 打开即运行</dd></div>
          <div><dt>提示</dt><dd>{w["hint"]}</dd></div>
        </dl>
      </aside>
    </section>
  </article>
  <nav class="wrap work-next" aria-label="其他作品">
    <a href="{prev_w["slug"]}.html">
      <span class="mono">← 上一件 / PREV</span>
      <span class="wn-title">{prev_w["title"]}</span>
      <span class="wn-sub">{prev_w["titleEn"]}</span>
    </a>
    <a class="next-dir" href="{next_w["slug"]}.html">
      <span class="mono">下一件 / NEXT →</span>
      <span class="wn-title">{next_w["title"]}</span>
      <span class="wn-sub">{next_w["titleEn"]}</span>
    </a>
  </nav>
</main>
{footer("../")}
{scripts("../")}
</body>
</html>
'''
    out = ROOT / "works" / f'{w["slug"]}.html'
    if not out.parent.exists():
        out.parent.mkdir()
    out.write_text(body, encoding="utf-8")


def build_about():
    topics = []
    topic_titles = {"time": "时间维度的超级缩放", "crowd": "数量维度的超级缩放", "space": "归属感与空间融入"}
    for i, key in enumerate(["time", "crowd", "space"]):
        title, en, text, slug = PROP_TEXT[key]
        w = [x for x in WORKS if x["slug"] == slug][0]
        topics.append(f'''<article class="about-topic reveal" style="--d:{i * 90}ms">
        <span class="mono">T—0{i + 1} / {w["themeEn"]}</span>
        <h3>{topic_titles[key]}</h3>
        <p>{text}</p>
        <p style="margin-top:18px"><a class="link-arrow" href="works/{slug}.html">W—{w["id"]} {w["title"]} <span class="arr">↗</span></a></p>
      </article>''')
    principles = [
        ("OPEN BY DEFAULT", "开放运行", "所有作品在浏览器内实时生成，源码公开在 GitHub。没有隐藏的服务器，没有不可复现的效果——任何人打开链接，看到的都是同一件作品。"),
        ("MINIMAL STACK", "最小依赖", "能用 Canvas 2D 写的不引入 3D 引擎，能静态部署的不加后端。约束不是妥协，它让作品活得更久、更容易被检查和改写。"),
        ("SCALE FIRST", "尺度先行", "先决定用哪把尺子看，再决定看什么。在 SlitArt，尺度本身就是作品的内容，而不是修辞。"),
        ("LEAVE A SLIT", "留一条缝", "每件作品都留一个入口给来访者：一次拖动、一次悬停、一次停留。参与不必复杂，但必须真实发生。"),
    ]
    pr_html = "\n".join(
        f'''<div class="principle reveal">
        <span class="num mono">{i + 1:02d}</span>
        <h3>{name}<br><span class="mono mono--faint" style="display:inline-block;margin-top:8px">{en}</span></h3>
        <p>{desc}</p>
      </div>'''
        for i, (en, name, desc) in enumerate(principles)
    )
    body = f'''{head("关于 About — SlitArt", "SlitArt 是以「缝」为方法的数字艺术品牌：来自互联网与开源，用实时生成探索时间、数量与归属三种尺度的超级缩放。", "", "about.html")}
<body class="page-about">
<a class="skip" href="#main">跳到主要内容</a>
{header("about", "")}
<main id="main">
  <section class="wrap manifesto">
    <div class="crumb mono"><a href="index.html">首页</a><span class="sep">/</span><span>关于</span></div>
    <div class="mono mono--dim reveal" style="margin-top:26px">ABOUT SLITART — 关于我们</div>
    <h1 class="reveal">把「缝」当作方法，<br>重看<em>数字世界</em>。</h1>
  </section>

  <section class="wrap">
    <div class="about-grid">
      <div class="about-grid__label mono reveal">缘起 / ORIGIN</div>
      <div class="about-cols reveal">
        <div>
          <p class="body-copy">SlitArt 来自两个背景的叠加：一是互联网产品与开源软件——习惯把作品当作<strong>可运行、可分叉、可被检查的系统</strong>；二是数字艺术——在屏幕、像素与网络里寻找新的感官经验。</p>
          <p class="body-copy">名字取自 slit-scan 摄影：一条缝在一次曝光里扫过时间，把先后发生的事压进同一张画面。我们把它当作一种通用的观看方式——缝可以切开时间，也可以切开人群与空间。</p>
        </div>
        <div>
          <p class="body-copy">所以我们给自己立了三个命题：时间维度的超级缩放、用户数量维度的超级缩放、数字世界的归属感与空间融入。每一件作品都是这三个命题的一次实验。</p>
          <p class="body-copy">技术上我们偏好最小的依赖：纯前端、实时渲染、无需后端。作品应当像代码一样被打开——查看源码、修改参数、重新运行，这才是数字艺术原生的展陈方式。</p>
        </div>
      </div>
    </div>
  </section>

  <section class="wrap" style="padding-bottom:clamp(40px,5vw,80px)">
    <div class="about-topics">
{chr(10).join(topics)}
    </div>
  </section>

  <section class="section" id="principles">
    <div class="wrap">
      <div class="sec-head reveal">
        <div>
          <div class="sec-head__idx mono">原则 / PRINCIPLES</div>
          <h2>四条做法<span class="serif">How we work</span></h2>
        </div>
        <div class="sec-head__aside"><span class="mono mono--faint">04 RULES</span></div>
      </div>
      <div class="principles">
{pr_html}
      </div>
    </div>
  </section>

  <section class="band-invert" aria-label="合作">
    <div class="wrap band-invert__inner">
      <div class="mono reveal" style="margin-bottom:28px">合作 / COLLABORATE</div>
      <blockquote class="reveal">展览、委托、联名，<br>或者只是<em>一起写点东西</em>。</blockquote>
      <div class="band-foot reveal">
        <p>我们欢迎美术馆、画廊、品牌与独立创作者一起，把「缝」用在新的地方。所有代码都在 GitHub 上，Issue 和 Pull Request 都读。</p>
        <a class="btn btn--signal" href="https://github.com/slitart" target="_blank" rel="noopener">GITHUB / SLITART <span class="arr">↗</span></a>
      </div>
    </div>
  </section>
</main>
{footer("")}
{scripts("")}
</body>
</html>
'''
    (ROOT / "about.html").write_text(body, encoding="utf-8")


def build_404():
    body = f'''{head("404 — 这条缝里没有东西 · SlitArt", "页面不存在。", "/", "404.html")}
<body class="page-404">
{header("", "/")}
<main id="main">
  <section class="nf">
    <div class="nf__slit" aria-hidden="true"></div>
    <div>
      <div class="mono mono--dim" style="margin-bottom:22px">ERROR / LOST IN THE SLIT</div>
      <div class="nf__code">4<span>0</span>4</div>
      <p>这条缝里没有东西。也许它被拉到了另一个尺度。</p>
      <a class="btn btn--signal" href="/index.html">回到首页 <span class="arr">↗</span></a>
    </div>
  </section>
</main>
{scripts("/")}
</body>
</html>
'''
    (ROOT / "404.html").write_text(body, encoding="utf-8")



# ---------------------------------------------------------------------------
# brand.html — Visual Identity manual (from tools/brand.template.html)
# ---------------------------------------------------------------------------

def svg_word(letters_fill, cls_prefix="wl", rect_fill="#FF3B1F"):
    vb = " ".join(str(v) for v in LOGO["viewBox"])
    sx, sy, sw, sh = LOGO["slit"]
    return (
        f'<svg viewBox="{vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="SlitArt">'
        f'<path class="{cls_prefix}" fill="{letters_fill}" d="{LOGO["letters"]}"/>'
        f'<rect class="ws" x="{sx}" y="{sy}" width="{sw}" height="{sh}" fill="{rect_fill}"/></svg>'
    )


def svg_mark():
    return (
        '<svg viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
        '<rect width="96" height="96" rx="20" fill="#0B0B0D"/>'
        '<rect x="34" y="20" width="28" height="56" fill="url(#g-prism-v)" opacity=".22"/>'
        '<rect x="44.5" y="20" width="7" height="56" fill="url(#g-prism-v)"/></svg>'
    )


def svg_construct():
    vb = " ".join(str(v) for v in LOGO["viewBox"])
    sx, sy, sw, sh = LOGO["slit"]
    X0, X1 = -420, 4150            # drawing extents
    top, bottom = -940, 330
    # slit edges and centre
    cxs = sx + sw / 2
    guides = []
    # clear space box 2x
    m = 2 * sw
    guides.append(f'<rect x="{-m}" y="{sy - m}" width="{3722 + 2 * m}" height="{18 + 2 * m + (sh - 18) - (sy - m) - (sh - 18) + 0}" fill="none" stroke="#FF3B1F" stroke-opacity=".0"/>')
    # actual clear space rectangle around artwork bbox: x 0..3722, y -718..18
    guides.append(f'<rect x="{-m}" y="{-718 - m}" width="{3722 + 2 * m}" height="{736 + 2 * m}" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="3" stroke-dasharray="18 14"/>')
    guides.append(f'<text x="{-m + 16}" y="{-718 - m + 58}" fill="#FF3B1F" opacity=".95">2x CLEAR SPACE</text>')
    # cap line & baseline
    guides.append(f'<path d="M{X0} -700H{X1}" stroke="#4C7DFF" stroke-opacity=".85" stroke-width="3" stroke-dasharray="22 10"/>')
    guides.append(f'<path d="M{X0} 0H{X1}" stroke="#4C7DFF" stroke-opacity=".85" stroke-width="3"/>')
    guides.append(f'<text x="{X0}" y="-730" fill="#8ea6ff">CAP HEIGHT −700</text>')
    guides.append(f'<text x="{X0}" y="-24" fill="#8ea6ff">BASELINE 0</text>')
    # slit edges
    guides.append(f'<path d="M{sx} {top + 40}V{bottom - 80}" stroke="#FF3B1F" stroke-opacity=".55" stroke-width="3" stroke-dasharray="10 12"/>')
    guides.append(f'<path d="M{sx + sw} {top + 40}V{bottom - 80}" stroke="#FF3B1F" stroke-opacity=".55" stroke-width="3" stroke-dasharray="10 12"/>')
    guides.append(f'<path d="M{cxs} {top + 40}V{bottom - 80}" stroke="#FF3B1F" stroke-opacity=".35" stroke-width="2"/>')
    # width dimension at top
    y = -838
    guides.append(f'<path d="M{sx} {y}H{sx + sw}" stroke="#FF3B1F" stroke-width="5"/>')
    guides.append(f'<path d="M{sx} {y - 22}v44M{sx + sw} {y - 22}v44" stroke="#FF3B1F" stroke-width="4"/>')
    guides.append(f'<text x="{cxs}" y="{y - 34}" text-anchor="middle" fill="#FF3B1F" opacity=".95">x = 92</text>')
    # overshoot ticks only (labels live in the bottom caption, so the glyphs stay clean)
    y2 = -858
    guides.append(f'<path d="M{sx + sw + 26} {y2}H{sx + sw + 250}" stroke="#FF3B1F" stroke-opacity=".7" stroke-width="3"/>')
    guides.append(f'<text x="{sx + sw + 270}" y="{y2 + 16}" fill="#FF3B1F" opacity=".95">OVERSHOOT +18 (0.20x) ABOVE CAP / BELOW BASELINE</text>')
    # slit ratio label at bottom
    guides.append(f'<text x="{cxs}" y="{bottom - 24}" text-anchor="middle" fill="currentColor" opacity=".78">SLIT 92 × 736 — RATIO 1 : 8 — REPLACES THE LETTER I</text>')
    # tracking note
    guides.append(f'<text x="{X1}" y="{top + 76}" text-anchor="end" fill="currentColor" opacity=".6">SPACE GROTESK BOLD 700 · UPM 1000 · TRACKING −22</text>')
    inner = "".join(guides)
    return (
        f'<svg viewBox="{X0} {top} {X1 - X0} {bottom - top}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="SlitArt 标志构造图">'
        f'<path fill="currentColor" opacity=".94" d="{LOGO["letters"]}"/>'
        f'<rect x="{sx}" y="{sy}" width="{sw}" height="{sh}" fill="#FF3B1F"/>'
        f'<g font-family="JetBrains Mono, monospace" font-size="46" letter-spacing="1" fill="none">{inner}</g>'
        f'</svg>'
    )


def build_brand():
    tpl = (ROOT / "tools/brand.template.html").read_text(encoding="utf-8")
    out = (tpl
           .replace("{{WM_LIGHT}}", svg_word("#EFEBE2"))
           .replace("{{WM_DARK}}", svg_word("#0B0B0D"))
           .replace("{{WM_WHITE}}", svg_word("#F2EFE8"))
           .replace("{{WM_CONSTRUCT}}", svg_construct())
           .replace("{{MARK}}", svg_mark()))
    (ROOT / "brand.html").write_text(out, encoding="utf-8")


def build_seo():
    urls = [("", "1.0"), ("works.html", "0.9"), ("about.html", "0.7"), ("brand.html", "0.7")]
    urls += [(f'works/{w["slug"]}.html', "0.8") for w in WORKS]
    items = "\n".join(f"  <url><loc>{SITE}/{u}</loc><changefreq>monthly</changefreq><priority>{p}</priority></url>" for u, p in urls)
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + items + "\n</urlset>\n",
        encoding="utf-8",
    )
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8")

def main():
    (ROOT / ".nojekyll").write_text("", encoding="utf-8")
    build_index()
    build_works()
    for i, w in enumerate(WORKS):
        build_work(w, i)
    build_about()
    build_404()
    build_brand()
    build_seo()
    print("built:", ["index.html", "works.html", "about.html", "404.html"] + [f'works/{w["slug"]}.html' for w in WORKS] + ["brand.html", "sitemap.xml", "robots.txt"])


if __name__ == "__main__":
    main()
