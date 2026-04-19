(function () {
  "use strict";

  const SUPABASE_URL = "https://njfvdiggggawmwvvrqce.supabase.co";
  const SUPABASE_ANON =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5qZnZkaWdnZ2dhd213dnZycWNlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY2MjY5OTcsImV4cCI6MjA5MjIwMjk5N30.UFt1XmU0w3Zbn3L-uo5jmUYrYxEhvB-aLHHMLIoUj5o";

  function inIframe() {
    try {
      return window.self !== window.top;
    } catch (e) {
      return true;
    }
  }

  function readCartCount() {
    try {
      const raw = localStorage.getItem("sahra-cart");
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      const items = parsed?.state?.items || [];
      return items.reduce((s, i) => s + (i.quantity || 0), 0);
    } catch (e) {
      return 0;
    }
  }

  function updateCartBadge() {
    const count = readCartCount();
    document.querySelectorAll(".cart-count").forEach((el) => {
      el.textContent = String(count);
      el.style.display = count > 0 ? "flex" : "";
    });
  }

  function getProductSlug() {
    const m = window.location.pathname.match(/\/produkt\/([^/]+)/);
    if (m) return decodeURIComponent(m[1].replace(/\.html$/, ""));
    return null;
  }

  async function fetchProductBySlug(slug) {
    const url = `${SUPABASE_URL}/rest/v1/products?slug=eq.${encodeURIComponent(slug)}&select=id,slug,name,price_cents,dimensions,image_url`;
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON,
        Authorization: `Bearer ${SUPABASE_ANON}`,
      },
    });
    if (!res.ok) return null;
    const arr = await res.json();
    return Array.isArray(arr) && arr[0] ? arr[0] : null;
  }

  function persistAdd(product, qty) {
    let store = { state: { items: [] }, version: 0 };
    try {
      const raw = localStorage.getItem("sahra-cart");
      if (raw) store = JSON.parse(raw);
    } catch (e) {}
    const items = store.state?.items || [];
    const existing = items.find((i) => i.productId === product.id);
    if (existing) {
      existing.quantity += qty;
    } else {
      items.push({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        priceCents: product.price_cents,
        dimensions: product.dimensions || null,
        imageUrl: product.image_url || null,
        quantity: qty,
      });
    }
    store.state = { ...(store.state || {}), items };
    localStorage.setItem("sahra-cart", JSON.stringify(store));
  }

  function notifyParent(payload) {
    if (inIframe()) {
      window.parent.postMessage({ source: "sahra-cart", ...payload }, "*");
    }
  }

  function navigateTo(path) {
    if (inIframe()) {
      window.parent.postMessage({ source: "sahra-cart", type: "navigate", path }, "*");
    } else {
      window.location.href = path;
    }
  }

  async function handleAddToCart(buttonEl) {
    const slug = getProductSlug();
    if (!slug) {
      console.warn("[sahra-cart] No slug detected in URL");
      return;
    }
    const original = buttonEl.textContent;
    buttonEl.disabled = true;
    buttonEl.textContent = "Dodawanie…";
    try {
      const product = await fetchProductBySlug(slug);
      if (!product) throw new Error("Produkt nie znaleziony");
      const qtyInput = document.querySelector(".qty input");
      const qty = qtyInput ? Math.max(1, parseInt(qtyInput.value, 10) || 1) : 1;
      persistAdd(product, qty);
      updateCartBadge();
      notifyParent({ type: "cart-updated" });
      buttonEl.textContent = "✓ Dodano";
      setTimeout(() => {
        buttonEl.textContent = original;
        buttonEl.disabled = false;
      }, 1400);
    } catch (e) {
      console.error("[sahra-cart] add failed", e);
      buttonEl.textContent = "Błąd — spróbuj ponownie";
      setTimeout(() => {
        buttonEl.textContent = original;
        buttonEl.disabled = false;
      }, 2000);
    }
  }

  function injectCartBadge() {
    // Find any element looking like a cart icon container in headers
    const cartIcons = document.querySelectorAll("[data-cart-icon], .cart-icon, .header-cart, .header-icons a:last-child, .header-icons button:last-child");
    cartIcons.forEach((el) => {
      if (el.querySelector(".cart-count")) return;
      const badge = document.createElement("span");
      badge.className = "cart-count";
      badge.style.cssText =
        "position:absolute;top:-6px;right:-6px;background:#c8533c;color:#fff;font-size:10px;width:18px;height:18px;border-radius:50%;display:none;align-items:center;justify-content:center;font-weight:600;font-family:Manrope,sans-serif;";
      // Make parent positioned
      const cs = window.getComputedStyle(el);
      if (cs.position === "static") el.style.position = "relative";
      el.appendChild(badge);
    });
  }

  function attachHandlers() {
    // Replace inline alert handlers on add-to-cart buttons
    document.querySelectorAll(".add-to-cart").forEach((btn) => {
      if (btn.dataset.sahraBound === "1") return;
      btn.dataset.sahraBound = "1";
      btn.onclick = null;
      btn.removeAttribute("onclick");
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        handleAddToCart(btn);
      });
    });

    // Make cart icons in header navigate to /koszyk
    document.querySelectorAll("[data-cart-icon], .cart-icon, .header-cart").forEach((el) => {
      if (el.dataset.sahraNavBound === "1") return;
      el.dataset.sahraNavBound = "1";
      el.style.cursor = "pointer";
      el.addEventListener("click", function (e) {
        e.preventDefault();
        navigateTo("/koszyk");
      });
    });
  }

  function init() {
    injectCartBadge();
    attachHandlers();
    updateCartBadge();
  }

  // Listen for parent telling us to refresh badge
  window.addEventListener("message", function (e) {
    if (e.data?.source === "sahra-parent" && e.data.type === "cart-state") {
      // Update via re-read of localStorage (parent already wrote)
      updateCartBadge();
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();