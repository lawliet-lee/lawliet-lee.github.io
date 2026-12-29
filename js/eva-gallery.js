(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  ready(function () {
    var wall = document.getElementById('photo-wall');
    var lightbox = document.getElementById('gallery-lightbox');
    if (!wall || !lightbox) return;

    var cards = Array.prototype.slice.call(wall.querySelectorAll('.photo-card'));
    var triggers = cards.map(function (card) { return card.querySelector('.photo-trigger'); });
    var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.gallery-filter'));
    var countEl = document.getElementById('gallery-count');
    var emptyEl = document.getElementById('gallery-empty');
    var total = cards.length;

    var imgEl = document.getElementById('lightbox-img');
    var counterEl = document.getElementById('lightbox-counter');
    var badgeEl = document.getElementById('lightbox-badge');
    var titleEl = document.getElementById('lightbox-title');
    var descEl = document.getElementById('lightbox-desc');
    var creditEl = document.getElementById('lightbox-credit');
    var licenseEl = document.getElementById('lightbox-license');
    var sourceEl = document.getElementById('lightbox-source');
    var prevBtn = document.getElementById('lightbox-prev');
    var nextBtn = document.getElementById('lightbox-next');
    var siteShell = document.querySelector('.site-shell');
    var siteHeader = document.getElementById('site-header');

    var visibleCards = cards.slice();
    var currentIndex = 0;
    var lastFocused = null;
    var touchStartX = 0;
    var touchStartY = 0;

    // Move the overlay to <body> so its fixed z-index sits above the sticky header.
    if (lightbox.parentNode !== document.body) {
      document.body.appendChild(lightbox);
    }

    function pad(n) {
      return (n < 10 ? '0' : '') + n;
    }

    function cardData(card) {
      var t = card.querySelector('.photo-trigger');
      if (!t) return null;
      return {
        full: t.getAttribute('data-full') || '',
        title: t.getAttribute('data-title') || '',
        desc: t.getAttribute('data-desc') || '',
        badge: t.getAttribute('data-badge') || '',
        credit: t.getAttribute('data-credit') || '',
        license: t.getAttribute('data-license') || '',
        licenseUrl: t.getAttribute('data-license-url') || '',
        source: t.getAttribute('data-source') || ''
      };
    }

    function preload(card) {
      var d = cardData(card);
      if (!d || !d.full) return;
      var im = new Image();
      im.src = d.full;
    }

    function applyFilter(filter) {
      filterBtns.forEach(function (btn) {
        var active = btn.getAttribute('data-filter') === filter;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      visibleCards = [];
      cards.forEach(function (card) {
        var show = filter === 'all' || card.getAttribute('data-cat') === filter;
        if (show) {
          card.hidden = false;
          card.removeAttribute('hidden');
          visibleCards.push(card);
        } else {
          card.hidden = true;
          card.setAttribute('hidden', '');
        }
      });

      if (countEl) {
        countEl.textContent = 'SHOWING ' + pad(visibleCards.length) + ' / ' + pad(total);
      }
      if (emptyEl) {
        if (visibleCards.length === 0) {
          emptyEl.hidden = false;
          emptyEl.removeAttribute('hidden');
        } else {
          emptyEl.hidden = true;
          emptyEl.setAttribute('hidden', '');
        }
      }
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFilter(btn.getAttribute('data-filter') || 'all');
      });
    });

    function render(index) {
      if (!visibleCards.length) return;
      var len = visibleCards.length;
      currentIndex = ((index % len) + len) % len;
      var d = cardData(visibleCards[currentIndex]);
      if (!d) return;

      lightbox.classList.add('is-loading');
      imgEl.alt = d.title;
      imgEl.src = d.full;
      if (counterEl) counterEl.textContent = pad(currentIndex + 1) + ' / ' + pad(len);
      if (badgeEl) badgeEl.textContent = d.badge;
      if (titleEl) titleEl.textContent = d.title;
      if (descEl) descEl.textContent = d.desc;
      if (creditEl) creditEl.textContent = d.credit;
      if (licenseEl) {
        licenseEl.textContent = d.license || '';
        if (d.licenseUrl) {
          licenseEl.href = d.licenseUrl;
        } else {
          licenseEl.removeAttribute('href');
        }
      }
      if (sourceEl) {
        if (d.source) {
          sourceEl.href = d.source;
          sourceEl.style.display = '';
        } else {
          sourceEl.style.display = 'none';
        }
      }

      preload(visibleCards[(currentIndex + 1) % len]);
      preload(visibleCards[(currentIndex - 1 + len) % len]);
    }

    function openLightbox(card, trigger) {
      var idx = visibleCards.indexOf(card);
      if (idx < 0) {
        visibleCards = cards.filter(function (c) { return !c.hidden; });
        idx = visibleCards.indexOf(card);
      }
      if (idx < 0) return;
      lastFocused = trigger || document.activeElement;
      lightbox.hidden = false;
      lightbox.removeAttribute('hidden');
      document.body.classList.add('lightbox-open');
      if (siteShell) siteShell.setAttribute('inert', '');
      if (siteHeader) siteHeader.setAttribute('inert', '');
      render(idx);
      var closeBtn = lightbox.querySelector('.lightbox-close');
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      lightbox.setAttribute('hidden', '');
      document.body.classList.remove('lightbox-open');
      if (siteShell) siteShell.removeAttribute('inert');
      if (siteHeader) siteHeader.removeAttribute('inert');
      lightbox.classList.remove('is-loading');
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    function step(delta) {
      if (lightbox.hidden) return;
      render(currentIndex + delta);
    }

    triggers.forEach(function (trigger, i) {
      if (!trigger) return;
      trigger.addEventListener('click', function () {
        openLightbox(cards[i], trigger);
      });
    });

    imgEl.addEventListener('load', function () {
      lightbox.classList.remove('is-loading');
    });
    imgEl.addEventListener('error', function () {
      lightbox.classList.remove('is-loading');
    });

    lightbox.querySelectorAll('[data-lightbox-close]').forEach(function (el) {
      el.addEventListener('click', closeLightbox);
    });
    if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });

    function trapFocus(e) {
      var nodes = Array.prototype.slice.call(
        lightbox.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
      ).filter(function (el) { return el.offsetParent !== null; });
      if (!nodes.length) return;
      var first = nodes[0];
      var last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', function (e) {
      if (lightbox.hidden) return;
      if (e.key === 'Tab') {
        trapFocus(e);
        return;
      }
      if (e.key === 'Escape' || e.key === 'Esc') {
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      }
    });

    lightbox.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    lightbox.addEventListener('touchend', function (e) {
      if (!e.changedTouches || e.changedTouches.length !== 1) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        step(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    applyFilter('all');
  });
})();
