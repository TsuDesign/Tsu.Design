/* Tsu. Design — interações do site (funcionam com ou sem animações) */
// Para trocar o WhatsApp, coloque o número com DDI e DDD, só dígitos. Exemplo: "5562999999999"
var WHATSAPP = "5562992206897";

(function () {
  "use strict";
  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var wa = function (txt) { return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(txt); };

  /* trava a rolagem (menu, galeria) — o Lenis, quando existe, é pausado junto */
  window.tsuLock = function (on) {
    root.classList.toggle("locked", !!on);
    if (window.__lenis) { on ? window.__lenis.stop() : window.__lenis.start(); }
  };
  function layout() { window.dispatchEvent(new Event("tsu:layout")); }

  /* ---------- catálogo: cada item abre o WhatsApp com o código ---------- */
  $$(".item").forEach(function (a) {
    var msg = "Olá, Natanael! Quero um orçamento do item " + a.dataset.code + " (" + a.dataset.name + ").";
    a.href = wa(msg); a.target = "_blank"; a.rel = "noopener";
  });

  /* ---------- catálogo: sanfona numerada ---------- */
  var accItems = $$(".acc-item");
  function setAcc(item, open) {
    item.classList.toggle("open", open);
    var b = item.querySelector(".acc-head"); if (b) b.setAttribute("aria-expanded", open ? "true" : "false");
  }
  accItems.forEach(function (item) {
    item.querySelector(".acc-head").addEventListener("click", function () {
      var willOpen = !item.classList.contains("open");
      accItems.forEach(function (o) { setAcc(o, false); });
      setAcc(item, willOpen);
      setTimeout(layout, 900);
    });
  });
  // links das soluções abrem a categoria certa do catálogo
  $$("[data-open-cat]").forEach(function (a) {
    a.addEventListener("click", function () {
      var name = a.getAttribute("data-open-cat");
      accItems.forEach(function (o) { setAcc(o, o.getAttribute("data-cat") === name); });
      setTimeout(layout, 900);
    });
  });

  /* ---------- trabalhos: galeria ampliada ---------- */
  var SETS = {
    neon: [
      ["img/neon-sax.jpg", "Neon LED colorido em formato de saxofonista sobre parede com folhagens", "Neon LED · Saxofonista"],
      ["img/neon-phelipe.jpg", "Letreiro em neon LED branco com o nome Phelipe Chumbo", "Neon LED · Letreiro"]
    ],
    acrilico: [
      ["img/acrilico-rb-2.jpg", "Logo Ribeiro Barros Advocacia em acrílico dourado espelhado e branco na parede de cimento queimado", "Logo em acrílico · Ribeiro Barros"],
      ["img/acrilico-ponte.jpg", "Logo Ponte Capital em acrílico branco e azul aplicado na parede da sala de reunião", "Logo em acrílico · Ponte Capital"]
    ],
    painel: [
      ["img/ponte-2.jpg", "Painel Ponte Capital com letras retroiluminadas em LED azul na recepção", "Painel iluminado · Ponte Capital"]
    ],
    cartoes: [
      ["img/nfc-mockup.jpg", "Cards NFC da Tsu. Design de 5 x 9 cm com 2 mm de espessura, conectando a um celular", "Card NFC · Tsu. Design"]
    ]
  };
  var lb = $("lb"), limg = $("lbimg"), lcap = $("lbcap"), lprev = $("lbprev"), lnext = $("lbnext"), galerias = [$("trabalhos"), $("case-ponte")].filter(Boolean);
  var list = [], idx = 0, opener = null;
  $$("#trabalhos [data-cap], #case-ponte [data-cap]").forEach(function (b) {
    var extra = SETS[b.getAttribute("data-set")];
    if (extra && extra.length) {
      var tag = document.createElement("span");
      tag.className = "count"; tag.textContent = "+" + extra.length + (extra.length > 1 ? " fotos" : " foto");
      b.appendChild(tag);
      extra.forEach(function (f) { var p = new Image(); p.decoding = "async"; b.addEventListener("pointerenter", function () { p.src = f[0]; }, { once: true }); });
    }
  });
  function show(i) {
    idx = (i + list.length) % list.length;
    var f = list[idx];
    limg.src = f[0]; limg.alt = f[1];
    lcap.textContent = f[2];
    if (list.length > 1) { var n = document.createElement("b"); n.textContent = (idx + 1) + " / " + list.length; lcap.appendChild(n); }
    lprev.hidden = lnext.hidden = list.length < 2;
  }
  function closeLb() { lb.hidden = true; limg.removeAttribute("src"); window.tsuLock(false); if (opener) opener.focus(); }
  galerias.forEach(function (g) {
    g.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-cap]"); if (!b) return;
      var im = b.querySelector("img"), c = b.getAttribute("data-cap") || "";
      list = [[b.getAttribute("data-full") || im.getAttribute("src"), im.alt, c]].concat(SETS[b.getAttribute("data-set")] || []);
      opener = b; lb.hidden = false; window.tsuLock(true); show(0);
      $("lbx").focus();
    });
  });
  $$("[data-open]").forEach(function (b) {
    b.addEventListener("click", function () { var t = b.closest(".work").querySelector("button[data-cap]"); if (t) t.click(); });
  });
  lprev.addEventListener("click", function (e) { e.stopPropagation(); show(idx - 1); });
  lnext.addEventListener("click", function (e) { e.stopPropagation(); show(idx + 1); });
  var swiped = false;
  limg.addEventListener("click", function () { if (swiped) { swiped = false; return; } if (list.length > 1) show(idx + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.id === "lbx" || e.target === lcap) closeLb(); });
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    else if (e.key === "ArrowRight" && list.length > 1) show(idx + 1);
    else if (e.key === "ArrowLeft" && list.length > 1) show(idx - 1);
  });
  var sx = null;
  lb.addEventListener("touchstart", function (e) { swiped = false; sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (sx === null || list.length < 2) return;
    var dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 40) { swiped = true; setTimeout(function () { swiped = false; }, 400); } else return;
    show(dx < 0 ? idx + 1 : idx - 1);
  });

  /* ---------- vídeos: play, pausa dos outros e carrossel ---------- */
  var vids = $$(".vcard video, .cs-media video");
  var track = $("vtrack"), pv = $("vprev"), nx = $("vnext");
  function pauseAll(except) { vids.forEach(function (v) { if (v !== except && !v.paused) v.pause(); }); }
  var navRow = pv.parentNode;
  function updNav() {
    pv.disabled = track.scrollLeft < 4;
    nx.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    navRow.hidden = pv.disabled && nx.disabled;          // tudo cabe na tela: sem setas inúteis
  }
  vids.forEach(function (v) {
    var frame = v.parentNode, btn = frame.querySelector(".vplay");
    v.controls = false;
    btn.addEventListener("click", function () {
      v.controls = true;
      var p = v.play();
      if (p && p.catch) p.catch(function () { v.controls = true; });
    });
    v.addEventListener("play", function () { pauseAll(v); frame.classList.add("playing"); v.controls = true; });
    v.addEventListener("ended", function () { frame.classList.remove("playing"); v.controls = false; v.currentTime = 0; });
  });
  function step(dir) {
    var c = track.querySelector(".vcard"); if (!c) return;
    var gap = parseFloat(getComputedStyle(track).columnGap) || 18;
    var w = c.getBoundingClientRect().width + gap;
    track.scrollBy({ left: dir * w * Math.max(1, Math.floor(track.clientWidth / w)), behavior: "smooth" });
  }
  pv.addEventListener("click", function () { step(-1); });
  nx.addEventListener("click", function () { step(1); });
  track.addEventListener("scroll", updNav, { passive: true });
  window.addEventListener("resize", updNav);
  updNav();

  /* ---------- contato: formulário vira mensagem no WhatsApp ---------- */
  var form = $("form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var nome = form.nome.value.trim(), inte = form.interesse.value, loc = form.local.value.trim(), prazo = form.prazo.value, msg = form.mensagem.value.trim();
      var txt = "Olá, Natanael! Sou " + nome + ". Vim pelo site da Tsu. Design e quero um orçamento.\n\n" +
        "Projeto: " + inte + "\nLocal: " + loc + "\nPrazo: " + prazo + (msg ? "\nDetalhes: " + msg : "");
      window.open(wa(txt), "_blank", "noopener");
      $("fMsgOk").textContent = "Pronto! Abrimos o WhatsApp com a sua mensagem. Se a janela não abriu, toque em “Chamar no WhatsApp”.";
    });
  }
  var cz = $("copyZap");
  if (cz) {
    cz.addEventListener("click", function () {
      var t = $("zapTxt").textContent, done = function () { cz.textContent = "Número copiado"; setTimeout(function () { cz.textContent = "Copiar número"; }, 2200); };
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done, done); }
      else { var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (x) {} document.body.removeChild(ta); done(); }
    });
  }

  /* ---------- menu do celular ---------- */
  var burger = $("burger"), menu = $("menu");
  function setMenu(open) {
    menu.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    if (open) menu.removeAttribute("inert"); else menu.setAttribute("inert", "");
    window.tsuLock(open);
  }
  burger.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
  $$("a.m", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("open")) setMenu(false); });
  window.addEventListener("resize", function () { if (window.innerWidth > 1020 && menu.classList.contains("open")) setMenu(false); });

  /* ---------- rolagem: cabeçalho, progresso, flutuantes ---------- */
  var top = $("top"), prog = $("prog"), fabs = $("fabs"), lastY = window.pageYOffset, ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var y = window.pageYOffset || 0, h = root.scrollHeight - window.innerHeight, vh = window.innerHeight;
      prog.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
      top.classList.toggle("scrolled", y > 40);
      if (y > lastY + 6 && y > 520 && !menu.classList.contains("open")) top.classList.add("hide");
      else if (y < lastY - 6 || y < 200) top.classList.remove("hide");
      lastY = y;
      fabState();
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  /* botões flutuantes: aparecem assim que a abertura termina (não só depois de rolar) */
  function fabState() {   // no celular, só depois de uns 160px de rolagem, para não cobrir os botões do hero
    var pronto = !root.classList.contains("pre-on"), cedo = window.innerWidth > 700 || (window.pageYOffset || 0) > 160;
    fabs.classList.toggle("on", pronto && cedo);
  }
  fabState();
  if (window.MutationObserver) new MutationObserver(fabState).observe(root, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------- menu: destaca a seção atual ---------- */
  var links = $$(".nav a[href^='#']");
  if ("IntersectionObserver" in window && links.length) {
    var map = {};
    links.forEach(function (a) { var s = document.querySelector(a.getAttribute("href")); if (s) map[s.id] = a; });
    var alias = { "tsu-ai-3d": "tsu-ai", "tsu-ai-mockup": "tsu-ai", "catalogo-pdf": "catalogo" };
    var vis = {};
    var so = new IntersectionObserver(function (l) {
      l.forEach(function (e) { vis[e.target.id] = e.isIntersecting ? e.intersectionRatio : 0; });
      var best = null, bv = 0;
      Object.keys(vis).forEach(function (id) { if (vis[id] > bv) { bv = vis[id]; best = alias[id] || id; } });
      links.forEach(function (a) { a.classList.toggle("on", map[best] === a); });
    }, { threshold: [0, .1, .25, .5, .8], rootMargin: "-14% 0px -40% 0px" });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) so.observe(el); });
  }

  /* ---------- botão Animações ligadas/desligadas ---------- */
  var mt = $("mtog");
  if (mt) {
    var on = !window.TSU_RM;
    mt.textContent = "Animações: " + (on ? "ligadas" : "desligadas"); mt.setAttribute("aria-pressed", on ? "true" : "false");
    mt.addEventListener("click", function () {
      try { localStorage.setItem("tsu-motion", on ? "off" : "on"); } catch (e) {}
      location.reload();
    });
  }

  /* ---------- Cartão 3D com troca de logo e base preta/branca (three.js + TsuCard) ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    var host = $("card3dHost"), msg = $("card3dMsg"), flip = $("card3dFlip"), stage = $("c3Stage"), badge = $("c3Badge");
    var drop = $("c3Drop"), input = $("c3Logo"), ctl = $("c3Ctl"), tam = $("c3Tam"), say = $("c3Msg"), cta = $("c3Cta");
    var seg = $$("#c3Tool .seg [role=radio]");
    var card = null, logo = null, base = "black", escala = 1, pend = false;

    function aviso(t, erro) { say.textContent = t || ""; say.className = "ai-msg" + (erro ? " err" : ""); }
    function fail() { msg.hidden = false; msg.textContent = "Não foi possível iniciar o 3D neste aparelho. Veja o cartão nas fotos acima."; flip.hidden = true; $("c3Tool").classList.add("off"); }
    function sync() {
      stage.classList.toggle("is-white", base === "white");
      badge.classList.toggle("off", !!logo);
      cta.classList.toggle("on", !!logo);
      ctl.classList.toggle("on", !!logo);
      if (!card) return;
      card.setBase(base);
      card.setLogo(logo, escala);
    }
    try {
      if (!window.TsuCard || !window.THREE) { fail(); return; }
      window.TsuCard.mount(host, { idle: true, interactive: true, startSide: "front", tilt: 1, shadow: false, base: base })
        .then(function (c) { card = c; msg.hidden = true; if (logo || base !== "black") sync(); })
        .catch(fail);
    } catch (e) { fail(); return; }
    flip.addEventListener("click", function () { if (card) card.flip(); });

    function escolher(b, foco) {
      base = b;
      seg.forEach(function (s) { var o = s.getAttribute("data-base") === b; s.setAttribute("aria-checked", o ? "true" : "false"); s.tabIndex = o ? 0 : -1; if (o && foco) s.focus(); });
      sync();
      if (logo) aviso(logo.nota[b] || "");
    }
    seg.forEach(function (s, i) {
      s.addEventListener("click", function () { escolher(s.getAttribute("data-base")); });
      s.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); escolher(seg[(i + 1) % seg.length].getAttribute("data-base"), true); }
      });
    });

    var TIPOS = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
    function receber(file) {
      if (!file) return;
      var kit = window.TsuLogoKit;
      if (!kit) { aviso("A ferramenta ainda está carregando. Tente de novo em instantes.", true); return; }
      if (TIPOS.indexOf(file.type) < 0) { aviso("Use uma imagem PNG, JPG, WEBP ou SVG.", true); return; }
      if (file.size > 25 * 1024 * 1024) { aviso("Essa imagem é muito grande. Use um arquivo de até 25 MB.", true); return; }
      aviso("Aplicando a sua logo no cartão…");
      kit.ler(file).then(function (im) {
        var b = kit.preparar(im, file.type === "image/svg+xml");
        var m = kit.fosco(b, 0.78);
        logo = { dark: m, light: m, nota: {
          black: "Pronto! Gire o cartão e teste também a base branca.",
          white: "Pronto! Gire o cartão e teste também a base preta."
        } };
        var pvw = drop.querySelector("img");
        if (pvw.dataset.url) URL.revokeObjectURL(pvw.dataset.url);
        b.toBlob(function (bl) { if (!bl) return; pvw.dataset.url = URL.createObjectURL(bl); pvw.src = pvw.dataset.url; });
        drop.classList.add("has-file");
        sync();
        aviso(logo.nota[base]);
      }).catch(function (e) { aviso((e && e.message) || "Não foi possível usar essa imagem.", true); });
    }
    input.addEventListener("change", function () { receber(input.files[0]); input.value = ""; });
    ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("over"); }); });
    ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("over"); }); });
    drop.addEventListener("drop", function (e) { receber(e.dataTransfer.files[0]); });

    tam.addEventListener("input", function () {
      escala = tam.value / 100; $("c3TamV").textContent = tam.value + "%";
      if (card && !pend) { pend = true; requestAnimationFrame(function () { pend = false; card.setScale(escala); }); }
    });
    $("c3Reset").addEventListener("click", function () {
      logo = null; escala = 1; tam.value = 100; $("c3TamV").textContent = "100%";
      drop.classList.remove("has-file"); aviso("");
      sync();
    });
    $("c3Zap").addEventListener("click", function (e) {
      e.currentTarget.href = wa("Olá, Natanael! Testei a minha logo no Card NFC 3D (base " + (base === "white" ? "branca" : "preta") + ") pelo site e quero um orçamento.");
    });
    $("c3Zap").href = wa("Olá, Natanael! Testei a minha logo no Card NFC 3D pelo site e quero um orçamento.");
    sync();
  });
})();
