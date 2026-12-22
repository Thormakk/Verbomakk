(function() {
  "use strict";
  var d = document;
  function T(s) {
    return window.TR ? window.TR(s) : s;
  }
  function $(s, c) {
    return (c || d).querySelector(s);
  }
  function $$(s, c) {
    return Array.prototype.slice.call((c || d).querySelectorAll(s));
  }
  var QUIETO = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, DUR = 460;
  var RESORTE = "linear(0.000 0.0%, 0.057 4.2%, 0.179 8.3%, 0.319 12.5%, 0.453 16.7%, 0.571 20.8%, 0.669 25.0%, 0.748 29.2%, 0.811 33.3%, 0.859 37.5%, 0.895 41.7%, 0.923 45.8%, 0.944 50.0%, 0.959 54.2%, 0.970 58.3%, 0.979 62.5%, 0.985 66.7%, 0.989 70.8%, 0.992 75.0%, 0.994 79.2%, 0.996 83.3%, 0.997 87.5%, 0.998 91.7%, 0.999 95.8%, 1 100%)";
  if (!(window.CSS && CSS.supports && CSS.supports("transition-timing-function", RESORTE))) RESORTE = "cubic-bezier(.22,.8,.25,1)";
  var LOCAL = location.protocol === "file:" || /^(localhost|127\.)/.test(location.hostname);
  var HERR = (location.pathname.match(/^\/(?:[a-z]{2}\/)?([^\/]+)\/$/) || [])[1] || "portada";
  if (/^[a-z]{2}$/.test(HERR)) HERR = "portada";
  function cambiarAlto(el, cambio) {
    if (QUIETO || !el.animate) {
      cambio();
      return;
    }
    var h0 = el.offsetHeight;
    cambio();
    var h1 = el.offsetHeight;
    el.style.overflow = "hidden";
    el.animate([ {
      height: h0 + "px"
    }, {
      height: h1 + "px"
    } ], {
      duration: DUR,
      easing: RESORTE
    }).onfinish = function() {
      el.style.overflow = "";
    };
    Array.prototype.forEach.call(el.children, function(c) {
      c.animate([ {
        opacity: 0
      }, {
        opacity: 1
      } ], {
        duration: DUR,
        easing: RESORTE
      });
    });
  }
  function rango(n, cortes, nombres) {
    for (var i = 0; i < cortes.length; i++) if (n <= cortes[i]) return nombres[i];
    return nombres[nombres.length - 1];
  }
  Signo.contar = function(dt) {
    if (LOCAL || navigator.onLine === false) return;
    dt.herramienta = HERR;
    if (typeof dt.n === "number") {
      dt.cantidad = rango(dt.n, [ 1, 5, 20, 100 ], [ "1", "2-5", "6-20", "21-100", "101+" ]);
      delete dt.n;
    }
    var extra = [];
    if (dt.formato) {
      extra.push("Formato: " + dt.formato);
      delete dt.formato;
    }
    if (dt.via) {
      extra.push("Vía: " + dt.via);
      delete dt.via;
    }
    var tipoQR = $(".gen-tipos [aria-selected=true]");
    if (tipoQR) extra.push("Contenido: " + (tipoQR.dataset.tipo || ""));
    if (Signo.conLogo) extra.push("Logo: sí");
    dt.opciones = extra.concat($$(".h-opciones .desp, .gen-datos .desp").filter(function(x) {
      return !x.closest("[hidden]");
    }).map(function(x) {
      var es = function(e) {
        return e.dataset && e.dataset.es || e.textContent;
      };
      return es($(".desp-rotulo", x)).replace(/:$/, "") + ": " + es($(".desp-valor", x));
    })).join(" · ").slice(0, 600);
    try {
      var cuerpo = JSON.stringify(dt);
      if (!(navigator.sendBeacon && navigator.sendBeacon("/api/contar", new Blob([ cuerpo ], {
        type: "application/json"
      })))) fetch("/api/contar", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: cuerpo,
        keepalive: true
      }).catch(function() {});
    } catch (e) {}
  };
  function armarForm(conTitulo) {
    return '<form class="escribinos" onsubmit="return false">' + (conTitulo ? "<h3>" + T("Escribinos") + "</h3>" : "") + "<p>" + T("Contanos qué pasó, qué mejorarías o lo que quieras preguntar.") + "</p>" + "<label>" + T("Tu mensaje") + '<textarea rows="4"></textarea></label><label>' + T("Tu correo (opcional: dejalo solo si querés que te respondamos)") + '<input type="email"></label>' + '<button type="submit" class="boton-principal">' + T("Enviar") + '</button><p class="enviado" hidden>' + T("Recibido. Gracias por escribirnos.") + '</p><p class="form-error" role="alert" hidden></p></form>';
  }
  var FORM = armarForm(true);
  var configSitio = null, scriptTurnstile = null;
  function config() {
    return configSitio || (configSitio = (LOCAL ? Promise.resolve({}) : fetch("/api/config").then(function(r) {
      return r.ok ? r.json() : {};
    })).catch(function() {
      return {};
    }));
  }
  function cargarTurnstile() {
    return scriptTurnstile || (scriptTurnstile = new Promise(function(ok, mal) {
      var s = d.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = function() {
        ok();
      };
      s.onerror = function() {
        scriptTurnstile = null;
        mal();
      };
      d.head.appendChild(s);
    }));
  }
  function prepararVerificacion(f) {
    if (f._prep) return f._prep;
    return f._prep = config().then(function(c) {
      if (!c.turnstile) return null;
      return cargarTurnstile().then(function() {
        var caja = d.createElement("div");
        caja.className = "verificacion";
        $("button[type=submit]", f).insertAdjacentElement("beforebegin", caja);
        f._tsId = window.turnstile.render(caja, {
          sitekey: c.turnstile,
          appearance: "interaction-only",
          execution: "execute",
          language: d.documentElement.lang || "es",
          callback: function(tk) {
            var cb = f._alToken;
            f._alToken = null;
            if (cb) cb(tk);
          },
          "error-callback": function() {
            var cb = f._alToken;
            f._alToken = null;
            if (cb) cb("");
          }
        });
        return f._tsId;
      });
    });
  }
  function tokenNuevo(f) {
    return prepararVerificacion(f).then(function(id) {
      if (id === null || id === undefined) return null;
      return new Promise(function(ok) {
        f._alToken = ok;
        if (f._usado) window.turnstile.reset(id);
        f._usado = true;
        window.turnstile.execute(id);
      });
    });
  }
  function activarForm(r) {
    var f = $("form.escribinos", r);
    if (!f) return;
    var boton = $("button[type=submit]", f), err = $(".form-error", f), ok = $(".enviado", f), TXT = boton.textContent;
    f.addEventListener("focusin", function() {
      prepararVerificacion(f).catch(function() {});
    });
    function mostrarError(t) {
      err.textContent = t;
      if (err.hidden) {
        err.hidden = false;
        Signo.expandir(err);
      }
    }
    f.addEventListener("submit", function() {
      if (boton.disabled) return;
      var texto = $("textarea", f).value.trim(), correo = $("input[type=email]", f).value.trim();
      if (!texto) {
        mostrarError(f.dataset.vacio || "Escribí tu mensaje.");
        return;
      }
      if (!err.hidden) Signo.contraer(err, function() {
        err.hidden = true;
        err.style.overflow = "";
      });
      boton.disabled = true;
      boton.textContent = f.dataset.enviando || "Enviando…";
      var ts = f.closest("#ts-respuesta"), causa = ts && $(".ts-causas button[aria-pressed=true]", ts);
      tokenNuevo(f).then(function(tk) {
        if (tk === "") throw 0;
        return fetch("/api/mensaje", {
          method: "POST",
          headers: {
            "content-type": "application/json"
          },
          body: JSON.stringify({
            tipo: ts ? "te-sirvio" : "escribinos",
            herramienta: HERR,
            causa: causa ? causa.dataset.es || causa.textContent : "",
            mensaje: texto,
            correo: correo,
            token: tk
          })
        });
      }).then(function(res) {
        if (!res.ok) throw 0;
        return res.json();
      }).then(function(dt) {
        if (!dt || !dt.ok) throw 0;
        $("textarea", f).value = "";
        $("input[type=email]", f).value = "";
        if (ok.hidden) {
          ok.hidden = false;
          Signo.expandir(ok);
        }
      }).catch(function() {
        mostrarError(f.dataset.error || "No se pudo enviar. Probá de nuevo en un rato.");
      }).then(function() {
        boton.disabled = false;
        boton.textContent = TXT;
      });
    });
  }
  Signo.FORM = FORM;
  Signo.activarForm = activarForm;
  Signo.tokenEn = function(caja) {
    return config().then(function(c) {
      if (!c.turnstile) return null;
      return cargarTurnstile().then(function() {
        return new Promise(function(ok) {
          if (caja._tsId === undefined) caja._tsId = window.turnstile.render(caja, {
            sitekey: c.turnstile,
            appearance: "interaction-only",
            execution: "execute",
            language: d.documentElement.lang || "es",
            callback: function(tk) {
              var cb = caja._cb;
              caja._cb = null;
              if (cb) cb(tk);
            },
            "error-callback": function() {
              var cb = caja._cb;
              caja._cb = null;
              if (cb) cb("");
            }
          }); else window.turnstile.reset(caja._tsId);
          caja._cb = ok;
          window.turnstile.execute(caja._tsId);
        });
      });
    });
  };
  var lugarForm = $("#lugar-form");
  if (lugarForm) {
    lugarForm.innerHTML = armarForm(!lugarForm.dataset.titulo);
    activarForm(lugarForm);
  }
  (function() {
    var r = $("#ts-respuesta");
    if (!r) return;
    var TD = r.dataset;
    $$("[data-ts]").forEach(function(b) {
      b.addEventListener("click", function() {
        if (!r.dataset.contado) {
          r.dataset.contado = "1";
          Signo.contar({
            accion: "te-sirvio",
            resultado: b.dataset.ts === "si" ? "si" : "no"
          });
        }
        if (b.dataset.ts === "si") {
          cambiarAlto(r, function() {
            r.innerHTML = "<p>" + T('Nos alegra. Si creés que podemos mejorar algo, <a href="/es/escribinos/">podés escribirnos</a>.') + "</p>";
          });
          return;
        }
        cambiarAlto(r, function() {
          r.innerHTML = '<p>Lamentamos que no te haya servido. ¿Qué pasó?</p><div class="ts-causas">' + [ "Dio un error", "El resultado no fue el que esperaba", "Le faltó algo que necesitaba", "Otra cosa" ].map(function(c) {
            return '<button type="button">' + c + "</button>";
          }).join("") + "</div>";
        });
        $$(".ts-causas button", r).forEach(function(c) {
          c.addEventListener("click", function() {
            $$(".ts-causas button", r).forEach(function(o) {
              o.setAttribute("aria-pressed", o === c);
            });
            if (!$("form", r)) {
              r.insertAdjacentHTML("beforeend", FORM);
              activarForm(r);
              Signo.expandir($("form", r));
            }
          });
        });
      });
    });
  })();
  d.addEventListener("click", function(e) {
    var sum = e.target.closest && e.target.closest("details > summary");
    if (!sum || QUIETO || !sum.parentNode.animate) return;
    var det = sum.parentNode;
    e.preventDefault();
    if (det.dataset.animando) return;
    det.dataset.animando = "1";
    var inicio = det.offsetHeight, fin, anim;
    det.style.overflow = "hidden";
    if (!det.open) {
      det.open = true;
      fin = det.offsetHeight;
      anim = det.animate([ {
        height: inicio + "px"
      }, {
        height: fin + "px"
      } ], {
        duration: DUR,
        easing: RESORTE
      });
      $$("p", det).forEach(function(p) {
        p.animate([ {
          opacity: 0
        }, {
          opacity: 1
        } ], {
          duration: DUR,
          easing: RESORTE
        });
      });
      anim.onfinish = function() {
        det.style.overflow = "";
        delete det.dataset.animando;
      };
    } else {
      fin = sum.offsetHeight + parseFloat(getComputedStyle(det).paddingTop) + parseFloat(getComputedStyle(det).paddingBottom);
      anim = det.animate([ {
        height: inicio + "px"
      }, {
        height: fin + "px"
      } ], {
        duration: DUR,
        easing: RESORTE
      });
      $$("p", det).forEach(function(p) {
        p.animate([ {
          opacity: 1
        }, {
          opacity: 0
        } ], {
          duration: DUR,
          easing: RESORTE,
          fill: "forwards"
        }).onfinish = function() {
          this.cancel();
        };
      });
      anim.onfinish = function() {
        det.open = false;
        det.style.overflow = "";
        delete det.dataset.animando;
      };
    }
  });
  $$("[data-cripto]").forEach(function(a) {
    a.addEventListener("click", function(e) {
      e.preventDefault();
      var ok = function() {
        var t = a.textContent;
        a.textContent = "Dirección copiada";
        setTimeout(function() {
          a.textContent = t;
        }, 2200);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(a.dataset.cripto).then(ok, function() {});
    });
  });
})();

