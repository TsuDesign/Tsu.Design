/* Tsu AI: troca a logo da Tsu pela logo do cliente nas imagens do Card e Key Card NFC.
   Tudo roda no navegador (canvas). As posições abaixo vêm das imagens img/base-*.jpg,
   que são as fotos originais sem a logo da Tsu. */
(function () {
  var BASES = {
    card: {
      canvas: "cvCard", plate: "img/base-card.jpg", demo: "img/modelo-card.jpg", badge: "bgCard", dl: "dlCard",
      slots: [
        { cx: 601,  cy: 283, w: 196, h: 212, surface: "light" },
        { cx: 892,  cy: 284, w: 166, h: 208, surface: "dark" },
        // card inclinado ao lado: encolhe na horizontal e inclina junto com a face
        { cx: 1088, cy: 294, w: 166, h: 208, surface: "dark", m: [0.33, 0, 0.125, 0.89] }
      ]
    },
    keycard: {
      canvas: "cvKey", plate: "img/base-keycard.jpg", demo: "img/modelo-keycard.jpg", badge: "bgKey", dl: "dlKey",
      slots: [
        { cx: 405, cy: 353, w: 326, h: 132, surface: "light", rot: 1.8 },
        { cx: 948, cy: 372, w: 326, h: 132, surface: "dark",  rot: 5 }
      ]
    }
  };

  var $ = function (id) { return document.getElementById(id); };
  var msg = $("aiMsg"), input = $("aiLogo"), drop = $("aiDrop"), ctl = $("aiCtl"), tam = $("aiTam");
  var logo = null;               // { base, dark, light, darkMudou, lightMudou }
  var escala = 1;
  var pronto = {};               // imagens carregadas

  function aviso(t, erro) { msg.textContent = t || ""; msg.className = "ai-msg" + (erro ? " err" : ""); }
  function carregar(src) {
    return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; });
  }

  // ---------- leitura e preparo da logo ----------
  function lerArquivo(file) {
    return new Promise(function (ok, no) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(url); ok(im); };
      im.onerror = function () { URL.revokeObjectURL(url); no(new Error("Não foi possível abrir essa imagem.")); };
      im.src = url;
    });
  }

  // remove fundo liso ligado às bordas (ex.: logo em JPG com fundo branco)
  function removerFundo(p, w, h) {
    var rs = [], gs = [], bs = [], i, x, y;
    function amostra(x, y) { var k = (y * w + x) * 4; rs.push(p[k]); gs.push(p[k + 1]); bs.push(p[k + 2]); }
    for (x = 0; x < w; x++) { amostra(x, 0); amostra(x, h - 1); }
    for (y = 0; y < h; y++) { amostra(0, y); amostra(w - 1, y); }
    function med(a) { a.sort(function (m, n) { return m - n; }); return a[a.length >> 1]; }
    var br = med(rs.slice()), bg = med(gs.slice()), bb = med(bs.slice());
    var tol = 46;
    function dist(k) { var a = p[k] - br, b = p[k + 1] - bg, c = p[k + 2] - bb; return Math.sqrt(a * a + b * b + c * c); }
    var perto = 0;
    for (i = 0; i < rs.length; i++) { var a = rs[i] - br, b = gs[i] - bg, c = bs[i] - bb; if (Math.sqrt(a * a + b * b + c * c) < tol) perto++; }
    if (perto / rs.length < 0.85) return;            // não é fundo liso
    var vis = new Uint8Array(w * h), stack = new Int32Array(w * h), sp = 0;
    function push(x, y) { var n = y * w + x; if (!vis[n] && dist(n * 4) < tol) { vis[n] = 1; stack[sp++] = n; } }
    for (x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
    for (y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    while (sp) {
      var n = stack[--sp], cx = n % w, cy = (n / w) | 0;
      if (cx > 0) push(cx - 1, cy); if (cx < w - 1) push(cx + 1, cy);
      if (cy > 0) push(cx, cy - 1); if (cy < h - 1) push(cx, cy + 1);
    }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var m = y * w + x, k = m * 4;
      if (vis[m]) { p[k + 3] = 0; continue; }
      var viz = (x > 0 && vis[m - 1]) || (x < w - 1 && vis[m + 1]) || (y > 0 && vis[m - w]) || (y < h - 1 && vis[m + w]);
      if (viz) { var al = Math.max(0, Math.min(1, (dist(k) - 14) / (tol * 1.6))); p[k + 3] = Math.round(p[k + 3] * al); }
    }
  }

  function prepararLogo(im, ehSvg) {
    var nw = im.naturalWidth || im.width, nh = im.naturalHeight || im.height;
    if (!nw || !nh) throw new Error("Não foi possível ler essa imagem.");
    var esc = ehSvg ? 1000 / Math.max(nw, nh) : Math.min(1, 1000 / Math.max(nw, nh));
    var w = Math.max(1, Math.round(nw * esc)), h = Math.max(1, Math.round(nh * esc));
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var ctx = c.getContext("2d"); ctx.drawImage(im, 0, 0, w, h);
    var d = ctx.getImageData(0, 0, w, h), p = d.data, i, temAlpha = false;
    for (i = 3; i < p.length; i += 4) { if (p[i] < 250) { temAlpha = true; break; } }
    if (!temAlpha) removerFundo(p, w, h);
    var x0 = w, y0 = h, x1 = -1, y1 = -1, x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (p[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) throw new Error("A imagem parece estar vazia. Envie uma logo com conteúdo visível.");
    ctx.putImageData(d, 0, 0);
    var tw = x1 - x0 + 1, th = y1 - y0 + 1;
    var t = document.createElement("canvas"); t.width = tw; t.height = th;
    t.getContext("2d").drawImage(c, x0, y0, tw, th, 0, 0, tw, th);
    return t;
  }

  // deixa a logo fosca: reduz o branco/brilho excessivo, sem inverter nem trocar cores
  function fosco(src, k) {
    var w = src.width, h = src.height, c = document.createElement("canvas"); c.width = w; c.height = h;
    var ctx = c.getContext("2d"); ctx.drawImage(src, 0, 0);
    var d = ctx.getImageData(0, 0, w, h), p = d.data;
    for (var i = 0; i < p.length; i += 4) { p[i] = p[i] * k; p[i + 1] = p[i + 1] * k; p[i + 2] = p[i + 2] * k; }
    ctx.putImageData(d, 0, 0);
    return c;
  }
  // a mesma logo nas duas superfícies (sem inversão de cores)
  function variante(src) { return { canvas: fosco(src, 0.84), mudou: false }; }

  // ---------- desenho ----------
  function desenhar(chave) {
    var B = BASES[chave], cv = $(B.canvas), ctx = cv.getContext("2d");
    var img = (logo ? pronto[chave + "plate"] : pronto[chave + "demo"]);
    if (!img) return;
    cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    ctx.drawImage(img, 0, 0);
    if (!logo) return;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    B.slots.forEach(function (s) {
      var v = s.surface === "dark" ? logo.dark : logo.light;
      var src = v.canvas, lw = src.width, lh = src.height;
      var k = Math.min(s.w / lw, s.h / lh) * escala, dw = lw * k, dh = lh * k;
      ctx.save();
      ctx.translate(s.cx, s.cy);
      if (s.rot) ctx.rotate(s.rot * Math.PI / 180);
      if (s.m) ctx.transform(s.m[0], s.m[1], s.m[2], s.m[3], 0, 0);
      ctx.globalAlpha = 0.97;
      ctx.drawImage(src, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    });
  }
  function desenharTudo() { Object.keys(BASES).forEach(desenhar); }

  function atualizarSaidas() {
    Object.keys(BASES).forEach(function (chave) {
      var B = BASES[chave], cv = $(B.canvas), a = $(B.dl);
      $(B.badge).classList.toggle("off", !!logo);
      cv.setAttribute("aria-label", (chave === "card" ? "Card NFC" : "Key Card NFC") + (logo ? " com a sua logo" : " com a logo de exemplo da Tsu"));
      a.hidden = !logo;
      if (logo) {
        cv.toBlob(function (b) {
          if (!b) return;
          if (a.dataset.url) URL.revokeObjectURL(a.dataset.url);
          a.dataset.url = URL.createObjectURL(b); a.href = a.dataset.url;
        }, "image/png");
      }
    });
  }

  var agenda = null;
  function redesenhar() { desenharTudo(); clearTimeout(agenda); agenda = setTimeout(atualizarSaidas, 250); }

  // ---------- upload ----------
  var TIPOS = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
  function receber(file) {
    if (!file) return;
    if (TIPOS.indexOf(file.type) < 0) { aviso("Use uma imagem PNG, JPG, WEBP ou SVG.", true); return; }
    if (file.size > 25 * 1024 * 1024) { aviso("Essa imagem é muito grande. Use um arquivo de até 25 MB.", true); return; }
    aviso("Aplicando a sua logo…");
    lerArquivo(file).then(function (im) {
      var base = prepararLogo(im, file.type === "image/svg+xml");
      var dk = variante(base, "dark"), lt = variante(base, "light");
      logo = { base: base, dark: dk, light: lt };
      // prévia no quadro de upload
      var pv = drop.querySelector("img");
      if (pv.dataset.url) URL.revokeObjectURL(pv.dataset.url);
      base.toBlob(function (b) { pv.dataset.url = URL.createObjectURL(b); pv.src = pv.dataset.url; });
      drop.classList.add("has-file"); ctl.classList.add("on"); $("aiCta").classList.add("on");
      desenharTudo(); atualizarSaidas();
      var nota = [];
      if (dk.mudou) nota.push("no produto preto");
      if (lt.mudou) nota.push("no produto branco");
      aviso(nota.length ? "Pronto! Ajustamos o contraste da logo " + nota.join(" e ") + " para ela ficar legível." : "Pronto! Veja o resultado e baixe as imagens.");
    }).catch(function (e) { aviso(e.message || "Não foi possível usar essa imagem.", true); });
  }

  input.addEventListener("change", function () { receber(input.files[0]); input.value = ""; });
  ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("over"); }); });
  ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("over"); }); });
  drop.addEventListener("drop", function (e) { receber(e.dataTransfer.files[0]); });

  tam.addEventListener("input", function () { escala = tam.value / 100; $("aiTamV").textContent = tam.value + "%"; redesenhar(); });

  $("aiZap").addEventListener("click", function (e) {
    e.currentTarget.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Olá, Natanael! Fiz a simulação da minha logo no Card NFC e no Key Card NFC pelo site e quero um orçamento.");
  });
  $("aiZap").href = "https://wa.me/" + (typeof WHATSAPP !== "undefined" ? WHATSAPP : "5562992206897");

  window.TsuLogoKit = { ler: lerArquivo, preparar: prepararLogo, variante: variante, fosco: fosco };

  // ---------- carga inicial: mostra os exemplos da Tsu até a pessoa enviar a logo ----------
  Object.keys(BASES).forEach(function (chave) {
    var B = BASES[chave];
    carregar(B.demo).then(function (i) { pronto[chave + "demo"] = i; if (!logo) desenhar(chave); });
    carregar(B.plate).then(function (i) { pronto[chave + "plate"] = i; if (logo) { desenhar(chave); atualizarSaidas(); } });
  });
})();
