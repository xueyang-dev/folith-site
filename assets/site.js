(function () {
  // 1. Day / Night appearance toggle (shared across EN / ZH / AR via localStorage)
  var root = document.documentElement;
  var isRtl = root.getAttribute('dir') === 'rtl';
  var themeBtn = document.getElementById('themeBtn');
  var sunIcon = document.getElementById('themeIconSun');
  var moonIcon = document.getElementById('themeIconMoon');
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(mode) {
    root.setAttribute('data-theme', mode);
    var isDark = mode === 'dark';
    if (sunIcon) sunIcon.style.display = isDark ? 'block' : 'none';
    if (moonIcon) moonIcon.style.display = isDark ? 'none' : 'block';
    if (themeBtn) {
      var label = isDark ? themeBtn.dataset.labelDay : themeBtn.dataset.labelNight;
      if (label) themeBtn.setAttribute('aria-label', label);
    }
    if (themeMeta) themeMeta.setAttribute('content', isDark ? '#111113' : '#f5f5f7');
  }

  try {
    var saved = localStorage.getItem('folith-site-theme');
    if (saved === 'dark' || saved === 'light') applyTheme(saved);
  } catch (_) {}

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('folith-site-theme', next); } catch (_) {}
    });
  }

  // 2. Site language switcher
  var langBtn = document.getElementById('langBtn');
  var langMenu = document.getElementById('langMenu');
  if (langBtn && langMenu) {
    langBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = langMenu.classList.toggle('open');
      langBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function () {
      if (langMenu.classList.contains('open')) {
        langMenu.classList.remove('open');
        langBtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && langMenu.classList.contains('open')) {
        langMenu.classList.remove('open');
        langBtn.setAttribute('aria-expanded', 'false');
        langBtn.focus();
      }
    });
  }

  // 3. Hero product gallery tabs (Apple-style pill controls below the stage)
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.stage-tab'));
  var shots = Array.prototype.slice.call(document.querySelectorAll('.app-shot'));
  var caption = document.getElementById('stageCaption');

  function activateShot(tab) {
    var target = tab.dataset.shot;
    tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t === tab)); });
    shots.forEach(function (img) { img.classList.toggle('active', img.dataset.shot === target); });
    if (caption && tab.dataset.caption) caption.textContent = tab.dataset.caption;
  }

  tabs.forEach(function (tab, idx) {
    tab.addEventListener('click', function () { activateShot(tab); });
    tab.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        var delta = e.key === 'ArrowRight' ? 1 : -1;
        if (isRtl) delta = -delta;
        var nextIdx = (idx + delta + tabs.length) % tabs.length;
        tabs[nextIdx].focus();
        activateShot(tabs[nextIdx]);
      }
    });
  });

  // 4. Interactive source-highlighting Bento demo
  var segRows = Array.prototype.slice.call(document.querySelectorAll('.seg-row'));
  var srcSpans = Array.prototype.slice.call(document.querySelectorAll('.src-span'));
  var demoNote = document.getElementById('demoNote');
  var demoBadge = document.getElementById('demoBadge');

  function selectSeg(id) {
    var activeRow = null;
    segRows.forEach(function (r) {
      var match = r.dataset.seg === id;
      r.classList.toggle('active', match);
      if (match) activeRow = r;
    });
    srcSpans.forEach(function (s) { s.classList.toggle('active', s.dataset.seg === id); });
    if (activeRow) {
      if (demoNote && activeRow.dataset.note) demoNote.innerHTML = activeRow.dataset.note;
      if (demoBadge && activeRow.dataset.badge) demoBadge.textContent = activeRow.dataset.badge;
    }
  }

  segRows.forEach(function (r) { r.addEventListener('click', function () { selectSeg(r.dataset.seg); }); });
  srcSpans.forEach(function (s) { s.addEventListener('click', function () { selectSeg(s.dataset.seg); }); });

  // 5. Mobile navigation menu
  var menuBtn = document.getElementById('menuBtn');
  var primaryNav = document.getElementById('primaryNav');
  function setMenu(open) {
    if (!menuBtn || !primaryNav) return;
    primaryNav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  if (menuBtn && primaryNav) {
    menuBtn.addEventListener('click', function (e) { e.stopPropagation(); setMenu(!primaryNav.classList.contains('open')); });
    primaryNav.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
    document.addEventListener('click', function (e) { if (!primaryNav.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  // 6. Keep the selected gallery tab visible in the scrollable strip
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      if (tab.scrollIntoView) tab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    });
  });

  // 7. Highlight the download card that matches the visitor's system
  var ua = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  var os = /mac/i.test(ua) ? 0 : /win/i.test(ua) ? 1 : -1;
  var cards = document.querySelectorAll('.dl-card');
  if (os >= 0 && cards[os]) cards[os].classList.add('recommended');
})();
