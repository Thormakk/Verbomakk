(function() {
  "use strict";
  var d = document, raiz = d.documentElement;
  var S = window.Signo = window.Signo || {};
  var bt = d.getElementById("boton-tema");
  if (bt) bt.addEventListener("click", function() {
    var t = raiz.dataset.tema === "tinta" ? "papel" : "tinta";
    raiz.dataset.tema = t;
    try {
      localStorage.setItem("verbomakk-tema", t);
    } catch (e) {}
  });
  S.FRENTES = [ [ "Tinta", "#2A2723" ], [ "Negro", "#000000" ], [ "Ámbar", "#8A4F0C" ], [ "Azul", "#1F3A5F" ], [ "Verde", "#25503A" ], [ "Bordó", "#6E1E2B" ], [ "Violeta", "#4A2E6B" ] ];
  S.FONDOS = [ [ "Blanco", "#FFFFFF" ], [ "Papel", "#F2EFE8" ], [ "Arena", "#EDE3CF" ], [ "Celeste", "#E3ECF4" ], [ "Menta", "#E2EFE6" ], [ "Transparente", "transparent" ] ];
  S.muestras = function(caja, lista, inicial, alCambiar) {
    var cont = caja.querySelector(".muestras"), rot = caja.querySelector(".colores-rot b");
    lista.forEach(function(m) {
      var b = d.createElement("button");
      b.type = "button";
      b.title = m[0];
      b.setAttribute("aria-label", m[0]);
      b.setAttribute("aria-pressed", String(m[1] === inicial));
      b.style.background = m[1] === "transparent" ? "repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0/8px 8px" : m[1];
      b.addEventListener("click", function() {
        rot.textContent = m[0];
        cont.querySelectorAll("button").forEach(function(x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        alCambiar(m[1]);
      });
      cont.appendChild(b);
    });
  };
  function mostrar(l, si) {
    if (S.mostrarLista) S.mostrarLista(l, si); else l.hidden = !si;
  }
  var DUR_E = 460, RES_E = "linear(0.000 0.0%, 0.057 4.2%, 0.179 8.3%, 0.319 12.5%, 0.453 16.7%, 0.571 20.8%, 0.669 25.0%, 0.748 29.2%, 0.811 33.3%, 0.859 37.5%, 0.895 41.7%, 0.923 45.8%, 0.944 50.0%, 0.959 54.2%, 0.970 58.3%, 0.979 62.5%, 0.985 66.7%, 0.989 70.8%, 0.992 75.0%, 0.994 79.2%, 0.996 83.3%, 0.997 87.5%, 0.998 91.7%, 0.999 95.8%, 1 100%)";
  if (!(window.CSS && CSS.supports && CSS.supports("transition-timing-function", RES_E))) RES_E = "cubic-bezier(.22,.8,.25,1)";
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) DUR_E = 0;
  var empujado = null, ESPACIO_BARRA = 14, CERCA = 48;
  function corrida(el) {
    var b = el.closest(".h-opciones");
    if (!b) return 0;
    var m = getComputedStyle(b).transform, v = m && m !== "none" ? m.match(/\(([^)]+)\)/) : null;
    return v ? parseFloat(v[1].split(",")[5]) || 0 : 0;
  }
  function altoDe(ul) {
    var vis = ul.style.visibility, oculto = ul.hidden;
    ul.style.visibility = "hidden";
    ul.hidden = false;
    var h = ul.offsetHeight;
    ul.hidden = oculto;
    ul.style.visibility = vis;
    return h;
  }
  function altoArriba(ul) {
    var dp = ul.parentNode, b = dp && dp.querySelector(".desp-boton");
    if (!b || !dp.classList.contains("arriba")) return altoDe(ul);
    var vis = ul.style.visibility, oculto = ul.hidden;
    ul.style.visibility = "hidden";
    ul.hidden = false;
    var h = Math.max(0, b.getBoundingClientRect().top - ul.getBoundingClientRect().top);
    ul.hidden = oculto;
    ul.style.visibility = vis;
    return h || altoDe(ul);
  }
  function tapariaAnuncio(boton, ul, haciaArriba, corrido) {
    var h = altoDe(ul), r0 = boton.getBoundingClientRect(), c0 = corrida(boton), r = {
      top: r0.top - c0,
      bottom: r0.bottom - c0,
      left: r0.left,
      right: r0.right
    }, top = r.bottom, bot = top + h;
    if (haciaArriba) {
      bot = r.top + (corrido || 0);
      top = bot - h;
    }
    var vis = ul.style.visibility, oculto = ul.hidden;
    ul.style.visibility = "hidden";
    ul.hidden = false;
    var rl = ul.getBoundingClientRect(), izq = Math.min(r.left, rl.left), der = Math.max(r.right, rl.right);
    ul.hidden = oculto;
    ul.style.visibility = vis;
    return Array.prototype.some.call(d.querySelectorAll('.anuncio, [aria-label="Publicidad"]'), function(an) {
      if (!an.offsetParent) return false;
      var q = an.getBoundingClientRect();
      return q.width > 0 && q.left < der && q.right > izq && q.top - CERCA < bot && q.bottom + CERCA > top;
    });
  }
  function filaHaciaArriba(dp) {
    var t = dp.getBoundingClientRect().top;
    return Array.prototype.some.call(d.querySelectorAll(".desp"), function(x) {
      if (!x.offsetParent || Math.abs(x.getBoundingClientRect().top - t) > 4) return false;
      var b = x.querySelector(".desp-boton"), l = x.querySelector(".desp-lista");
      return b && l && tapariaAnuncio(b, l);
    });
  }
  function empujarSiHaceFalta(dp, boton, ul) {
    var bloque = dp.closest(".h-opciones");
    var cab = d.querySelector(".cabecera"), rc = cab ? cab.getBoundingClientRect() : null;
    var techo = (rc && rc.bottom > 0 ? rc.bottom : 0) + ESPACIO_BARRA;
    var falta = techo - (boton.getBoundingClientRect().top - corrida(boton) - altoArriba(ul));
    if (falta <= 0) return 0;
    if (!bloque) {
      var conBarra = (cab ? cab.offsetHeight : 0) + ESPACIO_BARRA - (boton.getBoundingClientRect().top - altoArriba(ul));
      window.scrollBy({
        top: -Math.ceil(Math.max(falta, conBarra)),
        behavior: DUR_E ? "smooth" : "auto"
      });
      return 0;
    }
    bloque.style.transition = "transform " + DUR_E + "ms " + RES_E;
    bloque.style.transform = "translateY(" + Math.ceil(falta) + "px)";
    empujado = bloque;
    return Math.ceil(falta);
  }
  function ubicar(dp, boton, lista, reintentar) {
    dp.classList.toggle("arriba", filaHaciaArriba(dp));
    if (!dp.classList.contains("arriba")) {
      var sobra = boton.getBoundingClientRect().bottom + 4 + altoDe(lista) + ESPACIO_BARRA - window.innerHeight;
      if (sobra > 0) window.scrollBy({
        top: Math.ceil(sobra),
        behavior: DUR_E ? "smooth" : "auto"
      });
      return;
    }
    var bloque = dp.closest(".h-opciones"), cab = d.querySelector(".cabecera"), rc = cab ? cab.getBoundingClientRect() : null;
    var techo = (rc && rc.bottom > 0 ? rc.bottom : 0) + ESPACIO_BARRA, falta = Math.max(0, Math.ceil(techo - (boton.getBoundingClientRect().top - corrida(boton) - altoArriba(lista))));
    if (tapariaAnuncio(boton, lista, true, bloque ? falta : 0) && reintentar && window.scrollY > 0) {
      lista.style.visibility = "hidden";
      window.scrollTo({
        top: 0,
        behavior: DUR_E ? "smooth" : "auto"
      });
      setTimeout(function() {
        ubicar(dp, boton, lista, false);
        lista.style.visibility = "";
      }, DUR_E ? 520 : 0);
      return;
    }
    empujarSiHaceFalta(dp, boton, lista);
  }
  function soltarEmpuje() {
    if (empujado) {
      empujado.style.transform = "";
      empujado = null;
    }
  }
  function cerrarTodas(salvo) {
    if (!salvo) soltarEmpuje();
    d.querySelectorAll(".desp-lista").forEach(function(l) {
      if (l !== salvo && !l.hidden) mostrar(l, false);
    });
    d.querySelectorAll(".desp-boton").forEach(function(b) {
      if (!salvo || b.getAttribute("aria-controls") !== salvo.id) b.setAttribute("aria-expanded", "false");
    });
  }
  d.addEventListener("click", function() {
    cerrarTodas();
  });
  S.desp = function(dp, alElegir) {
    var boton = dp.querySelector(".desp-boton"), lista = dp.querySelector(".desp-lista"), valor = dp.querySelector(".desp-valor");
    if (lista.querySelectorAll("li").length > 6) lista.classList.add("dos");
    boton.addEventListener("click", function(ev) {
      ev.stopPropagation();
      var abrir = lista.hidden;
      cerrarTodas(lista);
      soltarEmpuje();
      if (abrir) ubicar(dp, boton, lista, true);
      mostrar(lista, abrir);
      boton.setAttribute("aria-expanded", String(abrir));
    });
    lista.querySelectorAll("li").forEach(function(li) {
      li.tabIndex = -1;
      li.addEventListener("click", function() {
        lista.querySelectorAll("li").forEach(function(x) {
          x.setAttribute("aria-selected", String(x === li));
        });
        valor.textContent = li.dataset.corto || li.textContent;
        cerrarTodas();
        alElegir(li.dataset.v, li);
      });
    });
  };
  function nombreLocal(n) {
    var m = n.match(/^(codigos-de-barras|codigos-qr|codigo-qr|codigo)(.*)$/);
    if (!m || !window.TR) return n;
    var t = window.TR("§archivo:" + m[1]);
    return (t.indexOf("§") === 0 ? m[1] : t) + m[2];
  }
  S.bajar = function(blob, nombre) {
    var a = d.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nombreLocal(nombre);
    d.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function() {
      URL.revokeObjectURL(a.href);
    }, 4e3);
  };
})();

