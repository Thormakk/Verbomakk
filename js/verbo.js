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
    ta.addEventListener("input", act);
    act();
    $("c-borrar").addEventListener("click", function() {
      ta.value = "";
      act();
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
      a.focus();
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
      a.focus();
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
      caja.querySelector(".desp-valor").textContent = nombreVoz(voz);
      caja.querySelectorAll("li").forEach(function(li) {
        li.setAttribute("aria-selected", String(voces[+li.dataset.v] === voz));
      });
    }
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
    function vozDelTexto(t) {
      if (!window.VB_idioma || !voz) return;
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
    function armar() {
      voces = S.getVoices().slice();
      if (!voces.length) return;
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
      var nombre = nombreVoz;
      caja.innerHTML = '<button type="button" class="desp-boton" aria-expanded="false"><span class="desp-texto"><span class="desp-rotulo">' + T("Voz") + '</span> <span class="desp-valor"></span></span>' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button><ul class="desp-lista" role="listbox" hidden data-no-traducir=""></ul>';
      var ul = caja.querySelector("ul");
      voces.forEach(function(v, i) {
        var li = d.createElement("li");
        li.setAttribute("role", "option");
        li.dataset.v = i;
        li.textContent = nombre(v);
        li.setAttribute("aria-selected", String(v === voz));
        ul.appendChild(li);
      });
      caja.querySelector(".desp-valor").textContent = nombre(voz);
      Signo.desp(caja, function(i) {
        voz = voces[+i];
        try {
          localStorage.setItem("vb-voz", voz.name);
        } catch (e) {}
      });
      if (!voces.some(function(v) {
        return v.lang.toLowerCase().indexOf(pref) === 0;
      })) aviso(av, T("Tu navegador no tiene voces en el idioma de esta página. Podés elegir otra voz o instalar la de tu idioma desde la configuración de tu sistema."));
    }
    armar();
    if (S.addEventListener) S.addEventListener("voiceschanged", armar); else S.onvoiceschanged = armar;
    var partes = [], idx = 0, base = 0, palabrasEl = [], leyendo = false;
    var cps = 14;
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
      var hubo = false, t0 = 0, enPausa = 0, desdePausa = 0, reloj = 0;
      function transcurrido() {
        return performance.now() - t0 - enPausa - (desdePausa ? performance.now() - desdePausa : 0);
      }
      function estimar() {
        if (!leyendo) {
          clearInterval(reloj);
          return;
        }
        if (hubo) return;
        if (S.paused) {
          if (!desdePausa) desdePausa = performance.now();
          return;
        }
        if (desdePausa) {
          enPausa += performance.now() - desdePausa;
          desdePausa = 0;
        }
        var ms = transcurrido();
        if (ms > 350) marcar(p[0] + Math.min(p[1].length - 1, ms / 1e3 * cps * u.rate));
      }
      u.onboundary = function(e) {
        if (e.name === "word" || e.name === undefined) {
          hubo = true;
          marcar(p[0] + e.charIndex);
        }
      };
      u.onstart = function() {
        marcar(p[0]);
        t0 = performance.now();
        clearInterval(reloj);
        reloj = setInterval(estimar, 120);
      };
      u.onend = function() {
        clearInterval(reloj);
        if (!hubo && t0) {
          var ms = transcurrido();
          if (ms > 600 && p[1].length > 15) cps = cps * .4 + p[1].length / (ms / 1e3) / u.rate * .6;
        }
        idx++;
        siguiente();
      };
      u.onerror = function(e) {
        clearInterval(reloj);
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
    cj.innerHTML = '<button type="button" class="desp-boton" aria-expanded="false"><span class="desp-texto"><span class="desp-rotulo">' + T("Idioma del texto") + '</span> <span class="desp-valor" data-no-traducir=""></span></span>' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button><ul class="desp-lista" role="listbox" hidden data-no-traducir="">' + ORDEN.map(function(l) {
      return '<li role="option" data-v="' + l + '" aria-selected="' + (l === idioma) + '">' + NOMBRES[l] + "</li>";
    }).join("") + "</ul>";
    cj.querySelector(".desp-valor").textContent = NOMBRES[idioma];
    Signo.desp(cj, function(v) {
      idioma = v;
      preparar();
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
    var ta = $("n-texto"), cu = $("n-cuenta"), gu = $("n-guardado"), CL = "vb-bloc", t0 = 0;
    try {
      ta.value = localStorage.getItem(CL) || "";
    } catch (e) {}
    function cuenta() {
      var w = palabras(ta.value);
      cu.textContent = w === 1 ? T("1 palabra") : F("{0} palabras", num(w));
    }
    function guardar() {
      try {
        if (ta.value) localStorage.setItem(CL, ta.value); else localStorage.removeItem(CL);
        gu.textContent = T("Guardado");
      } catch (e) {
        gu.textContent = T("No se pudo guardar: tu navegador no deja guardar datos de este sitio.");
      }
    }
    ta.addEventListener("input", function() {
      cuenta();
      gu.textContent = T("Guardando…");
      clearTimeout(t0);
      t0 = setTimeout(guardar, 500);
      usoUnaVez("n", {
        accion: "procesar",
        resultado: "ok"
      });
    });
    cuenta();
    gu.textContent = ta.value ? T("Guardado") : T("Se guarda sola en tu navegador");
    $("n-bajar").addEventListener("click", function() {
      Signo.bajar(new Blob([ ta.value ], {
        type: "text/plain;charset=utf-8"
      }), archivo("nota") + ".txt");
    });
    $("n-copiar").addEventListener("click", function() {
      copiar(ta.value, this);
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
      ta.value = "";
      guardar();
      cuenta();
      ta.focus();
    });
  })();
})();