(() => {
  const P = window.PRODUCTOS, F = window.FAMILIAS, CFG = window.KOVA_CONFIG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const money = n => "$" + n.toFixed(2);
  const img = p => `assets/products/${p.id}.jpg`;
  const porId = id => P.find(p => p.id === id);
  const wa = txt => `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(txt)}`;

  const estado = { para: "todos", familia: "", marca: "", orden: "" };

  /* ---------- Bolsa (persistida por navegador) ---------- */
  let bolsa = {};
  try { bolsa = JSON.parse(localStorage.getItem("kova-bolsa") || "{}"); } catch { bolsa = {}; }
  const guardar = () => { try { localStorage.setItem("kova-bolsa", JSON.stringify(bolsa)); } catch {} };

  /* ---------- Tiras de aroma ---------- */
  const notas = $("[data-notas]");
  notas.innerHTML = Object.entries(F).map(([k, f], i) => {
    const n = P.filter(p => p.familia === k).length;
    return `<li style="--i:${i}">
      <button class="nota-btn" type="button" data-familia="${k}" aria-pressed="false">
        <img src="${f.img}" alt="" loading="eager">
        <span class="nota-txt"><strong>${f.nombre}</strong><small>${f.describe}</small>
        <em>${n} ${n === 1 ? "perfume" : "perfumes"}</em></span>
      </button></li>`;
  }).join("");
  notas.addEventListener("click", e => {
    const b = e.target.closest("[data-familia]"); if (!b) return;
    estado.familia = estado.familia === b.dataset.familia ? "" : b.dataset.familia;
    render();
    if (estado.familia) $("#catalogo").scrollIntoView({ block: "start" });
  });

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
  $("[data-marcas]").innerHTML = marcas.map(m =>
    `<li><button type="button" data-marca="${m}">${m}<sup>${P.filter(p => p.marca === m).length}</sup></button></li>`).join("");
  $("[data-marcas]").addEventListener("click", e => {
    const b = e.target.closest("[data-marca]"); if (!b) return;
    Object.assign(estado, { marca: b.dataset.marca, familia: "", para: "todos" });
    $("[data-filtro-marca]").value = b.dataset.marca;
    render(); $("#catalogo").scrollIntoView({ block: "start" });
  });

  /* ---------- Catálogo ---------- */
  function card(p) {
    const f = F[p.familia];
    const precio = p.agotado
      ? `<p class="precio"><s>${money(p.precio)}</s><span class="etiqueta-agotado">Agotado</span></p>`
      : `<p class="precio">${money(p.precio)}</p>`;
    const accion = p.agotado
      ? `<a class="btn-add avisar" href="${wa(`Hola Kova, ¿me avisan cuando vuelva ${p.marca} ${p.nombre}?`)}" target="_blank" rel="noopener">Avísame</a>`
      : `<button class="btn-add" type="button" data-add="${p.id}">Agregar</button>`;
    return `<li class="card${p.agotado ? " agotado" : ""}">
      <button class="card-foto" type="button" data-ver="${p.id}" aria-label="Ver ${p.nombre}">
        <img src="${img(p)}" alt="Frasco de ${p.marca} ${p.nombre} junto a ${p.nota.toLowerCase()}" loading="lazy"></button>
      <div class="card-info">
        <p class="card-marca">${p.marca} · ${p.para === "el" ? "para él" : "para ella"}</p>
        <h3 class="card-nombre">${p.nombre}</h3>
        <p class="card-nota">Huele a <b>${p.nota.toLowerCase()}</b> · ${f.nombre.toLowerCase()}</p>
        <div class="card-pie">${precio}${accion}</div>
      </div></li>`;
  }

  function render() {
    let lista = P.filter(p =>
      (estado.para === "todos" || p.para === estado.para) &&
      (!estado.familia || p.familia === estado.familia) &&
      (!estado.marca || p.marca === estado.marca));
    if (estado.orden) lista = [...lista].sort((a, b) => estado.orden === "asc" ? a.precio - b.precio : b.precio - a.precio);
    // Los agotados siempre al final
    lista = [...lista.filter(p => !p.agotado), ...lista.filter(p => p.agotado)];

    $("[data-grid]").innerHTML = lista.map(card).join("");
    $("[data-vacio]").hidden = lista.length > 0;
    $("[data-resumen]").textContent = `${lista.length} ${lista.length === 1 ? "perfume" : "perfumes"}`;

    $$("[data-para]").forEach(b => b.setAttribute("aria-checked", b.dataset.para === estado.para));
    $$(".nota-btn").forEach(b => b.setAttribute("aria-pressed", b.dataset.familia === estado.familia));
    const lim = $("[data-limpiar]");
    lim.hidden = !estado.familia;
    if (estado.familia) $("[data-familia-activa]").textContent = F[estado.familia].nombre;
  }

  $("[data-grid]").addEventListener("click", e => {
    const add = e.target.closest("[data-add]");
    if (add) { agregar(add.dataset.add, add); return; }
    const ver = e.target.closest("[data-ver]");
    if (ver) abrirDetalle(ver.dataset.ver);
  });

  /* ---------- Detalle ---------- */
  const det = $("[data-detalle]");
  function abrirDetalle(id) {
    const p = porId(id);
    $("[data-det-img]").src = img(p);
    $("[data-det-img]").alt = `Frasco de ${p.marca} ${p.nombre}`;
    $("[data-det-marca]").textContent = `${p.marca} · ${p.para === "el" ? "para él" : "para ella"}`;
    $("[data-det-nombre]").textContent = p.nombre;
    $("[data-det-nota]").innerHTML = `Nota que manda: <b>${p.nota}</b> · familia ${F[p.familia].nombre.toLowerCase()}`;
    $("[data-det-texto]").textContent = p.texto;
    $("[data-det-precio]").innerHTML = p.agotado ? `<s>${money(p.precio)}</s><span class="etiqueta-agotado">Agotado</span>` : money(p.precio);
    const b = $("[data-det-accion]");
    b.textContent = p.agotado ? "Avísame cuando vuelva" : "Agregar a la bolsa";
    b.onclick = () => {
      if (p.agotado) window.open(wa(`Hola Kova, ¿me avisan cuando vuelva ${p.marca} ${p.nombre}?`), "_blank", "noopener");
      else { agregar(p.id); det.close(); }
    };
    det.showModal();
  }
  $("[data-cerrar]").addEventListener("click", () => det.close());
  det.addEventListener("click", e => { if (e.target === det) det.close(); });

  /* ---------- Bolsa ---------- */
  const panel = $("[data-bolsa]"), velo = $("[data-velo]");
  let ultimoFoco = null;
  function abrirBolsa() {
    ultimoFoco = document.activeElement;
    panel.removeAttribute("inert"); panel.setAttribute("aria-hidden", "false");
    velo.hidden = false; requestAnimationFrame(() => panel.classList.add("abierta"));
    $("[data-cerrar-bolsa]", panel).focus();
  }
  function cerrarBolsa() {
    panel.classList.remove("abierta"); panel.setAttribute("inert", ""); panel.setAttribute("aria-hidden", "true");
    velo.hidden = true; ultimoFoco?.focus();
  }
  $$("[data-abrir-bolsa]").forEach(b => b.addEventListener("click", abrirBolsa));
  $$("[data-cerrar-bolsa]").forEach(b => b.addEventListener("click", cerrarBolsa));
  velo.addEventListener("click", cerrarBolsa);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && panel.classList.contains("abierta")) cerrarBolsa(); });

  function agregar(id, boton) {
    bolsa[id] = (bolsa[id] || 0) + 1; guardar(); pintarBolsa(true);
    const p = porId(id); toast(`${p.nombre} está en tu bolsa`);
    if (boton) { boton.textContent = "Agregado ✓"; boton.classList.add("ok");
      setTimeout(() => { boton.textContent = "Agregar"; boton.classList.remove("ok"); }, 1400); }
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
          <div class="qty"><button type="button" data-menos="${id}" aria-label="Quitar uno de ${p.nombre}">−</button>
          <span aria-label="Cantidad">${bolsa[id]}</span>
          <button type="button" data-mas="${id}" aria-label="Agregar uno de ${p.nombre}">+</button></div></div>
        <p class="precio">${money(p.precio * bolsa[id])}</p></li>`; }).join("");
    $("[data-total]").textContent = money(total);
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
    const lineas = ids.map(id => { const p = porId(id); return `• ${bolsa[id]} × ${p.marca} ${p.nombre} — ${money(p.precio * bolsa[id])}`; });
    const total = ids.reduce((s, id) => s + bolsa[id] * porId(id).precio, 0);
    const msg = `Hola Kova, quiero hacer este pedido:\n\n${lineas.join("\n")}\n\nTotal: ${money(total)}\nNombre: ${d.get("nombre")}\nCiudad: ${d.get("ciudad")}\nPago: ${d.get("pago")}`;
    window.open(wa(msg), "_blank", "noopener");
  });

  $("[data-wa-general]").href = wa("Hola Kova, quiero información sobre sus perfumes.");
  $("[data-wa-general]").target = "_blank";

  let tt;
  function toast(t) { const el = $("[data-toast]"); el.textContent = t; el.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("on"), 2000); }

  render(); pintarBolsa();
})();
