(function () {
  if (window.__sahraSearchInit) return;
  window.__sahraSearchInit = true;

  var SUPABASE_URL = 'https://njfvdiggggawmwvvrqce.supabase.co';
  var SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5qZnZkaWdnZ2dhd213dnZycWNlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY2MjY5OTcsImV4cCI6MjA5MjIwMjk5N30.UFt1XmU0w3Zbn3L-uo5jmUYrYxEhvB-aLHHMLIoUj5o';

  var styles = '\
  .sahra-search-overlay{position:fixed;inset:0;z-index:9999;background:rgba(20,18,16,.55);backdrop-filter:blur(6px);display:none;align-items:flex-start;justify-content:center;padding:80px 20px 20px;animation:sahraFadeIn .25s ease}\
  .sahra-search-overlay.open{display:flex}\
  .sahra-search-panel{width:100%;max-width:720px;background:#fafaf7;border-radius:14px;box-shadow:0 30px 80px rgba(0,0,0,.35);overflow:hidden;display:flex;flex-direction:column;max-height:calc(100vh - 120px)}\
  .sahra-search-head{display:flex;align-items:center;gap:14px;padding:18px 22px;border-bottom:1px solid #e9e5dd}\
  .sahra-search-head svg{width:22px;height:22px;flex-shrink:0;stroke:#272828}\
  .sahra-search-input{flex:1;border:0;outline:0;background:transparent;font-family:inherit;font-size:18px;color:#272828}\
  .sahra-search-input::placeholder{color:#9c958a}\
  .sahra-search-close{background:none;border:0;cursor:pointer;color:#6b645a;font-size:13px;letter-spacing:.08em;text-transform:uppercase;padding:6px 10px}\
  .sahra-search-results{overflow-y:auto;padding:8px}\
  .sahra-search-empty{padding:32px 22px;color:#6b645a;font-size:14px;text-align:center}\
  .sahra-search-item{display:flex;gap:14px;align-items:center;padding:10px 14px;border-radius:10px;text-decoration:none;color:inherit;transition:background .15s}\
  .sahra-search-item:hover,.sahra-search-item.active{background:#f0ebe2}\
  .sahra-search-thumb{width:60px;height:60px;border-radius:8px;background:#ece7dd center/cover no-repeat;flex-shrink:0}\
  .sahra-search-meta{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}\
  .sahra-search-name{font-size:15px;font-weight:500;color:#272828;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\
  .sahra-search-sub{font-size:12px;color:#7a7268;letter-spacing:.04em}\
  .sahra-search-price{font-size:14px;color:#272828;font-variant-numeric:tabular-nums;margin-left:8px;flex-shrink:0}\
  @keyframes sahraFadeIn{from{opacity:0}to{opacity:1}}\
  ';
  var styleEl = document.createElement('style');
  styleEl.textContent = styles;
  document.head.appendChild(styleEl);

  var overlay = document.createElement('div');
  overlay.className = 'sahra-search-overlay';
  overlay.innerHTML = '\
    <div class="sahra-search-panel" role="dialog" aria-label="Wyszukiwarka produktów">\
      <div class="sahra-search-head">\
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="7"/><path d="m20 20-3-3"/></svg>\
        <input type="text" class="sahra-search-input" placeholder="Szukaj dywanu, kolekcji, koloru…" autocomplete="off" />\
        <button type="button" class="sahra-search-close" aria-label="Zamknij">Zamknij</button>\
      </div>\
      <div class="sahra-search-results"><div class="sahra-search-empty">Zacznij wpisywać, aby wyszukać produkty.</div></div>\
    </div>';
  document.body.appendChild(overlay);

  var input = overlay.querySelector('.sahra-search-input');
  var resultsEl = overlay.querySelector('.sahra-search-results');
  var closeBtn = overlay.querySelector('.sahra-search-close');

  var allProducts = null;
  var loading = false;
  var activeIndex = -1;
  var currentItems = [];

  function fmtPrice(cents) {
    var v = (cents || 0) / 100;
    return v.toLocaleString('pl-PL', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + ' zł';
  }

  function fetchProducts() {
    if (allProducts || loading) return;
    loading = true;
    fetch(SUPABASE_URL + '/rest/v1/products?select=slug,name,collection,color,dimensions,price_cents,image_url&active=eq.true&order=display_order.asc', {
      headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }
    }).then(function (r) { return r.json(); })
      .then(function (data) { allProducts = Array.isArray(data) ? data : []; render(input.value); })
      .catch(function () { loading = false; });
  }

  function render(q) {
    q = (q || '').trim().toLowerCase();
    if (!allProducts) {
      resultsEl.innerHTML = '<div class="sahra-search-empty">Ładowanie produktów…</div>';
      return;
    }
    if (!q) {
      resultsEl.innerHTML = '<div class="sahra-search-empty">Zacznij wpisywać, aby wyszukać produkty.</div>';
      currentItems = [];
      return;
    }
    var items = allProducts.filter(function (p) {
      var hay = ((p.name || '') + ' ' + (p.collection || '') + ' ' + (p.color || '') + ' ' + (p.slug || '')).toLowerCase();
      return hay.indexOf(q) !== -1;
    }).slice(0, 12);
    currentItems = items;
    activeIndex = -1;
    if (!items.length) {
      resultsEl.innerHTML = '<div class="sahra-search-empty">Brak wyników dla „' + escapeHtml(q) + '”.</div>';
      return;
    }
    resultsEl.innerHTML = items.map(function (p) {
      var img = p.image_url || '';
      var sub = [p.collection, p.dimensions].filter(Boolean).join(' · ');
      return '<a class="sahra-search-item" href="/produkt/' + encodeURIComponent(p.slug) + '">\
        <div class="sahra-search-thumb" style="background-image:url(\'' + escapeAttr(img) + '\')"></div>\
        <div class="sahra-search-meta"><div class="sahra-search-name">' + escapeHtml(p.name || p.slug) + '</div><div class="sahra-search-sub">' + escapeHtml(sub) + '</div></div>\
        <div class="sahra-search-price">' + fmtPrice(p.price_cents) + '</div>\
      </a>';
    }).join('');
  }

  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function escapeAttr(s) { return escapeHtml(s); }

  function openOverlay() {
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    fetchProducts();
    setTimeout(function () { input.focus(); }, 30);
  }
  function closeOverlay() {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  var debounceT;
  input.addEventListener('input', function () {
    clearTimeout(debounceT);
    debounceT = setTimeout(function () { render(input.value); }, 80);
  });

  input.addEventListener('keydown', function (e) {
    var nodes = resultsEl.querySelectorAll('.sahra-search-item');
    if (e.key === 'ArrowDown' && nodes.length) {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % nodes.length;
      updateActive(nodes);
    } else if (e.key === 'ArrowUp' && nodes.length) {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + nodes.length) % nodes.length;
      updateActive(nodes);
    } else if (e.key === 'Enter' && activeIndex >= 0 && nodes[activeIndex]) {
      e.preventDefault();
      window.location.href = nodes[activeIndex].getAttribute('href');
    } else if (e.key === 'Escape') {
      closeOverlay();
    }
  });

  function updateActive(nodes) {
    nodes.forEach(function (n, i) { n.classList.toggle('active', i === activeIndex); });
    if (nodes[activeIndex]) nodes[activeIndex].scrollIntoView({ block: 'nearest' });
  }

  closeBtn.addEventListener('click', closeOverlay);
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeOverlay(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeOverlay();
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openOverlay(); }
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[aria-label="Wyszukaj"]');
    if (btn) { e.preventDefault(); openOverlay(); }
  });
})();