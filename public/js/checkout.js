/* Zerox4Sensi checkout: BUY NOW -> modal -> /api/payment/create -> PayPal / PayHere */
(function () {
  var PRICES = { ANDROID: ['Android Sensi', 'LKR 3,400', '$11'], IOS: ['iOS Sensi', 'LKR 5,100', '$17'], PC_ALL_IN_ONE: ['PC All-in-One Pack', 'LKR 6,800', '$23'] };
  var WA = 'https://wa.me/94767288441';

  // Shared: start a payment. Resolves only by redirecting; throws Error(message) on failure.
  async function startPayment(o) {
    var res = await fetch('/api/payment/create', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
      body: JSON.stringify({ packageType: o.pkg, deviceModel: o.device, playstyle: o.play, paymentMethod: o.method, email: o.email, phone: o.phone, name: o.name })
    });
    var data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error(data.error || 'Payment could not be started (' + res.status + ')');
    if (data.approveUrl) { location.href = data.approveUrl; return; }
    if (data.payhere) {
      var f = document.createElement('form'); f.method = 'POST'; f.action = data.payhere.action;
      Object.keys(data.payhere.fields).forEach(function (k) {
        var i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = data.payhere.fields[k]; f.appendChild(i);
      });
      document.body.appendChild(f); f.submit(); return;
    }
    if (data.demo && data.mockUrl) { location.href = data.mockUrl; return; }
    throw new Error('Unexpected response from server.');
  }
  window.ZX = { startPayment: startPayment };

  var modal, state = { pkg: 'ANDROID', method: 'paypal' };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

  function build() {
    modal = el('div', 'zx-modal'); modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
    modal.innerHTML =
      '<div class="zx-box">' +
      '<h3 id="zx-title"></h3><p class="zx-sub" id="zx-price"></p>' +
      '<label for="zx-device">YOUR PHONE / PC MODEL</label><input id="zx-device" list="zx-devs" placeholder="e.g. Redmi Note 12" maxlength="80" autocomplete="off"><datalist id="zx-devs"></datalist>' +
      '<label for="zx-play">PLAYSTYLE</label><select id="zx-play"><option value="balanced">Balanced</option><option value="aggressive">Aggressive</option><option value="defensive">Defensive</option><option value="rusher">Rusher</option><option value="sniper">Sniper</option><option value="support">Support</option></select>' +
      '<label>PAY WITH</label><div class="zx-pay"><button type="button" data-m="paypal" class="on">PayPal (USD)</button><button type="button" data-m="payhere">PayHere (LKR)</button></div>' +
      '<div id="zx-ph" style="display:none"><label for="zx-email">EMAIL (needed for PayHere)</label><input id="zx-email" type="email" maxlength="120" placeholder="you@email.com"><label for="zx-phone">PHONE (needed for PayHere)</label><input id="zx-phone" type="tel" maxlength="20" placeholder="07XXXXXXXX"></div>' +
      '<div class="zx-err" id="zx-err"></div>' +
      '<button class="zx-go" id="zx-go" type="button">CONTINUE TO PAYMENT</button>' +
      '<div class="zx-row"><a id="zx-wa" target="_blank" rel="noopener">Order via WhatsApp</a><button type="button" id="zx-x">Cancel</button></div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    modal.querySelector('#zx-x').onclick = close;
    modal.querySelectorAll('.zx-pay button').forEach(function (b) {
      b.onclick = function () {
        state.method = b.getAttribute('data-m');
        modal.querySelectorAll('.zx-pay button').forEach(function (x) { x.classList.toggle('on', x === b); });
        modal.querySelector('#zx-ph').style.display = state.method === 'payhere' ? 'block' : 'none';
      };
    });
    modal.querySelector('#zx-go').onclick = submit;
    var t; modal.querySelector('#zx-device').addEventListener('input', function (e) {
      clearTimeout(t); var q = e.target.value.trim(); if (q.length < 2) return;
      t = setTimeout(function () {
        fetch('/api/devices/search?q=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (d) {
          var dl = modal.querySelector('#zx-devs'); dl.innerHTML = '';
          (d.devices || []).slice(0, 15).forEach(function (x) { var o = document.createElement('option'); o.value = x.brand + ' ' + x.model; dl.appendChild(o); });
        }).catch(function () {});
      }, 250);
    });
  }
  function showErr(m) { var e = modal.querySelector('#zx-err'); e.textContent = m; e.style.display = m ? 'block' : 'none'; }
  function close() { if (modal) modal.classList.remove('open'); }
  function open(pkg) {
    if (!modal) build();
    state.pkg = pkg; var p = PRICES[pkg];
    modal.querySelector('#zx-title').textContent = p[0];
    modal.querySelector('#zx-price').textContent = p[1] + ' / ' + p[2] + ' - custom setup for your device';
    modal.querySelector('#zx-wa').href = WA + '?text=' + encodeURIComponent('Hi ZEROX4SENSI! I want to order the ' + p[0] + '.');
    showErr(''); modal.classList.add('open'); modal.querySelector('#zx-device').focus();
  }
  async function submit() {
    var btn = modal.querySelector('#zx-go'), device = modal.querySelector('#zx-device').value.trim();
    if (!device) { showErr('Please enter your phone / PC model.'); return; }
    var email = modal.querySelector('#zx-email').value.trim(), phone = modal.querySelector('#zx-phone').value.trim();
    if (state.method === 'payhere' && (!email || !phone)) { showErr('PayHere needs your email and phone number.'); return; }
    showErr(''); btn.disabled = true; btn.textContent = 'PLEASE WAIT...';
    try {
      await startPayment({ pkg: state.pkg, device: device, play: modal.querySelector('#zx-play').value, method: state.method, email: email, phone: phone });
    } catch (e) { showErr(e.message); btn.disabled = false; btn.textContent = 'CONTINUE TO PAYMENT'; }
  }

  // Event delegation (capture phase): works no matter WHEN React renders the buttons.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a || !/^\s*buy now\s*$/i.test(a.textContent)) return;
    var card = a.closest('article'), title = card && card.querySelector('h3') ? card.querySelector('h3').textContent.toUpperCase() : '';
    var pkg = title.indexOf('IOS') > -1 ? 'IOS' : (title.indexOf('PC') > -1 ? 'PC_ALL_IN_ONE' : 'ANDROID');
    e.preventDefault(); e.stopPropagation(); open(pkg);
  }, true);

  // loading screen
  function hideLoader() { var l = document.getElementById('zx-loader'); if (l) { l.classList.add('zx-done'); setTimeout(function () { l.remove(); }, 700); } }
  window.addEventListener('load', function () { setTimeout(hideLoader, 900); });
  setTimeout(hideLoader, 4000);
})();
