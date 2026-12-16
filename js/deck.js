/* Tsu. Design — deck: painéis e galerias que deslizam
   Abas, setas, arrastar com o mouse (no toque, rolagem nativa), teclado e altura automática.
   Dois modos:  data-deck="panels"  (um painel por vez, 100% da largura)
                data-deck="strip"   (faixa de itens de larguras diferentes, com cortina à direita)
   Funciona com ou sem animações. */
(function () {
  "use strict";
  var rm = !!window.TSU_RM;
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };

  function init(deck) {
    var track = deck.querySelector("[data-track]");
    var items = $$("[data-item]", track);
    if (!track || !items.length) return;
    var mode = deck.getAttribute("data-deck") || "strip";
    var tabs = $$("[data-tab]", deck);
    var prev = deck.querySelector("[data-prev]"), next = deck.querySelector("[data-next]");
    var count = deck.querySelector("[data-count]"), fill = deck.querySelector("[data-fill]");
    var cur = -1, first = true, drag = null, swallow = false;

    var padL = function () { return parseFloat(getComputedStyle(track).paddingLeft) || 0; };
    var maxScroll = function () { return Math.max(0, track.scrollWidth - track.clientWidth); };
    function posOf(i) {
      var t = track.getBoundingClientRect(), r = items[i].getBoundingClientRect();
      return track.scrollLeft + (r.left - t.left) - padL();
    }
    function goTo(i, instant) {
      i = Math.max(0, Math.min(items.length - 1, i));
      track.scrollTo({ left: Math.min(posOf(i), maxScroll()), behavior: (instant || rm) ? "auto" : "smooth" });
    }
    function step(dir) {                           // faixa: pula para o próximo item que realmente muda a posição
      if (mode === "panels") { goTo(cur + dir); return; }
      var x = track.scrollLeft, t = -1, i;
      if (dir > 0) { for (i = 0; i < items.length; i++) if (posOf(i) > x + 4) { t = i; break; } }
      else { for (i = items.length - 1; i >= 0; i--) if (posOf(i) < x - 4) { t = i; break; } }
      if (t >= 0) goTo(t);
    }
    function nearest() {
      var x = track.scrollLeft, best = 0, bd = Infinity;
      items.forEach(function (it, i) { var d = Math.abs(posOf(i) - x); if (d < bd) { bd = d; best = i; } });
      if (mode === "strip" && x >= maxScroll() - 4) best = items.length - 1;
      return best;
    }
    function fit() {                               // painéis: a altura acompanha o painel ativo
      if (mode !== "panels" || cur < 0) return;
      track.style.height = items[cur].offsetHeight + "px";
    }
    function activeTab() {
      var act = 0;
      tabs.forEach(function (t, k) { var to = t.hasAttribute("data-to") ? +t.getAttribute("data-to") : k; if (to <= cur) act = k; });
      return act;
    }
    function paint() {
      var act = activeTab();
      tabs.forEach(function (t, k) { var on = k === act; t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1; });
      items.forEach(function (it, k) { it.classList.toggle("is-on", k === cur); });
      if (count) count.textContent = pad(act + 1) + " / " + pad(tabs.length || items.length);
      if (mode === "panels") {
        fit();
        items.forEach(function (it, k) { if (k !== cur) $$("video", it).forEach(function (v) { if (!v.paused) v.pause(); }); });
      }
      deck.dispatchEvent(new CustomEvent("deck:change", { bubbles: true, detail: { index: cur, item: items[cur], mode: mode, init: first } }));
      first = false;
    }
    function update() {
      var i = nearest(), max = maxScroll();
      if (prev) prev.disabled = track.scrollLeft < 4;
      if (next) next.disabled = track.scrollLeft >= max - 4;
      if (fill) fill.style.transform = "scaleX(" + (max > 0 ? Math.min(1, track.scrollLeft / max) : 1).toFixed(4) + ")";
      if (i !== cur) { cur = i; paint(); }
    }

    /* abas */
    tabs.forEach(function (t, k) {
      t.addEventListener("click", function () { goTo(t.hasAttribute("data-to") ? +t.getAttribute("data-to") : k); });
      t.addEventListener("keydown", function (e) {
        var d = 0;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") d = 1; else if (e.key === "ArrowLeft" || e.key === "ArrowUp") d = -1; else if (e.key === "Home") d = -99; else if (e.key === "End") d = 99;
        if (!d) return;
        e.preventDefault();
        var n = Math.max(0, Math.min(tabs.length - 1, d === -99 ? 0 : d === 99 ? tabs.length - 1 : k + d));
        tabs[n].focus(); tabs[n].click();
      });
    });
    /* setas */
    if (prev) prev.addEventListener("click", function () { step(-1); });
    if (next) next.addEventListener("click", function () { step(1); });
    /* teclado na faixa */
    track.addEventListener("keydown", function (e) {
      if (e.target !== track) return;
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });

    /* arrastar com o mouse */
    track.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if (e.target.closest("video, input, select, textarea, .vframe.playing, [data-nodrag]")) return;
      drag = { x: e.clientX, s: track.scrollLeft, i0: cur, id: e.pointerId, on: false };
    });
    window.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!drag.on && Math.abs(dx) > 6) { drag.on = true; track.classList.add("drag"); try { track.setPointerCapture(drag.id); } catch (x) {} }
      if (drag.on) track.scrollLeft = drag.s - dx;
    });
    function endDrag(e) {
      if (!drag) return;
      var d = drag; drag = null;
      if (!d.on) return;
      track.classList.remove("drag");
      var dx = e.clientX - d.x, n = nearest();
      if (n === d.i0 && Math.abs(dx) > 50) n = d.i0 + (dx < 0 ? 1 : -1);
      goTo(n);
      swallow = true; setTimeout(function () { swallow = false; }, 60);
    }
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    track.addEventListener("click", function (e) { if (swallow) { e.preventDefault(); e.stopPropagation(); } }, true);
    track.addEventListener("dragstart", function (e) { e.preventDefault(); });

    track.addEventListener("scroll", update, { passive: true });
    var rz = null;
    function relayout() {
      clearTimeout(rz);
      rz = setTimeout(function () { if (cur >= 0) goTo(cur, true); fit(); update(); }, 90);
    }
    window.addEventListener("resize", relayout);
    window.addEventListener("load", relayout);
    if (window.ResizeObserver && mode === "panels") {
      var ro = new ResizeObserver(function () { fit(); });
      items.forEach(function (it) { ro.observe(it); });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    deck.classList.add("is-init");
    update();
  }

  $$("[data-deck]").forEach(init);
})();
