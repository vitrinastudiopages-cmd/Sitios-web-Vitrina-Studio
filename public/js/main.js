/* Vitrina Studio — interacción del cartel. Sin dependencias. */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");

  var movimiento = window.matchMedia("(prefers-reduced-motion: no-preference)");
  function hayMovimiento() { return movimiento.matches; }

  function msVar(el, nombre, porDefecto) {
    var v = parseFloat(getComputedStyle(el || root).getPropertyValue(nombre));
    return Number.isFinite(v) ? v : porDefecto;
  }

  function cop(n) {
    return "$" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  /* ---------- transitions-dev · Number pop-in ---------- */
  function setDigits(group, str, dir) {
    var prev = group.textContent.replace(/\s+/g, "");
    if (prev === str) return;
    var same = 0;
    while (same < prev.length && same < str.length && prev[same] === str[same]) same++;
    group.style.setProperty("--digit-dir-y", String(dir || 1));
    group.classList.remove("is-animating");
    group.replaceChildren();
    var chars = str.split("");
    chars.forEach(function (ch, i) {
      var span = document.createElement("span");
      span.className = "t-digit";
      span.textContent = ch;
      if (i < same) span.dataset.same = "";
      if (i === chars.length - 2) span.dataset.stagger = "1";
      else if (i === chars.length - 1) span.dataset.stagger = "2";
      group.appendChild(span);
    });
    void group.offsetHeight; // force reflow
    group.classList.add("is-animating");
  }

  /* ---------- transitions-dev · Text swap soft ---------- */
  function softSwap(el, next) {
    var prev = el.dataset.text != null ? el.dataset.text : el.textContent;
    if (prev === next) return;
    el.dataset.text = next;
    clearTimeout(el._softTimer);

    var out = document.createElement("span");
    out.className = "t-text-soft-old";
    out.setAttribute("aria-hidden", "true");
    out.textContent = prev;
    var inn = document.createElement("span");
    inn.className = "t-text-soft-new";
    inn.textContent = next;

    var w0 = el.getBoundingClientRect().width;
    el.classList.remove("is-swapping");
    el.replaceChildren(out, inn);
    var w1 = inn.getBoundingClientRect().width;
    el.style.width = w0 + "px";
    void el.offsetWidth; // force reflow so every transition runs
    el.classList.add("is-swapping");
    el.style.width = w1 + "px";

    el._softTimer = setTimeout(function () {
      el.classList.remove("is-swapping");
      el.style.removeProperty("width");
      el.textContent = next;
    }, Math.max(msVar(root, "--text-soft-dur", 200), msVar(root, "--text-soft-resize-dur", 240)) + 40);
  }

  /* ---------- Demo: el pedido que se arma solo ---------- */
  var demo = document.querySelector("[data-demo]");
  var burbuja = document.querySelector("[data-mensaje]");
  var anuncio = document.querySelector("[data-anuncio]");

  if (demo && burbuja) {
    var platos = Array.prototype.slice.call(demo.querySelectorAll(".plato"));
    var lineasPorPlato = new Map();
    var totalGrupo = null;
    var ultimoTotal = 0;

    function cantidad(li) { return parseInt(li.dataset.cantidad, 10) || 0; }

    function crearLinea(li) {
      var linea = document.createElement("span");
      linea.className = "burbuja__linea";
      var q = document.createElement("span");
      q.className = "t-text-soft";
      q.textContent = String(cantidad(li));
      var sub = document.createElement("span");
      sub.className = "t-text-soft";
      sub.textContent = cop(cantidad(li) * Number(li.dataset.precio));
      linea.append(q, " × " + li.dataset.plato + " · ", sub);
      linea._q = q;
      linea._sub = sub;
      return linea;
    }

    function total() {
      return platos.reduce(function (s, li) { return s + cantidad(li) * Number(li.dataset.precio); }, 0);
    }

    function pintarCompleto() {
      lineasPorPlato.clear();
      burbuja.replaceChildren();
      burbuja.classList.add("burbuja--armada");
      var t = total();
      ultimoTotal = t;
      if (t === 0) {
        var vacia = document.createElement("span");
        vacia.className = "burbuja__linea burbuja__vacia";
        vacia.textContent = "Toca + en un plato y mira cómo se arma el pedido.";
        burbuja.append(vacia);
        totalGrupo = null;
        return;
      }
      var saludo = document.createElement("span");
      saludo.className = "burbuja__linea";
      saludo.textContent = "Hola, Fogón Criollo. Quiero pedir:";
      burbuja.append(saludo);
      platos.forEach(function (li) {
        if (cantidad(li) > 0) {
          var linea = crearLinea(li);
          lineasPorPlato.set(li, linea);
          burbuja.append(linea);
        }
      });
      var tot = document.createElement("span");
      tot.className = "burbuja__linea burbuja__total";
      totalGrupo = document.createElement("span");
      totalGrupo.className = "t-digit-group";
      totalGrupo.textContent = cop(t);
      tot.append("Total: ", totalGrupo);
      var cierre = document.createElement("span");
      cierre.className = "burbuja__linea";
      cierre.dataset.cierre = "";
      cierre.textContent = "¿Me confirman el domicilio, por favor?";
      burbuja.append(tot, cierre);
      tot.dataset.total = "";
    }

    function siguienteLineaVisible(li) {
      var i = platos.indexOf(li);
      for (var k = i + 1; k < platos.length; k++) {
        var l = lineasPorPlato.get(platos[k]);
        if (l) return l;
      }
      return burbuja.querySelector("[data-total]");
    }

    function actualizar(li, dir) {
      var t = total();
      if (t === 0 || ultimoTotal === 0) {
        pintarCompleto();
        if (t > 0 && hayMovimiento()) {
          var primera = lineasPorPlato.get(li);
          if (primera) animarEntrada(primera);
        }
        return;
      }
      var linea = lineasPorPlato.get(li);
      var n = cantidad(li);
      if (n > 0 && linea) {
        softSwap(linea._q, String(n));
        softSwap(linea._sub, cop(n * Number(li.dataset.precio)));
      } else if (n > 0 && !linea) {
        linea = crearLinea(li);
        lineasPorPlato.set(li, linea);
        burbuja.insertBefore(linea, siguienteLineaVisible(li));
        if (hayMovimiento()) animarEntrada(linea);
      } else if (n === 0 && linea) {
        lineasPorPlato.delete(li);
        if (hayMovimiento()) {
          envolver(linea);
          linea.classList.add("is-hiding");
          linea.classList.remove("is-shown");
          setTimeout(function () { linea.remove(); }, 200);
        } else {
          linea.remove();
        }
      }
      if (totalGrupo) setDigits(totalGrupo, cop(t), dir);
      ultimoTotal = t;
    }

    /* transitions-dev · Texts reveal, una línea a la vez */
    function envolver(linea) {
      if (linea.classList.contains("t-stagger")) return;
      linea.classList.add("t-stagger", "is-shown");
      var interior = document.createElement("span");
      interior.className = "t-stagger-line";
      while (linea.firstChild) interior.appendChild(linea.firstChild);
      linea.appendChild(interior);
    }
    function animarEntrada(linea) {
      envolver(linea);
      linea.classList.remove("is-shown");
      void linea.offsetHeight;
      requestAnimationFrame(function () { linea.classList.add("is-shown"); });
    }

    function pintarPlato(li, dir) {
      var n = cantidad(li);
      li.classList.toggle("tiene", n > 0);
      var menos = li.querySelector('[data-paso="-1"]');
      if (menos) menos.disabled = n === 0;
      var num = li.querySelector(".contador__n");
      if (num) {
        if (!num.classList.contains("t-digit-group")) num.classList.add("t-digit-group");
        if (dir) setDigits(num, String(n), dir);
      }
    }

    platos.forEach(function (li) { pintarPlato(li, 0); });
    pintarCompleto();

    demo.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-paso]");
      if (!btn || btn.disabled) return;
      var li = btn.closest(".plato");
      var paso = Number(btn.dataset.paso);
      var n = Math.max(0, Math.min(20, cantidad(li) + paso));
      if (n === cantidad(li)) return;
      li.dataset.cantidad = String(n);
      pintarPlato(li, paso > 0 ? 1 : -1);
      actualizar(li, paso > 0 ? 1 : -1);
      if (anuncio) {
        var t = total();
        anuncio.textContent = li.dataset.plato + ": " + n + ". " +
          (t > 0 ? "Total del pedido: " + cop(t) + "." : "El pedido está vacío.");
      }
      if (n === 0 && btn.dataset.paso === "-1") {
        var mas = li.querySelector('[data-paso="1"]');
        if (mas) mas.focus();
      }
    });

    var vaciar = document.querySelector("[data-vaciar]");
    if (vaciar) {
      vaciar.addEventListener("click", function () {
        platos.forEach(function (li) {
          if (cantidad(li) > 0) {
            li.dataset.cantidad = "0";
            pintarPlato(li, -1);
          }
        });
        pintarCompleto();
        if (anuncio) anuncio.textContent = "Pedido vacío.";
      });
    }
  }

  /* ---------- Preguntas: transitions-dev · Accordion expand sobre <details> ---------- */
  document.querySelectorAll("details.t-acc").forEach(function (det) {
    var head = det.querySelector("summary");
    det.setAttribute("data-open", det.open ? "true" : "false");
    head.addEventListener("click", function (e) {
      e.preventDefault();
      var abierto = det.getAttribute("data-open") === "true";
      if (abierto) {
        det.setAttribute("data-open", "false");
        clearTimeout(det._t);
        if (hayMovimiento()) {
          det._t = setTimeout(function () {
            if (det.getAttribute("data-open") === "false") det.open = false;
          }, msVar(root, "--acc-collapse", 250));
        } else {
          det.open = false;
        }
      } else {
        clearTimeout(det._t);
        det.open = true;
        void det.offsetHeight;
        det.setAttribute("data-open", "true");
      }
    });
    // Si el navegador lo abre solo (buscar en la página), sincroniza
    det.addEventListener("toggle", function () {
      if (det.open && det.getAttribute("data-open") !== "true") det.setAttribute("data-open", "true");
    });
  });

  /* ---------- Tirillas: tirón con falloff (Avatar group hover) y arrancar ---------- */
  document.querySelectorAll(".tirillas").forEach(function (grupo) {
    var items = Array.prototype.slice.call(grupo.querySelectorAll(".t-avatar"));
    var cs = getComputedStyle(grupo);
    var num = function (name, fb) {
      var v = parseFloat(cs.getPropertyValue(name));
      return Number.isFinite(v) ? v : fb;
    };
    var ease = function (name, fb) { return cs.getPropertyValue(name).trim() || fb; };

    function setShifts(activeIdx, phase) {
      var lift = num("--avatar-lift", -4);
      var falloff = num("--avatar-falloff", 0.45);
      var scale = num("--avatar-scale", 1.05);
      var tf = phase === "out"
        ? ease("--avatar-ease-out", "cubic-bezier(0.34, 3.85, 0.64, 1)")
        : ease("--avatar-ease-in", "cubic-bezier(0.22, 1, 0.36, 1)");
      items.forEach(function (el, i) {
        el.style.transitionTimingFunction = tf;
        if (activeIdx == null) {
          el.style.setProperty("--shift", "0px");
          el.style.setProperty("--scale-active", "1");
          return;
        }
        var d = Math.abs(i - activeIdx);
        el.style.setProperty("--shift", (lift * Math.pow(falloff, d)).toFixed(3) + "px");
        el.style.setProperty("--scale-active", i === activeIdx ? String(scale) : "1");
      });
    }

    items.forEach(function (el, i) {
      el.addEventListener("mouseenter", function () { setShifts(i, "in"); });
    });
    grupo.addEventListener("mouseleave", function () { setShifts(null, "out"); });

    grupo.addEventListener("click", function (e) {
      var tira = e.target.closest(".tirilla");
      if (!tira || !hayMovimiento()) return;
      // El enlace abre WhatsApp en otra pestaña; aquí la tirilla queda arrancada.
      requestAnimationFrame(function () { tira.classList.add("arrancada"); });
    });
  });

  /* ---------- WhatsApp flotante: aparece cuando el botón principal no está a la vista ---------- */
  var flotante = document.querySelector(".wa-flotante");
  var vigilados = [document.getElementById("cta-portada"), document.getElementById("contacto")].filter(Boolean);
  if (flotante && vigilados.length && "IntersectionObserver" in window) {
    var visibles = new Set();
    flotante.classList.add("oculto");
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) visibles.add(en.target); else visibles.delete(en.target);
      });
      flotante.classList.toggle("oculto", visibles.size > 0);
    }, { threshold: 0 });
    vigilados.forEach(function (el) { io.observe(el); });
  }
})();
