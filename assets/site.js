(function () {
  var root = document.documentElement;
  var isRtl = root.getAttribute('dir') === 'rtl';

  // 1. Day / Night appearance: follows system by default, persists manual override,
  //    and always syncs button icon, aria-label, and browser theme-color.
  var themeBtn = document.getElementById('themeBtn');
  var sunIcon = document.getElementById('themeIconSun');
  var moonIcon = document.getElementById('themeIconMoon');
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function getSavedTheme() {
    try {
      var v = localStorage.getItem('folith-site-theme');
      return (v === 'dark' || v === 'light') ? v : null;
    } catch (_) {
      return null;
    }
  }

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

  var initialMode = getSavedTheme() || ((mqDark && mqDark.matches) ? 'dark' : 'light');
  applyTheme(initialMode);

  if (mqDark && mqDark.addEventListener) {
    mqDark.addEventListener('change', function (e) {
      if (!getSavedTheme()) applyTheme(e.matches ? 'dark' : 'light');
    });
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('folith-site-theme', next); } catch (_) {}
    });
  }

  // 2. Site language dropdown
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

  // 3. Mobile navigation drawer
  var menuBtn = document.getElementById('menuBtn');
  var primaryNav = document.getElementById('primaryNav');
  function setMenu(open) {
    if (!menuBtn || !primaryNav) return;
    primaryNav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  if (menuBtn && primaryNav) {
    menuBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setMenu(!primaryNav.classList.contains('open'));
    });
    primaryNav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') setMenu(false);
    });
    document.addEventListener('click', function (e) {
      if (!primaryNav.contains(e.target)) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
  }

  // 4. Hero product gallery tabs with complete ARIA panel sync
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.stage-tab'));
  var shots = Array.prototype.slice.call(document.querySelectorAll('.app-shot'));
  var stagePanel = document.getElementById('stagePanel');
  var caption = document.getElementById('stageCaption');

  function activateShot(tab) {
    var target = tab.dataset.shot;
    tabs.forEach(function (t) {
      var active = t === tab;
      t.setAttribute('aria-selected', String(active));
      t.setAttribute('tabindex', active ? '0' : '-1');
    });
    shots.forEach(function (img) {
      var active = img.dataset.shot === target;
      img.classList.toggle('active', active);
      img.setAttribute('aria-hidden', String(!active));
    });
    if (stagePanel && tab.id) stagePanel.setAttribute('aria-labelledby', tab.id);
    if (caption && tab.dataset.caption) caption.textContent = tab.dataset.caption;
  }

  tabs.forEach(function (tab, idx) {
    tab.addEventListener('click', function () {
      activateShot(tab);
      if (tab.scrollIntoView) tab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    });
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

  // 5. Interactive source-highlighting Bento demo
  var segRows = Array.prototype.slice.call(document.querySelectorAll('.seg-row'));
  var srcSpans = Array.prototype.slice.call(document.querySelectorAll('.src-span'));
  var demoNote = document.getElementById('demoNote');
  var demoBadge = document.getElementById('demoBadge');

  function selectSeg(id) {
    var activeRow = null;
    segRows.forEach(function (r) {
      var match = r.dataset.seg === id;
      r.classList.toggle('active', match);
      r.setAttribute('aria-pressed', String(match));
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

  // 6. Highlight matching OS download card (never hijacks buttons or guesses Intel vs Apple Silicon)
  var ua = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  var isTouchMac = /mac/i.test(ua) && navigator.maxTouchPoints > 1; // iPadOS desktop UA
  var os = (!isTouchMac && /mac/i.test(ua)) ? 0 : /win/i.test(ua) ? 1 : -1;
  var cards = document.querySelectorAll('.dl-card');
  if (os >= 0 && cards[os]) cards[os].classList.add('recommended');

  // 7. On-site 1-minute demo video theater modal
  var videoModal = document.getElementById('videoModal');
  var demoVideo = document.getElementById('demoVideo');
  var videoClose = document.getElementById('videoClose');
  var lastModalTrigger = null;

  function openVideoModal(trigger) {
    if (!videoModal || !demoVideo) return;
    lastModalTrigger = trigger || null;
    videoModal.classList.add('open');
    videoModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (videoClose) videoClose.focus();
    var p = demoVideo.play && demoVideo.play();
    if (p && p.catch) p.catch(function () {});
  }

  function closeVideoModal() {
    if (!videoModal || !videoModal.classList.contains('open')) return;
    videoModal.classList.remove('open');
    videoModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (demoVideo && demoVideo.pause) demoVideo.pause();
    if (lastModalTrigger && lastModalTrigger.focus) lastModalTrigger.focus();
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-open-demo]')).forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      openVideoModal(btn);
    });
  });

  if (videoClose) videoClose.addEventListener('click', closeVideoModal);
  if (videoModal) {
    videoModal.addEventListener('click', function (e) {
      if (e.target === videoModal) closeVideoModal();
    });
  }

  // 8. Screenshot click-to-zoom lightbox (keeps mobile full-frame readable without cropping)
  var imgModal = document.getElementById('imgModal');
  var imgModalEl = document.getElementById('imgModalEl');
  var imgModalTitle = document.getElementById('imgModalTitle');
  var imgClose = document.getElementById('imgClose');

  function openImgModal(imgEl, trigger) {
    if (!imgModal || !imgModalEl || !imgEl) return;
    lastModalTrigger = trigger || imgEl;
    imgModalEl.src = imgEl.currentSrc || imgEl.src;
    imgModalEl.alt = imgEl.alt || '';
    if (imgModalTitle) imgModalTitle.textContent = imgEl.alt || '';
    imgModal.classList.add('open');
    imgModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (imgClose) imgClose.focus();
  }

  function closeImgModal() {
    if (!imgModal || !imgModal.classList.contains('open')) return;
    imgModal.classList.remove('open');
    imgModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastModalTrigger && lastModalTrigger.focus) lastModalTrigger.focus();
  }

  if (stagePanel) {
    stagePanel.addEventListener('click', function () {
      var activeImg = stagePanel.querySelector('.app-shot.active');
      openImgModal(activeImg, stagePanel);
    });
  }
  var zoomBtn = document.getElementById('stageZoomBtn');
  if (zoomBtn && stagePanel) {
    zoomBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openImgModal(stagePanel.querySelector('.app-shot.active'), zoomBtn);
    });
  }
  Array.prototype.slice.call(document.querySelectorAll('.tile-shot img')).forEach(function (img) {
    img.addEventListener('click', function () { openImgModal(img, img); });
  });
  if (imgClose) imgClose.addEventListener('click', closeImgModal);
  if (imgModal) {
    imgModal.addEventListener('click', function (e) {
      if (e.target === imgModal) closeImgModal();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeVideoModal();
      closeImgModal();
    }
  });
})();
