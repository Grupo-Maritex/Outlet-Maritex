// ============================================================
// OUTLET MARITEX - Logica de la app
// - Routing por hash (#/, #/catalogo, #/catalogo/:familia, #/contacto)
// - Filtros, busqueda, orden
// - Carrito persistido en localStorage
// - Envio por email (mailto) o WhatsApp (wa.me)
// ============================================================

(function () {
  "use strict";

  const { FAMILIES, PRODUCTS } = window.MARITEX_DATA;

  // ========= CONFIGURACION (editar aqui tus datos de contacto) =========
  const CONFIG = {
    // WhatsApp oficial (formato: codigo pais + numero sin signos)
    whatsapp: "56961494487",
    // Email de contacto
    email: "matiaschomali@grupomaritex.cl",
    // URL del sitio corporativo
    site: "https://www.grupomaritex.cl",
    ivaNote: "+ IVA",
  };

  // ========= Utilidades =========
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const fmt = (n) => "$" + n.toLocaleString("es-CL");
  const familyLabel = (k) => (FAMILIES[k] && FAMILIES[k].label) || k;
  const imgPath = (f) => `assets/img/products/${f}`;
  const el = (tag, attrs = {}, children = []) => {
    const e = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
      else if (v != null) e.setAttribute(k, v);
    });
    (Array.isArray(children) ? children : [children]).forEach((c) => {
      if (c == null) return;
      e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return e;
  };

  // ========= Estado =========
  const state = {
    route: parseHash(),
    filters: { families: [], genders: [], sizes: [], colors: [] },
    search: "",
    sort: "default",
    cart: loadCart(),
  };

  function parseHash() {
    const h = (location.hash || "#/").replace(/^#/, "") || "/";
    const parts = h.split("/").filter(Boolean);
    if (parts.length === 0) return { name: "home" };
    if (parts[0] === "catalogo") {
      return { name: "catalog", family: parts[1] || null };
    }
    if (parts[0] === "contacto") return { name: "contact" };
    if (parts[0] === "producto" && parts[1]) return { name: "product", id: parts[1] };
    return { name: "home" };
  }

  // ========= Cart =========
  function loadCart() {
    try { return JSON.parse(localStorage.getItem("mx_cart") || "[]"); } catch { return []; }
  }
  function saveCart() {
    localStorage.setItem("mx_cart", JSON.stringify(state.cart));
  }
  function cartKey(it) {
    return `${it.id}|${it.color || ""}|${it.size || ""}`;
  }
  function addToCart(item) {
    const k = cartKey(item);
    const existing = state.cart.find((i) => cartKey(i) === k);
    if (existing) existing.qty += item.qty;
    else state.cart.push(item);
    saveCart();
    renderCart();
    showToast(`Agregado: ${item.name}`);
  }
  function removeFromCart(idx) {
    state.cart.splice(idx, 1);
    saveCart();
    renderCart();
  }
  function updateQty(idx, delta) {
    state.cart[idx].qty = Math.max(1, state.cart[idx].qty + delta);
    saveCart();
    renderCart();
  }
  function cartTotal() {
    return state.cart.reduce((s, i) => s + i.priceNow * i.qty, 0);
  }

  // ========= Routing =========
  window.addEventListener("hashchange", () => {
    state.route = parseHash();
    render();
  });

  function navigateTo(hash) {
    location.hash = hash;
  }

  // ========= Render main =========
  function render() {
    $$(".view").forEach((v) => v.classList.remove("active"));
    $$(".main-nav a").forEach((a) => a.classList.remove("active"));

    const r = state.route;
    if (r.name === "home") {
      $("#view-home").classList.add("active");
      $$(".main-nav a[data-route='home']").forEach((a) => a.classList.add("active"));
      renderHome();
    } else if (r.name === "catalog") {
      $("#view-catalog").classList.add("active");
      const routeKey = r.family || "catalogo";
      $$(`.main-nav a[data-route='${routeKey}']`).forEach((a) => a.classList.add("active"));
      if (r.family && FAMILIES[r.family]) {
        state.filters.families = [r.family];
      } else {
        state.filters.families = [];
      }
      renderCatalog();
    } else if (r.name === "contact") {
      $("#view-contact").classList.add("active");
      renderContactCartSummary();
    } else if (r.name === "product") {
      $("#view-catalog").classList.add("active");
      renderCatalog();
      const p = PRODUCTS.find((x) => x.id === r.id);
      if (p) openProduct(p);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // ========= HOME =========
  function renderHome() {
    const grid = $("#familiesGrid");
    grid.innerHTML = "";
    Object.entries(FAMILIES).forEach(([k, fam]) => {
      const count = PRODUCTS.filter((p) => p.family === k).length;
      const card = el("a", { class: "family-card", href: `#/catalogo/${k}` }, [
        el("span", { class: "fc-count" }, `${count} productos`),
        el("h3", {}, fam.label),
        el("span", { class: "fc-arrow" }, [
          document.createTextNode("Ver colecci\u00F3n "),
          arrowIcon(),
        ]),
      ]);
      grid.appendChild(card);
    });

    const featured = [...PRODUCTS].sort((a, b) => b.discount - a.discount).slice(0, 8);
    const fg = $("#featuredGrid");
    fg.innerHTML = "";
    featured.forEach((p) => fg.appendChild(productCard(p)));
  }

  function arrowIcon() {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("width", "14"); s.setAttribute("height", "14"); s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "2.5"); s.setAttribute("stroke-linecap", "round");
    s.innerHTML = `<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>`;
    return s;
  }

  // ========= CATALOGO =========
  function renderCatalog() {
    renderFilters();
    const list = applyFiltersAndSort(PRODUCTS);

    const title = state.filters.families.length === 1
      ? familyLabel(state.filters.families[0])
      : "Cat\u00E1logo completo";
    $("#catalogTitle").textContent = title;

    const grid = $("#productsGrid");
    grid.innerHTML = "";
    if (list.length === 0) {
      grid.appendChild(el("div", { class: "empty-state" }, [
        el("h3", {}, "Sin resultados"),
        el("p", {}, "Prueba eliminar alg\u00FAn filtro o cambiar tu b\u00FAsqueda."),
      ]));
    } else {
      list.forEach((p) => grid.appendChild(productCard(p)));
    }
    $("#resultsCount").textContent = `${list.length} producto${list.length !== 1 ? "s" : ""}`;
  }

  function productCard(p) {
    return el("div", { class: "product-card", onclick: () => navigateTo(`#/producto/${p.id}`) }, [
      el("div", { class: "product-image" }, [
        el("span", { class: "product-badge" }, `-${p.discount}%`),
        el("img", { src: imgPath(p.image), alt: p.name, loading: "lazy" }),
      ]),
      el("div", { class: "product-body" }, [
        el("span", { class: "product-code" }, `C\u00F3d. ${p.code} \u00B7 ${familyLabel(p.family)}`),
        el("div", { class: "product-name" }, p.name),
        el("div", { class: "product-prices" }, [
          el("span", { class: "price-before" }, fmt(p.priceBefore)),
          el("span", { class: "price-now" }, fmt(p.priceNow)),
          el("span", { class: "price-iva" }, CONFIG.ivaNote),
        ]),
        el("div", { class: "product-colors" },
          p.colors.slice(0, 6).map((c) =>
            el("span", { class: "color-dot", style: `background:${c.hex}`, title: c.name })
          )
        ),
      ]),
    ]);
  }

  function applyFiltersAndSort(items) {
    const { families, genders, sizes, colors } = state.filters;
    let out = items.filter((p) => {
      if (families.length && !families.includes(p.family)) return false;
      if (genders.length && !genders.includes(p.gender)) return false;
      if (sizes.length && !p.sizes.some((s) => sizes.includes(s))) return false;
      if (colors.length && !p.colors.some((c) => colors.includes(c.name))) return false;
      if (state.search) {
        const q = state.search.toLowerCase();
        const hay = (p.name + " " + p.code + " " + (p.materials || "")).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    switch (state.sort) {
      case "discount": out.sort((a, b) => b.discount - a.discount); break;
      case "price-asc": out.sort((a, b) => a.priceNow - b.priceNow); break;
      case "price-desc": out.sort((a, b) => b.priceNow - a.priceNow); break;
      case "name": out.sort((a, b) => a.name.localeCompare(b.name)); break;
    }
    return out;
  }

  function renderFilters() {
    const famEl = $("#filterFamily");
    famEl.innerHTML = "";
    Object.entries(FAMILIES).forEach(([k, f]) => {
      const count = PRODUCTS.filter((p) => p.family === k).length;
      const id = `fam-${k}`;
      famEl.appendChild(el("label", { for: id }, [
        el("input", {
          type: "checkbox", id, value: k,
          checked: state.filters.families.includes(k) ? "checked" : null,
          onchange: (e) => toggleFilter("families", e.target.value),
        }),
        `${f.label} (${count})`,
      ]));
    });

    const genEl = $("#filterGender");
    genEl.innerHTML = "";
    const genders = ["hombre", "mujer", "unisex", "juvenil"];
    genders.forEach((g) => {
      const count = PRODUCTS.filter((p) => p.gender === g).length;
      if (!count) return;
      const id = `gen-${g}`;
      genEl.appendChild(el("label", { for: id }, [
        el("input", {
          type: "checkbox", id, value: g,
          checked: state.filters.genders.includes(g) ? "checked" : null,
          onchange: (e) => toggleFilter("genders", e.target.value),
        }),
        g.charAt(0).toUpperCase() + g.slice(1),
      ]));
    });

    const sizeEl = $("#filterSize");
    sizeEl.innerHTML = "";
    const allSizes = [...new Set(PRODUCTS.flatMap((p) => p.sizes))];
    const order = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "\u00DAnica"];
    allSizes.sort((a, b) => {
      const ia = order.indexOf(a), ib = order.indexOf(b);
      if (ia >= 0 && ib >= 0) return ia - ib;
      if (ia >= 0) return -1; if (ib >= 0) return 1;
      return a.localeCompare(b, undefined, { numeric: true });
    });
    allSizes.forEach((s) => {
      const id = `size-${s.replace(/\s+/g, "_")}`;
      sizeEl.appendChild(el("label", { for: id }, [
        el("input", {
          type: "checkbox", id, value: s,
          checked: state.filters.sizes.includes(s) ? "checked" : null,
          onchange: (e) => toggleFilter("sizes", e.target.value),
        }),
        s,
      ]));
    });

    const colorEl = $("#filterColor");
    colorEl.innerHTML = "";
    const uniqColors = {};
    PRODUCTS.forEach((p) => p.colors.forEach((c) => uniqColors[c.name] = c.hex));
    Object.entries(uniqColors).sort((a, b) => a[0].localeCompare(b[0])).forEach(([name, hex]) => {
      const id = `color-${name}`;
      colorEl.appendChild(el("label", { for: id }, [
        el("input", {
          type: "checkbox", id, value: name,
          checked: state.filters.colors.includes(name) ? "checked" : null,
          onchange: (e) => toggleFilter("colors", e.target.value),
        }),
        el("span", { class: "color-dot", style: `background:${hex}` }),
        name,
      ]));
    });
  }

  function toggleFilter(key, value) {
    const arr = state.filters[key];
    const idx = arr.indexOf(value);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(value);
    renderCatalog();
  }

  // ========= MODAL PRODUCTO =========
  const modal = $("#productModal");
  const modalBody = $("#modalBody");

  function openProduct(p) {
    const pstate = { color: p.colors[0]?.name || null, size: p.sizes[0] || null, qty: 1 };
    const update = () => {
      modalBody.innerHTML = "";

      const gal = el("div", { class: "modal-gallery" }, [
        el("img", { src: imgPath(p.image), alt: p.name }),
      ]);

      const info = el("div", { class: "modal-info" });
      info.appendChild(el("span", { class: "family-tag" }, familyLabel(p.family)));
      info.appendChild(el("h2", { id: "modalTitle" }, p.name));
      info.appendChild(el("div", { class: "code" }, `C\u00F3digo ${p.code} \u00B7 ${p.gender.charAt(0).toUpperCase() + p.gender.slice(1)}`));

      if (p.badges && p.badges.length) {
        info.appendChild(el("div", { class: "cert-badges" }, p.badges.map((b) => el("span", { class: "cert-badge" }, b))));
      }

      const prices = el("div", { class: "prices" }, [
        el("span", { class: "price-before" }, fmt(p.priceBefore)),
        el("span", { class: "price-now" }, fmt(p.priceNow)),
        el("span", { class: "badge" }, `-${p.discount}%`),
        el("span", { class: "price-iva" }, CONFIG.ivaNote),
      ]);
      info.appendChild(prices);
      if (p.priceNote) info.appendChild(el("p", { class: "price-note" }, p.priceNote));

      if (p.materials) {
        info.appendChild(el("div", { class: "attr-block" }, [
          el("h5", {}, "Materialidades"),
          el("p", { style: "font-size:.9rem;" }, p.materials),
        ]));
      }

      if (p.colors && p.colors.length) {
        const colorBlock = el("div", { class: "attr-block" }, [el("h5", {}, "Color")]);
        const chips = el("div", { class: "chips" });
        p.colors.forEach((c) => {
          const chip = el("button", {
            type: "button",
            class: "chip color" + (pstate.color === c.name ? " selected" : ""),
            onclick: () => { pstate.color = c.name; update(); },
          }, [
            el("span", { class: "color-dot", style: `background:${c.hex}` }),
            c.name,
          ]);
          chips.appendChild(chip);
        });
        colorBlock.appendChild(chips);
        info.appendChild(colorBlock);
      }

      if (p.sizes && p.sizes.length) {
        const sizeBlock = el("div", { class: "attr-block" }, [el("h5", {}, "Talla")]);
        const chips = el("div", { class: "chips" });
        p.sizes.forEach((s) => {
          const chip = el("button", {
            type: "button",
            class: "chip" + (pstate.size === s ? " selected" : ""),
            onclick: () => { pstate.size = s; update(); },
          }, s);
          chips.appendChild(chip);
        });
        sizeBlock.appendChild(chips);
        info.appendChild(sizeBlock);
      }

      if (p.features && p.features.length) {
        info.appendChild(el("div", { class: "attr-block" }, [
          el("h5", {}, "Caracter\u00EDsticas"),
          el("ul", { class: "features-list" }, p.features.map((f) => el("li", {}, f))),
        ]));
      }

      const qtyBlock = el("div", { class: "attr-block" }, [
        el("h5", {}, "Cantidad"),
        el("div", { class: "chips" }, [
          el("div", { class: "qty-controls", style: "background:var(--mx-gray-100); padding:2px; border-radius:4px; display:inline-flex; gap:4px;" }, [
            el("button", { type: "button", style: "width:32px; height:32px;", onclick: () => { if (pstate.qty > 1) { pstate.qty--; update(); } } }, "\u2212"),
            el("span", { style: "min-width:32px; text-align:center; font-weight:700;" }, String(pstate.qty)),
            el("button", { type: "button", style: "width:32px; height:32px;", onclick: () => { pstate.qty++; update(); } }, "+"),
          ]),
        ]),
      ]);
      info.appendChild(qtyBlock);

      const actions = el("div", { class: "modal-actions" }, [
        el("button", {
          class: "btn btn-primary btn-full",
          onclick: () => {
            addToCart({
              id: p.id, code: p.code, name: p.name, image: p.image,
              priceNow: p.priceNow, priceBefore: p.priceBefore,
              color: pstate.color, size: pstate.size, qty: pstate.qty,
            });
            closeModal();
          },
        }, "Agregar a cotizaci\u00F3n"),
      ]);
      info.appendChild(actions);

      modalBody.appendChild(gal);
      modalBody.appendChild(info);
    };
    update();
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modal.classList.remove("open");
    document.body.style.overflow = "";
    if (state.route.name === "product") {
      history.replaceState(null, "", "#/catalogo");
      state.route = parseHash();
    }
  }
  $("#modalClose").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.classList.contains("open")) closeModal(); });

  // ========= CART DRAWER =========
  const drawer = $("#cartDrawer");
  const drawerBackdrop = $("#drawerBackdrop");

  function openCart() { drawer.classList.add("open"); drawerBackdrop.classList.add("open"); }
  function closeCart() { drawer.classList.remove("open"); drawerBackdrop.classList.remove("open"); }
  $("#cartBtn").addEventListener("click", openCart);
  $("#cartClose").addEventListener("click", closeCart);
  drawerBackdrop.addEventListener("click", closeCart);
  $("#cartCheckout").addEventListener("click", closeCart);

  function renderCart() {
    const body = $("#cartBody");
    body.innerHTML = "";
    $("#cartCount").textContent = state.cart.reduce((s, i) => s + i.qty, 0);
    if (state.cart.length === 0) {
      body.appendChild(el("div", { class: "cart-empty" }, [
        el("div", { html: `<svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>` }),
        el("p", {}, "Tu cotizaci\u00F3n est\u00E1 vac\u00EDa."),
        el("p", { style: "font-size:.85rem; margin-top:6px;" }, "Explora el cat\u00E1logo y agrega los productos que te interesen."),
      ]));
      $("#cartFooter").style.display = "none";
      return;
    }
    state.cart.forEach((item, idx) => {
      body.appendChild(el("div", { class: "cart-item" }, [
        el("img", { src: imgPath(item.image), alt: item.name }),
        el("div", { class: "info" }, [
          el("strong", {}, item.name),
          el("small", {}, `C\u00F3d. ${item.code}${item.color ? " \u00B7 " + item.color : ""}${item.size ? " \u00B7 Talla " + item.size : ""}`),
          el("div", { class: "price-line" }, [
            el("div", { class: "qty-controls" }, [
              el("button", { type: "button", onclick: () => updateQty(idx, -1) }, "\u2212"),
              el("span", {}, String(item.qty)),
              el("button", { type: "button", onclick: () => updateQty(idx, +1) }, "+"),
            ]),
            el("strong", {}, fmt(item.priceNow * item.qty)),
          ]),
        ]),
        el("button", {
          class: "remove", "aria-label": "Eliminar",
          onclick: () => removeFromCart(idx),
          html: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>`,
        }),
      ]));
    });
    $("#cartTotal").textContent = fmt(cartTotal());
    $("#cartFooter").style.display = "block";
  }

  // ========= FORM CONTACTO =========
  function renderContactCartSummary() {
    const c = $("#contactCartSummary");
    c.innerHTML = "";
    if (state.cart.length === 0) {
      c.appendChild(el("p", { style: "color:var(--mx-gray-500);" }, "No hay productos en tu cotizaci\u00F3n. Visita el cat\u00E1logo para agregar \u00EDtems."));
      c.appendChild(el("a", { class: "btn btn-dark", href: "#/catalogo", style: "margin-top:12px;" }, "Ir al cat\u00E1logo"));
      return;
    }
    state.cart.forEach((item) => {
      c.appendChild(el("div", { style: "padding:10px 0; border-bottom:1px solid var(--mx-gray-200); display:flex; gap:12px; align-items:center;" }, [
        el("img", { src: imgPath(item.image), alt: "", style: "width:48px; height:48px; object-fit:contain; background:#fff; border-radius:4px; padding:4px;" }),
        el("div", { style: "flex:1; font-size:.88rem;" }, [
          el("strong", {}, item.name),
          el("div", { style: "color:var(--mx-gray-500); font-size:.78rem;" },
            `${item.code}${item.color ? " \u00B7 " + item.color : ""}${item.size ? " \u00B7 T " + item.size : ""} \u00B7 x${item.qty}`),
        ]),
        el("strong", {}, fmt(item.priceNow * item.qty)),
      ]));
    });
    c.appendChild(el("div", { style: "display:flex; justify-content:space-between; padding-top:14px; font-size:1.1rem;" }, [
      el("strong", {}, "Total"),
      el("strong", {}, `${fmt(cartTotal())} ${CONFIG.ivaNote}`),
    ]));
  }

  function buildOrderSummary() {
    if (state.cart.length === 0) return "Consulta general";
    const lines = state.cart.map((i) => `\u2022 ${i.qty} \u00D7 ${i.name} (C\u00F3d. ${i.code}${i.color ? ", color " + i.color : ""}${i.size ? ", T " + i.size : ""}) \u2014 ${fmt(i.priceNow * i.qty)}`);
    lines.push("", `Total estimado: ${fmt(cartTotal())} ${CONFIG.ivaNote}`);
    return lines.join("\n");
  }

  $("#contactForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    const body =
      `Hola, soy ${data.nombre}${data.empresa ? " de " + data.empresa : ""}.\n\n` +
      `Me gustar\u00EDa cotizar los siguientes productos del outlet Maritex:\n\n${buildOrderSummary()}\n\n` +
      `${data.mensaje ? "Mensaje: " + data.mensaje + "\n\n" : ""}` +
      `Contacto:\nEmail: ${data.email}\n${data.telefono ? "Tel\u00E9fono: " + data.telefono + "\n" : ""}`;
    const subject = encodeURIComponent(`Cotizaci\u00F3n Outlet Maritex \u2014 ${data.nombre}`);
    window.location.href = `mailto:${CONFIG.email}?subject=${subject}&body=${encodeURIComponent(body)}`;
  });

  $("#sendWhatsApp").addEventListener("click", () => {
    const form = $("#contactForm");
    const data = Object.fromEntries(new FormData(form));
    const text =
      `Hola Maritex \uD83D\uDC4B\n\nSoy ${data.nombre || "[nombre]"}${data.empresa ? " de " + data.empresa : ""}.\n` +
      `Quiero cotizar del outlet:\n\n${buildOrderSummary()}` +
      `${data.mensaje ? "\n\nMensaje: " + data.mensaje : ""}`;
    const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  });

  $("#footerContact").innerHTML = `
    <li><a href="mailto:${CONFIG.email}">${CONFIG.email}</a></li>
    <li><a href="https://wa.me/${CONFIG.whatsapp}" target="_blank" rel="noopener">WhatsApp</a></li>
    <li><a href="${CONFIG.site}" target="_blank" rel="noopener">${CONFIG.site.replace(/^https?:\/\//, "")}</a></li>
  `;

  // ========= Toolbar: search, sort, filtros mobile =========
  $("#searchInput").addEventListener("input", (e) => {
    state.search = e.target.value.trim();
    renderCatalog();
  });
  $("#sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderCatalog();
  });
  $("#filterClear").addEventListener("click", () => {
    state.filters = { families: [], genders: [], sizes: [], colors: [] };
    state.search = "";
    $("#searchInput").value = "";
    renderCatalog();
  });
  $("#filtersToggle").addEventListener("click", () => {
    const f = $("#filters");
    f.classList.toggle("open");
    $("#filtersToggle").setAttribute("aria-expanded", f.classList.contains("open") ? "true" : "false");
  });

  // ========= Menu mobile =========
  $("#menuToggle").addEventListener("click", () => {
    const nav = $("#mainNav");
    nav.classList.toggle("open");
    $("#menuToggle").setAttribute("aria-expanded", nav.classList.contains("open") ? "true" : "false");
  });
  $$(".main-nav a").forEach((a) => a.addEventListener("click", () => {
    $("#mainNav").classList.remove("open");
  }));

  // ========= Toast =========
  let toastTimer = null;
  function showToast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
  }

  // ========= Init =========
  $("#footerYear").textContent = new Date().getFullYear();
  renderCart();
  render();
})();