(function() {
  "use strict";
  var d = document;
  function textoDe(el) {
    return {
      getBoundingClientRect: function() {
        var r = d.createRange();
        r.selectNodeContents(el);
        return r.getBoundingClientRect();
      }
    };
  }
  function ubicarAnuncio() {
    var capa = d.getElementById("capa-anuncio");
    if (!capa) return;
    var env = capa.parentNode, anc = capa.querySelector(".anuncio-columna"), baj = textoDe(d.querySelector(".portada .titulo h1")), pie = d.querySelector(".pie");
    env.style.minHeight = "";
    if (getComputedStyle(capa).display !== "none") {
      var b0 = env.getBoundingClientRect(), t0 = baj.getBoundingClientRect();
      env.style.minHeight = Math.ceil(t0.bottom + 56 - b0.top + (anc.offsetHeight || 600) + 56 - (parseFloat(getComputedStyle(pie).marginTop) || 0)) + "px";
    }
    var base = env.getBoundingClientRect(), t = baj.getBoundingClientRect(), p = pie.getBoundingClientRect();
    capa.style.top = Math.round(t.bottom + 56 - base.top) + "px";
    capa.style.bottom = Math.round(base.bottom - p.top + 56) + "px";
    var alto = anc.offsetHeight || 600, nace = Math.round(t.bottom + 56 + window.scrollY);
    anc.style.top = "calc(var(--cab-of, 0px) + " + Math.max(16, Math.min(nace, Math.round(window.innerHeight / 2 - alto / 2))) + "px)";
  }
  window.addEventListener("resize", ubicarAnuncio);
  window.addEventListener("load", ubicarAnuncio);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(ubicarAnuncio);
})();

(function() {
  "use strict";
  var QUIETO = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  Signo.espera = function() {
    var capa = document.createElement("div");
    capa.className = "procesando";
    capa.setAttribute("role", "alertdialog");
    capa.setAttribute("aria-live", "polite");
    capa.innerHTML = '<div class="proc-caja"><span class="spinner" aria-hidden="true"></span><p class="proc-texto"></p><button type="button" class="boton-borde">Cancelar</button></div>';
    document.body.appendChild(capa);
    requestAnimationFrame(function() {
      capa.classList.add("visible");
    });
    return {
      texto: function(t) {
        capa.querySelector(".proc-texto").textContent = t;
      },
      alCancelar: function(f) {
        capa.querySelector("button").addEventListener("click", f);
      },
      cerrar: function() {
        capa.classList.remove("visible");
        setTimeout(function() {
          capa.remove();
        }, QUIETO ? 0 : 460);
      }
    };
  };
})();

document.documentElement.classList.add("armada");