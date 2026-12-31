/* ==========================================================================
   SLITART — site.js
   Theme, navigation, reveal, live pieces wiring. No dependencies.
   ========================================================================== */
(function () {
  "use strict";

  var doc = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* ---------- helpers ---------- */
  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function $all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function pad2(n) {
    return n < 10 ? "0" + n : "" + n;
  }
  function fmtInt(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function fmtClock(phase) {
    var p = ((phase % 1) + 1) % 1;
    var mins = Math.floor(p * 24 * 60);
    return pad2(Math.floor(mins / 60)) + ":" + pad2(mins % 60);
  }
  function fmtSpan(span) {
    if (span < 1) return (span * 24).toFixed(1) + " 小时";
    if (span < 365) return span.toFixed(span < 10 ? 2 : 0) + " 天";
    return (span / 365).toFixed(1) + " 年";
  }
  function setText(node, value) {
    if (node && node.textContent !== value) node.textContent = value;
  }

  /* ---------- theme ---------- */
  var themeBtn = $("#themeBtn");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = doc.getAttribute("data-theme") === "light" ? "dark" : "light";
      doc.setAttribute("data-theme", next);
      try {
        localStorage.setItem("slitart-theme", next);
      } catch (e) {}
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", next === "light" ? "#efebe2" : "#0b0b0d");
    });
  }

  /* ---------- header + mobile nav ---------- */
  var header = $("#siteHeader");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  var menuBtn = $("#menuBtn");
  var nav = $("#siteNav");
  if (menuBtn && nav) {
    var setMenu = function (open) {
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      nav.classList.toggle("is-open", open);
      if (header) header.classList.toggle("is-open", open);
      document.body.classList.toggle("is-locked", open);
    };
    menuBtn.addEventListener("click", function () {
      setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
    });
    $all("a", nav).forEach(function (a) {
      a.addEventListener("click", function () {
        setMenu(false);
      });
    });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = $all(".reveal");
  if (revealEls.length) {
    if (reduce || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) {
        el.classList.add("in");
      });
    } else {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              en.target.classList.add("in");
              io.unobserve(en.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
      );
      revealEls.forEach(function (el) {
        io.observe(el);
      });
    }
  }

  /* ---------- live pieces ---------- */
  var SP = window.SlitPieces;
  var instances = [];
  var heroClock = $("#hudClock");
  var heroSpan = $("#hudSpan");
  var spanRange = $("#spanRange");
  var spanOut = $("#spanOut");
  var zoomRange = $("#zoomRange");
  var zoomOut = $("#zoomOut");

  function updateHud(name, root, info) {
    if (!root) return;
    var map = {
      slitday: function () {
        setText($('[data-hud="clock"]', root), fmtClock(info.phase));
        setText($('[data-hud="span"]', root), fmtSpan(info.span));
      },
      hundred: function () {
        setText($('[data-hud="count"]', root), fmtInt(info.count));
        setText($('[data-hud="hover"]', root), info.hover >= 0 ? "NO. " + ("00000" + (info.hover + 1)).slice(-6) + " · 一个陌生人" : "NO. —");
      },
      intoslit: function () {
        setText($('[data-hud="absorbed"]', root), fmtInt(info.absorbed));
      },
      selfscan: function () {
        setText($('[data-hud="scan"]', root), info.scan.toFixed(2));
      }
    };
    if (map[name]) map[name]();
  }

  function mountCanvas(canvas) {
    var name = canvas.dataset.piece;
    var mode = canvas.dataset.mode || "stage";
    if (!SP || !SP.registry || !SP.registry[name]) return null;
    var stage = canvas.closest(".stage") || canvas.closest(".hero");
    var opts = {
      card: mode === "card",
      interactive: canvas.dataset.interactive === "1",
      onTick: function (info) {
        if (mode === "hero") {
          setText(heroClock, fmtClock(info.phase));
          setText(heroSpan, fmtSpan(info.span));
        } else if (mode === "stage") {
          updateHud(name, stage, info);
        }
      }
    };
    if (name === "hundred") {
      opts.auto = mode !== "card";
      opts.cycle = mode === "card" ? 14 : 19.4;
    }
    if (name === "slitday") {
      opts.iw = mode === "hero" ? 720 : mode === "stage" ? 760 : 600;
      opts.drift = mode === "hero" ? 0.026 : mode === "card" ? 0.05 : 0.03;
      if (mode === "hero") opts.t0 = 0.155;
      if (mode === "card") opts.span = 1;
    }
    return SP.registry[name](canvas, opts);
  }

  $all("canvas[data-piece]").forEach(function (canvas) {
    var inst = mountCanvas(canvas);
    if (inst) instances.push({ canvas: canvas, inst: inst, name: canvas.dataset.piece });
  });

  /* ---------- controls: W—001 one-day ---------- */
  if (spanRange) {
    var instSlit = instances.filter(function (o) {
      return o.canvas.dataset.piece === "slitday" && o.canvas.dataset.mode === "stage";
    })[0];
    var spanFromRange = function (v) {
      return 0.0417 * Math.pow(3650 / 0.0417, v / 1000);
    };
    var onSpan = function () {
      var span = spanFromRange(Number(spanRange.value));
      if (instSlit) instSlit.inst.setParam("span", span);
      if (spanOut) spanOut.textContent = fmtSpan(span);
    };
    spanRange.addEventListener("input", onSpan);
    onSpan();
  }

  /* ---------- controls: W—002 one-hundred-thousand ---------- */
  if (zoomRange) {
    var instHun = instances.filter(function (o) {
      return o.canvas.dataset.piece === "hundred" && o.canvas.dataset.mode === "stage";
    })[0];
    zoomRange.addEventListener("input", function () {
      var z = Number(zoomRange.value) / 1000;
      if (instHun) instHun.inst.setParam("z", z);
      if (zoomOut) zoomOut.textContent = fmtInt(Math.pow(10, 5 * z)) + " 人";
    });
  }

  /* ---------- reset buttons ---------- */
  $all("[data-reset]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var name = btn.dataset.reset;
      instances.forEach(function (o) {
        if (o.name !== name) return;
        if (name === "hundred") {
          o.inst.setParam("auto", true);
          if (zoomRange) zoomRange.value = 0;
          if (zoomOut) zoomOut.textContent = "1 人";
        } else if (name === "intoslit" && o.canvas.dataset.mode === "stage") {
          o.inst.destroy();
          var fresh = mountCanvas(o.canvas);
          if (fresh) o.inst = fresh;
        }
      });
    });
  });

  /* ---------- works filter ---------- */
  var filterBar = $("#filterBar");
  if (filterBar) {
    var cards = $all(".works-grid--page .work-card");
    var countEl = $("#workCount");
    var countTxt = $("#workCountTxt");
    $all("[data-filter]", filterBar).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = btn.dataset.filter;
        $all("[data-filter]", filterBar).forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        var shown = 0;
        cards.forEach(function (card) {
          var hide = f !== "all" && card.dataset.theme !== f;
          card.classList.toggle("is-hidden", hide);
          if (!hide) shown++;
        });
        if (countEl) countEl.textContent = String(shown);
        if (countTxt && window.SLITART_COUNTS) countTxt.textContent = String(window.SLITART_COUNTS[f] || shown);
      });
    });
  }

  /* ---------- year ---------- */
  $all("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
