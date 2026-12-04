// Currently reading: the orange book on the shelf, and the portrait phone "Reading" icon.
// Book details come from CURRENT_BOOK in config.js. The cover comes from Open Library by ISBN.
// Room: .reading moves the camera to the shelf, then .book-out pulls the book out and shows the card.
(function () {
  var R = window.Retro;
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var book = document.getElementById('book-hit');
  var back = document.getElementById('back-btn');
  var B = CURRENT_BOOK;
  // default=false makes Open Library answer 404 (not a blank image) when it has no cover, so the fallback shows.
  var COVER = 'https://covers.openlibrary.org/b/isbn/' + encodeURIComponent(B.isbn) + '-L.jpg?default=false';

  // Fill every cover and text slot: the room book and card, and the phone window template.
  function fill(scope) {
    Array.prototype.forEach.call(scope.querySelectorAll('[data-book-cover]'), function (img) {
      img.alt = 'Cover of ' + B.title;
      img.src = COVER;
    });
    Array.prototype.forEach.call(scope.querySelectorAll('.book-fallback, .bk-title'), function (el) { el.textContent = B.title; });
    Array.prototype.forEach.call(scope.querySelectorAll('.bk-authors'), function (el) { el.textContent = B.authors; });
  }
  fill(document);
  var tpl = document.querySelector('template[data-window="now-reading"]');
  fill(tpl.content);
  book.setAttribute('aria-label', 'Currently reading: ' + B.title);

  // A cover that fails to load leaves the plain orange book with the title on it.
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t.matches && t.matches('[data-book-cover]')) t.closest('.book-cover-wrap').classList.add('no-cover');
  }, true);

  // ---------- Room ----------
  var timer = null;
  function isOpen() { return root.classList.contains('reading'); }
  function later(fn, ms) { clearTimeout(timer); timer = setTimeout(fn, reduced.matches ? 0 : ms); }

  function open() {
    if (isOpen() || R.isZoomed()) return;
    root.classList.add('reading');
    later(function () { root.classList.add('book-out'); back.focus(); }, 1000); // after the 1 s camera move
  }
  function close() {
    if (!isOpen()) return;
    root.classList.remove('book-out');
    later(function () { root.classList.remove('reading'); book.focus({ preventScroll: true }); }, 600); // book goes back, then the camera
  }

  book.addEventListener('click', open);
  back.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) { e.preventDefault(); close(); }
  });
  // Portrait phones have no room: leave the book view at once.
  window.addEventListener('resize', function () {
    if (isOpen() && R.phoneMQ.matches && window.innerWidth <= window.innerHeight) {
      clearTimeout(timer);
      root.classList.remove('book-out', 'reading');
    }
  });

  // ---------- Portrait phone icon (CSS hides it in landscape) ----------
  var a = document.createElement('a');
  a.href = '#';
  a.dataset.open = 'now-reading';
  a.className = 'ph-ic port-only';
  a.innerHTML = '<svg aria-hidden="true" width="40" height="40" viewBox="0 0 16 16" shape-rendering="crispEdges">' +
    '<rect x="3" y="1" width="10" height="14" fill="#E06F2B"/><rect x="11" y="1" width="2" height="14" fill="#B8551E"/>' +
    '<rect x="5" y="4" width="5" height="1" fill="#FAF9F4"/><rect x="5" y="6" width="4" height="1" fill="#FAF9F4"/></svg><span>Reading</span>';
  document.getElementById('ph-icons').appendChild(a);
})();
