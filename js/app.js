(() => {
  const P = window.PRODUCTOS, F = window.FAMILIAS, CFG = window.KOVA_CONFIG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  /* Moneda: los precios están en USD; C$ se calcula con la tasa de KOVA_CONFIG */
  let moneda = "USD";
  try { if (localStorage.getItem("kova-moneda") === "NIO") moneda = "NIO"; } catch {}
  const TASA = CFG.tasaCordoba || 37, MAYOR = CFG.mayoristaDesde || 3;
  const money = n => moneda === "NIO"
    ? "C$" + Math.round(n * TASA).toLocaleString("es-NI")
    : "$" + n.toFixed(2);
  const img = p => `assets/products/${p.id}.jpg`;
  // Frasco recortado, sin fondo (assets/bottles). Si falta, se usa la foto normal.
  const botella = p => `assets/bottles/${p.id}.webp`;
  const porId = id => P.find(p => p.id === id);
  const para = p => (p.para === "el" ? "para él" : "para ella");
  const ic = (n, cls = "i") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const wa = txt => `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(txt)}`;
  const avisoWa = p => wa(`Hola Kova, ¿me avisan cuando vuelva ${p.marca} ${p.nombre}?`);
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const estado = { para: "todos", familia: "", marca: "", orden: "" };
  let listaActual = P.slice();

  /* ---------- Scroll suave (Lenis) ---------- */
  let lenis = null;
  if (window.Lenis && !sinMovimiento) {
    lenis = new Lenis({ duration: 1.15, easing: t => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  const pausarScroll = () => { lenis?.stop(); document.documentElement.style.overflow = "hidden"; };
  const reanudarScroll = () => { lenis?.start(); document.documentElement.style.overflow = ""; };
  const irA = (destino, inmediato) => {
    const el = typeof destino === "string" ? $(destino) : destino;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: 0, immediate: !!inmediato });
    else el.scrollIntoView({ behavior: inmediato || sinMovimiento ? "auto" : "smooth", block: "start" });
  };
  $$("[data-ir]").forEach(a => a.addEventListener("click", e => {
    e.preventDefault(); irA(a.getAttribute("href"));
  }));

  /* Progreso, header de vidrio y difuminados que se mueven con el scroll */
  const barra = $("[data-progreso]"), top = $("[data-top]");
  const glows = $$(".pantalla .glow").map(g => ({ g, sec: g.closest(".pantalla") }));
  function alScroll() {
    const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    barra.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    top.classList.toggle("solido", y > 40);
    if (!sinMovimiento) glows.forEach(({ g, sec }) => {
      const d = y - sec.offsetTop;
      if (Math.abs(d) < innerHeight * 1.5) g.style.setProperty("--py", (d * 0.28).toFixed(1));
    });
  }
  addEventListener("scroll", alScroll, { passive: true }); // también cubre saltos sin animación
  addEventListener("resize", alScroll);

  /* Aparición con difuminado al entrar en pantalla */
  const io = "IntersectionObserver" in window
    ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); } }),
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 })
    : null;
  const observar = (root = document) => $$(".rv:not(.visto)", root).forEach(el => io ? io.observe(el) : el.classList.add("visto"));

  /* ---------- Bolsa (persistida por navegador) ---------- */
  let bolsa = {};
  try { bolsa = JSON.parse(localStorage.getItem("kova-bolsa") || "{}"); } catch { bolsa = {}; }
  const guardar = () => { try { localStorage.setItem("kova-bolsa", JSON.stringify(bolsa)); } catch {} };

  /* ---------- Inicio: carrusel de destacados (uno por familia) ---------- */
  const hero = $(".hero"), selector = $("[data-selector]");
  const claves = Object.keys(F);
  const fondoA = $("[data-fondo-a]"), fondoB = $("[data-fondo-b]");
  let heroFam = claves[0], heroProd = null, rotacion = null;
  const DUR = 6500;

  const destacadoDe = k => P.find(p => p.familia === k && !p.agotado) || P.find(p => p.familia === k);

  selector.innerHTML = claves.map(k => {
    const d = destacadoDe(k);
    return `<button class="frasco-btn" type="button" role="tab" aria-selected="false" data-sel="${k}"
      aria-label="${d ? `${d.nombre}, ${F[k].nombre.toLowerCase()}` : F[k].nombre}">
      ${d ? `<img src="${botella(d)}" alt="" loading="lazy" onerror="this.src='${img(d)}'">` : ""}<span class="barra"></span></button>`;
  }).join("");
  selector.style.setProperty("--dur", DUR + "ms");
  const pad = n => String(n).padStart(2, "0");
  $("[data-hero-lista]").innerHTML = claves.map((k, i) => {
    const d = destacadoDe(k);
    return `<li><button type="button" data-sel-lista="${k}"><span class="n">${pad(i + 1)}</span>
      <span class="t">${d ? d.nombre : F[k].nombre}</span><span class="f">${F[k].nombre}</span></button></li>`;
  }).join("");
  $("[data-hero-lista]").addEventListener("click", e => {
    const b = e.target.closest("[data-sel-lista]"); if (!b) return;
    tocado = true; detenerRotacion();
    if (b.dataset.selLista !== heroFam) pintarHero(b.dataset.selLista);
  });
  $("[data-hero-add]").addEventListener("click", e => { if (heroProd && !heroProd.agotado) agregar(heroProd.id, e.currentTarget); });

  // Tono de cada perfume: se saca de su propia foto (la parte de arriba, donde están los
  // ingredientes) para teñir el fondo del inicio con su color, sin configurar nada a mano.
  const tonos = {};
  function tonoDe(p, listo) {
    if (tonos[p.id]) return listo(tonos[p.id]);
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement("canvas"), W = 24, H = 60; c.width = W; c.height = H;
        const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H);
        const px = x.getImageData(0, 0, W, Math.round(H * .45)).data;
        let r = 0, g = 0, b = 0, peso = 0;
        for (let i = 0; i < px.length; i += 4) {
          const R = px[i], G = px[i + 1], B = px[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B);
          const w = (mx - mn) / 255 + .02; // los colores vivos pesan más que blancos y grises
          r += R * w; g += G * w; b += B * w; peso += w;
        }
        // Normaliza a un tono profundo: misma matiz, saturado y oscuro para que el texto se lea
        let [h, sat] = rgbAHsl(r / peso, g / peso, b / peso);
        tonos[p.id] = `hsl(${Math.round(h)} ${Math.round(Math.max(sat, .45) * 100)}% 30%)`;
      } catch { tonos[p.id] = "hsl(40 40% 18%)"; }
      listo(tonos[p.id]);
    };
    im.onerror = () => listo(tonos[p.id] = "hsl(40 40% 18%)");
    im.src = img(p);
  }
  function rgbAHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, s, l];
  }
  // Precarga de frascos y sus tonos para que el cambio sea instantáneo
  claves.forEach(k => { const d = destacadoDe(k); if (d) { tonoDe(d, () => {}); new Image().src = botella(d); } });

  // Efecto 3D: el frasco se inclina siguiendo el puntero (solo con mouse)
  const f3d = $("[data-frasco-3d]");
  if (!sinMovimiento && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let pend = null;
    hero.addEventListener("pointermove", e => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      cancelAnimationFrame(pend);
      pend = requestAnimationFrame(() => {
        f3d.style.setProperty("--ry", (x * 22).toFixed(2) + "deg");
        f3d.style.setProperty("--rx", (-y * 10).toFixed(2) + "deg");
        f3d.style.setProperty("--luz", (50 + x * 70).toFixed(1) + "%");
      });
    });
    hero.addEventListener("pointerleave", () => { ["--ry", "--rx", "--luz"].forEach(v => f3d.style.removeProperty(v)); });
  }

  function pintarHero(k, primera) {
    heroFam = k;
    const f = F[k], d = destacadoDe(k), n = P.filter(p => p.familia === k).length;
    $$(".frasco-btn", selector).forEach(b => {
      const on = b.dataset.sel === k;
      b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1;
      const barra = $(".barra", b);
      if (on && barra) { barra.style.animation = "none"; void barra.offsetWidth; barra.style.animation = ""; }
    });
    $$("[data-sel-lista]").forEach(b => b.setAttribute("aria-current", b.dataset.selLista === k ? "true" : "false"));
    $("[data-hero-cuenta]").textContent = `${pad(claves.indexOf(k) + 1)} / ${pad(claves.length)}`;
    // Fondo con la foto y el color del propio perfume: cruza entre dos capas
    const visible = fondoA.classList.contains("on") ? fondoA : fondoB;
    const oculta = visible === fondoA ? fondoB : fondoA;
    const fondo = d ? img(d) : f.img;
    if (primera) visible.src = fondo;
    else { oculta.src = fondo; oculta.classList.add("on"); visible.classList.toggle("on", false); }
    if (d) tonoDe(d, t => { if (heroFam === k) hero.style.setProperty("--tono", t); });

    const aplicar = () => {
      heroProd = d;
      $("[data-hero-eyebrow]").textContent = `Fragancia ${pad(claves.indexOf(k) + 1)} · ${f.nombre}`;
      $("[data-hero-ver-txt]").textContent = n === 1 ? `Ver ${f.nombre.toLowerCase()}` : `Ver los ${n} ${f.nombre.toLowerCase()}`;
      $("[data-hero-fantasma]").textContent = f.nombre;
      if (d) {
        const para = d.para === "el" ? "Para él" : "Para ella";
        $("[data-hero-titulo]").textContent = d.nombre;
        $("[data-hero-pill]").textContent = `${d.marca}, ${para.toLowerCase()}`;
        $("[data-hero-desc]").textContent = d.texto;
        $("[data-hero-nota]").textContent = `${d.nota} · ${f.describe}`;
        $("[data-hero-marca]").textContent = d.marca;
        $("[data-hero-nota2]").textContent = d.nota;
        $("[data-hero-para]").textContent = para;
        $("[data-hero-precio]").textContent = money(d.precio);
        const add = $("[data-hero-add]");
        add.disabled = !!d.agotado; add.textContent = d.agotado ? "Agotado" : "Agregar al carrito";
        const hi = $("[data-hero-img]");
        hi.onerror = () => { hi.onerror = null; hi.src = img(d); };
        hi.src = botella(d);
        $("[data-frasco-3d]").style.setProperty("--mascara", `url("${new URL(botella(d), location.href).href}")`);
        $("[data-hero-img]").alt = `Frasco de ${d.marca} ${d.nombre}`;
        $("[data-hero-foto]").setAttribute("aria-label", `Ver ${d.marca} ${d.nombre}`);
      }
      hero.classList.toggle("cambiando", false);
    };
    if (primera || sinMovimiento) aplicar();
    else { hero.classList.add("cambiando"); setTimeout(aplicar, 380); }
  }

  function siguienteAuto() { pintarHero(claves[(claves.indexOf(heroFam) + 1) % claves.length]); }
  function iniciarRotacion() {
    if (sinMovimiento) return;
    selector.classList.add("auto");
    clearInterval(rotacion); rotacion = setInterval(siguienteAuto, DUR);
  }
  function detenerRotacion() { clearInterval(rotacion); rotacion = null; selector.classList.toggle("auto", false); }

  let tocado = false;
  selector.addEventListener("click", e => {
    const b = e.target.closest("[data-sel]"); if (!b) return;
    tocado = true; detenerRotacion();
    if (b.dataset.sel !== heroFam) pintarHero(b.dataset.sel);
  });
  // Flechas del teclado dentro del selector (patrón de pestañas)
  selector.addEventListener("keydown", e => {
    if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    const i = claves.indexOf(heroFam), j = (i + (e.key === "ArrowRight" ? 1 : -1) + claves.length) % claves.length;
    tocado = true; detenerRotacion(); pintarHero(claves[j]); $(`[data-sel="${claves[j]}"]`, selector).focus();
  });
  // La rotación automática se pausa si el hero no está a la vista o la pestaña está oculta,
  // y se apaga para siempre en cuanto la persona elige un aroma.
  if ("IntersectionObserver" in window) {
    let heroVisible = true;
    new IntersectionObserver(([e]) => {
      heroVisible = e.isIntersecting;
      if (!heroVisible) detenerRotacion(); else if (!tocado) iniciarRotacion();
    }, { threshold: 0.35 }).observe(hero);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) detenerRotacion(); else if (heroVisible && !tocado) iniciarRotacion();
    });
  }

  $("[data-hero-ver]").addEventListener("click", e => {
    e.preventDefault();
    tocado = true; detenerRotacion();
    estado.familia = heroFam; render(); irA("#catalogo");
  });
  const verDestacado = () => { tocado = true; detenerRotacion(); if (heroProd) abrirPerfume(heroProd.id); };
  $("[data-hero-destacado]").addEventListener("click", verDestacado);
  $("[data-hero-foto]").addEventListener("click", verDestacado);

  /* ---------- Categorías Hombre / Mujer ---------- */
  $$("[data-cat]").forEach(b => b.addEventListener("click", () => {
    Object.assign(estado, { para: b.dataset.cat, familia: "", marca: "" });
    $("[data-filtro-marca]").value = "";
    render(); irA("#catalogo");
  }));

  /* ---------- Novedades ---------- */
  const novedades = (CFG.novedades || []).map(porId).filter(Boolean);
  if (!novedades.length) novedades.push(...P.filter(p => !p.agotado).slice(-4));
  function pintarNovedades() {
    $("[data-novedades]").innerHTML = novedades.slice(0, 4).map((p, i) => `
      <li class="nov-card rv" style="--d:${i}">
        <button class="nov-foto" type="button" data-ver="${p.id}" aria-label="Ver ${p.marca} ${p.nombre}">
          <img src="${img(p)}" alt="Frasco de ${p.marca} ${p.nombre}" loading="lazy">
        </button>
        ${p.agotado ? "" : `<button class="nov-add" type="button" data-add="${p.id}" aria-label="Agregar ${p.nombre} al carrito">${ic("plus")}</button>`}
        <div class="nov-info">
          <strong>${p.nombre}</strong>
          <span>${p.marca} · ${p.para === "el" ? "para él" : "para ella"}</span>
          <p class="precio">${money(p.precio)}</p>
        </div>
      </li>`).join("");
    observar($("[data-novedades]"));
  }

  /* ---------- Filtros ---------- */
  const marcas = [...new Set(P.map(p => p.marca))];
  $("[data-filtro-marca]").insertAdjacentHTML("beforeend", marcas.map(m => `<option>${m}</option>`).join(""));
  $$("[data-para]").forEach(b => b.addEventListener("click", () => { estado.para = b.dataset.para; render(); }));
  $("[data-filtro-marca]").addEventListener("change", e => { estado.marca = e.target.value; render(); });
  $("[data-orden]").addEventListener("change", e => { estado.orden = e.target.value; render(); });
  $("[data-limpiar]").addEventListener("click", () => { estado.familia = ""; render(); });
  $("[data-reset]").addEventListener("click", () => {
    Object.assign(estado, { para: "todos", familia: "", marca: "" });
    $("[data-filtro-marca]").value = ""; render();
  });

  /* ---------- Marcas ---------- */
  $("[data-marcas]").innerHTML = marcas.map((m, i) => {
    const n = P.filter(p => p.marca === m).length;
    return `<li><button class="m${i % 6}" type="button" data-marca="${m}" aria-label="${m}, ${n} ${n === 1 ? "perfume" : "perfumes"}">${m}</button></li>`;
  }).join("");
  $("[data-marcas]").addEventListener("click", e => {
    const b = e.target.closest("[data-marca]"); if (!b) return;
    Object.assign(estado, { marca: b.dataset.marca, familia: "", para: "todos" });
    $("[data-filtro-marca]").value = b.dataset.marca;
    render(); irA("#catalogo");
  });

  /* ---------- Catálogo ---------- */
  function precioHTML(p) {
    return p.agotado
      ? `<p class="precio"><s>${money(p.precio)}</s><span class="etiqueta-agotado">Agotado</span></p>`
      : `<p class="precio">${money(p.precio)}</p>`;
  }
  function accionHTML(p) {
    return p.agotado
      ? `<a class="btn-add avisar" href="${avisoWa(p)}" target="_blank" rel="noopener">${ic("bell")}Avísame</a>`
      : `<button class="btn-add" type="button" data-add="${p.id}">${ic("plus")}<span>Agregar</span></button>`;
  }
  function card(p, i = 0) {
    return `<li class="card rv${p.agotado ? " agotado" : ""}" style="--d:${i % 4}">
      <button class="card-foto" type="button" data-ver="${p.id}" aria-label="Ver ${p.marca} ${p.nombre}">
        <img src="${img(p)}" alt="Frasco de ${p.marca} ${p.nombre} junto a ${p.nota.toLowerCase()}" loading="lazy">
        <span class="ver" aria-hidden="true">Ver perfume ${ic("arrow-right")}</span>
      </button>
      <div class="pie-foto"><strong>${p.nombre}</strong><span>${p.marca} · huele a ${p.nota.toLowerCase()}</span></div>
      <div class="card-pie">${precioHTML(p)}${accionHTML(p)}</div>
    </li>`;
  }

  function render() {
    let lista = P.filter(p =>
      (estado.para === "todos" || p.para === estado.para) &&
      (!estado.familia || p.familia === estado.familia) &&
      (!estado.marca || p.marca === estado.marca));
    if (estado.orden) lista = [...lista].sort((a, b) => estado.orden === "asc" ? a.precio - b.precio : b.precio - a.precio);
    lista = [...lista.filter(p => !p.agotado), ...lista.filter(p => p.agotado)]; // agotados al final
    listaActual = lista.length ? lista : P.slice();

    $("[data-grid]").innerHTML = lista.map(card).join("");
    $("[data-vacio]").hidden = lista.length > 0;
    const fam = estado.familia ? ` con aroma ${F[estado.familia].nombre.toLowerCase()}` : "";
    $("[data-resumen]").textContent = `${lista.length} ${lista.length === 1 ? "perfume original" : "perfumes originales"}${fam}. Toca uno para verlo de cerca.`;

    $$("[data-para]").forEach(b => b.setAttribute("aria-checked", b.dataset.para === estado.para));
    $("[data-limpiar]").hidden = !estado.familia;
    if (estado.familia) $("[data-familia-activa]").textContent = F[estado.familia].nombre;
    observar($("[data-grid]"));
  }

  /* Clics en tarjetas (catálogo y pantalla de perfume) */
  document.addEventListener("click", e => {
    const add = e.target.closest("[data-add]");
    if (add) { agregar(add.dataset.add, add); return; }
    const ver = e.target.closest("[data-ver]");
    if (ver) abrirPerfume(ver.dataset.ver);
  });

  /* ---------- Pantalla de perfume (#perfume/<id>) ---------- */
  const pf = $("[data-perfume]"), pfCont = $("[data-pf-contenido]");
  let pfActual = null, pfFocoPrevio = null, pfEmpujado = false;

  function similares(p) {
    const misma = P.filter(o => o.id !== p.id && o.familia === p.familia && !o.agotado);
    const resto = P.filter(o => o.id !== p.id && o.familia !== p.familia && o.para === p.para && !o.agotado);
    return [...misma, ...resto].slice(0, 3);
  }

  function pintarPerfume(p) {
    const f = F[p.familia];
    const sim = similares(p);
    const titSim = sim.some(o => o.familia === p.familia) ? `También en ${f.nombre.toLowerCase()}` : "Te puede gustar";
    pfCont.innerHTML = `
      <section class="pf-pantalla">
        <div class="cabeza">
          <div>
            <p class="pf-marca entra">${p.marca} · ${para(p)}</p>
            <h2 id="pf-nombre" class="titulo entra" style="--d:1">${p.nombre}</h2>
          </div>
          <p class="linea entra" style="--d:2">${p.texto}</p>
        </div>
        <div class="pf-fila">
          <figure class="entra" style="--d:3">
            <div class="pf-tile frasco"><img src="${img(p)}" alt="Frasco de ${p.marca} ${p.nombre}"></div>
            <figcaption class="pie-foto"><strong>El frasco</strong><span>${p.marca}, ${para(p)}</span></figcaption>
          </figure>
          <figure class="entra" style="--d:4">
            <div class="pf-tile"><img src="${f.img}" alt="${f.nombre}: ${f.describe.toLowerCase()}"></div>
            <figcaption class="pie-foto"><strong>${f.nombre}</strong><span>Nota que manda: ${p.nota.toLowerCase()}</span></figcaption>
          </figure>
          <figure class="entra" style="--d:5">
            <div class="pf-tile ficha">
              <div class="glow" aria-hidden="true"></div>
              <span class="ficha-ic">${ic(p.familia)}</span>
              <p class="ficha-txt">Huele a ${p.nota.toLowerCase()}, dentro de la familia de los ${f.nombre.toLowerCase()}: ${f.describe.toLowerCase()}.</p>
              <ul class="ficha-datos">
                <li><span>Marca</span><span>${p.marca}</span></li>
                <li><span>Para</span><span>${p.para === "el" ? "Él" : "Ella"}</span></li>
                <li><span>Familia</span><span>${f.nombre}</span></li>
              </ul>
              <div class="ficha-compra">${precioHTML(p)}${p.agotado
                ? `<a class="btn-add avisar" href="${avisoWa(p)}" target="_blank" rel="noopener">${ic("bell")}Avísame cuando vuelva</a>`
                : `<button class="btn" type="button" data-add="${p.id}">${ic("bag")}<span>Agregar al carrito</span></button>`}</div>
            </div>
            <figcaption class="pie-foto"><strong>${p.agotado ? "Agotado" : "Disponible"}</strong><span>Efectivo o transferencia · envío a todo el país</span></figcaption>
          </figure>
        </div>
      </section>
      ${sim.length ? `<section class="pf-pantalla pf-similares">
        <div class="cabeza">
          <h2 class="titulo entra" style="--d:6">${titSim}</h2>
          <p class="linea entra" style="--d:7">Si te gustó este, estos van por el mismo camino.</p>
        </div>
        <ul class="pf-fila grid-sim">${sim.map((o, i) => card(o, i).replace('class="card rv', `style="--d:${8 + i}" class="card entra`)).join("")}</ul>
      </section>` : ""}`;
    const i = listaActual.findIndex(o => o.id === p.id);
    $("[data-pf-pos]").textContent = i >= 0 ? `${i + 1} / ${listaActual.length}` : "";
    document.title = `${p.nombre} · ${p.marca} · Kova Perfumería`;
  }

  function abrirPerfume(id, { desdeHash = false } = {}) {
    const p = porId(id); if (!p) return;
    const yaAbierta = !pf.hidden;
    if (!listaActual.some(o => o.id === id)) listaActual = P.slice();
    pfActual = p;
    if (!yaAbierta) {
      pfFocoPrevio = document.activeElement;
      pf.hidden = false; pausarScroll();
    } else {
      pf.classList.remove("abierta");
    }
    pintarPerfume(p);
    pf.scrollTop = 0;
    requestAnimationFrame(() => requestAnimationFrame(() => pf.classList.add("abierta")));
    if (!yaAbierta) $("[data-pf-cerrar]").focus({ preventScroll: true });

    const h = `#perfume/${p.id}`;
    if (!desdeHash && location.hash !== h) {
      if (yaAbierta) history.replaceState(null, "", h);
      else { history.pushState(null, "", h); pfEmpujado = true; }
    }
  }

  function cerrarPerfume({ desdeHash = false } = {}) {
    if (pf.hidden) return;
    pf.classList.remove("abierta");
    document.title = "Kova Perfumería · Perfumes originales en Nicaragua";
    if (!desdeHash) {
      if (pfEmpujado) { pfEmpujado = false; history.back(); return; } // hashchange volverá a llamar
      history.replaceState(null, "", location.pathname + location.search);
    }
    pfEmpujado = false;
    setTimeout(() => { pf.hidden = true; pfCont.innerHTML = ""; reanudarScroll(); pfFocoPrevio?.focus?.({ preventScroll: true }); }, sinMovimiento ? 0 : 400);
  }

  function moverPerfume(paso) {
    if (!pfActual) return;
    const i = listaActual.findIndex(o => o.id === pfActual.id);
    const sig = listaActual[(i + paso + listaActual.length) % listaActual.length];
    abrirPerfume(sig.id);
  }
  $("[data-pf-prev]").addEventListener("click", () => moverPerfume(-1));
  $("[data-pf-next]").addEventListener("click", () => moverPerfume(1));
  $("[data-pf-cerrar]").addEventListener("click", () => cerrarPerfume());

  function leerHash() {
    const m = location.hash.match(/^#perfume\/([\w-]+)$/);
    if (m) abrirPerfume(m[1], { desdeHash: true });
    else cerrarPerfume({ desdeHash: true });
  }
  addEventListener("hashchange", leerHash);

  /* ---------- Bolsa ---------- */
  const panel = $("[data-bolsa]"), velo = $("[data-velo]");
  let ultimoFoco = null;
  function abrirBolsa() {
    ultimoFoco = document.activeElement;
    panel.removeAttribute("inert"); panel.setAttribute("aria-hidden", "false");
    velo.hidden = false; pausarScroll();
    requestAnimationFrame(() => panel.classList.add("abierta"));
    $("[data-cerrar-bolsa]", panel).focus({ preventScroll: true });
  }
  function cerrarBolsa() {
    panel.classList.remove("abierta"); panel.setAttribute("inert", ""); panel.setAttribute("aria-hidden", "true");
    velo.hidden = true;
    if (pf.hidden) reanudarScroll();
    ultimoFoco?.focus?.({ preventScroll: true });
  }
  $$("[data-abrir-bolsa]").forEach(b => b.addEventListener("click", abrirBolsa));
  $$("[data-cerrar-bolsa]").forEach(b => b.addEventListener("click", cerrarBolsa));
  velo.addEventListener("click", cerrarBolsa);
  // "Ver el catálogo" desde el carrito vacío: cierra todo y lleva al catálogo completo
  $$("[data-ir-catalogo]").forEach(b => b.addEventListener("click", () => {
    cerrarBolsa();
    if (!pf.hidden) cerrarPerfume();
    Object.assign(estado, { para: "todos", familia: "", marca: "" });
    $("[data-filtro-marca]").value = "";
    render();
    setTimeout(() => irA("#catalogo"), 80);
  }));

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (panel.classList.contains("abierta")) cerrarBolsa();
      else if (!pf.hidden) cerrarPerfume();
    } else if (!pf.hidden && !panel.classList.contains("abierta")) {
      if (e.key === "ArrowRight") moverPerfume(1);
      if (e.key === "ArrowLeft") moverPerfume(-1);
    }
  });

  function agregar(id, boton) {
    bolsa[id] = (bolsa[id] || 0) + 1; guardar(); pintarBolsa(true);
    const p = porId(id); toast(`${p.nombre} está en tu carrito`);
    if (boton && !boton.dataset.ok) {
      const antes = boton.innerHTML;
      boton.dataset.ok = "1"; boton.classList.add("ok");
      boton.innerHTML = `${ic("check")}<span>Agregado</span>`;
      setTimeout(() => { boton.innerHTML = antes; boton.classList.remove("ok"); delete boton.dataset.ok; }, 1400);
    }
  }

  function pintarBolsa(pop) {
    const ids = Object.keys(bolsa).filter(id => porId(id) && bolsa[id] > 0);
    const cant = ids.reduce((s, id) => s + bolsa[id], 0);
    const total = ids.reduce((s, id) => s + bolsa[id] * porId(id).precio, 0);
    const c = $("[data-bolsa-count]"); c.textContent = cant;
    if (pop) { c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); }
    $("[data-bolsa-items]").innerHTML = ids.map(id => { const p = porId(id); return `
      <li class="item"><img src="${img(p)}" alt="">
        <div><p class="n">${p.nombre}</p><p class="m">${p.marca}</p>
          <div class="qty"><button type="button" data-menos="${id}" aria-label="Quitar uno de ${p.nombre}">${ic("minus")}</button>
          <span aria-label="Cantidad">${bolsa[id]}</span>
          <button type="button" data-mas="${id}" aria-label="Agregar uno de ${p.nombre}">${ic("plus")}</button></div></div>
        <p class="precio">${money(p.precio * bolsa[id])}</p></li>`; }).join("");
    $("[data-total]").textContent = money(total);
    const may = $("[data-mayorista-bolsa]");
    if (may) {
      const nivel = cant >= 12 ? "Compra por volumen" : cant >= 6 ? "Compra preferencial" : "Precio emprendedor";
      may.hidden = cant < MAYOR;
      $("[data-nivel-txt]").textContent = `Con ${cant} unidades aplicas a ${nivel}.`;
    }
    $("[data-bolsa-vacia]").hidden = cant > 0;
    $("[data-bolsa-form]").hidden = cant === 0;
  }
  $("[data-bolsa-items]").addEventListener("click", e => {
    const m = e.target.closest("[data-mas]"), n = e.target.closest("[data-menos]");
    if (m) bolsa[m.dataset.mas]++;
    else if (n) { bolsa[n.dataset.menos]--; if (bolsa[n.dataset.menos] <= 0) delete bolsa[n.dataset.menos]; }
    else return;
    guardar(); pintarBolsa();
  });

  $("[data-bolsa-form]").addEventListener("submit", e => {
    e.preventDefault();
    const d = new FormData(e.target);
    const ids = Object.keys(bolsa).filter(id => porId(id));
    const lineas = ids.map(id => { const p = porId(id); return `- ${bolsa[id]} x ${p.marca} ${p.nombre}: ${money(p.precio * bolsa[id])}`; });
    const total = ids.reduce((s, id) => s + bolsa[id] * porId(id).precio, 0);
    const msg = `Hola Kova, quiero hacer este pedido:\n\n${lineas.join("\n")}\n\nTotal: ${money(total)}\nNombre: ${d.get("nombre")}\nCiudad: ${d.get("ciudad")}\nPago: ${d.get("pago")}\nMoneda: ${moneda === "NIO" ? `córdobas (tasa ${TASA})` : "dólares"}`;
    window.open(wa(msg), "_blank", "noopener");
  });

  const waGeneral = $("[data-wa-general]");
  waGeneral.href = wa("Hola Kova, quiero información sobre sus perfumes.");
  waGeneral.target = "_blank"; waGeneral.rel = "noopener";

  let tt;
  function toast(t) {
    const el = $("[data-toast]"); el.innerHTML = `${ic("check")}<span></span>`; el.lastChild.textContent = t;
    el.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("on"), 2000);
  }

  function pintarMoneda() {
    $$("[data-moneda]").forEach(b => b.setAttribute("aria-pressed", b.dataset.moneda === moneda));
    $$("[data-tasa]").forEach(el => { el.textContent = `Precios en dólares o córdobas (C$${TASA} por dólar)`; });
  }
  $$("[data-moneda]").forEach(b => b.addEventListener("click", () => {
    if (b.dataset.moneda === moneda) return;
    moneda = b.dataset.moneda;
    try { localStorage.setItem("kova-moneda", moneda); } catch {}
    pintarMoneda(); render(); pintarBolsa(); pintarNovedades(); pintarHero(heroFam, true);
    if (!pf.hidden && pfActual) pintarPerfume(pfActual);
  }));
  $$("[data-wa-mayorista]").forEach(a => {
    a.href = wa("Hola Kova, quiero el catálogo de Kova Business con las condiciones comerciales (desde 3 unidades).");
    a.target = "_blank"; a.rel = "noopener";
  });
  pintarMoneda();
  render(); pintarBolsa(); pintarNovedades(); pintarHero(heroFam, true); observar(); alScroll();
  if (location.hash.startsWith("#perfume/")) leerHash();
})();