(function() {
  "use strict";
  var BLOQUES = {
    "300x250": "6555834208",
    "160x600": "5554898676",
    "728x90": "2616589192",
    "468x60": "1760617188"
  };
  var CLIENTE = "ca-pub-1961541553388127", programado = 0;
  var KA_URL = "https://play.google.com/store/apps/details?id=com.thormakk.keyarmor&referrer=utm_source%3Dverbomakk%26utm_medium%3Daviso%26utm_campaign%3Dweb";
  function KA_INSIGNIA() {
    var l = (document.documentElement.lang || "es").toLowerCase().slice(0, 2);
    var m = {
      es: "es-419",
      pt: "pt-br",
      zh: "zh-cn",
      uk: "en"
    };
    var f = m[l] || l;
    return '<img class="ap-gp' + (f === "en" ? "" : " ap-gp-n") + '" src="/img/gp/' + f + '.png" alt="Google Play" width="646" height="250">';
  }
  var KA_ENLACE = ' href="' + KA_URL + '" target="_blank" rel="noopener"';
  function KA_FRANJA() {
    return '<a class="ap-franja"' + KA_ENLACE + '><span class="ap-texto">KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.</span><span class="ap-boton">' + KA_INSIGNIA() + "</span></a>";
  }
  function KA_CAJA() {
    return '<a class="ap-caja"' + KA_ENLACE + '><b class="ap-titulo">Tus contraseñas, solo en tu teléfono</b><span class="ap-texto">KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.</span><span class="ap-boton">' + KA_INSIGNIA() + "</span></a>";
  }
  function KA_CHICA() {
    return '<a class="ap-chica"' + KA_ENLACE + '><span class="ap-texto">KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.</span><span class="ap-boton">' + KA_INSIGNIA() + "</span></a>";
  }
  function KA_COLUMNA() {
    return '<a class="ap-col"' + KA_ENLACE + '><span class="ap-ic"></span><b class="ap-tit">Tus contraseñas, solo en tu teléfono</b><span class="ap-sep"></span><span class="ap-it">Gestor de contraseñas para Android</span><span class="ap-it">Sin cuenta</span><span class="ap-it">Tus datos cifrados en tu teléfono</span><span class="ap-it">Plan gratuito con contraseñas ilimitadas</span><span class="ap-sep"></span><span class="ap-pr">Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora</span><span class="ap-boton">' + KA_INSIGNIA() + "</span></a>";
  }
  var ANUNCIOS_DE = "propios";
  function reales() {
    var c = document.documentElement.classList;
    return c.contains("produccion") && !c.contains("sin-anuncios") && !c.contains("sin-anuncio-pagina") && !self.crossOriginIsolated;
  }
  function medida(caja) {
    var a = caja.parentElement;
    if (a.classList.contains("anuncio-columna")) return "160x600";
    if (a.classList.contains("anuncio-herr")) return "300x250";
    var w = caja.offsetWidth;
    return w >= 728 ? "728x90" : w >= 468 ? "468x60" : "";
  }
  var AVISOS_POR_MEDIDA = {
    "728x90": KA_FRANJA,
    "468x60": KA_CHICA,
    "300x250": KA_CAJA,
    "160x600": KA_COLUMNA
  };
  function llenarPropios() {
    var d = document.documentElement;
    if (d.classList.contains("sin-anuncios") || d.classList.contains("sin-anuncio-pagina")) return;
    document.querySelectorAll(".anuncio > div").forEach(function(caja) {
      if (!caja.getClientRects().length || !caja.offsetWidth) return;
      var m = medida(caja), h = AVISOS_POR_MEDIDA[m];
      if (!h || caja.getAttribute("data-ap") === m) return;
      caja.setAttribute("data-ap", m);
      caja.className = (caja.className + " ap-x").trim();
      caja.innerHTML = h();
    });
  }
  function llenar() {
    if (ANUNCIOS_DE === "propios") return llenarPropios();
    if (!reales()) return;
    document.querySelectorAll(".anuncio > div").forEach(function(caja) {
      if (!caja.getClientRects().length || !caja.offsetWidth) return;
      var m = medida(caja), ins = caja.querySelector("ins.adsbygoogle");
      if (!m || !BLOQUES[m]) {
        if (ins) caja.removeChild(ins);
        return;
      }
      if (ins && ins.dataset.medida === m) return;
      var p = m.split("x");
      ins = document.createElement("ins");
      ins.className = "adsbygoogle";
      ins.dataset.medida = m;
      ins.style.cssText = "display:inline-block;flex:none;margin:-1px;width:" + p[0] + "px;height:" + p[1] + "px";
      ins.setAttribute("data-ad-client", CLIENTE);
      ins.setAttribute("data-ad-slot", BLOQUES[m]);
      caja.textContent = "";
      caja.appendChild(ins);
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (e) {}
    });
  }
  function pedir() {
    if (programado) return;
    programado = setTimeout(function() {
      programado = 0;
      llenar();
    }, 0);
  }
  if (document.readyState === "complete") pedir(); else window.addEventListener("load", pedir);
  var t = 0;
  window.addEventListener("resize", function() {
    clearTimeout(t);
    t = setTimeout(pedir, 250);
  });
})();