(function() {
  "use strict";
  var d = document, raiz = d.documentElement;
  var S = window.Signo = window.Signo || {};
  var bt = d.getElementById("boton-tema");
  if (bt) bt.addEventListener("click", function() {
    var t = raiz.dataset.tema === "tinta" ? "papel" : "tinta";
    raiz.dataset.tema = t;
    try {
      localStorage.setItem("signomakk-tema", t);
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
  function cerrarTodas(salvo) {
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
    boton.addEventListener("click", function(ev) {
      ev.stopPropagation();
      var abrir = lista.hidden;
      cerrarTodas(lista);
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