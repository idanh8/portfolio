/* Interactive forest plot of the seeded rerun (rerun/results.csv in the code repository).
   Data is embedded in the page as JSON, so the chart works from file:// and needs no requests.
   Without JavaScript the page shows the static figure instead. */
(function () {
  "use strict";
  var root = document.querySelector("[data-forest]");
  var dataEl = document.getElementById("forest-data");
  if (!root || !dataEl) return;

  var ROWS = JSON.parse(dataEl.textContent);
  var SVGNS = "http://www.w3.org/2000/svg";
  var ORDER = ["did", "ipw_did", "matching", "prop_matching", "ipw", "s_learner_linear", "t_learner_linear", "ancova"];
  var LABEL = {
    did: "Difference-in-differences",
    ipw_did: "IPW + difference-in-differences",
    matching: "Matching on expectation",
    prop_matching: "Propensity-score matching",
    ipw: "Inverse-probability weighting",
    s_learner_linear: "S-learner (linear)",
    t_learner_linear: "T-learner (linear)",
    ancova: "Regression on starting form"
  };
  var CHANGE = { did: true, ipw_did: true };
  var GROUP_NAME = { change: "Compares the change (before to after)", level: "Compares the level afterwards" };
  var UNITS = {
    "points only": { unit: "points", axis: "Effect of replacing the manager, league points over the next nine matches" },
    "consistent composite (opp. rating /5 both windows)": { unit: "score", axis: "Effect on the composite score (consistent scaling), next nine matches" },
    "stored composite (as published)": { unit: "score", axis: "Effect on the composite score (as in the course report), next nine matches" }
  };

  var chartEl = root.querySelector(".viz-chart");
  var tooltip = root.querySelector(".viz-tooltip");
  var tbody = root.querySelector(".viz-table tbody");
  var unitCell = root.querySelector("[data-unit-head]");
  var state = { spec: "points only", boot: "cluster" };
  var prev = null; // previous pixel positions, for animation
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(name, attrs, parent) {
    var n = document.createElementNS(SVGNS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function fmt(v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2); }
  function fmtPlain(v) { return (v < 0 ? "−" : "") + Math.abs(v).toFixed(2); }

  function niceStep(span, target) {
    var raw = span / target, mag = Math.pow(10, Math.floor(Math.log10(raw))), r = raw / mag;
    return (r >= 5 ? 5 : r >= 2 ? 2 : 1) * mag;
  }

  function selection() {
    return ORDER.map(function (m) {
      for (var i = 0; i < ROWS.length; i++) {
        var r = ROWS[i];
        if (r.spec === state.spec && r.bootstrap === state.boot && r.method === m) return r;
      }
      return null;
    }).filter(Boolean);
  }

  function render(animate) {
    var rows = selection();
    var W = Math.max(280, chartEl.clientWidth);
    var narrow = W < 560;
    var mL = narrow ? 6 : 214, mR = 18, mT = 26, mB = 48;
    var rowH = narrow ? 50 : 36;
    var H = mT + rows.length * rowH + mB;
    var plotW = W - mL - mR;

    var lo = Math.min(0, Math.min.apply(null, rows.map(function (r) { return r.lo; })));
    var hi = Math.max(0, Math.max.apply(null, rows.map(function (r) { return r.hi; })));
    var step = niceStep(hi - lo, narrow ? 4 : 6);
    lo = Math.floor(lo / step) * step;
    hi = Math.ceil(hi / step) * step;
    function x(v) { return mL + (v - lo) / (hi - lo) * plotW; }

    chartEl.textContent = "";
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "group",
      "aria-label": "Forest plot: estimated effect of replacing the manager by estimator, with 95% intervals" }, chartEl);

    // gridlines + ticks
    var grid = el("g", { "class": "grid" }, svg);
    for (var t = lo; t <= hi + 1e-9; t += step) {
      var tx = x(t);
      el("line", { x1: tx, x2: tx, y1: mT - 6, y2: H - mB + 4 }, grid);
      var g = el("g", { "class": "tick" }, svg);
      var txt = el("text", { x: tx, y: H - mB + 20, "text-anchor": "middle" }, g);
      txt.textContent = (Math.abs(t) < 1e-9 ? "0" : fmtPlain(Number(t.toFixed(6))).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1"));
    }
    var axisLabel = el("text", { "class": "axis-label", x: mL + plotW / 2, y: H - 8, "text-anchor": "middle" }, svg);
    axisLabel.textContent = UNITS[state.spec].axis;
    if (narrow) { axisLabel.setAttribute("x", mL); axisLabel.setAttribute("text-anchor", "start"); axisLabel.textContent = UNITS[state.spec].unit === "points" ? "League points, next nine matches" : "Composite score, next nine matches"; }

    // zero reference
    el("line", { "class": "zero", x1: x(0), x2: x(0), y1: mT - 6, y2: H - mB + 4 }, svg);
    var zl = el("text", { "class": "zero-label", x: x(0) + 5, y: mT - 10 }, svg);
    zl.textContent = "No effect";

    var next = [];
    rows.forEach(function (r, i) {
      var grp = CHANGE[r.method] ? "change" : "level";
      var top = mT + i * rowH;
      var cy = narrow ? top + 34 : top + rowH / 2;
      var g = el("g", { "class": "row " + grp }, svg);
      el("rect", { "class": "hitbg", x: 0, y: top, width: W, height: rowH, rx: 6 }, g);
      var lab = el("text", { "class": "row-label", x: narrow ? mL : mL - 14, y: narrow ? top + 15 : cy + 4.5, "text-anchor": narrow ? "start" : "end" }, g);
      lab.textContent = LABEL[r.method];
      var p = { lo: x(r.lo), hi: x(r.hi), pt: x(r.point) };
      var from = (animate && prev && prev[r.method]) ? prev[r.method] : p;
      var line = el("line", { "class": "ci", x1: from.lo, x2: from.hi, y1: cy, y2: cy }, g);
      var dot = el("circle", { "class": "dot", cx: from.pt, cy: cy, r: 5.5 }, g);
      var hit = el("rect", { "class": "hit", x: 0, y: top, width: W, height: rowH, tabindex: 0, role: "img",
        "aria-label": LABEL[r.method] + ": " + fmt(r.point) + " " + UNITS[state.spec].unit + ", 95% interval " + fmtPlain(r.lo) + " to " + fmtPlain(r.hi) }, g);
      next.push({ r: r, p: p, from: from, line: line, dot: dot });

      function show() {
        svg.querySelectorAll(".row.is-hover").forEach(function (o) { if (o !== g) o.classList.remove("is-hover"); });
        g.classList.add("is-hover"); showTip(r, grp, p.pt, cy, W);
      }
      function hide() { g.classList.remove("is-hover"); hideTip(); }
      hit.addEventListener("pointerenter", show);
      hit.addEventListener("pointermove", show);
      hit.addEventListener("pointerleave", hide);
      hit.addEventListener("focus", show);
      hit.addEventListener("blur", hide);
    });

    // animate from previous positions
    var anim = animate && !reduce && prev;
    if (anim) {
      var t0 = null, dur = 420;
      var tick = function (ts) {
        if (t0 === null) t0 = ts;
        var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        next.forEach(function (n) {
          n.line.setAttribute("x1", n.from.lo + (n.p.lo - n.from.lo) * e);
          n.line.setAttribute("x2", n.from.hi + (n.p.hi - n.from.hi) * e);
          n.dot.setAttribute("cx", n.from.pt + (n.p.pt - n.from.pt) * e);
        });
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } else {
      next.forEach(function (n) {
        n.line.setAttribute("x1", n.p.lo); n.line.setAttribute("x2", n.p.hi); n.dot.setAttribute("cx", n.p.pt);
      });
    }
    prev = {};
    next.forEach(function (n) { prev[n.r.method] = n.p; });

    renderTable(rows);
  }

  function showTip(r, grp, px, py, W) {
    tooltip.textContent = "";
    var v = document.createElement("div"); v.className = "tt-value";
    v.textContent = fmt(r.point) + " " + UNITS[state.spec].unit;
    var ci = document.createElement("div"); ci.className = "tt-ci";
    ci.textContent = "95% interval " + fmtPlain(r.lo) + " to " + fmtPlain(r.hi) + (r.excludes_zero ? " (excludes zero)" : " (includes zero)");
    var nm = document.createElement("div"); nm.className = "tt-name";
    var key = document.createElement("span"); key.className = "tt-key";
    key.style.background = grp === "change" ? "var(--series-change)" : "var(--series-level)";
    var name = document.createElement("span"); name.textContent = LABEL[r.method];
    nm.appendChild(key); nm.appendChild(name);
    tooltip.appendChild(v); tooltip.appendChild(ci); tooltip.appendChild(nm);
    tooltip.classList.add("is-visible");
    var tw = tooltip.offsetWidth, th = tooltip.offsetHeight;
    var left = Math.min(Math.max(4, px - tw / 2), W - tw - 4);
    var top = py - th - 14;
    if (top < 0) top = py + 16;
    tooltip.style.left = left + "px";
    tooltip.style.top = top + "px";
  }
  function hideTip() { tooltip.classList.remove("is-visible"); }

  function renderTable(rows) {
    if (!tbody) return;
    tbody.textContent = "";
    if (unitCell) unitCell.textContent = "Estimate (" + UNITS[state.spec].unit + ")";
    rows.forEach(function (r) {
      var tr = document.createElement("tr");
      [LABEL[r.method], CHANGE[r.method] ? "Change" : "Level", fmt(r.point), fmtPlain(r.lo) + " to " + fmtPlain(r.hi), r.excludes_zero ? "Yes" : "No"]
        .forEach(function (txt, i) {
          var td = document.createElement("td");
          if (i >= 2) td.className = "num";
          td.textContent = txt;
          tr.appendChild(td);
        });
      tbody.appendChild(tr);
    });
  }

  root.querySelectorAll('input[name="forest-spec"]').forEach(function (inp) {
    inp.addEventListener("change", function () { state.spec = inp.value; render(true); });
  });
  root.querySelectorAll('input[name="forest-boot"]').forEach(function (inp) {
    inp.addEventListener("change", function () { state.boot = inp.value; render(true); });
  });

  var raf = null, lastW = chartEl.clientWidth;
  function onResize() {
    if (chartEl.clientWidth === lastW) return;
    lastW = chartEl.clientWidth;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () { prev = null; render(false); });
  }
  if ("ResizeObserver" in window) new ResizeObserver(onResize).observe(chartEl);
  else window.addEventListener("resize", onResize);

  render(false);
})();
