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
  var SETS = {};
  var lb = $("lb"), limg = $("lbimg"), lcap = $("lbcap"), lprev = $("lbprev"), lnext = $("lbnext"), galerias = [$("solucoes"), $("case-ponte")].filter(Boolean);
  var list = [], idx = 0, opener = null;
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
      
      // todas as fotos do mesmo grupo: o segmento (soluções) ou o case inteiro
      var fs = b.getAttribute("data-fotos"), grupo = $$("button[data-cap]", g);
      if (fs) { list = JSON.parse(fs); grupo = [b]; }
      else list = grupo.map(function (x) { var i2 = x.querySelector("img"); return [x.getAttribute("data-full"), x.getAttribute("data-alt") || (i2 ? i2.alt : ""), x.getAttribute("data-cap")]; });
      opener = b; lb.hidden = false; window.tsuLock(true); show(grupo.indexOf(b));
      $("lbx").focus();
    });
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
  function pauseAll(except) { vids.forEach(function (v) { if (v !== except && !v.paused) v.pause(); }); }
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
  /* ---------- capa do projeto: o vídeo roda sem som quando aparece; o toque liga o som ---------- */
  var pj = $("pjVid");
  if (pj) {
    var pv = pj.querySelector("video"), pf = pj.querySelector(".vframe"), som = pj.querySelector(".pj-som"), parado = false;
    var rotulo = function () { som.textContent = pv.muted ? "Ativar som" : "Desligar som"; };
    pv.addEventListener("play", function () { pf.classList.add("playing"); som.hidden = false; rotulo(); if (!pv.muted) pauseAll(pv); });
    pj.querySelector(".vplay").addEventListener("click", function () { parado = false; pv.muted = false; pv.play(); });
    som.addEventListener("click", function () { pv.muted = !pv.muted; if (!pv.muted) { pv.currentTime = 0; pauseAll(pv); } rotulo(); });
    pv.addEventListener("click", function () { if (pv.paused) { parado = false; pv.play(); } else { parado = true; pv.pause(); pf.classList.remove("playing"); som.hidden = true; } });
    vids.forEach(function (v) { v.addEventListener("play", function () { if (!pv.muted) { pv.muted = true; rotulo(); } }); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (l) {
      if (l[0].isIntersecting) { if (!window.TSU_RM && !parado && pv.paused) { pv.muted = true; var p = pv.play(); if (p && p.catch) p.catch(function () {}); } }
      else if (!pv.paused) pv.pause();
    }, { threshold: .35 }).observe(pj);
  }

  /* ---------- mapa do Google com a área de atendimento: entra quando chega perto da tela ---------- */
  var mapa = $("mapa"), solto = true;
  try { solto = window.top === window.self; } catch (e) { solto = false; }
  /* contorno e cidades em pixels do zoom 10 do Google, contados a partir do centro (-16.56, -49.21) */
  var AREA = "-242,67 -139,-13 -12,-108 169,-230 202,-232 224,-222 235,-201 234,-146 227,-108 116,127 98,159 64,192 -11,228 -131,229";
  var CID = [["Goiânia", -50, 94], ["Aparecida de Goiânia", -26, 201], ["Senador Canedo", 96, 116], ["Trindade", -206, 70], ["Goianira", -153, -39], ["Anápolis", 188, -174]];
  function montaMapa() {
    var W = mapa.clientWidth, Hh = mapa.clientHeight, k = Math.min(1, W / 540, Hh / 545), w = Math.round(W / k), h = Math.round(Hh / k), fs = 13.5 / Math.pow(k, .75);
    var svg = '<svg class="mapa-area" viewBox="' + [-w / 2, -h / 2, w, h].join(" ") + '" aria-hidden="true"><path fill-rule="evenodd" d="M' + [-w, -h].join(",") + "H" + w + "V" + h + "H" + -w + "Z M" + AREA.split(" ").join("L") + 'Z"/><polygon points="' + AREA + '"/>';
    CID.forEach(function (c) {
      var l = c[0].length * fs * .56 + fs * 1.5, a = fs * 1.95;
      svg += '<g transform="translate(' + c[1] + " " + c[2] + ')"><rect x="' + -l / 2 + '" y="' + -a / 2 + '" width="' + l + '" height="' + a + '" rx="' + a / 2 + '"/><text text-anchor="middle" y="' + fs * .35 + '" font-size="' + fs + '">' + c[0] + "</text></g>";
    });
    var p = document.createElement("div"); p.className = "mapa-g"; p.style.cssText = "width:" + w + "px;height:" + h + "px;transform:scale(" + k + ")";
    p.innerHTML = '<iframe title="Mapa do Google com a área de atendimento da Tsu. Design" tabindex="-1" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?ll=-16.56,-49.21&amp;z=10&amp;t=m&amp;hl=pt-BR&amp;output=embed"></iframe>' + svg + "</svg>";
    p.firstChild.addEventListener("load", function () { p.classList.add("ok"); });
    var a = document.createElement("a"); a.className = "mapa-link"; a.href = "https://maps.app.goo.gl/Bo9njkuVwUH2zqWw7"; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-label", "Abrir a Tsu. Design no Google Maps");
    var velho = mapa.querySelector(".mapa-g"); if (velho) velho.replaceWith(p); else { mapa.appendChild(p); mapa.appendChild(a); }
    mapa.dataset.w = W;
  }
  window.addEventListener("resize", function () { if (mapa && mapa.dataset.w && +mapa.dataset.w !== mapa.clientWidth) montaMapa(); });
  if (mapa && solto && "IntersectionObserver" in window) {
    var mio = new IntersectionObserver(function (l) {
      if (!l[0].isIntersecting) return; mio.disconnect();
      montaMapa();
    }, { rootMargin: "700px 0px" });
    mio.observe(mapa);
  }

  /* ---------- soluções: galeria "Mais projetos" ---------- */
  var mb = $("maisBtn"), mg = $("maisGal");
  mb.addEventListener("click", function () {
    var abrir = mg.hidden, y = mb.getBoundingClientRect().top;
    mg.hidden = !abrir; mb.setAttribute("aria-expanded", abrir ? "true" : "false"); mb.textContent = abrir ? "Mostrar menos" : "Mais projetos";
    layout();
  });

  $$("#maisGal [data-open]").forEach(function (b) { b.addEventListener("click", function () { b.closest(".work").querySelector("button[data-cap]").click(); }); });
  if ("IntersectionObserver" in window) {
    var mo = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); mo.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    $$("#maisGal .work").forEach(function (w) { mo.observe(w); });
  } else $$("#maisGal .work").forEach(function (w) { w.classList.add("in"); });

  /* ---------- soluções: cartas empilham em qualquer tela (altura igual e base sempre visível) ---------- */
  var cartas = $$(".sol"), larg = 0;
  function pilha() {
    if (window.innerWidth === larg) return;               // no celular a barra do navegador muda só a altura
    larg = window.innerWidth;
    var ins = cartas.map(function (c) { return c.querySelector(".sol-in"); }), cel = larg <= 900;
    ins.forEach(function (n) { n.style.minHeight = ""; });
    if (cel) { var mx = Math.max.apply(null, ins.map(function (n) { return n.offsetHeight; })); ins.forEach(function (n) { n.style.minHeight = mx + "px"; }); }
    cartas.forEach(function (c, i) {
      c.style.top = "";
      var topo = parseFloat(getComputedStyle(c).top) || 0, h = c.offsetHeight;
      if (topo + h > window.innerHeight - 8) c.style.top = Math.round(window.innerHeight - h - 8 - (cartas.length - 1 - i) * 5) + "px";
    });
    layout();
  }
  pilha(); window.addEventListener("resize", pilha); window.addEventListener("load", function () { larg = 0; pilha(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { larg = 0; pilha(); });

  /* ---------- contato: formulário vira mensagem no WhatsApp ---------- */
  var form = $("form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var nome = form.nome.value.trim(), inte = form.interesse.value, loc = form.local.value.trim(), prazo = form.prazo.value, msg = form.mensagem.value.trim();
      var txt = "Olá, Natanael! Sou " + nome + ". Vim pelo site da Tsu. Design e quero um orçamento.\n\n" +
        "Projeto: " + inte + "\nLocal: " + loc + "\nPrazo: " + prazo + (msg ? "\nDetalhes: " + msg : "");
      var ir = document.createElement("a"); ir.href = wa(txt); ir.target = "_blank"; ir.rel = "noopener"; document.body.appendChild(ir); ir.click(); ir.remove();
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
      // o cartão 3D só é montado quando chega perto da tela: a abertura fica leve
      var montar = function () { window.TsuCard.mount(host, { idle: true, interactive: true, startSide: "front", tilt: 1, shadow: false, base: base })
        .then(function (c) { card = c; msg.hidden = true; if (logo || base !== "black") sync(); })
        .catch(fail); };
      if ("IntersectionObserver" in window) { var io3 = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { io3.disconnect(); montar(); } }, { rootMargin: "1400px 0px" }); io3.observe(host); } else montar();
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
