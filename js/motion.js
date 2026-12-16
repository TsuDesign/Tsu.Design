/* Tsu. Design — movimento
   Abertura, rolagem suave (Lenis), revelações, cartas empilhadas, linha do método,
   faixas que reagem à rolagem e cursor. Tudo desligado com "Animações: desligadas"
   ou quando o sistema pede menos movimento. */
(function () {
  "use strict";
  var root = document.documentElement;
  if (window.TSU_RM) return;                                   // sem animações: a página já está pronta
  if (!window.gsap || !window.ScrollTrigger) {                  // bibliotecas não carregaram: mostra tudo
    root.classList.remove("mo", "pre-on");
    return;
  }
  var gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);
  window.__tsuReady = true;

  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var fine = !!(window.matchMedia && window.matchMedia("(pointer: fine)").matches);
  var HEAD = function () { var h = parseFloat(getComputedStyle(root).getPropertyValue("--head")); return isNaN(h) ? 78 : h; };

  /* ---------- rolagem suave ---------- */
  var lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on("scroll", ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href^='#']"); if (!a) return;
      var id = a.getAttribute("href"); if (id.length < 2) return;
      var el = document.querySelector(id); if (!el) return;
      e.preventDefault();
      lenis.scrollTo(id === "#inicio" ? 0 : el, { duration: 1.7, force: true, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    });
  }

  /* ---------- quebra de títulos em palavras (mantém <em>) ---------- */
  function splitWords(el, mask) {
    var words = [], label = el.textContent.replace(/\s+/g, " ").trim();
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.nodeValue.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            var o = document.createElement("span"), i = document.createElement("span");
            o.className = mask ? "w" : "sw"; i.textContent = p; o.appendChild(i); o.setAttribute("aria-hidden", "true"); frag.appendChild(o);
            words.push(mask ? i : o);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName !== "BR") { walk(c); }
      });
    })(el);
    el.setAttribute("aria-label", label);
    return words;
  }

  var heroH1 = document.querySelector(".hero h1");
  var heroWords = heroH1 ? splitWords(heroH1, true) : [];
  gsap.set(heroWords, { yPercent: 118 });
  if (heroH1) heroH1.style.visibility = "visible";

  var heads = $$("[data-split]").filter(function (h) { return h !== heroH1; });
  heads.forEach(function (h) {
    var w = splitWords(h, true);
    gsap.set(w, { yPercent: 118 });
    h.style.visibility = "visible";
    ST.create({
      trigger: h, start: "top 90%", once: true,
      onEnter: function () { gsap.to(w, { yPercent: 0, duration: 1.3, ease: "expo.out", stagger: 0.055 }); }
    });
  });

  /* ---------- abertura (logo + contagem + cortina) ---------- */
  function introHero() {
    $("top").classList.add("show-in");
    var tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.fromTo("#crane", { scale: 1.32, opacity: 0, rotate: -6, filter: "blur(16px)" }, { scale: 1, opacity: 1, rotate: 0, filter: "blur(0px)", duration: 2.4 }, 0)
      .fromTo("#halo", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 2.6 }, 0)
      .to(".hero .eyebrow", { opacity: 1, duration: 1 }, 0.25)
      .to(".hero .eyebrow i", { scaleX: 1, duration: 1.2 }, 0.3)
      .to(heroWords, { yPercent: 0, duration: 1.5, stagger: 0.075 }, 0.35)
      .fromTo("[data-hero='lead'], [data-hero='cta']", { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 1.3, stagger: 0.14 }, 0.95)
      .to(".hero-foot", { opacity: 1, duration: 1.4 }, 1.5);
    // a garça flutua de leve
    gsap.to(".crane img", { y: -14, rotate: 1.2, duration: 4.6, yoyo: true, repeat: -1, ease: "sine.inOut" });
  }

  function whenAssetsReady() {
    var crane = document.querySelector(".crane img");
    var imgP = new Promise(function (ok) {
      if (!crane || crane.complete) return ok();
      crane.addEventListener("load", ok); crane.addEventListener("error", ok);
    });
    var fontP = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    var cap = new Promise(function (ok) { setTimeout(ok, 3200); });
    return Promise.race([Promise.all([imgP, fontP]), cap]);
  }

  function done() {
    root.classList.remove("pre-on");
    var pre = $("pre"); if (pre && pre.parentNode) pre.parentNode.removeChild(pre);
    try { sessionStorage.setItem("tsu-pre", "1"); } catch (e) {}
    if (lenis) lenis.start();
    ST.refresh();
  }

  if (root.classList.contains("pre-on") && $("pre")) {
    if (lenis) lenis.stop();
    window.scrollTo(0, 0);
    var count = { v: 0 }, cEl = $("preCount"), bar = $("preBar"), logo = $("preLogo"), ready = whenAssetsReady();
    gsap.set(logo, { opacity: 0, scale: 0.93, filter: "blur(12px)" });
    var pt = gsap.timeline();
    pt.to(logo, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 1.3, ease: "expo.out" }, 0)
      .to(count, {
        v: 100, duration: 1.5, ease: "power2.inOut",
        onUpdate: function () { var n = Math.round(count.v); cEl.textContent = n; bar.style.transform = "scaleX(" + (n / 100) + ")"; }
      }, 0);
    pt.eventCallback("onComplete", function () {
      ready.then(function () {
        var ex = gsap.timeline({ onComplete: done });
        ex.to([logo, ".pre-meta"], { opacity: 0, y: -26, duration: 0.6, ease: "power2.in" })
          .to("#pre", { yPercent: -100, duration: 1.15, ease: "expo.inOut" }, "-=0.25")
          .add(introHero, "-=0.7");
      });
    });
  } else {
    whenAssetsReady().then(function () { root.classList.remove("pre-on"); introHero(); });
  }

  /* ---------- revelações genéricas ---------- */
  ST.batch("[data-fade]", {
    start: "top 90%", once: true,
    onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, scale: 1, duration: 1.3, ease: "expo.out", stagger: 0.11, overwrite: "auto" }); }
  });
  ST.batch(".eyebrow i", {
    start: "top 92%", once: true,
    onEnter: function (els) { els = els.filter(function (e) { return !e.closest(".hero"); }); if (!els.length) return; gsap.to(els, { scaleX: 1, duration: 1.2, ease: "expo.out", stagger: 0.1 }); }
  });

  /* imagens: véu que sobe + zoom que assenta; as de moldura "px" ganham parallax */
  $$(".ph").forEach(function (ph) {
    var img = ph.querySelector("img"); if (!img) return;
    if (ph.closest("#trabalhos")) return;                      // galeria de trabalhos: revelação da versão 1 (abaixo)
    gsap.set(img, { clipPath: "inset(100% 0% 0% 0%)", scale: 1.28 });
    ST.create({
      trigger: ph, start: "top 88%", once: true,
      onEnter: function () { gsap.to(img, { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 1.7, ease: "expo.out" }); }
    });
    if (ph.classList.contains("px")) {
      gsap.fromTo(img, { yPercent: -4 }, { yPercent: 4, ease: "none", scrollTrigger: { trigger: ph, start: "top bottom", end: "bottom top", scrub: true } });
    }
  });

  /* ---------- hero: ao rolar, a garça sobe e some ---------- */
  gsap.to(".hero-art", { yPercent: -14, scale: 1.1, opacity: 0.2, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero-copy", { y: -70, opacity: 0.1, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom 35%", scrub: true } });
  if (fine) {
    var qx = gsap.quickTo(".hero-art", "x", { duration: 1.2, ease: "power3.out" });
    var qy = gsap.quickTo(".hero-art", "y", { duration: 1.2, ease: "power3.out" });
    $("hero").addEventListener("pointermove", function (e) {
      qx((e.clientX / window.innerWidth - 0.5) * -26);
      qy((e.clientY / window.innerHeight - 0.5) * -18);
    });
  }

  /* ---------- galeria de trabalhos: revelação da versão 1 (sobe / entra de lado / aproxima, escalonada) ---------- */
  $$("[data-r]").forEach(function (el) {
    ST.create({ trigger: el, start: "top 90%", once: true, onEnter: function () { el.classList.add("in"); } });
  });

  /* ---------- quem somos: fotos flutuantes em paralaxe (sobem e descem em sentidos opostos) ---------- */
  $$(".qs-fl").forEach(function (el, i) {
    gsap.fromTo(el, { y: i ? 46 : -46 }, { y: i ? -46 : 46, ease: "none", scrollTrigger: { trigger: ".qs-stage", start: "top bottom", end: "bottom top", scrub: true } });
  });

  /* ---------- faixas: velocidade acompanha a rolagem ---------- */
  var tweens = [];
  $$(".marquee").forEach(function (m) {
    var track = m.querySelector(".mq-track"), dir = parseFloat(m.getAttribute("data-speed")) || 1;
    m.classList.add("gs");
    tweens.push(gsap.fromTo(track, { xPercent: dir > 0 ? 0 : -50 }, { xPercent: dir > 0 ? -50 : 0, duration: 48, ease: "none", repeat: -1 }));
  });
  var lastS = window.pageYOffset, ts = 1;
  gsap.ticker.add(function () {
    var y = window.pageYOffset, v = Math.abs(y - lastS); lastS = y;
    var target = 1 + Math.min(v, 90) * 0.12;
    ts += (target - ts) * 0.08;
    tweens.forEach(function (t) { t.timeScale(ts); });
  });

  /* ---------- soluções: cartas empilhadas ---------- */
  var mm = gsap.matchMedia();
  mm.add("(min-width: 901px)", function () {
    var sols = $$(".sol");
    sols.forEach(function (el, i) {
      var next = sols[i + 1]; if (!next) return;
      var inner = el.querySelector(".sol-in");
      gsap.to(inner, { scale: 0.93, "--dim": 0.62, ease: "none", scrollTrigger: { trigger: next, start: "top 88%", end: "top " + (HEAD() + 40) + "px", scrub: true } });
    });
    $$(".sol-media > img").forEach(function (img) {
      if (img.parentNode.classList.contains("fit")) return;
      gsap.fromTo(img, { yPercent: -4.5 }, { yPercent: 4.5, ease: "none", scrollTrigger: { trigger: img.parentNode, start: "top bottom", end: "bottom top", scrub: true } });
    });
  });
  mm.add("(max-width: 900px)", function () {
    $$(".sol-media > img").forEach(function (img) {
      if (img.parentNode.classList.contains("fit")) return;
      gsap.fromTo(img, { yPercent: -4.5 }, { yPercent: 4.5, ease: "none", scrollTrigger: { trigger: img.parentNode, start: "top bottom", end: "bottom top", scrub: true } });
    });
  });
  $$(".sol").forEach(function (el) {
    gsap.from(el.querySelectorAll(".sol-n, .sol-kind, .sol-copy h3, .sol-copy p, .tags li, .sol-links"), {
      y: 30, opacity: 0, duration: 1.2, ease: "expo.out", stagger: 0.07,
      scrollTrigger: { trigger: el, start: "top 78%", once: true }
    });
  });

  /* ---------- deck (NFC): ao trocar de painel, o conteúdo entra em sequência ---------- */
  document.addEventListener("deck:change", function (e) {
    var d = e.detail; if (!d || d.init || d.mode !== "panels" || !d.item) return;
    var els = $$("[data-pa]", d.item); if (!els.length) return;
    gsap.fromTo(els, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: "expo.out", stagger: 0.07, overwrite: "auto", clearProps: "transform" });
  });

  /* ---------- método: a linha se desenha e acende cada etapa ---------- */
  var stepsEl = $("steps");
  if (stepsEl) {
    var items = $$(".step", stepsEl), n = items.length;
    gsap.from(items, { y: 44, opacity: 0, duration: 1.3, ease: "expo.out", stagger: 0.16, scrollTrigger: { trigger: stepsEl, start: "top 85%", once: true } });
    ST.create({
      trigger: stepsEl, start: "top 72%", end: "bottom 62%", scrub: true,
      onUpdate: function (self) {
        var p = self.progress;
        stepsEl.style.setProperty("--p", p.toFixed(4));
        items.forEach(function (it, i) { it.classList.toggle("on", p >= (i / (n - 1)) * 0.94 + 0.02); });
      }
    });
  }

  /* ---------- facetas do origami: a luz respira nas dobras ---------- */
  $$(".facets .fc").forEach(function (p, i) {
    var base = parseFloat(p.getAttribute("opacity")) || 0.3;
    gsap.fromTo(p, { opacity: base }, { opacity: base * 0.5, duration: 5 + i * 1.7, ease: "sine.inOut", yoyo: true, repeat: -1, delay: i * 0.8 });
  });

  /* ---------- cursor, ímã nos botões ---------- */
  if (fine) {
    root.classList.add("has-cur");
    var ring = $("curRing"), dot = $("curDot"), cur = $("cur"), txt = $("curTxt");
    gsap.set([ring, dot], { xPercent: 0, x: -100, y: -100 });
    var rx = gsap.quickTo(ring, "x", { duration: 0.55, ease: "power3.out" }), ry = gsap.quickTo(ring, "y", { duration: 0.55, ease: "power3.out" });
    var dx = gsap.quickTo(dot, "x", { duration: 0.08 }), dy = gsap.quickTo(dot, "y", { duration: 0.08 });
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY); cur.classList.remove("is-off");
    }, { passive: true });
    document.addEventListener("pointerleave", function () { cur.classList.add("is-off"); });
    document.addEventListener("pointerover", function (e) {
      var t = e.target.closest ? e.target : null; if (!t) return;
      var lab = t.closest("[data-cursor]"), lnk = t.closest("a, button, label, select, input, textarea, summary");
      if (lab) { txt.textContent = lab.getAttribute("data-cursor"); cur.classList.add("is-label"); cur.classList.remove("is-link"); }
      else { txt.textContent = ""; cur.classList.remove("is-label"); cur.classList.toggle("is-link", !!lnk); }
    });
    // botões puxados de leve pelo cursor
    $$(".btn, .fab, .vnav").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - (r.left + r.width / 2)) * 0.2, y: (e.clientY - (r.top + r.height / 2)) * 0.28, duration: 0.5, ease: "power3.out", overwrite: "auto" });
      });
      el.addEventListener("pointerleave", function () { gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, .45)", overwrite: "auto" }); });
    });
  }

  /* ---------- recalcula quando o layout muda ---------- */
  var rt = null;
  function refresh() { clearTimeout(rt); rt = setTimeout(function () { ST.refresh(); }, 120); }
  window.addEventListener("tsu:layout", refresh);
  window.addEventListener("load", function () {
    refresh();
    // rede de segurança: nada que já passou fica escondido
    setTimeout(function () {
      $$("[data-fade]").forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight * 0.95 && parseFloat(getComputedStyle(el).opacity) < 0.05) gsap.to(el, { opacity: 1, y: 0, scale: 1, duration: 0.8 }); });
    }, 3500);
  });
})();
