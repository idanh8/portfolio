/* Progressive enhancement only: every page works without this file. */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  /* ---------- Theme toggle (stored per viewer; storage may be unavailable) ---------- */
  function storedTheme() {
    try { return localStorage.getItem("theme"); } catch (e) { return null; }
  }
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t === "light" || t === "dark") return t;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  var toggle = document.querySelector(".theme-toggle");
  function syncToggle() {
    if (!toggle) return;
    var next = currentTheme() === "dark" ? "light" : "dark";
    toggle.setAttribute("aria-label", "Switch to " + next + " theme");
    toggle.setAttribute("title", "Switch to " + next + " theme");
  }
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) { /* ignore */ }
      syncToggle();
      document.dispatchEvent(new CustomEvent("themechange"));
    });
    syncToggle();
  }
  if (!storedTheme() && window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", syncToggle);
  }

  /* ---------- Header border once scrolled ---------- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Work filters (home) ---------- */
  var filterBar = document.querySelector(".filters");
  if (filterBar) {
    var cards = Array.prototype.slice.call(document.querySelectorAll(".work-card"));
    var status = document.querySelector(".filter-status");
    var chips = Array.prototype.slice.call(filterBar.querySelectorAll(".chip"));
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var tag = chip.getAttribute("data-filter");
        chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
        var shown = 0;
        cards.forEach(function (card) {
          var tags = (card.getAttribute("data-tags") || "").split("|");
          var match = tag === "all" || tags.indexOf(tag) !== -1;
          card.hidden = !match;
          if (match) shown++;
        });
        if (status) {
          status.textContent = tag === "all" ? "" :
            "Showing " + shown + " of " + cards.length + " projects tagged “" + chip.textContent.trim() + "”.";
        }
      });
    });
  }

  /* ---------- Section menus (".toc" sidebar, ".section-nav" bar): highlight the section being read ----------
     The active section is the last one whose heading has scrolled past the sticky header and menu,
     so it stays right whatever height the menu wraps to. */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc a, .section-nav a"));
  if (tocLinks.length) {
    var targets = tocLinks.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    var ticking = false;
    var update = function () {
      ticking = false;
      var line = (parseFloat(getComputedStyle(root).scrollPaddingTop) || 80) + 12;
      var active = 0;
      targets.forEach(function (el, i) { if (el && el.getBoundingClientRect().top <= line) active = i; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) active = targets.length - 1;
      tocLinks.forEach(function (a, i) { a.classList.toggle("is-active", i === active); });
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- Lightbox for figures (falls back to opening the image) ---------- */
  var dialog = null;
  function openLightbox(src, alt) {
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "lightbox";
      var img = document.createElement("img");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Close";
      btn.addEventListener("click", function () { dialog.close(); });
      dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
      dialog.appendChild(img);
      dialog.appendChild(btn);
      document.body.appendChild(dialog);
    }
    var im = dialog.querySelector("img");
    im.src = src;
    im.alt = alt || "";
    dialog.showModal();
  }
  if (typeof HTMLDialogElement === "function") {
    document.querySelectorAll("a.figure-frame").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var img = a.querySelector("img");
        openLightbox(a.getAttribute("href"), img ? img.alt : "");
      });
    });
  }

  /* ---------- Gentle reveal on scroll ---------- */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && "IntersectionObserver" in window) {
    var items = document.querySelectorAll(".work-card, .stat, .viz, figure");
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); ro.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { el.classList.add("reveal"); ro.observe(el); });
  }
})();
