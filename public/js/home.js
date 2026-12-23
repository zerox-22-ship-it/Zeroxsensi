(function () {
  var nav = document.querySelector('nav'), menu = document.getElementById('menu');
  menu.onclick = function () { menu.setAttribute('aria-expanded', nav.classList.toggle('open')); };
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) nav.classList.remove('open'); });

  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('js');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });

  document.querySelectorAll('[data-count]').forEach(function (el) {
    var end = +el.dataset.count, start = null;
    requestAnimationFrame(function tick(t) {
      start = start || t + 900;
      var p = Math.min(1, Math.max(0, (t - start) / 1400));
      el.textContent = Math.round(end * p).toLocaleString('en-US') + el.dataset.suffix;
      if (p < 1) requestAnimationFrame(tick);
    });
  });

  var lines = ['Customized sensitivity tuned to your device.', 'Better headshots.', 'Smooth aim. Zero lag.'];
  var out = document.getElementById('type'), l = 0, n = 0, dir = 1;
  (function type() {
    n += dir; out.textContent = lines[l].slice(0, n) + '|';
    var wait = dir > 0 ? 55 : 25;
    if (n === lines[l].length) { dir = -1; wait = 1600; }
    else if (n === 0) { dir = 1; l = (l + 1) % lines.length; }
    setTimeout(type, wait);
  })();
})();
