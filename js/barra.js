(function() {
  "use strict";
  var d = document, raiz = d.documentElement;
  function $(s, c) {
    return (c || d).querySelector(s);
  }
  function $$(s, c) {
    return Array.prototype.slice.call((c || d).querySelectorAll(s));
  }
  var QUIETO = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var RESORTE = "linear(0.000 0.0%, 0.057 4.2%, 0.179 8.3%, 0.319 12.5%, 0.453 16.7%, 0.571 20.8%, 0.669 25.0%, 0.748 29.2%, 0.811 33.3%, 0.859 37.5%, 0.895 41.7%, 0.923 45.8%, 0.944 50.0%, 0.959 54.2%, 0.970 58.3%, 0.979 62.5%, 0.985 66.7%, 0.989 70.8%, 0.992 75.0%, 0.994 79.2%, 0.996 83.3%, 0.997 87.5%, 0.998 91.7%, 0.999 95.8%, 1 100%)", DUR = 460;
  if (!(window.CSS && CSS.supports && CSS.supports("transition-timing-function", RESORTE))) RESORTE = "cubic-bezier(.22,.8,.25,1)";
  function medidasCaja(el) {
    var c = getComputedStyle(el);
    return {
      height: el.offsetHeight + "px",
      opacity: 1,
      marginTop: c.marginTop,
      marginBottom: c.marginBottom,
      paddingTop: c.paddingTop,
      paddingBottom: c.paddingBottom,
      borderTopWidth: c.borderTopWidth,
      borderBottomWidth: c.borderBottomWidth
    };
  }
  var CERO = {
    height: "0px",
    opacity: 0,
    marginTop: "0px",
    marginBottom: "0px",
    paddingTop: "0px",
    paddingBottom: "0px",
    borderTopWidth: "0px",
    borderBottomWidth: "0px"
  };
  function visible(el) {
    return el.offsetParent !== null || getComputedStyle(el).position === "fixed" || getComputedStyle(el).position === "absolute";
  }
  function expandir(el) {
    if (QUIETO || !el.animate || !visible(el)) return;
    var lleno = medidasCaja(el), bs = el.style.boxSizing;
    el.style.overflow = "hidden";
    el.style.boxSizing = "border-box";
    el.animate([ CERO, lleno ], {
      duration: DUR,
      easing: RESORTE
    }).onfinish = function() {
      el.style.overflow = "";
      el.style.boxSizing = bs;
    };
  }
  function contraer(el, alTerminar) {
    if (QUIETO || !el.animate || !visible(el)) {
      if (alTerminar) alTerminar();
      return;
    }
    var lleno = medidasCaja(el), bs = el.style.boxSizing;
    el.style.overflow = "hidden";
    el.style.boxSizing = "border-box";
    el.animate([ lleno, CERO ], {
      duration: DUR,
      easing: RESORTE
    }).onfinish = function() {
      el.style.boxSizing = bs;
      if (alTerminar) alTerminar();
    };
  }
  window.Signo = window.Signo || {};
  Signo.expandir = expandir;
  Signo.contraer = contraer;
  var botonHerr = $("#boton-herr"), panel = $("#panel-herr");
  function abrirPanel() {
    if (!panel.hidden) return;
    panel.hidden = false;
    botonHerr.setAttribute("aria-expanded", "true");
    expandir(panel);
    if (window.scrollY > 0) window.scrollTo({
      top: 0,
      behavior: QUIETO ? "auto" : "smooth"
    });
  }
  function cerrarPanel() {
    if (panel.hidden || panel.dataset.cerrando) return;
    botonHerr.setAttribute("aria-expanded", "false");
    panel.dataset.cerrando = "1";
    contraer(panel, function() {
      panel.hidden = true;
      panel.style.overflow = "";
      delete panel.dataset.cerrando;
    });
  }
  if (panel) {
    var marcarPanel = function() {
      raiz.classList.toggle("panel-herr-abierto", !panel.hidden);
    };
    marcarPanel();
    new MutationObserver(marcarPanel).observe(panel, {
      attributes: true,
      attributeFilter: [ "hidden" ]
    });
  }
  if (botonHerr && panel) {
    botonHerr.addEventListener("click", function(e) {
      e.stopPropagation();
      if (panel.hidden) abrirPanel(); else cerrarPanel();
    });
    d.addEventListener("click", function(e) {
      if (!panel.hidden && !panel.contains(e.target)) cerrarPanel();
    });
    d.addEventListener("keydown", function(e) {
      if (e.key === "Escape" && !panel.hidden) {
        cerrarPanel();
        botonHerr.focus();
      }
    });
    function vaAOtra(a) {
      try {
        return new URL(a.href, location.href).pathname !== location.pathname;
      } catch (e) {
        return false;
      }
    }
    function marcarViaje() {
      if (!QUIETO) try {
        sessionStorage.setItem("verbomakk-menu", "1");
      } catch (e) {}
    }
    $$("a.herr", panel).forEach(function(a) {
      a.addEventListener("click", function(e) {
        if (e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || e.button) return;
        if (!vaAOtra(a)) {
          e.preventDefault();
          cerrarPanel();
          return;
        }
        marcarViaje();
      });
    });
    if (raiz.classList.contains("menu-viene")) {
      panel.hidden = false;
      botonHerr.setAttribute("aria-expanded", "true");
      raiz.classList.remove("menu-viene");
      requestAnimationFrame(function() {
        var fin = window.VERBOMAKK_VT;
        if (fin && fin.then) fin.then(cerrarPanel, cerrarPanel); else setTimeout(cerrarPanel, 60);
      });
    }
    $$("[data-abrir-herr]").forEach(function(a) {
      a.addEventListener("click", function(e) {
        e.preventDefault();
        e.stopPropagation();
        window.scrollTo({
          top: 0,
          behavior: QUIETO ? "auto" : "smooth"
        });
        abrirPanel();
      });
    });
    var env = $(".envoltura", panel), grilla = $("#grilla", panel);
    var sin = function(t) {
      return String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    };
    var inp = $(".buscar-herr input", env), nada = $(".buscar-nada", env);
    if (inp) {
      function filtrar() {
        var q = sin(inp.value.trim()), hay = 0;
        $$(".herr", grilla).forEach(function(a) {
          var si = !q || sin(a.textContent).indexOf(q) >= 0;
          a.classList.toggle("oculta-busq", !si);
          if (si) hay++;
        });
        $$(".grupo", grilla).forEach(function(g) {
          g.classList.toggle("oculta-busq", !!q && !$(".herr:not(.oculta-busq)", g));
        });
        nada.hidden = !q || hay > 0;
        if (q && !hay) nada.textContent = nada.dataset.texto.split("{0}").join(inp.value.trim());
      }
      inp.addEventListener("input", filtrar);
      inp.addEventListener("keydown", function(e) {
        if (e.key === "Escape") {
          if (inp.value) {
            inp.value = "";
            filtrar();
            e.stopPropagation();
          }
        } else if (e.key === "Enter") {
          var a = $(".herr:not(.oculta-busq)", grilla);
          if (a) {
            e.preventDefault();
            if (vaAOtra(a)) {
              marcarViaje();
              location.href = a.href;
            } else cerrarPanel();
          }
        }
      });
      new MutationObserver(function() {
        if (panel.hidden && inp.value) {
          inp.value = "";
          filtrar();
        }
      }).observe(panel, {
        attributes: true,
        attributeFilter: [ "hidden" ]
      });
      d.addEventListener("keydown", function(e) {
        if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === "k" || e.key === "K")) {
          e.preventDefault();
          abrirPanel();
          setTimeout(function() {
            inp.focus({
              preventScroll: true
            });
            inp.select();
          }, 60);
        }
      });
    }
  }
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
  (function() {
    var b = $("#boton-idioma"), lista = $("#lista-idiomas"), caja = $("#idioma-sel");
    if (!b || !lista) return;
    var L = (raiz.lang || "es").slice(0, 2), alt = {};
    $$('link[rel="alternate"][hreflang]').forEach(function(l) {
      var k = l.getAttribute("hreflang").slice(0, 2);
      if (k !== "x-") alt[k] = new URL(l.href).pathname;
    });
    b.innerHTML = '<img class="bandera" src="/img/banderas/' + L + '.svg" alt="" width="18" height="18"><span class="idioma-cod">' + L.toUpperCase() + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    b.setAttribute("aria-label", NOMBRES[L]);
    lista.innerHTML = ORDEN.filter(function(l) {
      return alt[l] || l === L;
    }).map(function(l) {
      return '<a href="' + (alt[l] || location.pathname) + '" hreflang="' + l + '" lang="' + l + '"' + (l === L ? ' aria-current="true" class="actual"' : "") + '><img class="bandera" src="/img/banderas/' + l + '.svg" alt="" width="18" height="18"><span>' + NOMBRES[l] + "</span></a>";
    }).join("");
    $$("a", lista).forEach(function(a) {
      a.addEventListener("click", function() {
        try {
          localStorage.setItem("verbomakk-idioma", a.getAttribute("hreflang"));
        } catch (e) {}
      });
    });
    var abrir = function(si) {
      b.setAttribute("aria-expanded", String(si));
      if (si) {
        lista.hidden = false;
        requestAnimationFrame(function() {
          caja.classList.add("abierto");
        });
      } else {
        caja.classList.remove("abierto");
        setTimeout(function() {
          if (!caja.classList.contains("abierto")) lista.hidden = true;
        }, DUR);
      }
    };
    b.addEventListener("click", function(e) {
      e.stopPropagation();
      abrir(!caja.classList.contains("abierto"));
    });
    d.addEventListener("click", function(e) {
      if (!caja.contains(e.target) && caja.classList.contains("abierto")) abrir(false);
    });
    d.addEventListener("keydown", function(e) {
      if (e.key === "Escape" && caja.classList.contains("abierto")) {
        abrir(false);
        b.focus();
      }
    });
  })();
  (function() {
    var cab = $(".cabecera"), ultimo = window.scrollY, oculta = false, pend = false;
    if (!cab) return;
    function aplicar() {
      cab.classList.toggle("cab-oculta", oculta);
      raiz.style.setProperty("--cab-of", oculta ? "0px" : "var(--cab-h)");
    }
    function medir() {
      raiz.style.setProperty("--cab-h", cab.offsetHeight + "px");
      aplicar();
    }
    function cuadro() {
      pend = false;
      var y = Math.max(0, window.scrollY), dif = y - ultimo;
      if (panel && !panel.hidden || y <= cab.offsetHeight) {
        if (oculta) {
          oculta = false;
          aplicar();
        }
        ultimo = y;
        return;
      }
      if (dif > 4) {
        if (!oculta) {
          oculta = true;
          aplicar();
        }
        ultimo = y;
      } else if (dif < -4) {
        if (oculta) {
          oculta = false;
          aplicar();
        }
        ultimo = y;
      }
    }
    window.addEventListener("scroll", function() {
      if (!pend) {
        pend = true;
        requestAnimationFrame(cuadro);
      }
    }, {
      passive: true
    });
    window.addEventListener("resize", medir);
    if (window.ResizeObserver) new ResizeObserver(medir).observe(cab);
    medir();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(medir);
  })();
  Signo.mostrarLista = function(lista, si) {
    if (si) {
      lista.hidden = false;
      expandir(lista);
    } else contraer(lista, function() {
      lista.hidden = true;
      lista.style.overflow = "";
    });
  };
})();