/* ==========================================================================
   AMORE — app.js
   Menú dinámico desde data/menu.json + carrito + pedido por WhatsApp
   ========================================================================== */

// ---------------------------------------------------------------------------
// ⚙️ CONFIGURACIÓN — edita solo esto
// ---------------------------------------------------------------------------
const CONFIG = {
  // Número de WhatsApp del local en formato internacional SIN "+" ni espacios.
  // Ejemplo real de Chile: 56 9 1234 5678  ->  "56912345678"
  WHATSAPP_NUMBER: "56942945935",
  EMAIL: "kuttosbanqueteria@gmail.com",
  BUSINESS_NAME: "Amore Cafetería & Sanguchería by Kuttos",
  CURRENCY_LOCALE: "es-CL",
  // Horario: 0 = domingo … 6 = sábado. [horaInicio, horaFin] en formato 24h.
  HOURS: {
    1: [8, 18], 2: [8, 18], 3: [8, 18], 4: [8, 18], 5: [8, 18], // lun-vie
    6: [8, 14], // sábado
    0: null // domingo cerrado
  }
};

const money = (n) => new Intl.NumberFormat(CONFIG.CURRENCY_LOCALE, { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);

function formatPhone(number){
  const digits = `${number}`.replace(/\D/g, "");
  if (digits.startsWith("56") && digits.length >= 11){
    return `+${digits.slice(0,2)} ${digits.slice(2,3)} ${digits.slice(3,7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

function buildWaLink(text){
  const base = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

// ---------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------
let MENU = null;
let ACTIVE_CATEGORY = null;
const cart = new Map(); // key: "cat::nombre" -> {nombre, precio, cat, qty}

// ---------------------------------------------------------------------------
// Íconos por categoría (outline, coherentes con el resto del set svg)
// ---------------------------------------------------------------------------
const ICONS = {
  egg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21c4.5 0 7.5-3.2 7.5-7.6C19.5 8.6 15.9 3 12 3S4.5 8.6 4.5 13.4C4.5 17.8 7.5 21 12 21z"/></svg>`,
  sandwich: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 11h18l-1.5 8h-15L3 11z"/><path d="M4 11a8 8 0 0 1 16 0"/><path d="M2 15h20"/></svg>`,
  cup: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 3h13v9a6 6 0 0 1-6 6H8a4 4 0 0 1-4-4V3z"/><path d="M17 6h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 1v2M11.5 1v2M15 1v2"/></svg>`,
  hotdog: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="9" width="20" height="6" rx="3"/><path d="M5 9V7a2 2 0 0 1 2-2M19 9V7a2 2 0 0 0-2-2"/></svg>`
};

// ---------------------------------------------------------------------------
// Cargar menú
// ---------------------------------------------------------------------------
async function loadMenu(){
  const res = await fetch("data/menu.json");
  const data = await res.json();
  MENU = data.menu;
  ACTIVE_CATEGORY = Object.keys(MENU)[0];
  renderTabs();
  renderGrid();
}

function renderTabs(){
  const tabsEl = document.getElementById("menuTabs");
  tabsEl.innerHTML = Object.entries(MENU).map(([key, cat]) => `
    <button class="menu-tab ${key === ACTIVE_CATEGORY ? "active" : ""}" data-cat="${key}" role="tab" aria-selected="${key === ACTIVE_CATEGORY}">
      ${ICONS[cat.icon] || ""}
      ${cat.label}
    </button>
  `).join("");

  tabsEl.querySelectorAll(".menu-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      ACTIVE_CATEGORY = btn.dataset.cat;
      renderTabs();
      renderGrid();
    });
  });
}

function renderGrid(){
  const grid = document.getElementById("menuGrid");
  const cat = MENU[ACTIVE_CATEGORY];
  grid.innerHTML = cat.items.map(item => {
    const key = `${ACTIVE_CATEGORY}::${item.nombre}`;
    const qty = cart.get(key)?.qty || 0;
    return `
      <article class="menu-item reveal in" data-key="${key}">
        <div class="mi-info">
          <h4>${item.nombre}</h4>
          ${item.descripcion ? `<p class="mi-desc">${item.descripcion}</p>` : ""}
          <div class="mi-price">${money(item.precio)}</div>
        </div>
        ${qty > 0 ? `
          <div class="mi-stepper">
            <button class="mi-minus" aria-label="Quitar uno">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12h14"/></svg>
            </button>
            <span class="qty">${qty}</span>
            <button class="mi-plus" aria-label="Agregar uno">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>
            </button>
          </div>
        ` : `
          <button class="mi-add" aria-label="Agregar ${item.nombre}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14"/></svg>
          </button>
        `}
      </article>
    `;
  }).join("");

  grid.querySelectorAll(".mi-add, .mi-plus").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const key = e.target.closest(".menu-item").dataset.key;
      addToCart(key);
    });
  });
  grid.querySelectorAll(".mi-minus").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const key = e.target.closest(".menu-item").dataset.key;
      removeFromCart(key);
    });
  });
}

// ---------------------------------------------------------------------------
// Carrito
// ---------------------------------------------------------------------------
function findItem(key){
  const [catKey, nombre] = key.split("::");
  const item = MENU[catKey].items.find(i => i.nombre === nombre);
  return { catKey, item };
}

function addToCart(key){
  const { catKey, item } = findItem(key);
  const existing = cart.get(key);
  if (existing) existing.qty += 1;
  else cart.set(key, { nombre: item.nombre, precio: item.precio, cat: MENU[catKey].label, qty: 1 });
  syncUI();
}

function removeFromCart(key){
  const existing = cart.get(key);
  if (!existing) return;
  existing.qty -= 1;
  if (existing.qty <= 0) cart.delete(key);
  syncUI();
}

function cartTotal(){
  let total = 0, count = 0;
  cart.forEach(v => { total += v.precio * v.qty; count += v.qty; });
  return { total, count };
}

function syncUI(){
  renderGrid();
  renderCartDrawer();
  const { total, count } = cartTotal();
  document.getElementById("cartCount").textContent = count;
  document.getElementById("miniBarText").textContent = `${count} producto${count === 1 ? "" : "s"}`;
  document.getElementById("miniBarTotal").textContent = money(total);
  document.getElementById("cartTotal").textContent = money(total);
  document.getElementById("miniBar").classList.toggle("show", count > 0);
}

function renderCartDrawer(){
  const body = document.getElementById("cartBody");
  if (cart.size === 0){
    body.innerHTML = `
      <div class="cart-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
        <p>Aún no agregas productos.<br>Elige algo rico de la carta 👇</p>
      </div>`;
    return;
  }
  body.innerHTML = [...cart.entries()].map(([key, v]) => `
    <div class="cart-line" data-key="${key}">
      <div class="cart-line-info">
        <h5>${v.nombre}</h5>
        <span>${v.cat} · ${money(v.precio)} c/u</span>
      </div>
      <div class="cart-line-ctrl">
        <button class="cl-minus" aria-label="Quitar uno"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12h14"/></svg></button>
        <span class="qty">${v.qty}</span>
        <button class="cl-plus" aria-label="Agregar uno"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg></button>
      </div>
    </div>
  `).join("");

  body.querySelectorAll(".cl-plus").forEach(btn => btn.addEventListener("click", (e) => addToCart(e.target.closest(".cart-line").dataset.key)));
  body.querySelectorAll(".cl-minus").forEach(btn => btn.addEventListener("click", (e) => removeFromCart(e.target.closest(".cart-line").dataset.key)));
}

// ---------------------------------------------------------------------------
// Mensaje de pedido → WhatsApp
// ---------------------------------------------------------------------------
function buildOrderMessage(){
  const { total } = cartTotal();
  const mode = document.querySelector('input[name="mode"]:checked')?.value || "Retiro en local";
  const note = document.getElementById("cartNote").value.trim();

  let lines = [`¡Hola ${CONFIG.BUSINESS_NAME}! 👋 Quiero hacer este pedido:`, ""];
  cart.forEach(v => {
    lines.push(`• ${v.qty}x ${v.nombre} — ${money(v.precio * v.qty)}`);
  });
  lines.push("");
  lines.push(`Total: ${money(total)}`);
  lines.push(`Modalidad: ${mode}`);
  if (note) lines.push(`Notas: ${note}`);
  lines.push("", "¡Gracias! 😊");
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Horario en vivo
// ---------------------------------------------------------------------------
function updateStatus(){
  const now = new Date();
  const day = now.getDay();
  const hour = now.getHours() + now.getMinutes() / 60;
  const range = CONFIG.HOURS[day];
  const statusText = document.getElementById("statusText");
  const dot = document.querySelector("#statusChip .dot-live");

  let open = false;
  if (range){
    const [start, end] = range;
    open = hour >= start && hour < end;
  }

  if (open){
    statusText.textContent = "Abierto ahora";
    dot.style.background = "#7BC29A";
  } else {
    statusText.textContent = "Cerrado por ahora";
    dot.style.background = "#D9784A";
  }

  document.querySelectorAll("#hoursTable tr").forEach(tr => {
    tr.classList.toggle("today", Number(tr.dataset.day) === day);
  });
}

// ---------------------------------------------------------------------------
// Interacciones generales (nav, carrito, WhatsApp links, reveal on scroll)
// ---------------------------------------------------------------------------
function initNav(){
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 30);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const burger = document.getElementById("burgerBtn");
  const mobileMenu = document.getElementById("mobileMenu");
  burger.addEventListener("click", () => mobileMenu.classList.toggle("open"));
  mobileMenu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => mobileMenu.classList.remove("open")));
}

function initCartDrawer(){
  const overlay = document.getElementById("cartOverlay");
  const drawer = document.getElementById("cartDrawer");
  const open = () => { overlay.classList.add("open"); drawer.classList.add("open"); document.body.style.overflow = "hidden"; };
  const close = () => { overlay.classList.remove("open"); drawer.classList.remove("open"); document.body.style.overflow = ""; };

  document.getElementById("openCartBtn").addEventListener("click", open);
  document.getElementById("miniBarBtn").addEventListener("click", open);
  document.getElementById("closeCartBtn").addEventListener("click", close);
  overlay.addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  document.getElementById("confirmWaBtn").addEventListener("click", () => {
    if (cart.size === 0){
      document.getElementById("cartBody").scrollIntoView({ behavior: "smooth" });
      return;
    }
    window.open(buildWaLink(buildOrderMessage()), "_blank", "noopener");
  });

  // Fallback visual para el selector de modalidad (además del :has() en CSS)
  document.querySelectorAll('.cart-mode input[name="mode"]').forEach(input => {
    input.addEventListener("change", () => {
      document.querySelectorAll(".cart-mode label").forEach(l => l.classList.remove("active"));
      input.closest("label").classList.add("active");
    });
  });
  document.getElementById("modeRetiro").classList.add("active");
}

function initWaLinks(){
  const greeting = `¡Hola ${CONFIG.BUSINESS_NAME}! 👋 Quisiera hacer una consulta / pedido.`;
  const link = buildWaLink(greeting);
  const phoneText = formatPhone(CONFIG.WHATSAPP_NUMBER);

  ["heroWaBtn", "locWaBtn", "locWaLink", "footerWaLink", "floatWaBtn"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.href = link;
  });

  const locWaLink = document.getElementById("locWaLink");
  if (locWaLink) locWaLink.textContent = `${phoneText} · Escríbenos por WhatsApp`;

  const footerWaLink = document.getElementById("footerWaLink");
  if (footerWaLink) footerWaLink.textContent = `WhatsApp · ${phoneText}`;

  const locEmailLink = document.getElementById("locEmailLink");
  if (locEmailLink) {
    locEmailLink.href = `mailto:${CONFIG.EMAIL}`;
    locEmailLink.textContent = CONFIG.EMAIL;
  }

  const footerEmailLink = document.getElementById("footerEmailLink");
  if (footerEmailLink) {
    footerEmailLink.href = `mailto:${CONFIG.EMAIL}`;
    footerEmailLink.textContent = CONFIG.EMAIL;
  }
}

function initReveal(){
  const els = document.querySelectorAll(".reveal:not(.in)");
  if (!("IntersectionObserver" in window)){ els.forEach(el => el.classList.add("in")); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting){ entry.target.classList.add("in"); io.unobserve(entry.target); }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  els.forEach(el => io.observe(el));
}

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------
function initGalleryLightbox(){
  const galleryImgs = document.querySelectorAll(".gallery-img");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");
  const lightboxOverlay = document.getElementById("lightboxOverlay");

  galleryImgs.forEach(img => {
    img.addEventListener("click", () => {
      const figcaption = img.closest("figure").querySelector("figcaption");
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt;
      lightboxCaption.textContent = figcaption ? figcaption.textContent : "";
      lightbox.classList.add("active");
      document.body.style.overflow = "hidden";
    });
  });

  function closeLightbox(){
    lightbox.classList.remove("active");
    document.body.style.overflow = "";
  }

  lightboxClose.addEventListener("click", closeLightbox);
  lightboxOverlay.addEventListener("click", closeLightbox);
  
  document.addEventListener("keydown", (e) => {
    if(e.key === "Escape" && lightbox.classList.contains("active")){
      closeLightbox();
    }
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("year").textContent = new Date().getFullYear();
  initNav();
  initCartDrawer();
  initWaLinks();
  updateStatus();
  setInterval(updateStatus, 60000);
  await loadMenu();
  syncUI();
  initReveal();
  initGalleryLightbox();
});
