(function() {
  "use strict";
  var d = document, HERR = d.documentElement.dataset.herr, LANG = d.documentElement.lang || "es";
  function T(s) {
    return window.TR ? window.TR(s) : s;
  }
  function F(s) {
    var a = arguments;
    return T(s).replace(/\{(\d)\}/g, function(m, i) {
      return a[+i + 1];
    });
  }
  function $(id) {
    return d.getElementById(id);
  }
  function num(n) {
    return Number(n).toLocaleString(LANG);
  }
  var op = {};
  d.querySelectorAll(".desp").forEach(function(dp) {
    if (!dp.querySelector(".desp-boton")) return;
    var sel = dp.querySelector("[aria-selected=true]");
    if (sel) op[dp.dataset.op] = sel.dataset.v;
    Signo.desp(dp, function(v) {
      op[dp.dataset.op] = v;
      if (window.vbAlCambiar) window.vbAlCambiar(dp.dataset.op);
    });
  });
  function copiar(texto, boton, avisa) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(texto).then(function() {
      if (!boton) return;
      var t = boton.textContent;
      boton.textContent = avisa || T("Copiado");
      setTimeout(function() {
        boton.textContent = t;
      }, 1800);
    }, function() {});
  }
  function archivo(s) {
    return T(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || s;
  }
  function aviso(el, texto) {
    if (!el) return;
    if (texto) {
      el.textContent = texto;
      el.hidden = false;
    } else {
      el.hidden = true;
      el.textContent = "";
    }
  }
  function contar(dt) {
    if (Signo.contar) Signo.contar(dt);
  }
  var usado = {};
  function usoUnaVez(clave, dt) {
    if (usado[clave]) return;
    usado[clave] = 1;
    contar(dt);
  }
  var qrLib;
  function vbQR(caja, texto, rotulo) {
    qrLib = qrLib || new Promise(function(ok) {
      var s = d.createElement("script");
      s.src = "/vendor/qrcode.js";
      s.onload = ok;
      d.head.appendChild(s);
    });
    return qrLib.then(function() {
      var q = window.qrcode(0, "H");
      q.addData(unescape(encodeURIComponent(texto)));
      q.make();
      var C = 6, M = 3, n = q.getModuleCount(), t = n * C + 2 * M, P = n * C * .22 * 1.24, g = .35 * C, cx = t / 2;
      caja.innerHTML = q.createSvgTag({
        cellSize: C,
        margin: M,
        scalable: true
      });
      var svg = caja.querySelector("svg");
      if (svg) {
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", rotulo);
        svg.insertAdjacentHTML("beforeend", '<circle cx="' + cx + '" cy="' + cx + '" r="' + (P / 2 - g / 2) + '" fill="#FFFFFF" stroke="#000000" stroke-width="' + g + '"/>' + '<clipPath id="' + caja.id + '-logo"><circle cx="' + cx + '" cy="' + cx + '" r="' + (P / 2 - g) + '"/></clipPath>' + '<image href="/img/thormakk-qr.png" x="' + (cx - (P / 2 - g)) + '" y="' + (cx - (P / 2 - g)) + '" width="' + (P - 2 * g) + '" height="' + (P - 2 * g) + '" preserveAspectRatio="xMidYMid meet" clip-path="url(#' + caja.id + '-logo)"/>');
      }
    });
  }
  function b64u(u) {
    var s = "";
    for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function deB64u(t) {
    t = t.replace(/-/g, "+").replace(/_/g, "/");
    while (t.length % 4) t += "=";
    var s = atob(t), u = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
  }
  function empacar(t) {
    var u = (new TextEncoder).encode(t);
    if (!window.CompressionStream) return Promise.resolve("p" + b64u(u));
    return new Response(new Blob([ u ]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer().then(function(b) {
      return "z" + b64u(new Uint8Array(b));
    }, function() {
      return "p" + b64u(u);
    });
  }
  function desempacar(c) {
    var u = deB64u(c.slice(1));
    if (c[0] === "p") return Promise.resolve((new TextDecoder).decode(u));
    return new Response(new Blob([ u ]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
  }
  function recibido(alLlegar) {
    function leer() {
      var m = location.hash.match(/^#t=([pz][A-Za-z0-9_-]+)$/);
      if (!m) return;
      try {
        history.replaceState(null, "", location.pathname + location.search);
      } catch (e) {}
      try {
        desempacar(m[1]).then(function(t) {
          if (t) alLlegar(t);
        }, function() {});
      } catch (e) {}
    }
    leer();
    addEventListener("hashchange", leer);
  }
  function compartir(p, texto, rotulo) {
    var caja = $(p + "-compartir-caja"), url = "";
    $(p + "-compartir").addEventListener("click", function() {
      var t = texto();
      if (!t) return;
      empacar(t).then(function(c) {
        url = location.origin + location.pathname + "#t=" + c;
        var largo = url.length > 1250;
        $(p + "-qr").hidden = largo;
        $(p + "-qr-largo").hidden = !largo;
        if (!largo) vbQR($(p + "-qr"), url, rotulo);
        caja.hidden = false;
        caja.scrollIntoView({
          block: "nearest",
          behavior: "smooth"
        });
      });
    });
    $(p + "-cerrar").addEventListener("click", function() {
      caja.hidden = true;
    });
    $(p + "-copiar-enlace").addEventListener("click", function() {
      var b = this, t = b.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function() {
        b.textContent = T("Enlace copiado");
        setTimeout(function() {
          b.textContent = t;
        }, 2200);
      }, function() {});
    });
    $(p + "-enviar").addEventListener("click", function() {
      if (navigator.share) navigator.share({
        title: d.title,
        url: url
      }).catch(function() {}); else $(p + "-copiar-enlace").click();
    });
    return function() {
      caja.hidden = true;
    };
  }
  var SEG = window.Intl && Intl.Segmenter;
  var segP = SEG && new Intl.Segmenter(LANG, {
    granularity: "word"
  }), segO = SEG && new Intl.Segmenter(LANG, {
    granularity: "sentence"
  }), segG = SEG && new Intl.Segmenter(LANG, {
    granularity: "grapheme"
  });
  function palabras(t) {
    if (!segP) return (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu) || []).length;
    var n = 0;
    for (var s of segP.segment(t)) if (s.isWordLike) n++;
    return n;
  }
  function grafemas(t) {
    if (!segG) return Array.from(t);
    var l = [];
    for (var s of segG.segment(t)) l.push(s.segment);
    return l;
  }
  function oraciones(t) {
    if (!segO) return (t.match(/[^.!?。！？]+[.!?。！？]*/g) || []).filter(function(x) {
      return x.trim();
    }).length;
    var n = 0;
    for (var s of segO.segment(t)) if (/[\p{L}\p{N}]/u.test(s.segment)) n++;
    return n;
  }
  function minutos(n, ppm) {
    var s = Math.round(n / ppm * 60);
    if (!n) return F("{0} min", 0);
    if (s < 60) return F("{0} s", Math.max(1, s));
    var m = Math.floor(s / 60), r = s % 60;
    return r ? F("{0} min {1} s", m, r) : F("{0} min", m);
  }
  if ($("c-texto")) (function() {
    var ta = $("c-texto"), lim = d.querySelectorAll(".vb-limites li");
    function act() {
      var t = ta.value, g = grafemas(t), w = palabras(t);
      $("c-pal").textContent = num(w);
      $("c-car").textContent = num(g.length);
      $("c-car-ne").textContent = num(g.filter(function(c) {
        return !/^\s+$/.test(c);
      }).length);
      $("c-ora").textContent = num(oraciones(t));
      $("c-par").textContent = num(t.split(/\n/).filter(function(x) {
        return x.trim();
      }).length);
      $("c-lee").textContent = minutos(w, 230);
      $("c-habla").textContent = minutos(w, 150);
      lim.forEach(function(li) {
        var max = +li.dataset.lim, n = g.length;
        li.querySelector("span").textContent = num(n) + " / " + num(max);
        li.classList.toggle("ok", n > 0 && n <= max);
        li.classList.toggle("pasado", n > max);
      });
      if (t.trim()) usoUnaVez("contar", {
        accion: "procesar",
        resultado: "ok"
      });
    }
    function guardar() {
      try {
        if (ta.value.trim()) localStorage.setItem("vb-contador", ta.value); else localStorage.removeItem("vb-contador");
      } catch (e) {}
    }
    try {
      var gc = localStorage.getItem("vb-contador");
      if (gc) ta.value = gc;
    } catch (e) {}
    ta.addEventListener("input", function() {
      act();
      guardar();
    });
    act();
    $("c-borrar").addEventListener("click", function() {
      ta.value = "";
      act();
      guardar();
      ta.focus();
    });
    $("c-copiar").addEventListener("click", function() {
      copiar(ta.value, this);
    });
  })();
  if ($("b-a")) (function() {
    var a = $("b-a"), b = $("b-b"), err = $("b-error"), ultimo = "a";
    function aBin() {
      var bytes = (new TextEncoder).encode(a.value), l = [];
      for (var i = 0; i < bytes.length; i++) l.push(bytes[i].toString(2).padStart(8, "0"));
      b.value = l.join(op.espacios === "no" ? "" : " ");
      aviso(err, "");
    }
    function aTexto() {
      var v = b.value.trim();
      if (!v) {
        a.value = "";
        aviso(err, "");
        return;
      }
      if (/[^01\s]/.test(v)) {
        aviso(err, T("Eso no parece código binario: tiene que tener solo ceros, unos y espacios."));
        return;
      }
      var grupos = /\s/.test(v) ? v.split(/\s+/) : v.match(/.{1,8}/g);
      if (grupos.some(function(g) {
        return g.length !== 8;
      })) {
        aviso(err, T("Cada grupo tiene que tener 8 dígitos."));
        return;
      }
      try {
        a.value = new TextDecoder("utf-8", {
          fatal: true
        }).decode(new Uint8Array(grupos.map(function(g) {
          return parseInt(g, 2);
        })));
        aviso(err, "");
      } catch (e) {
        aviso(err, T("Esos ceros y unos no forman un texto válido."));
      }
    }
    a.addEventListener("input", function() {
      ultimo = "a";
      aBin();
      if (a.value) usoUnaVez("b", {
        accion: "procesar",
        resultado: "ok",
        opciones: "Sentido: texto a binario"
      });
    });
    b.addEventListener("input", function() {
      ultimo = "b";
      aTexto();
      if (b.value) usoUnaVez("b", {
        accion: "procesar",
        resultado: "ok",
        opciones: "Sentido: binario a texto"
      });
    });
    window.vbAlCambiar = function() {
      if (ultimo === "a") aBin(); else {
        var v = b.value.replace(/\s+/g, "");
        b.value = op.espacios === "no" ? v : (v.match(/.{1,8}/g) || []).join(" ");
      }
    };
    $("b-copiar").addEventListener("click", function() {
      copiar(ultimo === "a" ? b.value : a.value, this);
    });
    $("b-borrar").addEventListener("click", function() {
      a.value = b.value = "";
      aviso(err, "");
      cerrarB();
      a.focus();
    });
    var cerrarB = compartir("b", function() {
      if (!a.value.trim()) {
        (ultimo === "a" ? a : b).focus();
        return "";
      }
      return a.value;
    }, T("Compartir la traducción"));
    a.addEventListener("input", cerrarB);
    b.addEventListener("input", cerrarB);
    recibido(function(t) {
      a.value = t;
      ultimo = "a";
      aBin();
    });
  })();
  if ($("m-a")) (function() {
    var a = $("m-a"), b = $("m-b"), err = $("m-error"), ultimo = "a";
    function tabla(s) {
      var o = {};
      s.split(" ").forEach(function(p) {
        var i = p.indexOf(":");
        o[p.slice(0, i)] = p.slice(i + 1).replace(/\./g, "·").replace(/-/g, "−");
      });
      return o;
    }
    var INT = tabla("A:.- B:-... C:-.-. D:-.. E:. F:..-. G:--. H:.... I:.. J:.--- K:-.- L:.-.. M:-- N:-. O:--- P:.--. Q:--.- R:.-. S:... T:- U:..- V:...- W:.-- X:-..- Y:-.-- Z:--.. " + "0:----- 1:.---- 2:..--- 3:...-- 4:....- 5:..... 6:-.... 7:--... 8:---.. 9:----. .:.-.-.- ,:--..-- ?:..--.. ':.----. !:-.-.-- /:-..-. (:-.--. ):-.--.- &:.-... :::---... ;:-.-.-. =:-...- +:.-.-. _:..--.- \":.-..-. $:...-..- @:.--.-. " + "À:.--.- Å:.--.- Ä:.-.- Æ:.-.- Ą:.-.- Ç:-.-.. Ć:-.-.. Ĉ:-.-.. Đ:..-.. É:..-.. Ę:..-.. È:.-..- Ł:.-..- Ñ:--.-- Ń:--.-- Ö:---. Ø:---. Ó:---. Ś:...-... Ş:.--.. Ź:--..-. Ż:--..- Ü:..-- Ŭ:..-- Ğ:--.-. ß:...--..");
    var CIR = tabla("А:.- Б:-... В:.-- Г:--. Д:-.. Е:. Ё:. Ж:...- З:--.. И:.. Й:.--- К:-.- Л:.-.. М:-- Н:-. О:--- П:.--. Р:.-. С:... Т:- У:..- Ф:..-. Х:.... Ц:-.-. Ч:---. Ш:---- Щ:--.- Ъ:--.-- Ы:-.-- Ь:-..- Э:..-.. Ю:..-- Я:.-.- " + "Є:..-.. І:.. Ї:.---. Ґ:--.");
    var UKR = {
      "И": "−·−−"
    };
    var WAB = tabla("イ:.- ロ:.-.- ハ:-... ニ:-.-. ホ:-.. ヘ:. ト:..-.. チ:..-. リ:--. ヌ:.... ル:-.--. ヲ:.--- ワ:-.- カ:.-.. ヨ:-- タ:-. レ:--- ソ:---. ツ:.--. ネ:--.- ナ:.-. ラ:... ム:- ウ:..- ヰ:.-..- ノ:..-- オ:.-... ク:...- ヤ:.-- マ:-..- " + "ケ:-.-- フ:--.. コ:---- エ:-.--- テ:.-.-- ア:--.-- サ:-.-.- キ:-.-.. ユ:-..-- メ:-...- ミ:..-.- シ:--.-. ヱ:.--.. ヒ:--..- モ:-..-. セ:.---. ス:---.- ン:.-.-. ゛:.. ゜:..--. ー:.--.- 、:.-.-.- 。:.-.-..");
    var KO = tabla("ㄱ:.-.. ㄴ:..-. ㄷ:-... ㄹ:...- ㅁ:-- ㅂ:.-- ㅅ:--. ㅇ:-.- ㅈ:.--. ㅊ:-.-. ㅋ:-..- ㅌ:--.. ㅍ:--- ㅎ:.--- ㅏ:. ㅑ:.. ㅓ:- ㅕ:... ㅗ:.- ㅛ:-. ㅜ:.... ㅠ:.-. ㅡ:-.. ㅣ:..- ㅐ:--.- ㅔ:-.--");
    var PEQ = {
      "ァ": "ア",
      "ィ": "イ",
      "ゥ": "ウ",
      "ェ": "エ",
      "ォ": "オ",
      "ッ": "ツ",
      "ャ": "ヤ",
      "ュ": "ユ",
      "ョ": "ヨ",
      "ヮ": "ワ",
      "ヵ": "カ",
      "ヶ": "ケ"
    };
    var L = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", V = [ "ㅏ", "ㅐ", "ㅑ", "ㅑㅣ", "ㅓ", "ㅔ", "ㅕ", "ㅕㅣ", "ㅗ", "ㅗㅏ", "ㅗㅐ", "ㅗㅣ", "ㅛ", "ㅜ", "ㅜㅓ", "ㅜㅔ", "ㅜㅣ", "ㅠ", "ㅡ", "ㅡㅣ", "ㅣ" ], TT = [ "", "ㄱ", "ㄱㄱ", "ㄱㅅ", "ㄴ", "ㄴㅈ", "ㄴㅎ", "ㄷ", "ㄹ", "ㄹㄱ", "ㄹㅁ", "ㄹㅂ", "ㄹㅅ", "ㄹㅌ", "ㄹㅍ", "ㄹㅎ", "ㅁ", "ㅂ", "ㅂㅅ", "ㅅ", "ㅅㅅ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ" ], DOBLE = {
      "ㄲ": "ㄱㄱ",
      "ㄸ": "ㄷㄷ",
      "ㅃ": "ㅂㅂ",
      "ㅆ": "ㅅㅅ",
      "ㅉ": "ㅈㅈ"
    };
    function jamo(t) {
      return t.replace(/[가-힣]/g, function(c) {
        var i = c.charCodeAt(0) - 44032, l = L[Math.floor(i / 588)];
        return (DOBLE[l] || l) + V[Math.floor(i % 588 / 28)] + TT[i % 28];
      }).replace(/[ㄲㄸㅃㅆㅉ]/g, function(c) {
        return DOBLE[c];
      });
    }
    var LV = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", VOC = V.map(function(v) {
      return v;
    });
    function silabas(l) {
      var out = "", i = 0;
      function vocal(j) {
        for (var k = 2; k >= 1; k--) {
          var v = l.slice(j, j + k).join("");
          var x = VOC.indexOf(v);
          if (x >= 0) return [ x, k ];
        }
        return null;
      }
      function inicial(j) {
        var dos = l.slice(j, j + 2).join("");
        for (var q in DOBLE) if (DOBLE[q] === dos && vocal(j + 2)) return [ LV.indexOf(q), 2 ];
        var x = LV.indexOf(l[j]);
        return x >= 0 && vocal(j + 1) ? [ x, 1 ] : null;
      }
      while (i < l.length) {
        var ini = inicial(i);
        if (!ini) {
          out += l[i];
          i++;
          continue;
        }
        var vo = vocal(i + ini[1]), j = i + ini[1] + vo[1], fin = 0, fl = 0;
        for (var k = 2; k >= 1; k--) {
          var f = l.slice(j, j + k).join(""), x = TT.indexOf(f);
          if (x > 0 && !vocal(j + k) && !(k === 2 && inicial(j + 1))) {
            fin = x;
            fl = k;
            break;
          }
          if (x > 0 && k === 1 && !inicial(j)) {
            fin = x;
            fl = 1;
            break;
          }
        }
        out += String.fromCharCode(44032 + ini[0] * 588 + vo[0] * 28 + fin);
        i = j + fl;
      }
      return out;
    }
    function codigoDe(t) {
      if (op.codigo && op.codigo !== "auto") return op.codigo;
      if (/[぀-ヿ]/.test(t)) return "wabun";
      if (/[가-힣ㄱ-ㆎ]/.test(t)) return "ko";
      if (/[Ѐ-ӿ]/.test(t)) return "cir";
      return "int";
    }
    function codigoDeLectura() {
      if (op.codigo && op.codigo !== "auto") return op.codigo;
      return {
        ja: "wabun",
        ko: "ko",
        ru: "cir",
        uk: "cir"
      }[LANG] || "int";
    }
    function letra(c, cod, uk) {
      if (cod === "cir") {
        var u = c.toUpperCase();
        return uk && UKR[u] || CIR[u] || INT[u] || null;
      }
      if (cod === "wabun") {
        var k = c.replace(/[ぁ-ゖ]/, function(x) {
          return String.fromCharCode(x.charCodeAt(0) + 96);
        });
        k = PEQ[k] || k;
        return WAB[k] || INT[k.toUpperCase()] || null;
      }
      if (cod === "ko") return KO[c] || INT[c.toUpperCase()] || null;
      var U = c.toUpperCase();
      if (INT[U]) return INT[U];
      var base = U.normalize("NFD").replace(/[̀-ͯ]/g, "");
      return INT[base] || null;
    }
    function aMorse(t) {
      var cod = codigoDe(t), uk = /[іїєґІЇЄҐ]/.test(t), falta = false;
      if (cod === "ko") t = jamo(t);
      if (cod === "wabun") t = t.normalize("NFD").replace(/゙/g, "゛").replace(/゚/g, "゜");
      var out = t.trim().split(/\s+/).map(function(w) {
        return Array.from(w).map(function(c) {
          var m = letra(c, cod, uk);
          if (!m) falta = true;
          return m;
        }).filter(Boolean).join(" ");
      }).filter(Boolean).join(" / ");
      return {
        m: out,
        falta: falta
      };
    }
    function aTexto(m) {
      var cod = codigoDeLectura(), inv = {}, tab = cod === "cir" ? CIR : cod === "wabun" ? WAB : cod === "ko" ? KO : INT, k;
      for (k in INT) if (!inv[INT[k]] && /^[A-Z0-9.,?'!\/()&:;=+_"$@]$/.test(k)) inv[INT[k]] = k;
      if (tab !== INT) for (k in tab) if (!inv[tab[k]] || /^[A-Z]$/.test(inv[tab[k]])) {
        if (!(cod === "cir" && (k === "Ё" || k === "Є" || k === "І" || k === "Ї" || k === "Ґ"))) inv[tab[k]] = k;
      }
      var raro = false;
      var norm = m.replace(/[.•∙]/g, "·").replace(/[-_–—]/g, "−");
      var txt = norm.trim().split(/\s*[\/|]\s*|\s{3,}/).map(function(w) {
        var l = w.trim().split(/\s+/).map(function(c) {
          if (!c) return "";
          if (inv[c]) return inv[c];
          raro = true;
          return "?";
        });
        if (cod === "ko") return silabas(l);
        var s = l.join("");
        if (cod === "wabun") s = s.replace(/(.)゛/g, function(x, c) {
          return (c + "゙").normalize("NFC");
        }).replace(/(.)゜/g, function(x, c) {
          return (c + "゚").normalize("NFC");
        });
        return cod === "int" || cod === "cir" ? s.toLowerCase() : s;
      }).join(" ");
      return {
        t: txt,
        raro: raro
      };
    }
    function desdeTexto() {
      var r = aMorse(a.value);
      b.value = r.m;
      aviso(err, r.falta ? T("Algunos caracteres no tienen código morse y se dejaron afuera.") : "");
    }
    function desdeMorse() {
      if (!b.value.trim()) {
        a.value = "";
        aviso(err, "");
        return;
      }
      if (/[^·−.\-_–—•∙\s\/|]/.test(b.value)) {
        aviso(err, T("El código morse tiene que tener solo puntos, rayas, espacios y barras."));
        return;
      }
      var r = aTexto(b.value);
      a.value = r.t;
      aviso(err, r.raro ? T("Algunos grupos no corresponden a ninguna letra y se marcaron con «?».") : "");
    }
    a.addEventListener("input", function() {
      ultimo = "a";
      parar();
      desdeTexto();
      if (a.value) usoUnaVez("m", {
        accion: "procesar",
        resultado: "ok",
        opciones: "Sentido: texto a morse"
      });
    });
    b.addEventListener("input", function() {
      ultimo = "b";
      parar();
      desdeMorse();
      if (b.value) usoUnaVez("m", {
        accion: "procesar",
        resultado: "ok",
        opciones: "Sentido: morse a texto"
      });
    });
    window.vbAlCambiar = function(o) {
      if (o === "codigo") {
        if (ultimo === "a") desdeTexto(); else desdeMorse();
      }
    };
    $("m-copiar").addEventListener("click", function() {
      copiar(ultimo === "a" ? b.value : a.value, this);
    });
    $("m-borrar").addEventListener("click", function() {
      parar();
      a.value = b.value = "";
      aviso(err, "");
      cerrarM();
      a.focus();
    });
    var cerrarM = compartir("m", function() {
      if (!a.value.trim()) {
        (ultimo === "a" ? a : b).focus();
        return "";
      }
      return a.value;
    }, T("Compartir la traducción"));
    a.addEventListener("input", cerrarM);
    b.addEventListener("input", cerrarM);
    recibido(function(t) {
      a.value = t;
      ultimo = "a";
      desdeTexto();
    });
    function pasos() {
      var u = 1.2 / (+op.wpm || 20), l = [], m = b.value.replace(/[.•∙]/g, "·").replace(/[-_–—]/g, "−").trim();
      m.split(/\s*[\/|]\s*/).forEach(function(w, wi) {
        if (wi) l.push([ 0, 4 * u ]);
        w.split(/\s+/).forEach(function(c, ci) {
          if (ci) l.push([ 0, 2 * u ]);
          Array.from(c).forEach(function(s, si) {
            if (si) l.push([ 0, u ]);
            l.push([ 1, (s === "−" ? 3 : 1) * u ]);
          });
          l.push([ 0, u ]);
        });
      });
      return l;
    }
    var ctx = null, sonando = null, foco = $("m-foco"), luzT = [], bE = $("m-escuchar"), bL = $("m-luz"), TE = bE.textContent, TL = bL.textContent;
    function parar() {
      if (sonando) {
        try {
          sonando.stop();
        } catch (e) {}
        sonando = null;
      }
      luzT.forEach(clearTimeout);
      luzT = [];
      foco.classList.remove("on");
      foco.hidden = true;
      bE.textContent = TE;
      bL.textContent = TL;
    }
    bE.addEventListener("click", function() {
      if (sonando) {
        parar();
        return;
      }
      parar();
      var l = pasos();
      if (!l.length) {
        a.focus();
        return;
      }
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext);
      var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + .05, f = .004;
      o.frequency.value = +op.tono || 650;
      o.type = "sine";
      g.gain.value = 0;
      o.connect(g);
      g.connect(ctx.destination);
      l.forEach(function(p) {
        if (p[0]) {
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(.5, t + f);
          g.gain.setValueAtTime(.5, t + p[1] - f);
          g.gain.linearRampToValueAtTime(0, t + p[1]);
        }
        t += p[1];
      });
      o.start();
      o.stop(t + .05);
      sonando = o;
      bE.textContent = T("Parar");
      o.onended = function() {
        if (sonando === o) {
          sonando = null;
          bE.textContent = TE;
        }
      };
      contar({
        accion: "procesar",
        resultado: "ok",
        opciones: "Acción: escuchar"
      });
    });
    bL.addEventListener("click", function() {
      if (luzT.length) {
        parar();
        return;
      }
      parar();
      var l = pasos();
      if (!l.length) {
        a.focus();
        return;
      }
      foco.hidden = false;
      bL.textContent = T("Parar");
      var t = 300;
      l.forEach(function(p) {
        var on = p[0];
        luzT.push(setTimeout(function() {
          foco.classList.toggle("on", !!on);
        }, t));
        t += p[1] * 1e3;
      });
      luzT.push(setTimeout(function() {
        parar();
      }, t + 400));
      contar({
        accion: "procesar",
        resultado: "ok",
        opciones: "Acción: luz"
      });
    });
    $("m-audio").addEventListener("click", function() {
      var l = pasos();
      if (!l.length) {
        a.focus();
        return;
      }
      var sr = 22050, f = +op.tono || 650, total = .3 + l.reduce(function(s, p) {
        return s + p[1];
      }, 0), n = Math.ceil(total * sr), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), t = .15, x = 0;
      function str(o, s) {
        for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
      }
      str(0, "RIFF");
      v.setUint32(4, 36 + n * 2, true);
      str(8, "WAVE");
      str(12, "fmt ");
      v.setUint32(16, 16, true);
      v.setUint16(20, 1, true);
      v.setUint16(22, 1, true);
      v.setUint32(24, sr, true);
      v.setUint32(28, sr * 2, true);
      v.setUint16(32, 2, true);
      v.setUint16(34, 16, true);
      str(36, "data");
      v.setUint32(40, n * 2, true);
      var on = new Uint8Array(n);
      l.forEach(function(p) {
        var i0 = Math.round(t * sr), i1 = Math.round((t + p[1]) * sr);
        if (p[0]) for (var i = i0; i < i1 && i < n; i++) on[i] = 1;
        t += p[1];
      });
      var amp = 0, rampa = 1 / (.004 * sr);
      for (var i = 0; i < n; i++) {
        amp = on[i] ? Math.min(1, amp + rampa) : Math.max(0, amp - rampa);
        x = Math.sin(2 * Math.PI * f * i / sr) * amp * .5;
        v.setInt16(44 + i * 2, x * 32767, true);
      }
      Signo.bajar(new Blob([ buf ], {
        type: "audio/wav"
      }), archivo("codigo-morse") + ".wav");
      contar({
        accion: "procesar",
        resultado: "ok",
        opciones: "Acción: descargar audio"
      });
    });
  })();
  if ($("v-texto")) (function() {
    var ta = $("v-texto"), lect = $("v-lectura"), av = $("v-aviso"), bLeer = $("v-leer"), bPausa = $("v-pausa"), bParar = $("v-parar"), caja = $("v-voces");
    var S = window.speechSynthesis, voces = [], voz = null, TP = bPausa.textContent;
    if (!S) {
      aviso(av, T("Tu navegador no puede leer en voz alta. Probá con otro, como Chrome, Edge o Safari."));
      bLeer.disabled = true;
      return;
    }
    function calidad(v) {
      var n = v.name;
      if (/natural|neural/i.test(n)) return 0;
      if (/^google/i.test(n) || /premium|enhanced|mejorada/i.test(n)) return 1;
      return v.localService === false ? 2 : 3;
    }
    function codigo(v) {
      var c = v.lang.toLowerCase().replace("_", "-").split("-")[0];
      return c === "in" ? "id" : c === "cmn" ? "zh" : c;
    }
    function mostrar() {
      caja.querySelector(".desp-valor").textContent = vozCorta(voz) + (/\bfemale\b/i.test(voz.name) ? " ♀" : /\bmale\b/i.test(voz.name) ? " ♂" : "") + " · " + idiomaCorto(voz.lang);
      marcado = clave(voz.lang);
      armarPanel();
    }
    function vozCorta(v) {
      var n = v.name.replace(/^(Microsoft|Google|Apple)\s+/i, "").replace(/\s*[-–(].*$/, "").replace(/\s+Online.*$/i, "").trim();
      if (/^google/i.test(v.name)) n = "Google";
      return n || v.name;
    }
    function clave(l) {
      return l.replace("_", "-");
    }
    function region(l) {
      var p = clave(l).split("-");
      return p[1] ? p[1].toUpperCase() : "";
    }
    function idiomaCorto(l) {
      var c = codigo({
        lang: l
      }), nom = c;
      try {
        nom = new Intl.DisplayNames([ c ], {
          type: "language"
        }).of(c) || c;
      } catch (e) {}
      nom = nom.charAt(0).toLocaleUpperCase(c) + nom.slice(1);
      var mismas = voces.filter(function(v) {
        return codigo(v) === c;
      }).map(function(v) {
        return region(v.lang);
      });
      var varias = mismas.filter(function(r, k) {
        return mismas.indexOf(r) === k;
      }).length > 1;
      return varias && region(l) ? nom + " · " + region(l) : nom;
    }
    function bandera(l) {
      var r = region(l).toLowerCase();
      return r ? "/img/paises/" + r + ".svg" : "/img/banderas/" + codigo({
        lang: l
      }) + ".svg";
    }
    var marcado = "";
    function armarPanel() {
      var panel = caja.querySelector(".vp");
      if (!panel) return;
      var grupos = [], vistos = {};
      voces.forEach(function(v) {
        var k = clave(v.lang);
        if (!vistos[k]) {
          vistos[k] = 1;
          grupos.push(k);
        }
      });
      if (!marcado || !vistos[marcado]) marcado = clave(voz.lang);
      var gi = panel.querySelector(".vp-idiomas"), gv = panel.querySelector(".vp-voces");
      gi.innerHTML = "";
      gv.innerHTML = "";
      grupos.forEach(function(k) {
        var b = d.createElement("button");
        b.type = "button";
        b.className = "vp-idioma";
        b.dataset.k = k;
        if (k === marcado) b.classList.add("on");
        if (k === clave(voz.lang)) b.classList.add("actual");
        var img = d.createElement("img");
        img.src = bandera(k);
        img.alt = "";
        img.width = 22;
        img.height = 22;
        img.loading = "lazy";
        img.onerror = function() {
          this.style.visibility = "hidden";
        };
        var sp = d.createElement("span"), nom = idiomaCorto(k), pr = nom.split(" · ");
        sp.textContent = pr[0];
        if (pr[1]) {
          var rg = d.createElement("small");
          rg.textContent = pr[1];
          sp.appendChild(rg);
        }
        b.appendChild(img);
        b.appendChild(sp);
        gi.appendChild(b);
      });
      var delGrupo = voces.filter(function(v) {
        return clave(v.lang) === marcado;
      }), cortos = {};
      delGrupo.forEach(function(v) {
        var k = vozCorta(v) + (v.localService === false ? "*" : "");
        cortos[k] = (cortos[k] || 0) + 1;
      });
      function distinto(v) {
        var k = vozCorta(v) + (v.localService === false ? "*" : "");
        if (cortos[k] < 2) return "";
        var mias = v.name.split(/[\s\-()]+/), otras = {};
        delGrupo.forEach(function(o) {
          if (o !== v && vozCorta(o) === vozCorta(v)) o.name.split(/[\s\-()]+/).forEach(function(t) {
            otras[t] = 1;
          });
        });
        return mias.filter(function(t) {
          return t && !otras[t];
        }).map(function(t) {
          return /^female$/i.test(t) ? "♀" : /^male$/i.test(t) ? "♂" : t;
        }).join(" ");
      }
      voces.forEach(function(v, i) {
        if (clave(v.lang) !== marcado) return;
        var b = d.createElement("button");
        b.type = "button";
        b.className = "vp-voz";
        b.dataset.v = i;
        b.setAttribute("role", "option");
        b.setAttribute("aria-selected", String(v === voz));
        b.innerHTML = "<span></span>" + (v.localService === false ? "<small></small>" : "");
        var dif = distinto(v);
        b.firstChild.textContent = vozCorta(v) + (dif ? " " + dif : "");
        if (b.lastChild.tagName === "SMALL") b.lastChild.textContent = T("en línea");
        gv.appendChild(b);
      });
    }
    caja.addEventListener("click", function(e) {
      var bi = e.target.closest(".vp-idioma"), bv = e.target.closest(".vp-voz");
      if (bi) {
        e.stopPropagation();
        marcado = bi.dataset.k;
        armarPanel();
        return;
      }
      if (bv) {
        voz = voces[+bv.dataset.v];
        aMano = true;
        try {
          localStorage.setItem("vb-voz", voz.name);
        } catch (x) {}
        mostrar();
      } else if (e.target.closest(".vp")) e.stopPropagation();
    });
    function nombreVoz(v) {
      var n = v.name.replace(/^(Microsoft|Google)\s+/, "");
      return n + " · " + v.lang + (v.localService === false ? " · " + T("en línea") : "");
    }
    var detector = null;
    function cargarDetector() {
      if (detector) return;
      detector = d.createElement("script");
      detector.src = "/vendor/franc.min.js";
      detector.async = true;
      d.head.appendChild(detector);
    }
    ta.addEventListener("input", cargarDetector);
    ta.addEventListener("focus", cargarDetector);
    var aMano = false;
    function vozDelTexto(t) {
      if (!window.VB_idioma || !voz || aMano) return;
      if ((t.match(/\p{L}/gu) || []).length < 40 && !/(?!\p{Script=Latin})\p{L}/u.test(t)) return;
      var l = window.VB_idioma(t, codigo(voz));
      if (!l || l === codigo(voz)) return;
      var c = voces.filter(function(v) {
        return codigo(v) === l;
      }).sort(function(x, y) {
        return calidad(x) - calidad(y) || x.name.localeCompare(y.name);
      });
      if (c.length) {
        voz = c[0];
        mostrar();
      }
    }
    function notaVoces() {
      var n = $("v-nota-voces"), hay = voces.some(function(v) {
        return v.localService === false;
      });
      if (!hay) {
        if (n) n.hidden = true;
        return;
      }
      if (!n) {
        n = d.createElement("p");
        n.id = "v-nota-voces";
        n.className = "gen-ayuda";
        caja.parentNode.insertBefore(n, caja.nextSibling);
      }
      n.textContent = T("Las voces marcadas «en línea» funcionan en servidores de terceros: el texto se envía allá para que lo lean. Las demás voces funcionan en tu equipo.");
      n.hidden = false;
    }
    function armar() {
      voces = S.getVoices().slice();
      if (!voces.length) return;
      notaVoces();
      var pref = LANG.toLowerCase();
      var idioma = function(v) {
        return v.lang.toLowerCase().replace("_", "-").indexOf(pref) === 0 ? 0 : 1;
      };
      voces.sort(function(x, y) {
        return idioma(x) - idioma(y) || (idioma(x) ? x.lang.localeCompare(y.lang) : 0) || calidad(x) - calidad(y) || x.name.localeCompare(y.name);
      });
      var guardada = null;
      try {
        guardada = localStorage.getItem("vb-voz");
      } catch (e) {}
      var elegida = voz && voces.indexOf(voz) >= 0 ? voz : voces.filter(function(v) {
        return v.name === guardada && !idioma(v);
      })[0] || voces[0];
      voz = elegida;
      if (guardada && voz && voz.name === guardada) aMano = true;
      caja.innerHTML = '<button type="button" class="desp-boton" aria-expanded="false"><span class="desp-texto"><span class="desp-rotulo">' + T("Voz") + '</span> <span class="desp-valor" data-no-traducir=""></span></span>' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button>' + '<div class="desp-lista vp" role="dialog" hidden data-no-traducir=""><div class="vp-idiomas"></div><div class="vp-voces" role="listbox"></div></div>';
      Signo.desp(caja, function() {});
      mostrar();
      if (!voces.some(function(v) {
        return v.lang.toLowerCase().indexOf(pref) === 0;
      })) aviso(av, T("Tu navegador no tiene voces en el idioma de esta página. Podés elegir otra voz o instalar la de tu idioma desde la configuración de tu sistema."));
    }
    armar();
    if (S.addEventListener) S.addEventListener("voiceschanged", armar); else S.onvoiceschanged = armar;
    var partes = [], idx = 0, base = 0, palabrasEl = [], leyendo = false;
    function trozos(t) {
      var out = [], pos = 0, ors = segO ? Array.from(segO.segment(t)).map(function(s) {
        return s.segment;
      }) : t.match(/[^.!?。！？\n]+[.!?。！？\n]*/g) || [ t ];
      ors.forEach(function(o) {
        while (o.length > 220) {
          var c = o.lastIndexOf(" ", 220);
          if (c < 80) c = 220;
          out.push([ pos, o.slice(0, c) ]);
          pos += c;
          o = o.slice(c);
        }
        if (o) {
          out.push([ pos, o ]);
          pos += o.length;
        }
      });
      return out.filter(function(p) {
        return p[1].trim();
      });
    }
    function pintar(t) {
      lect.textContent = "";
      palabrasEl = [];
      var re = /\S+/g, m, ult = 0;
      while (m = re.exec(t)) {
        if (m.index > ult) lect.appendChild(d.createTextNode(t.slice(ult, m.index)));
        var s = d.createElement("span");
        s.textContent = m[0];
        s.dataset.i = m.index;
        lect.appendChild(s);
        palabrasEl.push(s);
        ult = m.index + m[0].length;
      }
      if (ult < t.length) lect.appendChild(d.createTextNode(t.slice(ult)));
    }
    var marcada = null;
    function marcar(pos) {
      var el = null;
      for (var i = 0; i < palabrasEl.length; i++) {
        if (+palabrasEl[i].dataset.i <= pos) el = palabrasEl[i]; else break;
      }
      if (marcada) marcada.replaceWith(marcada.firstChild);
      marcada = null;
      if (el) {
        var mk = d.createElement("mark");
        el.parentNode.insertBefore(mk, el);
        mk.appendChild(el);
        marcada = mk;
        var r = mk.offsetTop - lect.offsetTop;
        if (r < lect.scrollTop || r > lect.scrollTop + lect.clientHeight - 40) lect.scrollTop = r - 40;
      }
    }
    function fin() {
      leyendo = false;
      S.cancel();
      lect.hidden = true;
      ta.hidden = false;
      bPausa.disabled = bParar.disabled = true;
      bPausa.textContent = TP;
      bLeer.disabled = false;
      if (marcada) {
        marcada.replaceWith(marcada.firstChild);
        marcada = null;
      }
    }
    function siguiente() {
      if (!leyendo) return;
      if (idx >= partes.length) {
        fin();
        return;
      }
      var p = partes[idx], u = new SpeechSynthesisUtterance(p[1]);
      if (voz) {
        u.voice = voz;
        u.lang = voz.lang;
      }
      u.rate = +(op.vel || 1);
      u.pitch = +(op.tono || 1);
      u.onboundary = function(e) {
        if (e.name === "word" || e.name === undefined) marcar(p[0] + e.charIndex);
      };
      u.onstart = function() {
        marcar(p[0]);
      };
      u.onend = function() {
        idx++;
        siguiente();
      };
      u.onerror = function(e) {
        if (e.error !== "interrupted" && e.error !== "canceled") {
          aviso(av, T("No se pudo leer con esa voz. Probá con otra."));
          fin();
        }
      };
      S.speak(u);
    }
    bLeer.addEventListener("click", function() {
      var t = ta.value;
      if (!t.trim()) {
        ta.focus();
        return;
      }
      vozDelTexto(t);
      S.cancel();
      partes = trozos(t);
      idx = 0;
      leyendo = true;
      pintar(t);
      lect.style.height = ta.offsetHeight + "px";
      ta.hidden = true;
      lect.hidden = false;
      lect.scrollTop = 0;
      bLeer.disabled = true;
      bPausa.disabled = bParar.disabled = false;
      siguiente();
      contar({
        accion: "procesar",
        resultado: "ok",
        opciones: "Voz: " + (voz ? voz.localService === false ? "en línea" : "del sistema" : "por defecto")
      });
    });
    bPausa.addEventListener("click", function() {
      if (S.paused) {
        S.resume();
        bPausa.textContent = TP;
      } else {
        S.pause();
        bPausa.textContent = T("Seguir");
      }
    });
    bParar.addEventListener("click", fin);
    window.addEventListener("pagehide", function() {
      S.cancel();
    });
  })();
  if ($("l-generar")) (function() {
    var W = ("lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi " + "aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt " + "mollit anim id est laborum curabitur pretium tincidunt lacus nunc vitae nibh aliquam erat volutpat mauris ac tellus sapien pellentesque habitant morbi tristique senectus netus malesuada fames turpis " + "egestas vestibulum ante primis faucibus orci luctus ultrices posuere cubilia curae donec quam felis ultricies nec pellentesque eu pretium sem nulla consequat massa vivamus elementum semper nisi " + "aenean vulputate eleifend tellus leo ligula porttitor accumsan dapibus integer tincidunt cras dapibus viverra feugiat phasellus vel augue condimentum rhoncus quisque rutrum etiam ultricies nam " + "eget dui maecenas tempus metus varius laoreet odio justo hendrerit lobortis suscipit fringilla").split(" ");
    var INI = "Lorem ipsum dolor sit amet, consectetur adipiscing elit";
    function az(n) {
      var a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] % n;
    }
    function palabra() {
      return W[az(W.length)];
    }
    function oracion(min, max) {
      var n = min + az(max - min + 1), l = [];
      for (var i = 0; i < n; i++) l.push(palabra());
      if (n > 7 && az(2)) l[2 + az(n - 4)] += ",";
      var s = l.join(" ");
      return s[0].toUpperCase() + s.slice(1) + ".";
    }
    function generar() {
      var n = Math.max(1, Math.min(+$("l-cant").value || 1, op.unidad === "w" ? 1e3 : 100)), u = op.unidad || "p", ini = op.inicio !== "no", out;
      $("l-cant").value = n;
      if (u === "w") {
        var l = [];
        for (var i = 0; i < n; i++) l.push(palabra());
        if (ini) l = INI.replace(",", "").toLowerCase().split(" ").concat(l).slice(0, n);
        var s = l.join(" ");
        out = [ s[0].toUpperCase() + s.slice(1) + "." ];
      } else if (u === "o") {
        var o = [];
        for (var j = 0; j < n; j++) o.push(oracion(6, 14));
        if (ini) o[0] = INI + ".";
        out = [ o.join(" ") ];
      } else {
        out = [];
        for (var k = 0; k < n; k++) {
          var p = [], m = 4 + az(4);
          for (var q = 0; q < m; q++) p.push(oracion(6, 15));
          if (ini && !k) p[0] = INI + ".";
          out.push(p.join(" "));
        }
      }
      $("l-salida").value = op.formato === "html" ? out.map(function(p) {
        return "<p>" + p + "</p>";
      }).join("\n") : out.join("\n\n");
    }
    $("l-generar").addEventListener("click", function() {
      generar();
      contar({
        accion: "procesar",
        resultado: "ok",
        n: +$("l-cant").value
      });
    });
    $("l-copiar").addEventListener("click", function() {
      if (!$("l-salida").value) generar();
      copiar($("l-salida").value, this);
    });
    $("l-cant").addEventListener("change", generar);
    window.vbAlCambiar = generar;
    generar();
  })();
  if ($("t-entrada")) (function() {
    var NOMBRES = {
      cs: "Čeština",
      de: "Deutsch",
      en: "English",
      es: "Español",
      fr: "Français",
      hi: "हिन्दी",
      id: "Bahasa Indonesia",
      it: "Italiano",
      ja: "日本語",
      ko: "한국어",
      nl: "Nederlands",
      pl: "Polski",
      pt: "Português",
      ru: "Русский",
      sk: "Slovenčina",
      sv: "Svenska",
      tr: "Türkçe",
      uk: "Українська",
      zh: "中文"
    };
    var ORDEN = [ "id", "cs", "de", "en", "es", "fr", "it", "nl", "pl", "pt", "sk", "sv", "tr", "ru", "uk", "hi", "zh", "ja", "ko" ];
    var marco = $("t-texto"), caja = d.createElement("div");
    caja.className = "vb-meca-lineas";
    marco.appendChild(caja);
    var idioma = NOMBRES[LANG] ? LANG : "en", ent = $("t-entrada"), reloj = $("t-reloj"), vivo = $("t-vivo"), res = $("t-res");
    var cj = $("t-idiomas");
    cj.innerHTML = '<button type="button" class="desp-boton" aria-expanded="false"><span class="desp-texto"><span class="desp-rotulo">' + T("Idioma del texto") + '</span> <span class="desp-valor" data-no-traducir=""></span></span>' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button>' + '<div class="desp-lista vp vp-solo" role="listbox" hidden data-no-traducir=""><div class="vp-idiomas">' + ORDEN.map(function(l) {
      return '<button type="button" class="vp-idioma" role="option" data-v="' + l + '" aria-selected="' + (l === idioma) + '">' + '<img src="/img/banderas/' + l + '.svg" alt="" width="22" height="22" loading="lazy"><span>' + (l === "id" ? "Indonesia" : NOMBRES[l]) + "</span></button>";
    }).join("");
    cj.querySelector(".desp-valor").textContent = NOMBRES[idioma];
    Signo.desp(cj, function() {});
    cj.addEventListener("click", function(e) {
      var b = e.target.closest(".vp-idioma");
      if (b) {
        idioma = b.dataset.v;
        cj.querySelector(".desp-valor").textContent = NOMBRES[idioma];
        [].forEach.call(cj.querySelectorAll(".vp-idioma"), function(x) {
          x.setAttribute("aria-selected", String(x === b));
        });
        preparar();
      } else if (e.target.closest(".vp")) e.stopPropagation();
    });
    var CPM = function() {
      return idioma === "zh" || idioma === "ja" || idioma === "ko";
    };
    var objetivo = [], spans = [], inicio = 0, timer = 0, terminado = false, textos = null;
    function cargar() {
      return textos ? Promise.resolve(textos) : new Promise(function(ok) {
        var s = d.createElement("script");
        s.src = "/js/meca-textos.js?v=1";
        s.onload = function() {
          textos = window.VB_MECA || {};
          ok(textos);
        };
        s.onerror = function() {
          textos = {};
          ok(textos);
        };
        d.head.appendChild(s);
      });
    }
    function mezclar(l) {
      l = l.slice();
      for (var i = l.length - 1; i > 0; i--) {
        var a = new Uint32Array(1);
        crypto.getRandomValues(a);
        var j = a[0] % (i + 1), t = l[i];
        l[i] = l[j];
        l[j] = t;
      }
      return l;
    }
    function dur() {
      return +(op.dur || 60);
    }
    function mmss(s) {
      return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    }
    function preparar() {
      clearInterval(timer);
      timer = 0;
      inicio = 0;
      terminado = false;
      ent.value = "";
      ent.disabled = true;
      res.hidden = true;
      marco.classList.remove("listo");
      vivo.textContent = "";
      reloj.textContent = mmss(dur());
      cargar().then(function(tx) {
        var l = tx[idioma] || tx.en || [ "The quick brown fox jumps over the lazy dog." ], sep = CPM() && idioma !== "ko" ? "" : " ", t = "";
        while (t.length < dur() * 14) t += (t ? sep : "") + mezclar(l).join(sep);
        objetivo = grafemas(t);
        caja.textContent = "";
        spans = objetivo.map(function(c) {
          var s = d.createElement("span");
          s.textContent = c;
          caja.appendChild(s);
          return s;
        });
        caja.scrollTop = 0;
        ent.disabled = false;
        marcar();
      });
    }
    window.vbAlCambiar = function(o) {
      if (o === "dur") preparar();
    };
    function marcar() {
      var e = grafemas(ent.value), bien = 0;
      for (var i = 0; i < spans.length; i++) {
        var s = spans[i], c = "";
        if (i < e.length) {
          c = e[i] === objetivo[i] ? "b" : "m";
          if (c === "b") bien++;
        } else if (i === e.length) c = "c";
        if (s.className !== c) s.className = c;
        if (i > e.length + 400) break;
      }
      var cur = spans[Math.min(e.length, spans.length - 1)];
      if (cur) {
        var lh = parseFloat(getComputedStyle(caja).lineHeight) || 36, top = cur.offsetTop, n = Math.round(top / lh);
        caja.scrollTop = Math.max(0, n - 1) * lh;
      }
      return {
        bien: bien,
        total: e.length
      };
    }
    function velocidad(bien, seg) {
      var min = Math.max(seg, 1) / 60;
      return Math.round((CPM() ? bien : bien / 5) / min);
    }
    ent.addEventListener("input", function() {
      if (terminado) return;
      var r = marcar();
      if (!inicio && r.total) {
        inicio = performance.now();
        timer = setInterval(function() {
          var pas = (performance.now() - inicio) / 1e3, q = Math.max(0, Math.ceil(dur() - pas)), rr = marcar();
          reloj.textContent = mmss(q);
          vivo.textContent = F(CPM() ? "{0} caracteres por minuto" : "{0} palabras por minuto", velocidad(rr.bien, pas));
          if (pas >= dur()) terminar();
        }, 250);
      }
      if (r.total >= objetivo.length) terminar();
    });
    ent.addEventListener("paste", function(e) {
      e.preventDefault();
    });
    ent.addEventListener("drop", function(e) {
      e.preventDefault();
    });
    function terminar() {
      if (terminado) return;
      terminado = true;
      clearInterval(timer);
      ent.disabled = true;
      marco.classList.add("listo");
      var pas = Math.min(dur(), (performance.now() - inicio) / 1e3), r = marcar(), v = velocidad(r.bien, pas), prec = r.total ? Math.round(r.bien / r.total * 100) : 0;
      reloj.textContent = mmss(0);
      vivo.textContent = "";
      var clave = "vb-meca-" + idioma + "-" + dur(), mejor = 0;
      try {
        mejor = +localStorage.getItem(clave) || 0;
        if (v > mejor) {
          mejor = v;
          localStorage.setItem(clave, v);
        }
      } catch (e) {
        mejor = v;
      }
      $("t-ppm").textContent = num(v);
      $("t-unidad").textContent = CPM() ? T("caracteres por minuto") : T("palabras por minuto");
      $("t-prec").textContent = prec + " %";
      $("t-mejor").textContent = num(mejor);
      res.hidden = false;
      $("t-grafico").hidden = true;
      if (Signo.expandir) Signo.expandir(res);
      contar({
        accion: "procesar",
        resultado: "ok",
        opciones: "Idioma: " + idioma + " · Duración: " + dur() + " s"
      });
      if (pas >= dur() - .5 && r.total) enviar(v);
    }
    function enviar(v) {
      var LOCAL = location.protocol === "file:" || /^(localhost|127\.)/.test(location.hostname);
      if (LOCAL || navigator.onLine === false) return;
      var paso = CPM() ? 30 : 10, rango = Math.min(10, Math.floor(v / paso));
      Signo.tokenEn($("t-ts")).then(function(tk) {
        if (tk === "") return null;
        return fetch("/api/meca", {
          method: "POST",
          headers: {
            "content-type": "application/json"
          },
          body: JSON.stringify({
            rango: rango,
            idioma: idioma,
            dur: dur(),
            token: tk
          })
        }).then(function(x) {
          return x.ok ? x.json() : null;
        });
      }).then(function(j) {
        if (j && j.ok) grafico(j.barras, rango, paso);
      }).catch(function() {});
    }
    function grafico(barras, mio, paso) {
      var total = barras.reduce(function(s, n) {
        return s + n;
      }, 0);
      if (total < 100) return;
      var debajo = 0;
      for (var i = 0; i < mio; i++) debajo += barras[i];
      var max = Math.max.apply(null, barras) || 1;
      $("t-supera").textContent = F("Escribís más rápido que el {0} % de las personas que hicieron esta prueba.", Math.round(debajo / total * 100));
      $("t-barras").innerHTML = barras.map(function(n, i) {
        var et = i === 10 ? paso * 10 + "+" : i * paso + "–" + (i + 1) * paso;
        return '<div class="vb-barra' + (i === mio ? " tuyo" : "") + '" title="' + num(n) + '"><i style="height:' + Math.round(n / max * 100) + '%"></i><small>' + et + "</small></div>";
      }).join("");
      $("t-grafico").hidden = false;
    }
    $("t-reiniciar").addEventListener("click", function() {
      preparar();
      ent.focus();
    });
    preparar();
  })();
  if ($("f-texto")) (function() {
    function rango(mayus, minus, dig, exc) {
      return function(c) {
        if (exc && exc[c]) return exc[c];
        var k = c.charCodeAt(0);
        if (mayus && k >= 65 && k <= 90) return String.fromCodePoint(mayus + k - 65);
        if (minus && k >= 97 && k <= 122) return String.fromCodePoint(minus + k - 97);
        if (dig && k >= 48 && k <= 57) return String.fromCodePoint(dig + k - 48);
        return c;
      };
    }
    function mapa(de, a) {
      var o = {}, A = Array.from(a);
      Array.from(de).forEach(function(c, i) {
        o[c] = A[i];
      });
      return function(c) {
        return o[c] || c;
      };
    }
    var ABC = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    var ESTILOS = [ [ "Negrita", rango(119808, 119834, 120782) ], [ "Cursiva", rango(119860, 119886, 0, {
      h: "ℎ"
    }) ], [ "Negrita cursiva", rango(119912, 119938) ], [ "Manuscrita", rango(119964, 119990, 0, {
      B: "ℬ",
      E: "ℰ",
      F: "ℱ",
      H: "ℋ",
      I: "ℐ",
      L: "ℒ",
      M: "ℳ",
      R: "ℛ",
      e: "ℯ",
      g: "ℊ",
      o: "ℴ"
    }) ], [ "Manuscrita negrita", rango(120016, 120042) ], [ "Gótica", rango(120068, 120094, 0, {
      C: "ℭ",
      H: "ℌ",
      I: "ℑ",
      R: "ℜ",
      Z: "ℨ"
    }) ], [ "Gótica negrita", rango(120172, 120198) ], [ "Doble trazo", rango(120120, 120146, 120792, {
      C: "ℂ",
      H: "ℍ",
      N: "ℕ",
      P: "ℙ",
      Q: "ℚ",
      R: "ℝ",
      Z: "ℤ"
    }) ], [ "Sin serifa negrita", rango(120276, 120302, 120812) ], [ "Máquina de escribir", rango(120432, 120458, 120822) ], [ "Burbujas", rango(9398, 9424, 0, {
      0: "⓪",
      1: "①",
      2: "②",
      3: "③",
      4: "④",
      5: "⑤",
      6: "⑥",
      7: "⑦",
      8: "⑧",
      9: "⑨"
    }) ], [ "Burbujas negras", function(c) {
      var k = c.toUpperCase().charCodeAt(0);
      return k >= 65 && k <= 90 ? String.fromCodePoint(127312 + k - 65) : c;
    } ], [ "Cuadrados", function(c) {
      var k = c.toUpperCase().charCodeAt(0);
      return k >= 65 && k <= 90 ? String.fromCodePoint(127280 + k - 65) : c;
    } ], [ "Cuadrados negros", function(c) {
      var k = c.toUpperCase().charCodeAt(0);
      return k >= 65 && k <= 90 ? String.fromCodePoint(127344 + k - 65) : c;
    } ], [ "Pequeñas", function(f) {
      return function(c) {
        return f(c.toLowerCase());
      };
    }(mapa(ABC.slice(0, 26), "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ")) ], [ "Superíndice", function(f, g) {
      return function(c) {
        var x = g(c);
        return x !== c ? x : f(c.toLowerCase());
      };
    }(mapa(ABC.slice(0, 26) + "0123456789", "ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖqʳˢᵗᵘᵛʷˣʸᶻ⁰¹²³⁴⁵⁶⁷⁸⁹"), mapa("ABDEGHIJKLMNOPRTUVW", "ᴬᴮᴰᴱᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾᴿᵀᵁⱽᵂ")) ], [ "Ancho completo", function(c) {
      var k = c.charCodeAt(0);
      return c === " " ? "　" : k >= 33 && k <= 126 ? String.fromCharCode(k + 65248) : c;
    } ], [ "Tachado", "̶" ], [ "Subrayado", "̲" ], [ "Doble subrayado", "̳" ], [ "Al revés", "reves" ], [ "Espejo", "espejo" ] ];
    var REVES = mapa("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?'\"()[]{}<>&_", "ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz∀ꓭƆꓷƎℲ⅁HIſꓘ⅂WNOԀΌꓤS⊥∩ΛMX⅄Z0⇂↊↋ߤϛ9ㄥ86˙'¡¿,„)(][}{><⅋‾");
    var ESPEJO = mapa("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ()[]{}<>?", "ɒdɔbɘʇϱʜiįʞlmnoqpɿƨƚυvwxγzAꓭƆꓷƎꟻӘHIႱꓘ⅃MИOꟼϘЯƧTUVWXYƸ)(][}{><⸮");
    function aplicar(t, e) {
      var f = e[1];
      if (f === "reves") return Array.from(t).map(REVES).reverse().join("");
      if (f === "espejo") return Array.from(t).map(ESPEJO).reverse().join("");
      var out = "";
      Array.from(t.normalize("NFD")).forEach(function(c) {
        if (typeof f === "string") {
          out += c + (/\s|[̀-ͯ]/.test(c) ? "" : f);
          return;
        }
        out += /[̀-ͯ]/.test(c) ? c : f(c);
      });
      return out.normalize("NFC");
    }
    var ent = $("f-texto"), ul = $("f-lista");
    function lista() {
      var t = ent.value || T("Escribí tu texto");
      ul.innerHTML = "";
      ESTILOS.concat([ [ "Carácter invisible", null ] ]).forEach(function(e) {
        var li = d.createElement("li"), m = d.createElement("div"), b = d.createElement("button");
        m.className = "vb-muestra";
        var val = e[1] === null ? "ㅤ" : aplicar(t, e);
        if (e[1] === null) {
          m.innerHTML = "<small></small>";
          m.querySelector("small").textContent = T("Para dejar un nombre o un mensaje en blanco");
        } else {
          m.textContent = val;
          var sm = d.createElement("small");
          sm.textContent = T(e[0]);
          m.insertBefore(sm, m.firstChild);
        }
        b.type = "button";
        b.textContent = T("Copiar");
        b.setAttribute("aria-label", F("Copiar: {0}", T(e[0])));
        b.addEventListener("click", function() {
          copiar(val, b);
          usoUnaVez("f-" + e[0], {
            accion: "procesar",
            resultado: "ok",
            opciones: "Estilo: " + e[0]
          });
        });
        li.appendChild(m);
        li.appendChild(b);
        ul.appendChild(li);
      });
    }
    ent.addEventListener("input", lista);
    lista();
  })();
  if ($("n-texto")) (function() {
    var ed = $("n-texto"), cu = $("n-cuenta"), gu = $("n-guardado"), CL = "vb-bloc-html", VIEJA = "vb-bloc", t0 = 0;
    var barra = d.querySelector(".nb-barra"), grupoTabla = d.querySelector(".nb-tabla");
    var PERMITIDAS = {
      P: 1,
      H2: 1,
      H3: 1,
      B: 1,
      I: 1,
      UL: 1,
      OL: 1,
      LI: 1,
      TABLE: 1,
      TR: 1,
      TD: 1,
      BR: 1
    };
    var CAMBIO = {
      STRONG: "B",
      EM: "I",
      H1: "H2",
      H4: "H3",
      H5: "H3",
      H6: "H3",
      TH: "TD",
      DIV: "P"
    };
    var BLOQUE = /^(P|H2|H3|UL|OL|TABLE)$/;
    function esc(t) {
      return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }
    function textoAHtml(t) {
      return t.split(/\r?\n/).map(function(l) {
        return "<p>" + (l ? esc(l) : "<br>") + "</p>";
      }).join("");
    }
    function limpiarNodo(n, dest) {
      n.childNodes.forEach(function(c) {
        if (c.nodeType === 3) {
          dest.appendChild(d.createTextNode(c.nodeValue));
          return;
        }
        if (c.nodeType !== 1) return;
        var tg = c.tagName;
        if (/^(SCRIPT|STYLE|TEMPLATE|IFRAME|OBJECT|SVG|IMG|META|LINK|TITLE|HEAD)$/.test(tg)) return;
        tg = CAMBIO[tg] || tg;
        if (c.tagName === "SPAN" || c.tagName === "FONT") {
          var st = c.getAttribute("style") || "", neg = /font-weight\s*:\s*(bold|[6-9]00)/i.test(st), cur = /font-style\s*:\s*italic/i.test(st);
          var adentro = dest, tm = /(^|\s)t-(p|g|mg)(\s|$)/.exec(c.className || "");
          if (tm) {
            var sp = d.createElement("span");
            sp.className = "t-" + tm[2];
            adentro.appendChild(sp);
            adentro = sp;
          }
          if (neg) {
            var b = d.createElement("b");
            adentro.appendChild(b);
            adentro = b;
          }
          if (cur) {
            var i = d.createElement("i");
            adentro.appendChild(i);
            adentro = i;
          }
          limpiarNodo(c, adentro);
          return;
        }
        if (tg === "THEAD" || tg === "TBODY" || tg === "TFOOT") {
          limpiarNodo(c, dest);
          return;
        }
        if (!PERMITIDAS[tg]) {
          limpiarNodo(c, dest);
          return;
        }
        var nuevo = d.createElement(tg);
        dest.appendChild(nuevo);
        if (tg !== "BR") limpiarNodo(c, nuevo);
      });
    }
    function ordenar(raiz) {
      var out = d.createElement("div"), p = null;
      Array.from(raiz.childNodes).forEach(function(c) {
        if (c.nodeType === 1 && BLOQUE.test(c.tagName)) {
          p = null;
          out.appendChild(c);
          return;
        }
        if (c.nodeType === 3 && !c.nodeValue.trim() && !p) return;
        if (!p) {
          p = d.createElement("p");
          out.appendChild(p);
        }
        p.appendChild(c);
      });
      out.querySelectorAll("table").forEach(function(t) {
        t.querySelectorAll("td").forEach(function(td) {
          if (!td.firstChild) td.appendChild(d.createElement("br"));
        });
      });
      out.querySelectorAll("p,h2,h3,li").forEach(function(b) {
        if (!b.firstChild) b.appendChild(d.createElement("br"));
      });
      return out;
    }
    function limpio(html) {
      var tmp = d.createElement("div"), dest = d.createElement("div");
      tmp.innerHTML = String(html).replace(/<!--[\s\S]*?-->/g, "");
      limpiarNodo(tmp, dest);
      return ordenar(dest).innerHTML;
    }
    try {
      var g = localStorage.getItem(CL), v = localStorage.getItem(VIEJA);
      if (g != null) ed.innerHTML = limpio(g); else if (v) {
        ed.innerHTML = textoAHtml(v);
        localStorage.setItem(CL, ed.innerHTML);
        localStorage.removeItem(VIEJA);
      }
    } catch (e) {}
    try {
      d.execCommand("defaultParagraphSeparator", false, "p");
    } catch (e) {}
    if (!ed.firstElementChild) ed.innerHTML = "<p>" + (ed.textContent.trim() ? esc(ed.textContent) : "<br>") + "</p>";
    function arreglar() {
      ed.querySelectorAll("p,h2,h3").forEach(function(b) {
        if (!b.querySelector("ul,ol,table,p,h2,h3")) return;
        var p = b.parentNode, actual = null;
        Array.from(b.childNodes).forEach(function(c) {
          if (c.nodeType === 1 && /^(UL|OL|TABLE|P|H2|H3)$/.test(c.tagName)) {
            p.insertBefore(c, b);
            actual = null;
          } else {
            if (!actual) {
              actual = d.createElement(b.tagName);
              p.insertBefore(actual, b);
            }
            actual.appendChild(c);
          }
        });
        b.remove();
      });
      ed.querySelectorAll("p,h2,h3").forEach(function(b) {
        if (!b.textContent && !b.querySelector("br") && b !== ed.lastElementChild) b.remove();
      });
    }
    function vacio() {
      return !ed.textContent.trim() && !ed.querySelector("table");
    }
    function textoPlano() {
      var out = [];
      function bloque(n, sangria) {
        n.childNodes.forEach(function(c) {
          if (c.nodeType !== 1) {
            if (c.nodeType === 3 && c.nodeValue.trim()) out.push(sangria + c.nodeValue.trim());
            return;
          }
          var t = c.tagName;
          if (t === "UL" || t === "OL") {
            var k = 0;
            Array.from(c.children).forEach(function(li) {
              if (li.tagName !== "LI") return;
              k++;
              var propio = Array.from(li.childNodes).filter(function(x) {
                return !(x.nodeType === 1 && /^(UL|OL)$/.test(x.tagName));
              }).map(function(x) {
                return x.textContent;
              }).join("").trim();
              out.push(sangria + (t === "OL" ? k + ". " : "• ") + propio);
              Array.from(li.children).forEach(function(x) {
                if (/^(UL|OL)$/.test(x.tagName)) {
                  var w = d.createElement("div");
                  w.appendChild(x.cloneNode(true));
                  bloque(w, sangria + "    ");
                }
              });
            });
          } else if (t === "TABLE") {
            c.querySelectorAll("tr").forEach(function(tr) {
              out.push(sangria + Array.from(tr.children).map(function(td) {
                return td.innerText.replace(/\s+/g, " ").trim();
              }).join("\t"));
            });
          } else out.push(sangria + c.innerText.replace(/\n+$/, ""));
        });
      }
      bloque(ed, "");
      return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    }
    function cuenta() {
      var w = palabras(ed.innerText);
      cu.textContent = w === 1 ? T("1 palabra") : F("{0} palabras", num(w));
      var nada = vacio();
      [ "n-bajar", "n-docx", "n-html", "n-copiar", "n-compartir", "n-borrar" ].forEach(function(id) {
        $(id).disabled = nada;
      });
    }
    function guardar() {
      try {
        if (!vacio()) localStorage.setItem(CL, ed.innerHTML); else localStorage.removeItem(CL);
        gu.textContent = T("Guardado");
      } catch (e) {
        gu.textContent = T("No se pudo guardar: tu navegador no deja guardar datos de este sitio.");
      }
    }
    function cambio() {
      cuenta();
      gu.textContent = T("Guardando…");
      clearTimeout(t0);
      t0 = setTimeout(guardar, 500);
      usoUnaVez("n", {
        accion: "procesar",
        resultado: "ok"
      });
    }
    ed.addEventListener("input", function() {
      if (!ed.firstChild || ed.innerHTML === "<br>") ed.innerHTML = "<p><br></p>";
      arreglar();
      cambio();
      estado();
    });
    cuenta();
    gu.textContent = vacio() ? T("Se guarda sola en tu navegador") : T("Guardado");
    ed.addEventListener("paste", function(e) {
      var cd = e.clipboardData;
      if (!cd) return;
      e.preventDefault();
      var h = cd.getData("text/html"), t = cd.getData("text/plain");
      d.execCommand("insertHTML", false, h ? limpio(h) : textoAHtml(t));
    });
    ed.addEventListener("drop", function(e) {
      e.preventDefault();
    });
    function celda() {
      var s = getSelection();
      if (!s.rangeCount) return null;
      var n = s.anchorNode;
      n = n && (n.nodeType === 1 ? n : n.parentNode);
      var td = n && n.closest && n.closest("td");
      return td && ed.contains(td) ? td : null;
    }
    function bloqueActual() {
      var s = getSelection();
      if (!s.rangeCount) return "";
      var n = s.anchorNode;
      n = n && (n.nodeType === 1 ? n : n.parentNode);
      var b = n && n.closest && n.closest("h2,h3,p,li");
      return b && ed.contains(b) ? b.tagName : "";
    }
    function estado() {
      var dentro = ed.contains(getSelection().anchorNode), b = dentro ? bloqueActual() : "";
      barra.querySelectorAll(".nb-b").forEach(function(x) {
        var c = x.dataset.cmd, on = false;
        if (dentro) {
          if (c === "bold" || c === "italic") on = d.queryCommandState(c); else if (c === "ul") on = d.queryCommandState("insertUnorderedList"); else if (c === "ol") on = d.queryCommandState("insertOrderedList"); else if (c === "h2" || c === "h3") on = b === c.toUpperCase();
        }
        x.classList.toggle("on", on);
        if (/^(bold|italic|ul|ol|h2|h3)$/.test(c)) x.setAttribute("aria-pressed", on ? "true" : "false");
      });
      grupoTabla.hidden = !(dentro && celda());
    }
    d.addEventListener("selectionchange", estado);
    var guardada = null;
    ed.addEventListener("blur", function() {
      var s = getSelection();
      if (s.rangeCount && ed.contains(s.anchorNode)) guardada = s.getRangeAt(0).cloneRange();
    });
    barra.addEventListener("mousedown", function(e) {
      if (e.target.closest("button, .nb-celdas span")) e.preventDefault();
    });
    function cerrarMenus(salvo) {
      barra.querySelectorAll(".nb-menu").forEach(function(m) {
        if (m !== salvo) {
          m.hidden = true;
          m.parentNode.querySelector(".nb-abre").setAttribute("aria-expanded", "false");
        }
      });
    }
    function abrirMenu(boton) {
      var m = boton.parentNode.querySelector(".nb-menu"), abrir = m.hidden;
      cerrarMenus(m);
      m.hidden = !abrir;
      boton.setAttribute("aria-expanded", abrir ? "true" : "false");
      if (abrir && m.classList.contains("nb-grilla")) marcarGrilla(1, 1);
      if (abrir && m.classList.contains("nb-tam")) marcarTam();
    }
    d.addEventListener("mousedown", function(e) {
      if (!e.target.closest(".nb-pop")) cerrarMenus();
    });
    d.addEventListener("keydown", function(e) {
      if (e.key === "Escape") cerrarMenus();
    });
    var menuTam = barra.querySelector(".nb-tam");
    function tamActual() {
      var s = getSelection(), n = s.anchorNode;
      n = n && (n.nodeType === 1 ? n : n.parentNode);
      var sp = n && n.closest && n.closest("span.t-p,span.t-g,span.t-mg");
      return sp && ed.contains(sp) ? sp.className.slice(2) : "";
    }
    function marcarTam() {
      var t = tamActual();
      menuTam.querySelectorAll("button").forEach(function(b) {
        b.classList.toggle("on", b.dataset.tam === t);
      });
    }
    function ponerTam(t) {
      reponer();
      if (getSelection().isCollapsed) {
        try {
          getSelection().modify("move", "backward", "word");
          getSelection().modify("extend", "forward", "word");
        } catch (e) {}
      }
      try {
        d.execCommand("styleWithCSS", false, false);
      } catch (e) {}
      d.execCommand("fontSize", false, "7");
      ed.querySelectorAll('font[size="7"]').forEach(function(f) {
        f.querySelectorAll("span.t-p,span.t-g,span.t-mg").forEach(function(x) {
          while (x.firstChild) x.parentNode.insertBefore(x.firstChild, x);
          x.remove();
        });
        var nuevo = t ? d.createElement("span") : d.createDocumentFragment();
        if (t) nuevo.className = "t-" + t;
        var ini = f.firstChild, fin = f.lastChild;
        while (f.firstChild) nuevo.appendChild(f.firstChild);
        f.replaceWith(nuevo);
        if (ini && fin) {
          var r = d.createRange();
          r.setStartBefore(ini);
          r.setEndAfter(fin);
          var s = getSelection();
          s.removeAllRanges();
          s.addRange(r);
        }
      });
      ed.querySelectorAll("span.t-p,span.t-g,span.t-mg").forEach(function(x) {
        if (!x.textContent) x.remove();
      });
      cerrarMenus();
      cambio();
      estado();
    }
    menuTam.addEventListener("click", function(e) {
      var b = e.target.closest("button");
      if (b) ponerTam(b.dataset.tam);
    });
    var celdas = barra.querySelector(".nb-celdas"), medida = barra.querySelector(".nb-medida");
    for (var gi = 0; gi < 64; gi++) {
      var sc = d.createElement("span");
      sc.dataset.f = Math.floor(gi / 8) + 1;
      sc.dataset.c = gi % 8 + 1;
      celdas.appendChild(sc);
    }
    function marcarGrilla(f, c) {
      celdas.querySelectorAll("span").forEach(function(x) {
        x.classList.toggle("on", +x.dataset.f <= f && +x.dataset.c <= c);
      });
      medida.textContent = f + " × " + c;
    }
    celdas.addEventListener("mouseover", function(e) {
      var x = e.target.closest("span");
      if (x) marcarGrilla(+x.dataset.f, +x.dataset.c);
    });
    celdas.addEventListener("click", function(e) {
      var x = e.target.closest("span");
      if (!x) return;
      cerrarMenus();
      reponer();
      if (!celda()) ponerTabla(+x.dataset.f, +x.dataset.c);
      arreglar();
      cambio();
      estado();
    });
    function reponer() {
      if (ed.contains(getSelection().anchorNode)) return;
      ed.focus();
      var s = getSelection();
      if (guardada && ed.contains(guardada.startContainer)) {
        s.removeAllRanges();
        s.addRange(guardada);
      } else {
        var r = d.createRange();
        r.selectNodeContents(ed);
        r.collapse(false);
        s.removeAllRanges();
        s.addRange(r);
      }
    }
    function ponerTabla(filas, cols) {
      var s = getSelection(), n = s.anchorNode, b = n && (n.nodeType === 1 ? n : n.parentNode);
      while (b && b.parentNode !== ed) b = b.parentNode;
      var t = d.createElement("table");
      for (var i = 0; i < filas; i++) {
        var tr = t.insertRow();
        for (var k = 0; k < cols; k++) tr.insertCell().appendChild(d.createElement("br"));
      }
      var p = d.createElement("p");
      p.appendChild(d.createElement("br"));
      if (!b) {
        ed.appendChild(t);
        ed.appendChild(p);
      } else if (!b.textContent.trim() && !b.querySelector("table") && b.tagName === "P") {
        b.replaceWith(t);
        t.after(p);
      } else {
        b.after(t);
        t.after(p);
      }
      t.querySelectorAll("tbody").forEach(function(tb) {
        while (tb.firstChild) t.insertBefore(tb.firstChild, tb);
        tb.remove();
      });
      ponerCursor(t.querySelector("td"));
    }
    function ponerCursor(n) {
      var r = d.createRange();
      r.selectNodeContents(n);
      r.collapse(true);
      var s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
    }
    function opTabla(c) {
      var td = celda();
      if (!td) return;
      var tr = td.parentNode, tabla = tr.closest("table"), col = Array.prototype.indexOf.call(tr.children, td);
      if (c === "fila+") {
        var nf = tr.cloneNode(true);
        nf.querySelectorAll("td").forEach(function(x) {
          x.innerHTML = "<br>";
        });
        tr.after(nf);
        ponerCursor(nf.children[col]);
      } else if (c === "col+") {
        tabla.querySelectorAll("tr").forEach(function(f) {
          var x = d.createElement("td");
          x.innerHTML = "<br>";
          var ref = f.children[col];
          if (ref) ref.after(x); else f.appendChild(x);
        });
        ponerCursor(tr.children[col + 1]);
      } else if (c === "fila-") {
        var otra = tr.nextElementSibling || tr.previousElementSibling;
        tr.remove();
        if (!tabla.querySelector("tr")) {
          var p = d.createElement("p");
          p.innerHTML = "<br>";
          tabla.replaceWith(p);
          ponerCursor(p);
        } else ponerCursor(otra.children[Math.min(col, otra.children.length - 1)]);
      } else if (c === "col-") {
        tabla.querySelectorAll("tr").forEach(function(f) {
          if (f.children[col]) f.children[col].remove();
          if (!f.children.length) f.remove();
        });
        if (!tabla.querySelector("td")) {
          var q = d.createElement("p");
          q.innerHTML = "<br>";
          tabla.replaceWith(q);
          ponerCursor(q);
        } else ponerCursor(tr.children[Math.max(0, col - 1)] || tabla.querySelector("td"));
      }
    }
    barra.addEventListener("click", function(e) {
      var x = e.target.closest(".nb-b");
      if (!x) return;
      var c = x.dataset.cmd;
      if (x.classList.contains("nb-abre")) {
        if (c === "tabla" && celda()) return;
        abrirMenu(x);
        return;
      }
      cerrarMenus();
      reponer();
      if (c === "p" || c === "h2" || c === "h3") {
        if (celda()) return;
        var actual = bloqueActual();
        if (actual === "LI") d.execCommand(d.queryCommandState("insertOrderedList") ? "insertOrderedList" : "insertUnorderedList");
        d.execCommand("formatBlock", false, "<" + (actual === c.toUpperCase() ? "p" : c) + ">");
      } else if (c === "bold" || c === "italic") d.execCommand(c); else if (c === "ul") d.execCommand("insertUnorderedList"); else if (c === "ol") d.execCommand("insertOrderedList"); else if (c === "tabla-x") {
        var td = celda();
        if (td) {
          var tb = td.closest("table"), sig = tb.nextElementSibling, q;
          if (sig && sig.tagName === "P" && !sig.textContent.trim()) {
            q = sig;
            tb.remove();
          } else {
            q = d.createElement("p");
            q.appendChild(d.createElement("br"));
            tb.replaceWith(q);
          }
          ponerCursor(q);
        }
      } else opTabla(c);
      arreglar();
      cambio();
      estado();
    });
    ed.addEventListener("keydown", function(e) {
      if (e.key !== "Tab") return;
      var td = celda();
      if (!td) return;
      e.preventDefault();
      var todas = Array.from(td.closest("table").querySelectorAll("td")), i = todas.indexOf(td) + (e.shiftKey ? -1 : 1);
      if (i >= todas.length) {
        opTabla("fila+");
        cambio();
        return;
      }
      if (i >= 0) ponerCursor(todas[i]);
    });
    var base = function() {
      return archivo("nota");
    };
    $("n-bajar").addEventListener("click", function() {
      Signo.bajar(new Blob([ textoPlano() ], {
        type: "text/plain;charset=utf-8"
      }), base() + ".txt");
    });
    function htmlCompleto() {
      return '<!DOCTYPE html>\n<html lang="' + LANG + '"><head><meta charset="utf-8"><title>' + esc(T("Tu nota")) + "</title><style>" + 'body{font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;color:#222;max-width:760px;margin:40px auto;padding:0 20px}' + "h2{font-size:1.45em;margin:.8em 0 .3em}h3{font-size:1.2em;margin:.7em 0 .25em}p{margin:0}" + "table{border-collapse:collapse;margin:.5em 0}td{border:1px solid #999;padding:4px 8px;vertical-align:top}.t-p{font-size:.85em}.t-g{font-size:1.25em}.t-mg{font-size:1.55em}" + "</style></head><body>\n" + limpio(ed.innerHTML) + "\n</body></html>\n";
    }
    $("n-html").addEventListener("click", function() {
      Signo.bajar(new Blob([ htmlCompleto() ], {
        type: "text/html;charset=utf-8"
      }), base() + ".html");
    });
    $("n-docx").addEventListener("click", function() {
      Signo.bajar(docx(ed), base() + ".docx");
    });
    $("n-copiar").addEventListener("click", function() {
      var b = this, h = limpio(ed.innerHTML), t = textoPlano();
      if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
        navigator.clipboard.write([ new ClipboardItem({
          "text/html": new Blob([ h ], {
            type: "text/html"
          }),
          "text/plain": new Blob([ t ], {
            type: "text/plain"
          })
        }) ]).then(function() {
          var o = b.textContent;
          b.textContent = T("Copiado");
          setTimeout(function() {
            b.textContent = o;
          }, 1800);
        }, function() {
          copiar(t, b);
        });
      } else copiar(t, b);
    });
    $("n-borrar").addEventListener("click", function() {
      var b = this;
      if (!b.dataset.seguro) {
        b.dataset.seguro = "1";
        var t = b.textContent;
        b.dataset.t = t;
        b.textContent = T("Tocá de nuevo para borrarla");
        setTimeout(function() {
          delete b.dataset.seguro;
          b.textContent = b.dataset.t;
        }, 4e3);
        return;
      }
      delete b.dataset.seguro;
      b.textContent = b.dataset.t;
      ed.innerHTML = "<p><br></p>";
      guardar();
      cuenta();
      cerrarN();
      ed.focus();
    });
    var cerrarN = compartir("n", function() {
      return vacio() ? "" : textoPlano();
    }, T("Pasar la nota al teléfono"));
    ed.addEventListener("input", cerrarN);
    recibido(function(t) {
      if (vacio()) ed.innerHTML = textoAHtml(t); else {
        ed.insertAdjacentHTML("beforeend", "<p><br></p>" + textoAHtml(t));
        aviso($("n-aviso"), T("La nota que recibiste se agregó al final."));
      }
      guardar();
      cuenta();
    });
    function xe(t) {
      return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    function docx(raiz) {
      var cuerpo = [], nums = [];
      var MEDIDA = {
        p: 19,
        g: 28,
        mg: 34
      };
      function corridas(n, neg, cur, tam) {
        var out = "";
        n.childNodes.forEach(function(c) {
          if (c.nodeType === 3) {
            if (c.nodeValue) out += "<w:r>" + (neg || cur || tam ? "<w:rPr>" + (neg ? "<w:b/>" : "") + (cur ? "<w:i/>" : "") + (tam ? '<w:sz w:val="' + tam + '"/><w:szCs w:val="' + tam + '"/>' : "") + "</w:rPr>" : "") + '<w:t xml:space="preserve">' + xe(c.nodeValue.replace(/\u00a0/g, " ")) + "</w:t></w:r>";
            return;
          }
          if (c.nodeType !== 1 || /^(UL|OL|TABLE)$/.test(c.tagName)) return;
          if (c.tagName === "BR") {
            if (c.nextSibling) out += "<w:r><w:br/></w:r>";
            return;
          }
          var m = c.tagName === "SPAN" && /t-(p|g|mg)/.exec(c.className);
          out += corridas(c, neg || c.tagName === "B" || c.tagName === "STRONG", cur || c.tagName === "I" || c.tagName === "EM", m ? MEDIDA[m[1]] : tam);
        });
        return out;
      }
      function parrafo(n, estilo, lista) {
        return "<w:p>" + (estilo || lista ? "<w:pPr>" + (estilo ? '<w:pStyle w:val="' + estilo + '"/>' : "") + (lista || "") + "</w:pPr>" : "") + corridas(n) + "</w:p>";
      }
      function lista(l, nivel, out) {
        var id = nums.length + 1;
        nums.push(l.tagName === "OL" ? 2 : 1);
        (function rec(l, nivel) {
          Array.from(l.children).forEach(function(li) {
            if (li.tagName !== "LI") return;
            out.push(parrafo(li, "", '<w:numPr><w:ilvl w:val="' + Math.min(nivel, 8) + '"/><w:numId w:val="' + id + '"/></w:numPr>'));
            Array.from(li.children).forEach(function(x) {
              if (/^(UL|OL)$/.test(x.tagName)) rec(x, nivel + 1);
            });
          });
        })(l, nivel);
      }
      function tabla(t) {
        var filas = Array.from(t.querySelectorAll("tr")), cols = Math.max.apply(null, filas.map(function(f) {
          return f.children.length;
        }).concat([ 1 ]));
        var ancho = Math.floor(9e3 / cols), s = '<w:tbl><w:tblPr><w:tblW w:w="' + ancho * cols + '" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>' + [ "top", "left", "bottom", "right", "insideH", "insideV" ].map(function(b) {
          return "<w:" + b + ' w:val="single" w:sz="4" w:space="0" w:color="999999"/>';
        }).join("") + '</w:tblBorders><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + '<w:gridCol w:w="' + ancho + '"/>'.repeat(cols) + "</w:tblGrid>";
        filas.forEach(function(f) {
          s += "<w:tr>";
          for (var i = 0; i < cols; i++) {
            var td = f.children[i];
            s += '<w:tc><w:tcPr><w:tcW w:w="' + ancho + '" w:type="dxa"/></w:tcPr>' + (td ? parrafo(td) : "<w:p/>") + "</w:tc>";
          }
          s += "</w:tr>";
        });
        return s + "</w:tbl><w:p/>";
      }
      Array.from(raiz.childNodes).forEach(function(n) {
        if (n.nodeType === 3) {
          if (n.nodeValue.trim()) cuerpo.push('<w:p><w:r><w:t xml:space="preserve">' + xe(n.nodeValue) + "</w:t></w:r></w:p>");
          return;
        }
        if (n.nodeType !== 1) return;
        var t = n.tagName;
        if (t === "H2") cuerpo.push(parrafo(n, "Titulo1")); else if (t === "H3") cuerpo.push(parrafo(n, "Titulo2")); else if (t === "UL" || t === "OL") lista(n, 0, cuerpo); else if (t === "TABLE") cuerpo.push(tabla(n)); else cuerpo.push(parrafo(n));
      });
      var W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', R = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
      var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + W + " " + R + "><w:body>" + cuerpo.join("") + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>';
      var estilos = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ' + W + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="' + LANG + '"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' + '<w:style w:type="paragraph" w:styleId="Titulo1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>' + '<w:style w:type="paragraph" w:styleId="Titulo2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="60"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style></w:styles>';
      function niveles(tipo) {
        var s = "";
        for (var i = 0; i < 9; i++) {
          var izq = 720 * (i + 1);
          s += '<w:lvl w:ilvl="' + i + '"><w:start w:val="1"/>' + (tipo === 2 ? '<w:numFmt w:val="' + [ "decimal", "lowerLetter", "lowerRoman" ][i % 3] + '"/><w:lvlText w:val="%' + (i + 1) + '."/>' : '<w:numFmt w:val="bullet"/><w:lvlText w:val="' + [ "•", "◦", "▪" ][i % 3] + '"/>') + '<w:lvlJc w:val="left"/><w:pPr><w:ind w:left="' + izq + '" w:hanging="360"/></w:pPr></w:lvl>';
        }
        return s;
      }
      var numeracion = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ' + W + '><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>' + niveles(1) + '</w:abstractNum><w:abstractNum w:abstractNumId="2"><w:multiLevelType w:val="hybridMultilevel"/>' + niveles(2) + "</w:abstractNum>" + nums.map(function(a, i) {
        return '<w:num w:numId="' + (i + 1) + '"><w:abstractNumId w:val="' + a + '"/>' + (a === 2 ? '<w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride>' : "") + "</w:num>";
      }).join("") + "</w:numbering>";
      var archivos = [ [ "[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>' ], [ "_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' ], [ "word/_rels/document.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>' ], [ "word/document.xml", doc ], [ "word/styles.xml", estilos ], [ "word/numbering.xml", numeracion ] ];
      return new Blob([ zip(archivos) ], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      });
    }
    var TCRC = null;
    function crc32(b) {
      if (!TCRC) {
        TCRC = new Uint32Array(256);
        for (var n = 0; n < 256; n++) {
          var c = n;
          for (var k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
          TCRC[n] = c >>> 0;
        }
      }
      var x = 4294967295;
      for (var i = 0; i < b.length; i++) x = TCRC[(x ^ b[i]) & 255] ^ x >>> 8;
      return (x ^ 4294967295) >>> 0;
    }
    function zip(lista) {
      var enc = new TextEncoder, partes = [], central = [], pos = 0;
      lista.forEach(function(f) {
        var nombre = enc.encode(f[0]), datos = enc.encode(f[1]), crc = crc32(datos), h = new DataView(new ArrayBuffer(30));
        h.setUint32(0, 67324752, true);
        h.setUint16(4, 20, true);
        h.setUint16(6, 2048, true);
        h.setUint16(8, 0, true);
        h.setUint16(10, 0, true);
        h.setUint16(12, 33, true);
        h.setUint32(14, crc, true);
        h.setUint32(18, datos.length, true);
        h.setUint32(22, datos.length, true);
        h.setUint16(26, nombre.length, true);
        h.setUint16(28, 0, true);
        partes.push(new Uint8Array(h.buffer), nombre, datos);
        var c = new DataView(new ArrayBuffer(46));
        c.setUint32(0, 33639248, true);
        c.setUint16(4, 20, true);
        c.setUint16(6, 20, true);
        c.setUint16(8, 2048, true);
        c.setUint16(10, 0, true);
        c.setUint16(12, 0, true);
        c.setUint16(14, 33, true);
        c.setUint32(16, crc, true);
        c.setUint32(20, datos.length, true);
        c.setUint32(24, datos.length, true);
        c.setUint16(28, nombre.length, true);
        c.setUint32(42, pos, true);
        central.push(new Uint8Array(c.buffer), nombre);
        pos += 30 + nombre.length + datos.length;
      });
      var tam = central.reduce(function(a, x) {
        return a + x.length;
      }, 0), fin = new DataView(new ArrayBuffer(22));
      fin.setUint32(0, 101010256, true);
      fin.setUint16(8, lista.length, true);
      fin.setUint16(10, lista.length, true);
      fin.setUint32(12, tam, true);
      fin.setUint32(16, pos, true);
      return new Blob(partes.concat(central, [ new Uint8Array(fin.buffer) ]));
    }
  })();
})();