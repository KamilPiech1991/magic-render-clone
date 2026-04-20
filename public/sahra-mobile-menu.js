(function () {
  console.log('[sahra-menu] script loaded');
  function init() {
    console.log('[sahra-menu] init', { ready: document.readyState });
    var header = document.querySelector('.header .header-inner');
    console.log('[sahra-menu] header found?', !!header);
    if (!header || header.dataset.menuInjected === '1') return;
    var navLeft = header.querySelector('.nav-left');
    console.log('[sahra-menu] navLeft found?', !!navLeft);
    if (!navLeft) return;
    header.dataset.menuInjected = '1';

    // Build the MENU button and put it INSIDE .nav-left so it appears in
    // the left grid column (logo stays centered, cart/account stay right).
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mobile-menu-btn';
    btn.setAttribute('aria-label', 'Otwórz menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="mobile-menu-btn-icon" aria-hidden="true"><span></span><span></span><span></span></span><span class="mobile-menu-btn-label">Menu</span>';
    navLeft.insertBefore(btn, navLeft.firstChild);

    setTimeout(function () {
      var cs = getComputedStyle(btn);
      var rect = btn.getBoundingClientRect();
      var navL = navLeft.getBoundingClientRect();
      var navR = header.querySelector('.nav-right').getBoundingClientRect();
      var iconBtns = header.querySelectorAll('.nav-right .icon-btn');
      var iconInfo = Array.from(iconBtns).map(function (b) {
        var r = b.getBoundingClientRect();
        return { aria: b.getAttribute('aria-label'), display: getComputedStyle(b).display, w: r.width, h: r.height, x: r.x };
      });
      console.log('[sahra-menu] btn cs', { display: cs.display, visibility: cs.visibility, opacity: cs.opacity });
      console.log('[sahra-menu] btn rect', rect);
      console.log('[sahra-menu] navLeft rect', navL);
      console.log('[sahra-menu] navRight rect', navR);
      console.log('[sahra-menu] icons', iconInfo);
      console.log('[sahra-menu] window', window.innerWidth, window.innerHeight);
    }, 200);

    // Build the overlay panel
    var panel = document.createElement('div');
    panel.className = 'mobile-menu-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Menu mobilne');
    panel.innerHTML =
      '<div class="mobile-menu-backdrop" data-close></div>' +
      '<aside class="mobile-menu-drawer">' +
      '  <div class="mobile-menu-head">' +
      '    <span class="mobile-menu-title">Menu</span>' +
      '    <button type="button" class="mobile-menu-close" aria-label="Zamknij menu" data-close>&times;</button>' +
      '  </div>' +
      '  <nav class="mobile-menu-nav">' +
      '    <a href="/sklep" target="_top">Sklep</a>' +
      '    <a href="/sklep" target="_top">Kolekcje</a>' +
      '    <a href="/sklep" target="_top">Na zamówienie</a>' +
      '    <a href="/o-nas" target="_top">O marce</a>' +
      '    <a href="/kontakt" target="_top">Kontakt</a>' +
      '  </nav>' +
      '</aside>';
    document.body.appendChild(panel);

    function open() {
      panel.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    }
    function close() {
      panel.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      panel.classList.contains('is-open') ? close() : open();
    });
    panel.addEventListener('click', function (e) {
      var t = e.target;
      if (t && (t.dataset && t.dataset.close === '' || t.hasAttribute && t.hasAttribute('data-close'))) close();
      if (t && t.tagName === 'A') close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();