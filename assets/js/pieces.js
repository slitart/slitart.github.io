/* ==========================================================================
   SLITART — pieces.js
   Four small generative works, rendered live in Canvas 2D.
   No dependencies. No network. Every piece is deterministic enough to
   redraw at any size; none of them needs a backend.
   ========================================================================== */
(function () {
  "use strict";

  var SP = (window.SlitPieces = {});

  /* ---------- tiny helpers ---------- */
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function smooth(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function fmtInt(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function pad(n, l) {
    var s = String(n);
    while (s.length < l) s = "0" + s;
    return s;
  }
  function reduced() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* ---------- runner: rAF + visibility + resize ---------- */
  function Runner(canvas, frame, opts) {
    opts = opts || {};
    this.canvas = canvas;
    this.frame = frame;
    this.onResize = opts.onResize || null;
    this.running = false;
    this.visible = false;
    this.raf = 0;
    this.last = 0;
    this.reduce = reduced();
    var self = this;
    if ("IntersectionObserver" in window) {
      this._io = new IntersectionObserver(
        function (es) {
          self.visible = es[0].isIntersecting;
          if (self.visible && !self.running) self.start();
          else if (!self.visible) self.stop();
        },
        { threshold: 0.01 }
      );
      this._io.observe(canvas);
    } else {
      this.visible = true;
    }
    this._vis = function () {
      if (document.hidden) self.stop();
      else if (self.visible) self.start();
    };
    document.addEventListener("visibilitychange", this._vis);
    if ("ResizeObserver" in window) {
      this._ro = new ResizeObserver(function () {
        if (self.onResize) self.onResize();
        if (!self.running) self.drawOnce();
      });
      this._ro.observe(canvas);
    } else {
      window.addEventListener("resize", function () {
        if (self.onResize) self.onResize();
        if (!self.running) self.drawOnce();
      });
    }
  }
  Runner.prototype.tick = function (ts) {
    if (!this.running) return;
    var dt = this.last ? Math.min(64, ts - this.last) : 16;
    this.last = ts;
    this.frame(dt, ts);
    this.raf = requestAnimationFrame(this.tick.bind(this));
  };
  Runner.prototype.start = function () {
    if (this.running || !this.visible || document.hidden) return;
    if (this.reduce) {
      this.frame(16, 0);
      return;
    }
    this.running = true;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick.bind(this));
  };
  Runner.prototype.stop = function () {
    this.running = false;
    cancelAnimationFrame(this.raf);
  };
  Runner.prototype.drawOnce = function () {
    this.frame(16, 0);
  };
  Runner.prototype.destroy = function () {
    this.stop();
    if (this._io) this._io.disconnect();
    if (this._ro) this._ro.disconnect();
    document.removeEventListener("visibilitychange", this._vis);
  };

  function bindDrag(canvas, onStart, onMove, onEnd) {
    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      onStart(e);
    });
    canvas.addEventListener("pointermove", function (e) {
      onMove(e);
    });
    function end(e) {
      onEnd && onEnd(e);
    }
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
  }

  /* ======================================================================
     PIECE 01 — ONE DAY (slit-scan of a single day)
     Every column samples the same vertical slit of a moving scene, one
     moment at a time. Horizontal axis = time. The sun draws its own arc.
     ====================================================================== */
  var DAY_LEN = 0.52; // fraction of cycle that is daytime
  var DAY_KEYS = [
    [0.0, [7, 7, 11], [24, 16, 32]],
    [0.14, [9, 8, 18], [48, 20, 38]],
    [0.22, [22, 12, 22], [128, 38, 28]],
    [0.29, [30, 15, 18], [255, 104, 40]],
    [0.38, [28, 20, 20], [255, 170, 68]],
    [0.5, [26, 24, 26], [214, 150, 96]],
    [0.6, [34, 20, 18], [255, 120, 44]],
    [0.7, [40, 15, 22], [255, 59, 31]],
    [0.79, [20, 9, 22], [120, 40, 96]],
    [0.88, [9, 8, 15], [30, 26, 54]],
    [1.0, [7, 7, 11], [24, 16, 32]]
  ];
  function dayColors(p, out) {
    var a = DAY_KEYS[0],
      b = DAY_KEYS[DAY_KEYS.length - 1];
    for (var i = 0; i < DAY_KEYS.length - 1; i++) {
      if (p >= DAY_KEYS[i][0] && p <= DAY_KEYS[i + 1][0]) {
        a = DAY_KEYS[i];
        b = DAY_KEYS[i + 1];
        break;
      }
    }
    var t = (p - a[0]) / (b[0] - a[0] || 1);
    t = clamp(t, 0, 1);
    out[0] = lerp(a[1][0], b[1][0], t);
    out[1] = lerp(a[1][1], b[1][1], t);
    out[2] = lerp(a[1][2], b[1][2], t);
    out[3] = lerp(a[2][0], b[2][0], t);
    out[4] = lerp(a[2][1], b[2][1], t);
    out[5] = lerp(a[2][2], b[2][2], t);
  }

  SP.mountSlitDay = function (canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext("2d", { alpha: false });
    var off = document.createElement("canvas");
    var octx = off.getContext("2d");
    var GY = 0.7;
    var st = {
      span: opts.span != null ? opts.span : 1,
      t0: opts.t0 != null ? opts.t0 : 0.17,
      drift: opts.drift != null ? opts.drift : 0.03,
      iw: opts.iw || (opts.card ? 300 : 600),
      dragging: false,
      cw: 1,
      ch: 1,
      aspect: 1.6,
      ih: 1
    };
    var img = null;
    var col = new Float32Array(st.iw * 8); // tr tg tb hr hg hb sunU sunI per column
    var tmp = [0, 0, 0, 0, 0, 0];
    var tickN = 0;
    var lastPhase = 0;

    function resize() {
      var r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      st.cw = r.width;
      st.ch = r.height;
      st.aspect = st.cw / st.ch;
      var dpr = opts.card ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(st.cw * dpr);
      canvas.height = Math.round(st.ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      st.ih = Math.max(40, Math.round(st.iw / st.aspect));
      off.width = st.iw;
      off.height = st.ih;
      img = octx.createImageData(st.iw, st.ih);
    }

    function draw(dt) {
      if (!img) return;
      if (!st.dragging) st.t0 += (dt / 1000) * st.drift;
      var W = st.iw,
        H = st.ih,
        data = img.data,
        span = st.span,
        aspect = st.aspect;
      var x, y, i, o;

      /* pass 1 — per column scene state */
      for (x = 0; x < W; x++) {
        var tau = st.t0 + ((x + 0.5) / W) * span;
        var p = tau - Math.floor(tau);
        dayColors(p, tmp);
        var c = x * 8;
        col[c] = tmp[0];
        col[c + 1] = tmp[1];
        col[c + 2] = tmp[2];
        col[c + 3] = tmp[3];
        col[c + 4] = tmp[4];
        col[c + 5] = tmp[5];
        var su = 0,
          sunI = 0;
        if (p < DAY_LEN) {
          var dp = p / DAY_LEN;
          // the sun rides the slit: it rises from the horizon, peaks at noon, sets
          su = GY - 0.44 * Math.sin(Math.PI * dp);
          sunI = Math.pow(Math.sin(Math.PI * dp), 0.55);
        }
        col[c + 6] = su;
        col[c + 7] = sunI;
      }

      /* pass 2 — pixels */
      o = 0;
      for (y = 0; y < H; y++) {
        var v = (y + 0.5) / H;
        var sky = v < GY;
        var tt = sky ? Math.pow(v / GY, 1.55) : 0;
        var gd = v - GY;
        for (x = 0; x < W; x++) {
          c = x * 8;
          var r, g, b;
          if (sky) {
            r = col[c] + (col[c + 3] - col[c]) * tt;
            g = col[c + 1] + (col[c + 4] - col[c + 1]) * tt;
            b = col[c + 2] + (col[c + 5] - col[c + 2]) * tt;
            // thin high haze bands: subtle stratification
            var haze = 0.5 + 0.5 * Math.sin(v * 34 + x * 0.05);
            r += col[c + 3] * 0.035 * haze * tt;
            g += col[c + 4] * 0.03 * haze * tt;
            b += col[c + 5] * 0.03 * haze * tt;
          } else {
            // ground: dark matter with strata lines that catch horizon light
            r = 8;
            g = 8;
            b = 11;
            var near = Math.exp(-gd * 13);
            r += col[c + 3] * 0.24 * near;
            g += col[c + 4] * 0.2 * near;
            b += col[c + 5] * 0.2 * near;
            var l1 = Math.exp(-Math.pow((v - 0.722) * 190, 2));
            var l2 = Math.exp(-Math.pow((v - 0.775) * 150, 2));
            var l3 = Math.exp(-Math.pow((v - 0.848) * 120, 2));
            var l4 = Math.exp(-Math.pow((v - 0.945) * 100, 2));
            var ll = l1 * 0.42 + l2 * 0.3 + l3 * 0.2 + l4 * 0.12;
            r += col[c + 3] * ll;
            g += col[c + 4] * ll;
            b += col[c + 5] * ll;
          }
          var si = col[c + 7];
          if (si > 0.001) {
            var sv = col[c + 6];
            var dv = v - sv;
            var ad = dv < 0 ? -dv : dv;
            var core = smooth(0.05, 0.026, ad) * si;
            var glow = Math.exp(-ad * 12) * 0.42 * si;
            r += 255 * core + 255 * glow * 0.5;
            g += 244 * core + 152 * glow * 0.46;
            b += 222 * core + 86 * glow * 0.4;
            if (!sky) {
              var rf = Math.exp(-gd * 11) * si * 0.34;
              r += 255 * rf;
              g += 118 * rf;
              b += 50 * rf;
            }
          }
          data[o++] = r > 255 ? 255 : r;
          data[o++] = g > 255 ? 255 : g;
          data[o++] = b > 255 ? 255 : b;
          data[o++] = 255;
        }
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(off, 0, 0, st.cw, st.ch);
      // faint spectral bleed (offset chroma copies)
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.1;
      ctx.drawImage(off, -2, 0, st.cw + 4, st.ch);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      tickN++;
      if (opts.onTick && (tickN % 3 === 0 || st.dragging)) {
        lastPhase = ((st.t0 % 1) + 1) % 1;
        opts.onTick({ phase: lastPhase, span: st.span, t0: st.t0 });
      }
    }

    resize();
    draw(0);

    var runner = new Runner(canvas, draw, { onResize: resize });

    if (opts.interactive) {
      var lastX = 0;
      bindDrag(
        canvas,
        function (e) {
          st.dragging = true;
          lastX = e.clientX;
          canvas.style.cursor = "ew-resize";
        },
        function (e) {
          if (!st.dragging) return;
          var dx = e.clientX - lastX;
          lastX = e.clientX;
          st.t0 -= (dx / st.cw) * st.span * 1.15;
          if (!runner.running) draw(16);
        },
        function () {
          st.dragging = false;
        }
      );
    }

    return {
      destroy: function () {
        runner.destroy();
      },
      setParam: function (k, v) {
        if (k === "span") st.span = v;
        if (k === "drift") st.drift = v;
        if (!runner.running) draw(16);
      }
    };
  };

  /* ======================================================================
     PIECE 02 — ONE HUNDRED THOUSAND
     Pull the camera back from a single dot to 100,000 people.
     Every dot is one person. Only the scale changes.
     ====================================================================== */
  var H_COLS = 400,
    H_ROWS = 250,
    H_N = H_COLS * H_ROWS;
  var H_CENTER = 125 * H_COLS + 200;
  var H_BASE = (function () {
    var bucket = new Uint8Array(H_N);
    for (var r = 0; r < H_ROWS; r++) {
      for (var c = 0; c < H_COLS; c++) {
        var i = r * H_COLS + c;
        var h = hash(i * 0.731 + 1.37);
        var h2 = hash(i * 1.913 + 7.1);
        // slow density field so crowds gather in neighbourhoods
        var n = 0.5 + 0.28 * Math.sin(c * 0.031 + r * 0.017 + 0.6) + 0.22 * Math.sin(c * 0.011 - r * 0.043 + 2.1);
        var b = clamp(n, 0.12, 1) * (0.55 + 0.45 * h);
        var bk;
        if (h2 > 0.992) bk = 5; // signal red
        else if (h2 > 0.985) bk = 6; // cyan
        else if (b > 0.62) bk = 4;
        else if (b > 0.47) bk = 3;
        else if (b > 0.35) bk = 2;
        else if (b > 0.24) bk = 1;
        else bk = 0;
        bucket[i] = bk;
      }
    }
    return bucket;
  })();
  var H_STYLE = [
    "rgba(242,239,232,0.24)",
    "rgba(242,239,232,0.4)",
    "rgba(242,239,232,0.6)",
    "rgba(242,239,232,0.82)",
    "rgba(252,248,238,1)",
    "rgba(255,82,54,0.96)",
    "rgba(51,230,200,0.82)"
  ];

  SP.mountHundred = function (canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext("2d", { alpha: false });
    var st = {
      z: opts.z != null ? opts.z : 0,
      auto: opts.auto !== false,
      t: 0,
      hover: -1,
      cw: 1,
      ch: 1,
      ptr: { x: -1, y: -1 },
      cycle: opts.card ? 13 : 19.4
    };
    var cw = 1,
      ch = 1;

    function resize() {
      var r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      cw = r.width;
      ch = r.height;
      st.cw = cw;
      st.ch = ch;
      // dots look crisper at 1x; cap for perf
      canvas.width = Math.round(cw);
      canvas.height = Math.round(ch);
    }
    function easeInOut(u) {
      return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    }
    // camera: centred on person No. 050,201 at every scale, edges aligned at 1x
    function view(zin) {
      var z = clamp(zin, 0, 1);
      var vis = Math.pow(10, 5 * z);
      var scale = Math.sqrt(vis / H_N);
      var cols = H_COLS * scale;
      var rows = H_ROWS * scale;
      var off = 0.5 * (1 - scale);
      return {
        z: z,
        vis: vis,
        scale: scale,
        cols: cols,
        rows: rows,
        x0: (H_COLS - cols) / 2 + off,
        y0: (H_ROWS - rows) / 2 + off,
        cell: cw / cols
      };
    }
    function draw(dt) {
      var T1 = st.cycle * 0.82,
        T3 = 1.3,
        T2 = st.cycle - T1 - T3;
      if (st.auto) {
        st.t = (st.t + dt / 1000) % st.cycle;
        if (st.t < T3) st.z = 0;
        else if (st.t < T3 + T1) st.z = easeInOut((st.t - T3) / T1);
        else st.z = 1;
      }
      var vw = view(st.z);
      var z = vw.z, vis = vw.vis, scale = vw.scale, cols = vw.cols, rows = vw.rows, x0 = vw.x0, y0 = vw.y0, cell = vw.cell;

      ctx.fillStyle = "#07070a";
      ctx.fillRect(0, 0, cw, ch);

      var cMin = Math.max(0, Math.floor(x0)),
        cMax = Math.min(H_COLS - 1, Math.ceil(x0 + cols));
      var rMin = Math.max(0, Math.floor(y0)),
        rMax = Math.min(H_ROWS - 1, Math.ceil(y0 + rows));

      var c, r, i, px, py, bk;
      var rad = cell >= 3.4 ? Math.min(cell * 0.2, Math.min(cw, ch) * 0.115) : 0;
      if (cell < 3.4) {
        // tiny dots → batch rects per bucket
        var size = Math.max(1, cell * 0.42);
        var paths = [];
        for (bk = 0; bk < 7; bk++) paths.push([]);
        for (r = rMin; r <= rMax; r++) {
          py = (r + 0.5 - y0) * cell;
          for (c = cMin; c <= cMax; c++) {
            i = r * H_COLS + c;
            px = (c + 0.5 - x0) * cell;
            paths[H_BASE[i]].push(px - size / 2, py - size / 2);
          }
        }
        for (bk = 0; bk < 7; bk++) {
          var arr = paths[bk];
          if (!arr.length) continue;
          ctx.fillStyle = H_STYLE[bk];
          ctx.beginPath();
          for (i = 0; i < arr.length; i += 2) ctx.rect(arr[i], arr[i + 1], size, size);
          ctx.fill();
        }
      } else {
        // close-up: every dot is a soft point of light
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        var glowOn = cell > 7;
        for (r = rMin; r <= rMax; r++) {
          py = (r + 0.5 - y0) * cell;
          for (c = cMin; c <= cMax; c++) {
            i = r * H_COLS + c;
            px = (c + 0.5 - x0) * cell;
            bk = H_BASE[i];
            var col = bk === 5 ? "255,86,58" : bk === 6 ? "51,230,200" : "242,239,232";
            var al = bk === 5 ? 0.95 : bk === 6 ? 0.8 : 0.5 + 0.5 * hash(i * 3.17 + 0.71);
            if (glowOn) {
              var gr = ctx.createRadialGradient(px, py, rad * 0.5, px, py, rad * 2.6);
              gr.addColorStop(0, "rgba(" + col + "," + 0.2 * al + ")");
              gr.addColorStop(1, "rgba(" + col + ",0)");
              ctx.fillStyle = gr;
              ctx.beginPath();
              ctx.arc(px, py, rad * 2.6, 0, 6.2832);
              ctx.fill();
            }
            ctx.fillStyle = "rgba(" + col + "," + 0.3 * al + ")";
            ctx.beginPath();
            ctx.arc(px, py, rad * 1.18, 0, 6.2832);
            ctx.fill();
            ctx.fillStyle = "rgba(" + col + "," + al + ")";
            ctx.beginPath();
            ctx.arc(px, py, rad * 0.78, 0, 6.2832);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // halo on the single-dot scale
      if (cols < 5) {
        var k = 1 - smooth(1.2, 5, cols);
        var cx0 = (H_CENTER % H_COLS + 0.5 - x0) * cell;
        var cy0 = (Math.floor(H_CENTER / H_COLS) + 0.5 - y0) * cell;
        var rr = rad * 2.2 + 14 * k;
        var g = ctx.createRadialGradient(cx0, cy0, rad * 0.4, cx0, cy0, rr * 1.9);
        g.addColorStop(0, "rgba(255,59,31," + 0.26 * k + ")");
        g.addColorStop(1, "rgba(255,59,31,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx0, cy0, rr * 1.9, 0, 6.2832);
        ctx.fill();
      }

      // "you" marker = centre dot
      var youC = H_CENTER % H_COLS + 0.5 - x0,
        youR = Math.floor(H_CENTER / H_COLS) + 0.5 - y0;
      if (youC > -1 && youC < cols + 1 && youR > -1 && youR < rows + 1) {
        var ux = youC * cell,
          uy = youR * cell;
        var ringR = clamp(cell * 0.72, 13, Math.min(cw, ch) * 0.26);
        ctx.strokeStyle = "rgba(255,90,61,0.95)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(ux, uy, ringR, 0, 6.2832);
        ctx.stroke();
        if (cell > 5.2) {
          ctx.fillStyle = "rgba(242,239,232,0.88)";
          ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText("你 · No. " + pad(H_CENTER + 1, 6), ux + ringR + 10, uy + 1);
        }
      }

      // hovered stranger
      if (st.hover >= 0) {
        var hc = (st.hover % H_COLS) + 0.5 - x0,
          hr = Math.floor(st.hover / H_COLS) + 0.5 - y0;
        if (hc > -1 && hc < cols + 1 && hr > -1 && hr < rows + 1) {
          var hx = hc * cell,
            hy = hr * cell;
          var hr2 = Math.max(rad * 1.9, cell * 0.6, 9);
          ctx.strokeStyle = "rgba(51,230,200,0.95)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(hx, hy, hr2, 0, 6.2832);
          ctx.stroke();
          if (cell > 5.2) {
            ctx.fillStyle = "rgba(51,230,200,0.9)";
            ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillText("No. " + pad(st.hover + 1, 6), hx + hr2 + 10, hy + 1);
          }
        }
      }

      if (opts.onTick) opts.onTick({ count: Math.round(vis), z: z, hover: st.hover });
    }

    function toGrid(e) {
      var r = canvas.getBoundingClientRect();
      var mx = (e.clientX - r.left) / r.width,
        my = (e.clientY - r.top) / r.height;
      var vw = view(st.z);
      var c = Math.floor(vw.x0 + mx * vw.cols),
        rr = Math.floor(vw.y0 + my * vw.rows);
      if (c < 0 || c >= H_COLS || rr < 0 || rr >= H_ROWS) return -1;
      return rr * H_COLS + c;
    }

    if (opts.interactive) {
      canvas.addEventListener("pointermove", function (e) {
        st.hover = toGrid(e);
      });
      canvas.addEventListener("pointerleave", function () {
        st.hover = -1;
      });
    }

    resize();
    draw(0);
    var runner = new Runner(canvas, draw, { onResize: resize });

    return {
      destroy: function () {
        runner.destroy();
      },
      setParam: function (k, v) {
        if (k === "z") {
          st.z = v;
          st.auto = false;
        }
        if (k === "auto") {
          st.auto = !!v;
          if (v) st.t = 0;
        }
        if (!runner.running) draw(16);
      }
    };
  };

  /* ======================================================================
     PIECE 03 — INTO THE SLIT
     Visitors wander a dark room as points of light. The slit calls them;
     those who arrive dissolve into it and the slit grows brighter.
     ====================================================================== */
  SP.mountIntoSlit = function (canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext("2d", { alpha: false });
    var cw = 1,
      ch = 1,
      cx = 0.5,
      top = 0,
      bot = 0;
    var spr = null;
    var parts = [];
    var absorbed = 0;
    var t = 0;
    var ptr = { x: -1, y: -1, on: false };
    var COUNT = opts.card ? 110 : 260;
    var tickN = 0;
    var reduce = reduced();

    function rnd(i) {
      return hash(i * 1.618 + 0.5);
    }
    function seedParticles() {
      parts = [];
      for (var i = 0; i < COUNT; i++) {
        var h1 = rnd(i * 3 + 1),
          h2 = rnd(i * 3 + 2),
          h3 = rnd(i * 3 + 3);
        parts.push({
          x: h1 * cw,
          y: h2 * ch,
          vx: (h3 - 0.5) * 0.5,
          vy: (rnd(i * 7 + 9) - 0.5) * 0.5,
          state: 0,
          at: 0.6 + h3 * 7 + (i / COUNT) * 16,
          seed: h1 * 6.283,
          sz: 0.8 + h2 * 1.5,
          warm: h1 > 0.72
        });
      }
      if (reduce) {
        // static, fully-composed frame: some already merged
        for (var k = 0; k < parts.length; k++) {
          var p = parts[k];
          if (k % 5 === 0) {
            p.state = 1;
            p.x = cx + (rnd(k + 40) - 0.5) * 26;
            p.y = lerp(top, bot, rnd(k + 60));
          } else if (k % 5 === 1) {
            p.state = 1;
            p.x = cx + (rnd(k + 80) - 0.5) * 120;
            p.y = lerp(top, bot, rnd(k + 100));
          }
        }
        absorbed = 37;
      } else {
        absorbed = 0;
      }
      t = 0;
    }

    function prism(u) {
      // amber → signal red → violet along the slit
      var a = [255, 194, 77],
        b = [255, 59, 31],
        c = [139, 92, 255];
      if (u < 0.45) {
        var k = u / 0.45;
        return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
      }
      var k2 = (u - 0.45) / 0.55;
      return [lerp(b[0], c[0], k2), lerp(b[1], c[1], k2), lerp(b[2], c[2], k2)];
    }

    function buildSlit() {
      var sw = 200;
      var h = Math.max(1, Math.round(ch));
      spr = document.createElement("canvas");
      spr.width = sw;
      spr.height = h;
      var s = spr.getContext("2d");
      var im = s.createImageData(sw, h);
      var d = im.data;
      var y0 = top - 30,
        y1 = bot + 30;
      var o = 0;
      for (var y = 0; y < h; y++) {
        var u = (y - y0) / (y1 - y0);
        var edge = u <= 0 || u >= 1 ? 0 : smooth(0, 0.16, u) * smooth(1, 0.84, u);
        var pc = prism(clamp(u, 0, 1));
        for (var x = 0; x < sw; x++) {
          var dx = x - sw / 2;
          if (edge <= 0.001) {
            d[o++] = 0;
            d[o++] = 0;
            d[o++] = 0;
            d[o++] = 0;
            continue;
          }
          var core = Math.exp(-(dx * dx) / (2 * 1.5 * 1.5));
          var glow = Math.exp(-Math.abs(dx) / 15);
          var glow2 = Math.exp(-Math.abs(dx) / 52) * 0.32;
          var gsum = (glow * 0.62 + glow2) * edge;
          var r = pc[0] * gsum + 255 * core * 0.95 * edge;
          var g = pc[1] * gsum + 246 * core * 0.95 * edge;
          var b = pc[2] * gsum + 232 * core * 0.95 * edge;
          var a = clamp(gsum * 0.95 + core * edge, 0, 1);
          d[o++] = r > 255 ? 255 : r;
          d[o++] = g > 255 ? 255 : g;
          d[o++] = b > 255 ? 255 : b;
          d[o++] = a * 255;
        }
      }
      s.putImageData(im, 0, 0);
    }

    function resize() {
      var r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      cw = r.width;
      ch = r.height;
      canvas.width = Math.round(cw * Math.min(window.devicePixelRatio || 1, 1.5));
      canvas.height = Math.round(ch * Math.min(window.devicePixelRatio || 1, 1.5));
      ctx.setTransform(canvas.width / cw, 0, 0, canvas.height / ch, 0, 0);
      cx = Math.round(cw * 0.5) + 0.5;
      top = ch * 0.13;
      bot = ch * 0.87;
      buildSlit();
      if (!parts.length) seedParticles();
      else {
        // keep particles inside new bounds
        for (var i = 0; i < parts.length; i++) {
          parts[i].x = clamp(parts[i].x, 0, cw);
          parts[i].y = clamp(parts[i].y, 0, ch);
        }
      }
    }

    function update(dt) {
      var k = clamp(dt / 16.67, 0.2, 3);
      t += dt / 1000;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        if (p.state === 0) {
          p.vx += Math.sin(t * 0.55 + p.seed * 5.1) * 0.007 * k;
          p.vy += Math.cos(t * 0.47 + p.seed * 3.7) * 0.007 * k;
          if (ptr.on) {
            var ddx = ptr.x - p.x,
              ddy = ptr.y - p.y;
            var dd = Math.sqrt(ddx * ddx + ddy * ddy) + 0.001;
            if (dd < 190) {
              var f = (1 - dd / 190) * 0.05 * k;
              p.vx += (ddx / dd) * f;
              p.vy += (ddy / dd) * f;
            }
          }
          p.vx *= 0.994;
          p.vy *= 0.994;
          p.x += p.vx * k;
          p.y += p.vy * k;
          if (p.x < 4) {
            p.x = 4;
            p.vx = Math.abs(p.vx);
          }
          if (p.x > cw - 4) {
            p.x = cw - 4;
            p.vx = -Math.abs(p.vx);
          }
          if (p.y < 4) {
            p.y = 4;
            p.vy = Math.abs(p.vy);
          }
          if (p.y > ch - 4) {
            p.y = ch - 4;
            p.vy = -Math.abs(p.vy);
          }
          if (t > p.at) p.state = 1;
        } else {
          var ty = clamp(p.y, top + 10, bot - 10);
          var dx = cx - p.x,
            dy = ty - p.y;
          var d = Math.sqrt(dx * dx + dy * dy) + 0.001;
          var pull = (d > 240 ? 0.016 : 0.075) * k;
          p.vx += (dx / d) * pull + (dy / d) * pull * 0.18 * Math.sin(t * 1.3 + p.seed);
          p.vy += (dy / d) * pull - (dx / d) * pull * 0.18 * Math.sin(t * 1.3 + p.seed);
          p.vx *= 0.965;
          p.vy *= 0.965;
          p.x += p.vx * k;
          p.y += p.vy * k;
          if (d < 3.2) {
            absorbed++;
            var h1 = hash(absorbed * 0.37 + p.seed * 13.1),
              h2 = hash(absorbed * 1.71 + p.seed * 7.7);
            p.x = h1 * cw;
            p.y = h2 * ch;
            p.vx = (hash(absorbed + 0.3) - 0.5) * 0.6;
            p.vy = (hash(absorbed + 0.9) - 0.5) * 0.6;
            p.state = 0;
            p.at = t + 2.2 + hash(absorbed * 2.1) * 13;
            p.seed = h1 * 6.283;
          }
        }
      }
    }

    function render() {
      // fade previous frame → trails
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgba(7,7,10,0.24)";
      ctx.fillRect(0, 0, cw, ch);

      var i, p;
      ctx.globalCompositeOperation = "lighter";
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        var col, al, rad;
        if (p.state === 0) {
          if (p.warm) {
            col = "255,150,96";
            al = 0.78;
          } else {
            col = "236,232,222";
            al = 0.62;
          }
          rad = p.sz;
        } else {
          var d = Math.abs(p.x - cx);
          var near = 1 - smooth(0, 110, d);
          // cool paper → warm → white near the slit
          var r0 = 242 + (255 - 242) * near,
            g0 = 239 + (190 - 239) * near,
            b0 = 232 + (140 - 232) * near;
          col = (r0 | 0) + "," + (g0 | 0) + "," + (b0 | 0);
          al = 0.72 + 0.28 * near;
          rad = p.sz * (1 + near * 0.5);
        }
        ctx.fillStyle = "rgba(" + col + "," + al + ")";
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, 6.2832);
        ctx.fill();
      }

      // soft pointer light
      if (ptr.on) {
        var g = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, 150);
        g.addColorStop(0, "rgba(255,170,110,0.10)");
        g.addColorStop(1, "rgba(255,170,110,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ptr.x, ptr.y, 150, 0, 6.2832);
        ctx.fill();
      }

      // the slit
      if (spr) {
        var pulse = reduce ? 1 : 0.86 + 0.14 * Math.sin(t * 1.7);
        ctx.globalAlpha = clamp(pulse, 0, 1);
        ctx.drawImage(spr, cx - spr.width / 2, 0, spr.width, spr.height);
        ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = "source-over";
    }

    function frame(dt) {
      if (!reduce) update(dt);
      render();
      tickN++;
      if (opts.onTick && tickN % 6 === 0) opts.onTick({ absorbed: absorbed, total: 100000 });
    }

    resize();
    render();
    var runner = new Runner(canvas, frame, { onResize: resize });

    if (opts.interactive) {
      canvas.addEventListener("pointermove", function (e) {
        var r = canvas.getBoundingClientRect();
        ptr.x = e.clientX - r.left;
        ptr.y = e.clientY - r.top;
        ptr.on = true;
      });
      canvas.addEventListener("pointerleave", function () {
        ptr.on = false;
      });
    }

    return {
      destroy: function () {
        runner.destroy();
      },
      setParam: function () {}
    };
  };

  /* ======================================================================
     PIECE 04 — SELF-SCAN
     The logotype scanned by its own method: each column samples the word
     at a different horizontal position, with RGB split into a prism.
     ====================================================================== */
  SP.mountSelfScan = function (canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext("2d", { alpha: false });
    var off = document.createElement("canvas");
    var octx = off.getContext("2d");
    var iw = opts.iw || (opts.card ? 300 : 560);
    var ih = 350;
    var SW = 1400,
      SH = 875;
    var src = document.createElement("canvas");
    var sctx = src.getContext("2d");
    var sdata = null;
    var img = null;
    var t = opts.t != null ? opts.t : 0.8;
    var cw = 1,
      ch = 1,
      built = false;
    var tickN = 0;

    function buildSource() {
      src.width = SW;
      src.height = SH;
      sctx.fillStyle = "#07070a";
      sctx.fillRect(0, 0, SW, SH);
      var fs = SW * 0.152;
      sctx.font = '700 ' + fs + 'px "Space Grotesk", "Helvetica Neue", Arial, sans-serif';
      sctx.textBaseline = "alphabetic";
      var text = "SLITART",
        track = -0.022 * fs;
      var widths = [],
        xs = [],
        x = 0,
        i;
      for (i = 0; i < text.length; i++) {
        var w = sctx.measureText(text[i]).width;
        widths.push(w);
        xs.push(x);
        x += w + track;
      }
      var total = x - track;
      var startX = (SW - total) / 2;
      var cap = fs * 0.7;
      var baseY = SH / 2 + cap / 2;
      sctx.fillStyle = "#F2EFE8";
      for (i = 0; i < text.length; i++) {
        if (text[i] === "I") continue;
        sctx.fillText(text[i], startX + xs[i], baseY);
      }
      // the slit replaces the I
      var ix = startX + xs[2] + widths[2] / 2;
      var sw2 = fs * 0.092,
        sh2 = sw2 * 8;
      sctx.fillStyle = "#FF3B1F";
      sctx.fillRect(Math.round(ix - sw2 / 2), Math.round(baseY - cap - (sh2 - cap) / 2), Math.round(sw2), Math.round(sh2));
      sdata = sctx.getImageData(0, 0, SW, SH).data;
      built = true;
    }

    function resize() {
      var r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      cw = r.width;
      ch = r.height;
      var dpr = opts.card ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ih = Math.max(40, Math.round(iw / (cw / ch)));
      off.width = iw;
      off.height = ih;
      img = octx.createImageData(iw, ih);
    }

    function draw(dt) {
      if (!sdata) {
        // font not ready yet: paint ink only
        ctx.fillStyle = "#07070a";
        ctx.fillRect(0, 0, cw, ch);
        return;
      }
      t += (dt / 1000) * (opts.card ? 0.5 : 0.34);
      var W = iw,
        H = ih,
        d = img.data,
        o = 0;
      for (var x = 0; x < W; x++) {
        var nx = x / W;
        var u = SW * 0.5 + SW * 0.235 * Math.sin(nx * 6.2832 + t);
        var dy = Math.sin(nx * 6.2832 * 2 + t * 1.9) * (SH * 0.02);
        var dxs = 4 + 1.8 * Math.sin(t * 0.7);
        var uR = clamp(u + dxs, 0, SW - 1),
          uG = clamp(u, 0, SW - 1),
          uB = clamp(u - dxs, 0, SW - 1);
        for (var y = 0; y < H; y++) {
          var v = ((y + 0.5) / H) * SH + dy;
          if (v < 0) v = 0;
          else if (v > SH - 1) v = SH - 1;
          var row = ((v | 0) * SW) | 0;
          var iR = (row + (uR | 0)) * 4,
            iG = (row + (uG | 0)) * 4,
            iB = (row + (uB | 0)) * 4;
          d[o++] = sdata[iR];
          d[o++] = sdata[iG + 1];
          d[o++] = sdata[iB + 2];
          d[o++] = 255;
        }
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(off, 0, 0, cw, ch);
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.16;
      ctx.drawImage(off, -4, 0, cw + 8, ch);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      tickN++;
      if (opts.onTick && tickN % 4 === 0) {
        opts.onTick({ scan: ((u % SW) / SW) });
      }
    }

    resize();
    draw(0);

    // build once the display font is available (fallback to system if it never loads)
    var done = false;
    function go() {
      if (done) return;
      done = true;
      buildSource();
      if (!runner.running) draw(16);
    }
    if (document.fonts && document.fonts.load) {
      document.fonts.load('700 120px "Space Grotesk"').then(go, go);
      setTimeout(go, 1800);
    } else {
      go();
    }

    var runner = new Runner(canvas, draw, { onResize: resize });
    return {
      destroy: function () {
        runner.destroy();
      },
      setParam: function () {}
    };
  };

  SP.registry = {
    slitday: SP.mountSlitDay,
    hundred: SP.mountHundred,
    intoslit: SP.mountIntoSlit,
    selfscan: SP.mountSelfScan
  };
})();
