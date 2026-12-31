# slitart.github.io

SlitArt 官方站点与作品集 —— 纯静态、零依赖、打开即是原件。
线上地址：https://slitart.github.io

在一条缝里，看见另一个尺度。 / *A slit into another scale.*

## 这个仓库里有什么

```
.
├── index.html                 首页（实时作品 + 三个命题 + 作品选）
├── works.html                 作品集索引（按命题筛选）
├── works/<slug>.html          作品详情（实时作品 + 参数控制 + 作品陈述）
├── about.html                 关于 / 方法 / 四条原则
├── brand.html                 品牌视觉识别规范 VI v1.0
├── 404.html
├── sitemap.xml / robots.txt    搜索引擎索引
├── assets/
│   ├── css/slit.css           站点设计令牌与组件（改主题色从这里开始）
│   ├── css/brand.css          VI 页面专用样式
│   ├── js/pieces.js           四件实时生成作品的引擎（Canvas 2D，无依赖）
│   ├── js/site.js             主题、导航、滚动显现、作品挂载与控件
│   ├── data/works.json        作品数据（唯一数据源）
│   ├── data/logo.json         字标路径 + 缝的位置
│   ├── fonts/*.woff2          Space Grotesk / JetBrains Mono / Instrument Serif（SIL OFL）
│   └── img/                   logo、mark、favicon、og、apple-touch-icon
├── tools/
│   ├── build.py               静态页面生成器（仅用 Python 标准库）
│   └── brand.template.html    VI 页面模板
└── .nojekyll                  告诉 GitHub Pages 不要跑 Jekyll
```

## 本地预览

```bash
python3 -m http.server 8080
# 打开 http://localhost:8080
```

## 新增一件作品

1. 在 `assets/data/works.json` 里追加一条，例如：

```json
{
  "id": "005",
  "slug": "my-new-work",
  "theme": "time",
  "themeZh": "时间",
  "themeEn": "TIME",
  "title": "标题",
  "titleEn": "English Title",
  "piece": "slitday",
  "year": "2026",
  "medium": "实时生成 · HTML Canvas 2D",
  "card": "卡片上的一句话",
  "lead": "详情页开头的一段话",
  "headline": "陈述区的小标题",
  "statement": ["第一段", "第二段"],
  "hint": "操作提示",
  "layout": "wide"
}
```

2. `piece` 决定用哪段实时画面：`slitday`（缝扫描一天）、`hundred`（十万人）、`intoslit`（入缝）、`selfscan`（自画像）。要接入新的生成作品，在 `assets/js/pieces.js` 末尾的 `SP.registry` 里注册一个同名挂载函数即可；签名参考现有四件：`mount(canvas, { card, interactive, onTick, ... }) → { destroy, setParam }`。若作品已经有现成的图/视频，也可以不用实时引擎——把卡片里的 `<canvas>` 换成 `<img>`（改 `tools/build.py` 的 `card()` 和 `stage_block()` 两处模板）。
3. 重新生成页面并提交：

```bash
python3 tools/build.py
git add -A && git commit -m "add work: 标题" && git push
```

首页作品选按 `works.json` 的顺序取全部作品；`layout`（`wide` / `narrow`）只影响首屏卡片占 7 栏还是 5 栏。

## 改品牌 / 改主题

- 颜色、字体、圆角、断点等令牌集中在 `assets/css/slit.css` 顶部 `:root` 与 `[data-theme]` 两段；品牌规范见 `brand.html`（页面自包含，样式在 `assets/css/brand.css`）。
- 改 VI 页面内容：编辑 `tools/brand.template.html`，再跑一次 `python3 tools/build.py`。
- 站点默认墨色（dark），右上角按钮可切到纸色（light），偏好存在 `localStorage`。

## 部署

GitHub Pages，来源 `main` 分支根目录（`/`）。仓库根目录的 `.nojekyll` 让 Pages 原样发布，不需要任何构建步骤；`tools/build.py` 的产物已经提交进仓库，所以 Pages 只负责托管静态文件。

## 许可

- 字体：Space Grotesk、JetBrains Mono、Instrument Serif，均为 SIL Open Font License 1.1。
- 作品、文案、标志与视觉资产：© SlitArt。
