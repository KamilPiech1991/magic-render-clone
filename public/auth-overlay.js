(function () {
  if (window.__sahraAuthInit) return;
  window.__sahraAuthInit = true;

  var SUPABASE_URL = 'https://njfvdiggggawmwvvrqce.supabase.co';
  var SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5qZnZkaWdnZ2dhd213dnZycWNlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY2MjY5OTcsImV4cCI6MjA5MjIwMjk5N30.UFt1XmU0w3Zbn3L-uo5jmUYrYxEhvB-aLHHMLIoUj5o';

  var sb = null;
  function loadSupabase(cb) {
    if (window.supabase && window.supabase.createClient) {
      sb = sb || window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, storageKey: 'sahra-auth' } });
      return cb(sb);
    }
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
    s.onload = function () {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, storageKey: 'sahra-auth' } });
      cb(sb);
    };
    document.head.appendChild(s);
  }

  var styles = '\
  .sahra-auth-overlay{position:fixed;inset:0;z-index:9999;background:rgba(20,18,16,.55);backdrop-filter:blur(6px);display:none;align-items:flex-start;justify-content:flex-end;animation:sahraAuthFade .25s ease}\
  .sahra-auth-overlay.open{display:flex}\
  .sahra-auth-panel{width:100%;max-width:460px;height:100vh;background:#fafaf7;box-shadow:-20px 0 60px rgba(0,0,0,.25);display:flex;flex-direction:column;animation:sahraAuthSlide .3s ease;font-family:inherit;color:#272828}\
  .sahra-auth-head{display:flex;align-items:center;justify-content:space-between;padding:22px 28px;border-bottom:1px solid #e9e5dd}\
  .sahra-auth-title{font-size:11px;letter-spacing:.28em;text-transform:uppercase;font-weight:600}\
  .sahra-auth-close{background:none;border:0;cursor:pointer;font-size:28px;line-height:1;color:#272828;padding:0 4px}\
  .sahra-auth-close:hover{color:#c2410c}\
  .sahra-auth-tabs{display:flex;border-bottom:1px solid #e9e5dd}\
  .sahra-auth-tab{flex:1;background:none;border:0;padding:18px 0;font-size:12px;letter-spacing:.18em;text-transform:uppercase;font-weight:600;color:#9c958a;cursor:pointer;border-bottom:2px solid transparent;transition:color .2s,border-color .2s;font-family:inherit}\
  .sahra-auth-tab.active{color:#272828;border-bottom-color:#272828}\
  .sahra-auth-body{padding:28px;overflow-y:auto;flex:1}\
  .sahra-auth-intro{font-size:14px;color:#6b645a;margin:0 0 22px;line-height:1.55}\
  .sahra-auth-google{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;padding:14px 16px;border:1px solid #d8d2c6;background:#fff;color:#272828;border-radius:4px;cursor:pointer;font-size:14px;font-weight:500;letter-spacing:.02em;transition:background .15s,border-color .15s;font-family:inherit}\
  .sahra-auth-google:hover{background:#f5f1ea;border-color:#272828}\
  .sahra-auth-google svg{width:18px;height:18px;flex-shrink:0}\
  .sahra-auth-divider{display:flex;align-items:center;gap:12px;margin:22px 0;color:#9c958a;font-size:11px;letter-spacing:.2em;text-transform:uppercase}\
  .sahra-auth-divider::before,.sahra-auth-divider::after{content:"";flex:1;height:1px;background:#e9e5dd}\
  .sahra-auth-field{margin-bottom:16px}\
  .sahra-auth-label{display:block;font-size:11px;letter-spacing:.18em;text-transform:uppercase;font-weight:600;color:#6b645a;margin-bottom:8px}\
  .sahra-auth-input{width:100%;padding:12px 14px;border:1px solid #d8d2c6;background:#fff;font-size:14px;color:#272828;outline:none;font-family:inherit;border-radius:2px;transition:border-color .15s}\
  .sahra-auth-input:focus{border-color:#272828}\
  .sahra-auth-submit{width:100%;padding:15px 16px;background:#272828;color:#fafaf7;border:0;font-size:12px;letter-spacing:.22em;text-transform:uppercase;font-weight:600;cursor:pointer;margin-top:8px;font-family:inherit;transition:background .15s}\
  .sahra-auth-submit:hover{background:#c2410c}\
  .sahra-auth-submit:disabled{opacity:.6;cursor:not-allowed}\
  .sahra-auth-link{background:none;border:0;color:#272828;text-decoration:underline;cursor:pointer;font-size:13px;padding:0;font-family:inherit}\
  .sahra-auth-foot{margin-top:18px;font-size:13px;color:#6b645a;text-align:center}\
  .sahra-auth-msg{margin-top:14px;padding:12px 14px;border-radius:3px;font-size:13px;line-height:1.5}\
  .sahra-auth-msg.error{background:#fdecec;color:#9b2226;border:1px solid #f5c2c2}\
  .sahra-auth-msg.success{background:#eaf5ea;color:#1f6f3a;border:1px solid #b6dcb6}\
  .sahra-auth-userbox{padding:0 4px}\
  .sahra-auth-useremail{font-size:15px;font-weight:500;margin:0 0 4px;word-break:break-word}\
  .sahra-auth-usersub{font-size:13px;color:#6b645a;margin:0 0 22px}\
  .sahra-auth-logout{width:100%;padding:14px;background:transparent;color:#272828;border:1px solid #272828;font-size:12px;letter-spacing:.22em;text-transform:uppercase;font-weight:600;cursor:pointer;font-family:inherit;transition:background .15s,color .15s}\
  .sahra-auth-logout:hover{background:#272828;color:#fafaf7}\
  @keyframes sahraAuthFade{from{opacity:0}to{opacity:1}}\
  @keyframes sahraAuthSlide{from{transform:translateX(40px);opacity:0}to{transform:translateX(0);opacity:1}}\
  @media (max-width:520px){.sahra-auth-panel{max-width:100%}}\
  ';
  var styleEl = document.createElement('style');
  styleEl.textContent = styles;
  document.head.appendChild(styleEl);

  var GOOGLE_SVG = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.45c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.58-5.17 3.58-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"/></svg>';

  var overlay = document.createElement('div');
  overlay.className = 'sahra-auth-overlay';
  overlay.innerHTML = '\
    <div class="sahra-auth-panel" role="dialog" aria-label="Konto">\
      <div class="sahra-auth-head">\
        <span class="sahra-auth-title">Moje konto</span>\
        <button type="button" class="sahra-auth-close" aria-label="Zamknij">&times;</button>\
      </div>\
      <div class="sahra-auth-content"></div>\
    </div>';
  document.body.appendChild(overlay);

  var content = overlay.querySelector('.sahra-auth-content');
  var closeBtn = overlay.querySelector('.sahra-auth-close');

  var mode = 'login'; // 'login' | 'register' | 'reset'

  function renderAuthed(user) {
    content.innerHTML = '\
      <div class="sahra-auth-body">\
        <div class="sahra-auth-userbox">\
          <p class="sahra-auth-useremail"></p>\
          <p class="sahra-auth-usersub">Jesteś zalogowany/a.</p>\
          <button type="button" class="sahra-auth-logout">Wyloguj się</button>\
        </div>\
      </div>';
    content.querySelector('.sahra-auth-useremail').textContent = user.email || user.id;
    content.querySelector('.sahra-auth-logout').addEventListener('click', function () {
      sb.auth.signOut().then(function () { renderForm(); });
    });
  }

  function renderForm() {
    var isLogin = mode === 'login';
    var isReset = mode === 'reset';
    var tabs = '\
      <div class="sahra-auth-tabs">\
        <button type="button" class="sahra-auth-tab ' + (isLogin || isReset ? 'active' : '') + '" data-mode="login">Logowanie</button>\
        <button type="button" class="sahra-auth-tab ' + (mode === 'register' ? 'active' : '') + '" data-mode="register">Rejestracja</button>\
      </div>';

    var intro = isReset
      ? 'Wpisz adres e-mail, na który wyślemy link do zresetowania hasła.'
      : (isLogin
          ? 'Witaj ponownie w SahraArt. Zaloguj się, aby zobaczyć zamówienia i przyspieszyć zakupy.'
          : 'Załóż konto SahraArt – śledź zamówienia, zapisuj ulubione dywany i otrzymuj zaproszenia na zamknięte premiery kolekcji.');

    var googleBtn = isReset ? '' : '\
      <button type="button" class="sahra-auth-google" data-google>' + GOOGLE_SVG + '<span>' + (isLogin ? 'Zaloguj się przez Google' : 'Zarejestruj się przez Google') + '</span></button>\
      <div class="sahra-auth-divider">lub e-mailem</div>';

    var nameField = (mode === 'register') ? '\
      <div class="sahra-auth-field">\
        <label class="sahra-auth-label" for="sahraAuthName">Imię</label>\
        <input class="sahra-auth-input" id="sahraAuthName" type="text" autocomplete="given-name" />\
      </div>' : '';

    var passField = isReset ? '' : '\
      <div class="sahra-auth-field">\
        <label class="sahra-auth-label" for="sahraAuthPass">Hasło</label>\
        <input class="sahra-auth-input" id="sahraAuthPass" type="password" autocomplete="' + (isLogin ? 'current-password' : 'new-password') + '" required />\
      </div>';

    var submitLabel = isReset ? 'Wyślij link resetujący' : (isLogin ? 'Zaloguj się' : 'Załóż konto');

    var foot = isReset
      ? '<p class="sahra-auth-foot"><button type="button" class="sahra-auth-link" data-mode="login">Wróć do logowania</button></p>'
      : (isLogin
          ? '<p class="sahra-auth-foot"><button type="button" class="sahra-auth-link" data-mode="reset">Nie pamiętasz hasła?</button></p>'
          : '<p class="sahra-auth-foot">Zakładając konto akceptujesz <a href="/regulamin" style="color:#272828">Regulamin</a> i <a href="/polityka-prywatnosci" style="color:#272828">Politykę prywatności</a>.</p>');

    content.innerHTML = (isReset ? '' : tabs) + '\
      <div class="sahra-auth-body">\
        <p class="sahra-auth-intro">' + intro + '</p>\
        ' + googleBtn + '\
        <form class="sahra-auth-form">\
          ' + nameField + '\
          <div class="sahra-auth-field">\
            <label class="sahra-auth-label" for="sahraAuthEmail">Adres e-mail</label>\
            <input class="sahra-auth-input" id="sahraAuthEmail" type="email" autocomplete="email" required />\
          </div>\
          ' + passField + '\
          <button type="submit" class="sahra-auth-submit">' + submitLabel + '</button>\
          <div class="sahra-auth-msg-slot"></div>\
        </form>\
        ' + foot + '\
      </div>';

    content.querySelectorAll('[data-mode]').forEach(function (el) {
      el.addEventListener('click', function () { mode = el.getAttribute('data-mode'); renderForm(); });
    });

    var googleEl = content.querySelector('[data-google]');
    if (googleEl) googleEl.addEventListener('click', doGoogle);

    content.querySelector('.sahra-auth-form').addEventListener('submit', onSubmit);
  }

  function showMsg(kind, text) {
    var slot = content.querySelector('.sahra-auth-msg-slot');
    if (!slot) return;
    slot.innerHTML = '<div class="sahra-auth-msg ' + kind + '">' + text + '</div>';
  }

  function doGoogle() {
    loadSupabase(function (client) {
      client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.href }
      }).then(function (res) {
        if (res.error) showMsg('error', res.error.message || 'Logowanie przez Google nie powiodło się.');
      });
    });
  }

  function onSubmit(e) {
    e.preventDefault();
    var emailEl = content.querySelector('#sahraAuthEmail');
    var passEl = content.querySelector('#sahraAuthPass');
    var nameEl = content.querySelector('#sahraAuthName');
    var btn = content.querySelector('.sahra-auth-submit');
    var email = (emailEl.value || '').trim();
    var pass = passEl ? passEl.value : '';
    var name = nameEl ? (nameEl.value || '').trim() : '';
    btn.disabled = true;
    var originalLabel = btn.textContent;
    btn.textContent = 'Proszę czekać…';

    loadSupabase(function (client) {
      var p;
      if (mode === 'reset') {
        p = client.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/' });
      } else if (mode === 'register') {
        p = client.auth.signUp({
          email: email,
          password: pass,
          options: {
            emailRedirectTo: window.location.origin + '/',
            data: name ? { first_name: name } : undefined
          }
        });
      } else {
        p = client.auth.signInWithPassword({ email: email, password: pass });
      }
      p.then(function (res) {
        btn.disabled = false; btn.textContent = originalLabel;
        if (res.error) { showMsg('error', res.error.message); return; }
        if (mode === 'reset') {
          showMsg('success', 'Sprawdź skrzynkę – wysłaliśmy link do zresetowania hasła.');
        } else if (mode === 'register') {
          if (res.data && res.data.user && !res.data.session) {
            showMsg('success', 'Konto utworzone. Potwierdź adres e-mail klikając w link, który wysłaliśmy.');
          } else {
            init();
          }
        } else {
          init();
        }
      }).catch(function (err) {
        btn.disabled = false; btn.textContent = originalLabel;
        showMsg('error', (err && err.message) || 'Wystąpił błąd.');
      });
    });
  }

  function init() {
    loadSupabase(function (client) {
      client.auth.getUser().then(function (res) {
        if (res.data && res.data.user) renderAuthed(res.data.user);
        else renderForm();
      });
    });
  }

  function openOverlay() {
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    init();
  }
  function closeOverlay() {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  closeBtn.addEventListener('click', closeOverlay);
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeOverlay(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeOverlay();
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[aria-label="Moje konto"]');
    if (btn) { e.preventDefault(); openOverlay(); }
  });

  // Subscribe to auth changes (in case the user finishes OAuth on return)
  loadSupabase(function (client) {
    client.auth.onAuthStateChange(function (_evt, session) {
      if (overlay.classList.contains('open')) {
        if (session && session.user) renderAuthed(session.user);
        else renderForm();
      }
    });
  });
})();