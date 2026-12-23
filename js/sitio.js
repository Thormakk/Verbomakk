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
  var KA_TX = {
    en: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "With Premium: backup to Google Drive, Time Machine, and an app disguised as a calculator",
      "Gestor de contraseñas para Android": "Password Manager for Android",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - password manager for Android. No account. Your data encrypted on your phone. Free plan with unlimited passwords. With Premium: Google Drive backup, Time Machine to go back, and an app that disguises itself as a calculator.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: your passwords only on your phone. No account, and unlimited passwords for free.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: your passwords only on your phone. No account. Free.",
      "Plan gratuito con contraseñas ilimitadas": "Free plan with unlimited passwords",
      "Sin cuenta": "No account",
      "Tus contraseñas, solo en tu teléfono": "Your passwords, only on your phone",
      "Tus datos cifrados en tu teléfono": "Your encrypted data on your phone"
    },
    cs: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "S Premium: záloha do Google Drive, Time Machine a aplikace maskovaná jako kalkulačka",
      "Gestor de contraseñas para Android": "Správce hesel pro Android",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - správce hesel pro Android. Bez účtu. Vaše data zašifrovaná ve vašem telefonu. Bezplatný tarif s neomezeným počtem hesel. S Premium: záloha na Google Drive, Time Machine pro návrat zpět a aplikace, která se maskuje jako kalkulačka.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: vaše hesla jen ve vašem telefonu. Bez účtu a s neomezeným počtem hesel zdarma.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: hesla pouze na telefonu. Žádný účet. Zdarma.",
      "Plan gratuito con contraseñas ilimitadas": "Bezplatný plán s neomezeným počtem hesel",
      "Sin cuenta": "Bez účtu",
      "Tus contraseñas, solo en tu teléfono": "Vaše hesla, jen ve vašem telefonu",
      "Tus datos cifrados en tu teléfono": "Vaše zašifrovaná data na telefonu"
    },
    de: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "Mit Premium: Backup auf Google Drive, Time Machine und eine App, die als Taschenrechner getarnt ist",
      "Gestor de contraseñas para Android": "Passwortmanager für Android",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - Passwortmanager für Android. Ohne Konto. Ihre Daten verschlüsselt auf Ihrem Handy. Kostenloser Plan mit unbegrenzt vielen Passwörtern. Mit Premium: Backup in Google Drive, Time Machine zum Zurückgehen und eine App, die sich als Taschenrechner tarnt.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: Ihre Passwörter nur auf Ihrem Handy. Ohne Konto und mit unbegrenzt vielen Passwörtern kostenlos.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: Ihre Passwörter nur auf Ihrem Handy. Kein Konto. Kostenlos.",
      "Plan gratuito con contraseñas ilimitadas": "Kostenloser Tarif mit unbegrenzten Passwörtern",
      "Sin cuenta": "Kein Konto",
      "Tus contraseñas, solo en tu teléfono": "Ihre Passwörter nur auf Ihrem Handy",
      "Tus datos cifrados en tu teléfono": "Ihre verschlüsselten Daten auf Ihrem Handy"
    },
    fr: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "Avec Premium : sauvegarde sur Google Drive, Time Machine et une application déguisée en calculatrice",
      "Gestor de contraseñas para Android": "Gestionnaire de mots de passe pour Android",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - gestionnaire de mots de passe pour Android. Sans compte. Vos données chiffrées sur votre téléphone. Offre gratuite avec mots de passe illimités. Avec Premium : sauvegarde sur Google Drive, Time Machine pour revenir en arrière et une application qui se déguise en calculatrice.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor : vos mots de passe uniquement sur votre téléphone. Sans compte, et mots de passe illimités gratuitement.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor : vos mots de passe uniquement sur votre téléphone. Pas de compte. Gratuit.",
      "Plan gratuito con contraseñas ilimitadas": "Plan gratuit avec mots de passe illimités",
      "Sin cuenta": "Sans compte",
      "Tus contraseñas, solo en tu teléfono": "Vos mots de passe, uniquement sur votre téléphone",
      "Tus datos cifrados en tu teléfono": "Vos données chiffrées sur votre téléphone"
    },
    hi: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "Premium में: Google Drive में बैकअप, Time Machine और कैलकुलेटर का रूप लेने वाला ऐप",
      "Gestor de contraseñas para Android": "Android के लिए पासवर्ड मैनेजर",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - Android के लिए पासवर्ड मैनेजर। बिना खाते के। आपका डेटा आपके फ़ोन में एन्क्रिप्ट रहता है। मुफ़्त प्लान में असीमित पासवर्ड। Premium में: Google Drive में बैकअप, पीछे लौटने के लिए Time Machine और कैलकुलेटर का रूप लेने वाला ऐप।",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: आपके पासवर्ड सिर्फ़ आपके फ़ोन में। बिना खाते के, और मुफ़्त में असीमित पासवर्ड।",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: आपके पासवर्ड सिर्फ़ आपके फ़ोन में। बिना खाते के। मुफ़्त।",
      "Plan gratuito con contraseñas ilimitadas": "मुफ़्त प्लान में असीमित पासवर्ड",
      "Sin cuenta": "बिना खाते के",
      "Tus contraseñas, solo en tu teléfono": "आपके पासवर्ड, सिर्फ़ आपके फ़ोन में",
      "Tus datos cifrados en tu teléfono": "आपके फोन पर आपका एन्क्रिप्टेड डेटा"
    },
    id: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "Dengan Premium: cadangan ke Google Drive, Time Machine, dan aplikasi yang disamarkan sebagai kalkulator",
      "Gestor de contraseñas para Android": "Manajer Kata Sandi untuk Android",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - pengelola kata sandi untuk Android. Tanpa akun. Data Anda terenkripsi di ponsel Anda. Paket gratis dengan kata sandi tak terbatas. Dengan Premium: cadangan di Google Drive, Time Machine untuk kembali ke sebelumnya, dan aplikasi yang menyamar sebagai kalkulator.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: kata sandi Anda hanya di ponsel Anda. Tanpa akun dan kata sandi tak terbatas secara gratis.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: kata sandi hanya di ponsel. Tidak ada akun. Gratis.",
      "Plan gratuito con contraseñas ilimitadas": "Paket gratis dengan kata sandi tanpa batas",
      "Sin cuenta": "Tanpa akun",
      "Tus contraseñas, solo en tu teléfono": "Kata sandi Anda, hanya di ponsel Anda",
      "Tus datos cifrados en tu teléfono": "Data terenkripsi Anda di ponsel Anda"
    },
    it: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "Con Premium: backup su Google Drive, Time Machine e un'app mascherata da calcolatrice",
      "Gestor de contraseñas para Android": "Password Manager per Android",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - gestore di password per Android. Senza account. I tuoi dati cifrati sul tuo telefono. Piano gratuito con password illimitate. Con Premium: backup su Google Drive, Time Machine per tornare indietro e un'app che si traveste da calcolatrice.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: le tue password solo sul tuo telefono. Senza account e con password illimitate gratis.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: le tue password solo sul telefono. Nessun account. Gratis.",
      "Plan gratuito con contraseñas ilimitadas": "Piano gratuito con password illimitate",
      "Sin cuenta": "Senza account",
      "Tus contraseñas, solo en tu teléfono": "Le tue password, solo sul tuo telefono",
      "Tus datos cifrados en tu teléfono": "I tuoi dati crittografati sul tuo telefono"
    },
    ja: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "Premium：Google Driveへのバックアップ、Time Machine、電卓に偽装するアプリ",
      "Gestor de contraseñas para Android": "Android用パスワードマネージャー",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - Android用パスワードマネージャー。アカウント不要。データはスマートフォン内で暗号化。無料プランはパスワード無制限。Premiumでは、Google Driveへのバックアップ、元に戻せるTime Machine、電卓に偽装するアプリが使えます。",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor：パスワードはスマートフォンの中だけに。アカウント不要で、無料でパスワード無制限。",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor：パスワードはスマートフォンの中だけに。アカウント不要。無料。",
      "Plan gratuito con contraseñas ilimitadas": "無料プランはパスワード無制限",
      "Sin cuenta": "アカウント不要",
      "Tus contraseñas, solo en tu teléfono": "パスワードは、あなたのスマートフォンの中だけに保管",
      "Tus datos cifrados en tu teléfono": "あなたのスマートフォンの暗号化されたデータ"
    },
    ko: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "Premium: Google Drive 백업, Time Machine, 계산기로 위장하는 앱",
      "Gestor de contraseñas para Android": "안드로이드용 비밀번호 관리자",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - Android용 비밀번호 관리자. 계정 없음. 데이터는 휴대폰에서 암호화됩니다. 무료 플랜은 비밀번호 무제한. Premium에서는 Google Drive 백업, 이전으로 되돌리는 Time Machine, 계산기로 위장하는 앱을 쓸 수 있습니다.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: 비밀번호는 내 휴대폰에만. 계정 없이, 무료로 비밀번호 무제한.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: 비밀번호는 내 휴대폰에만. 계정 없음. 무료.",
      "Plan gratuito con contraseñas ilimitadas": "무료 플랜은 비밀번호 무제한",
      "Sin cuenta": "계정 없음",
      "Tus contraseñas, solo en tu teléfono": "비밀번호는 내 휴대폰에만",
      "Tus datos cifrados en tu teléfono": "휴대폰에 저장된 암호화된 데이터"
    },
    nl: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "Met Premium: back-up naar Google Drive, Time Machine en een app vermomd als rekenmachine",
      "Gestor de contraseñas para Android": "Wachtwoordmanager voor Android",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - wachtwoordmanager voor Android. Zonder account. Je gegevens versleuteld op je telefoon. Gratis abonnement met onbeperkt wachtwoorden. Met Premium: back-up in Google Drive, Time Machine om terug te gaan en een app die zich vermomt als rekenmachine.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: je wachtwoorden alleen op je telefoon. Zonder account en gratis onbeperkt wachtwoorden.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: je wachtwoorden alleen op je telefoon. Geen account. Gratis.",
      "Plan gratuito con contraseñas ilimitadas": "Gratis abonnement met onbeperkte wachtwoorden",
      "Sin cuenta": "Geen account",
      "Tus contraseñas, solo en tu teléfono": "Je wachtwoorden, alleen op je telefoon",
      "Tus datos cifrados en tu teléfono": "Je versleutelde gegevens op je telefoon"
    },
    pl: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "Z Premium: kopia zapasowa na Google Drive, Time Machine oraz aplikację ukrytą jako kalkulator",
      "Gestor de contraseñas para Android": "Menedżer haseł na Androida",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - menedżer haseł na Androida. Bez konta. Twoje dane zaszyfrowane na Twoim telefonie. Darmowy plan z nieograniczoną liczbą haseł. W Premium: kopia zapasowa w Google Drive, Time Machine do cofania zmian i aplikacja, która udaje kalkulator.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: Twoje hasła tylko na Twoim telefonie. Bez konta i z nieograniczoną liczbą haseł za darmo.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: hasła tylko na telefonie. Brak konta. Za darmo.",
      "Plan gratuito con contraseñas ilimitadas": "Darmowy plan z nieograniczoną liczbą haseł",
      "Sin cuenta": "Bez konta",
      "Tus contraseñas, solo en tu teléfono": "Twoje hasła, tylko na Twoim telefonie",
      "Tus datos cifrados en tu teléfono": "Twoje zaszyfrowane dane na telefonie"
    },
    pt: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "Com Premium: backup para Google Drive, Time Machine e um aplicativo disfarçado de calculadora",
      "Gestor de contraseñas para Android": "Gerenciador de senhas para Android",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - gerenciador de senhas para Android. Sem conta. Seus dados criptografados no seu celular. Plano gratuito com senhas ilimitadas. Com o Premium: backup no Google Drive, Time Machine para voltar atrás e um app que se disfarça de calculadora.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: suas senhas só no seu celular. Sem conta e com senhas ilimitadas de graça.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: suas senhas somente no celular. Sem conta. Grátis.",
      "Plan gratuito con contraseñas ilimitadas": "Plano gratuito com senhas ilimitadas",
      "Sin cuenta": "Sem conta",
      "Tus contraseñas, solo en tu teléfono": "Suas senhas, só no seu celular",
      "Tus datos cifrados en tu teléfono": "Seus dados criptografados no seu telefone"
    },
    ru: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "С Premium: резервное копирование в Google Drive, Time Machine и приложение, замаскированное под калькулятор",
      "Gestor de contraseñas para Android": "Менеджер паролей для Android",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - менеджер паролей для Android. Без аккаунта. Ваши данные зашифрованы на вашем телефоне. Бесплатный тариф с неограниченным числом паролей. В Premium: резервная копия в Google Drive, Time Machine для возврата назад и приложение, которое маскируется под калькулятор.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: ваши пароли только на вашем телефоне. Без аккаунта и с неограниченным числом паролей бесплатно.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: ваши пароли только на вашем телефоне. Без аккаунта. Бесплатно.",
      "Plan gratuito con contraseñas ilimitadas": "Бесплатный тариф с неограниченным количеством паролей",
      "Sin cuenta": "Без аккаунта",
      "Tus contraseñas, solo en tu teléfono": "Ваши пароли только на вашем телефоне",
      "Tus datos cifrados en tu teléfono": "Ваши зашифрованные данные на телефоне"
    },
    sk: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "S Premium: záloha na Google Drive, Time Machine a aplikáciu maskovanú ako kalkulačka",
      "Gestor de contraseñas para Android": "Správca hesiel pre Android",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - správca hesiel pre Android. Bez účtu. Vaše údaje zašifrované vo vašom telefóne. Bezplatný plán s neobmedzeným počtom hesiel. S Premium: záloha na Google Drive, Time Machine na návrat späť a aplikácia, ktorá sa maskuje ako kalkulačka.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: vaše heslá iba vo vašom telefóne. Bez účtu a s neobmedzeným počtom hesiel zadarmo.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: vaše heslá iba v telefóne. Žiadny účet. Zadarmo.",
      "Plan gratuito con contraseñas ilimitadas": "Bezplatný plán s neobmedzeným počtom hesiel",
      "Sin cuenta": "Bez účtu",
      "Tus contraseñas, solo en tu teléfono": "Vaše heslá, iba vo vašom telefóne",
      "Tus datos cifrados en tu teléfono": "Vaše zašifrované dáta vo vašom telefóne"
    },
    sv: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "Med Premium: backup till Google Drive, Time Machine och en app förklädd till en miniräknare",
      "Gestor de contraseñas para Android": "Lösenordshanterare för Android",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - lösenordshanterare för Android. Utan konto. Dina data krypterade i din telefon. Gratisplan med obegränsat antal lösenord. Med Premium: säkerhetskopia i Google Drive, Time Machine för att gå tillbaka och en app som förklär sig till en miniräknare.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: dina lösenord bara i din telefon. Utan konto och med obegränsat antal lösenord gratis.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: dina lösenord endast på din telefon. Inget konto. Gratis.",
      "Plan gratuito con contraseñas ilimitadas": "Gratis abonnemang med obegränsade lösenord",
      "Sin cuenta": "Utan konto",
      "Tus contraseñas, solo en tu teléfono": "Dina lösenord, bara i din telefon",
      "Tus datos cifrados en tu teléfono": "Dina krypterade data på din telefon"
    },
    tr: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "Premium ile: Google Drive, Time Machine ve hesap makinesi kılığında bir uygulamaya yedekleme",
      "Gestor de contraseñas para Android": "Android için Şifre Yöneticisi",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - Android için şifre yöneticisi. Hesap gerekmez. Verileriniz telefonunuzda şifrelenir. Sınırsız şifre içeren ücretsiz plan. Premium ile: Google Drive'da yedekleme, geri dönmek için Time Machine ve hesap makinesi gibi görünen bir uygulama.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: şifreleriniz yalnızca telefonunuzda. Hesapsız ve ücretsiz sınırsız şifre.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: şifreleriniz yalnızca telefonunuzda. Hesap gerekmez. Ücretsiz.",
      "Plan gratuito con contraseñas ilimitadas": "Sınırsız şifre içeren ücretsiz plan",
      "Sin cuenta": "Hesap gerekmez",
      "Tus contraseñas, solo en tu teléfono": "Şifreleriniz yalnızca telefonunuzda",
      "Tus datos cifrados en tu teléfono": "Telefonunuzdaki şifrelenmiş verileriniz"
    },
    uk: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "З Premium: резервне копіювання на Google Drive, Time Machine та додаток, замаскований під калькулятор",
      "Gestor de contraseñas para Android": "Менеджер паролів для Android",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - менеджер паролів для Android. Без облікового запису. Ваші дані зашифровані у вашому телефоні. Безкоштовний план із необмеженою кількістю паролів. У Premium: резервна копія в Google Drive, Time Machine для повернення назад і застосунок, що маскується під калькулятор.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor: ваші паролі лише у вашому телефоні. Без облікового запису та з необмеженою кількістю паролів безкоштовно.",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor: ваші паролі лише у вашому телефоні. Без облікового запису. Безкоштовно.",
      "Plan gratuito con contraseñas ilimitadas": "Безкоштовний план з необмеженою кількістю паролів",
      "Sin cuenta": "Без облікового запису",
      "Tus contraseñas, solo en tu teléfono": "Ваші паролі лише у вашому телефоні",
      "Tus datos cifrados en tu teléfono": "Ваші зашифровані дані на телефоні"
    },
    zh: {
      "Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora": "升级 Premium 后：Google Drive 备份、Time Machine，以及伪装成计算器的应用",
      "Gestor de contraseñas para Android": "安卓密码管理器",
      "KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.": "KeyArmor - Android 密码管理器。无需账号。数据在手机上加密。免费版可存无限个密码。升级 Premium 后可使用：Google Drive 备份、可回到过去的 Time Machine，以及伪装成计算器的应用。",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.": "KeyArmor：密码只保存在你的手机上。无需账号，免费无限存储密码。",
      "KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.": "KeyArmor：密码只保存在你的手机上。无需账号。免费。",
      "Plan gratuito con contraseñas ilimitadas": "免费套餐，密码无限",
      "Sin cuenta": "无需账号",
      "Tus contraseñas, solo en tu teléfono": "你的密码，只在你的手机上",
      "Tus datos cifrados en tu teléfono": "你手机上加密的数据"
    }
  };
  function KT(t) {
    var l = (document.documentElement.lang || "es").toLowerCase().slice(0, 2);
    var x = KA_TX[l];
    return x && x[t] || t;
  }
  var KA_ENLACE = ' href="' + KA_URL + '" target="_blank" rel="noopener"';
  function KA_FRANJA() {
    return '<a class="ap-franja"' + KA_ENLACE + '><span class="ap-texto">' + KT("KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta y contraseñas ilimitadas gratis.") + '</span><span class="ap-boton">' + KA_INSIGNIA() + "</span></a>";
  }
  function KA_CAJA() {
    return '<a class="ap-caja"' + KA_ENLACE + '><b class="ap-titulo">' + KT("Tus contraseñas, solo en tu teléfono") + '</b><span class="ap-texto">' + KT("KeyArmor - gestor de contraseñas para Android. Sin cuenta. Tus datos cifrados en tu teléfono. Plan gratuito con contraseñas ilimitadas. Con Premium: copia de seguridad en Google Drive, Time Machine para volver atrás y una app que se disfraza de calculadora.") + '</span><span class="ap-boton">' + KA_INSIGNIA() + "</span></a>";
  }
  function KA_CHICA() {
    return '<a class="ap-chica"' + KA_ENLACE + '><span class="ap-texto">' + KT("KeyArmor: tus contraseñas solo en tu teléfono. Sin cuenta. Gratis.") + '</span><span class="ap-boton">' + KA_INSIGNIA() + "</span></a>";
  }
  function KA_COLUMNA() {
    return '<a class="ap-col"' + KA_ENLACE + '><span class="ap-ic"></span><b class="ap-tit">' + KT("Tus contraseñas, solo en tu teléfono") + '</b><span class="ap-sep"></span><span class="ap-it">' + KT("Gestor de contraseñas para Android") + '</span><span class="ap-it">' + KT("Sin cuenta") + '</span><span class="ap-it">' + KT("Tus datos cifrados en tu teléfono") + '</span><span class="ap-it">' + KT("Plan gratuito con contraseñas ilimitadas") + '</span><span class="ap-sep"></span><span class="ap-pr">' + KT("Con Premium: copia de seguridad en Google Drive, Time Machine y una app que se disfraza de calculadora") + '</span><span class="ap-boton">' + KA_INSIGNIA() + "</span></a>";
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
      var m = medida(caja) || (caja.offsetWidth >= 240 ? "468x60" : ""), h = AVISOS_POR_MEDIDA[m];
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