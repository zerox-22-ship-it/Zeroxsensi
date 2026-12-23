const express = require('express');
const crypto = require('crypto');
const md5 = require('md5');
const store = require('../lib/orderStore');
const router = express.Router();

let paypal = null;
try { paypal = require('@paypal/checkout-server-sdk'); } catch (e) { console.log('PayPal SDK missing - run npm install'); }

const PRICES_LKR = { ANDROID: 3400, IOS: 5100, PC_ALL_IN_ONE: 6800 };
const PRICES_USD = { ANDROID: 11, IOS: 17, PC_ALL_IN_ONE: 23 };
const PLAYSTYLES = ['balanced', 'aggressive', 'defensive', 'rusher', 'sniper', 'support'];

const siteUrl = () => (process.env.SITE_URL || 'http://localhost:' + (process.env.PORT || 3000)).replace(/\/+$/, '');
// Mock payments are for local testing ONLY. Never active in production.
const mockAllowed = () => process.env.ALLOW_MOCK_PAYMENTS === 'true' && process.env.NODE_ENV !== 'production';
const paypalReady = () => !!paypal && !!process.env.PAYPAL_CLIENT_ID && !!process.env.PAYPAL_CLIENT_SECRET && !/your_/i.test(process.env.PAYPAL_CLIENT_ID);
const payhereReady = () => !!process.env.PAYHERE_MERCHANT_ID && !!process.env.PAYHERE_MERCHANT_SECRET;
const clean = (v, max) => String(v == null ? '' : v).replace(/[\r\n\t<>]/g, ' ').trim().slice(0, max);

function paypalClient() {
  const Env = process.env.PAYPAL_MODE === 'live' ? paypal.core.LiveEnvironment : paypal.core.SandboxEnvironment;
  return new paypal.core.PayPalHttpClient(new Env(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET));
}

function genSensi(device, playstyle) {
  const d = (device || '').toLowerCase();
  const low = d.includes('hot') || d.includes('infinix');
  const agg = playstyle === 'aggressive';
  return {
    general: low ? (agg ? 198 : 195) : (agg ? 190 : 185), redDot: low ? (agg ? 195 : 192) : (agg ? 186 : 180),
    scope2x: low ? 188 : 175, scope4x: low ? 185 : 170, sniper: low ? 92 : 85, freeLook: low ? 98 : 90,
    dpi: low ? 520 : 420, fireButton: agg ? 42 : 48, customHUD: '3322-XXXX-YYYY', device, playstyle
  };
}

const successPage = (o) => `/success.html?order=${encodeURIComponent(o._id)}&t=${encodeURIComponent(o.downloadToken)}`;

router.post('/create', async (req, res) => {
  try {
    const b = req.body || {};
    const packageType = String(b.packageType || '');
    if (!PRICES_USD[packageType]) {
      return res.status(400).json({ error: 'Invalid package. Use ANDROID, IOS or PC_ALL_IN_ONE.' });
    }
    const method = b.paymentMethod === 'payhere' ? 'payhere' : 'paypal';
    const deviceModel = clean(b.deviceModel, 80) || 'Unknown';
    const playstyle = PLAYSTYLES.includes(b.playstyle) ? b.playstyle : 'balanced';
    const email = clean(b.email || (req.user && req.user.email), 120);
    const phone = clean(b.phone, 20);
    const name = clean(b.name || (req.user && req.user.username), 60) || 'Guest';

    if (method === 'payhere') {
      if (!payhereReady() && !mockAllowed()) {
        return res.status(503).json({ error: 'PayHere is not available right now. Please use PayPal or order via WhatsApp.', code: 'NOT_CONFIGURED' });
      }
      if (payhereReady() && (!email || !phone)) {
        return res.status(400).json({ error: 'PayHere needs your email and phone number.' });
      }
    }
    if (method === 'paypal' && !paypalReady() && !mockAllowed()) {
      return res.status(503).json({ error: 'PayPal is not available right now. Please try PayHere or order via WhatsApp.', code: 'NOT_CONFIGURED' });
    }

    const order = await store.create({
      userId: req.user ? req.user._id : null, userEmail: email, username: name, package: packageType,
      amount: PRICES_LKR[packageType], amountUSD: PRICES_USD[packageType], deviceModel, playstyle,
      paymentMethod: method, status: 'pending', sensiConfig: genSensi(deviceModel, playstyle),
      downloadToken: crypto.randomBytes(24).toString('hex')
    });

    // ---- local test mode (explicitly enabled only) ----
    const wantMock = (method === 'paypal' && !paypalReady()) || (method === 'payhere' && !payhereReady());
    if (wantMock) {
      return res.json({ orderId: order._id, demo: true, mockUrl: `/api/payment/mock-success/${order._id}?t=${order.downloadToken}` });
    }

    if (method === 'paypal') {
      const request = new paypal.orders.OrdersCreateRequest();
      request.prefer('return=representation');
      request.requestBody({
        intent: 'CAPTURE',
        purchase_units: [{
          amount: { currency_code: 'USD', value: PRICES_USD[packageType].toFixed(2) },
          description: `Zerox4Sensi ${packageType} - ${deviceModel}`.slice(0, 120), custom_id: String(order._id)
        }],
        application_context: {
          return_url: `${siteUrl()}/api/payment/paypal/success?orderId=${order._id}`,
          cancel_url: `${siteUrl()}/#pricing`, brand_name: 'Zerox4Sensi', user_action: 'PAY_NOW'
        }
      });
      const pp = await paypalClient().execute(request);
      const approve = pp.result.links.find(l => l.rel === 'approve');
      await store.update(order._id, { paypalOrderId: pp.result.id });
      return res.json({ orderId: order._id, approveUrl: approve.href });
    }

    // PayHere (LKR) - browser posts this as a form to PayHere
    const merchant_id = process.env.PAYHERE_MERCHANT_ID;
    const amount = PRICES_LKR[packageType].toFixed(2);
    const hash = md5(merchant_id + order._id + amount + 'LKR' + md5(process.env.PAYHERE_MERCHANT_SECRET).toUpperCase()).toUpperCase();
    const [first, ...rest] = name.split(' ');
    return res.json({
      orderId: order._id,
      payhere: {
        action: process.env.PAYHERE_MODE === 'live' ? 'https://www.payhere.lk/pay/checkout' : 'https://sandbox.payhere.lk/pay/checkout',
        fields: {
          merchant_id, return_url: siteUrl() + successPage(order), cancel_url: siteUrl() + '/#pricing',
          notify_url: siteUrl() + '/api/payment/notify', order_id: String(order._id),
          items: `Zerox4Sensi ${packageType}`, currency: 'LKR', amount, first_name: first || 'Customer',
          last_name: rest.join(' ') || 'Sensi', email, phone, address: 'Sri Lanka', city: 'Colombo', country: 'Sri Lanka', hash
        }
      }
    });
  } catch (e) {
    console.error('PAYMENT CREATE ERROR:', e);
    return res.status(500).json({ error: 'Could not start the payment. Please try again or contact us on WhatsApp.' });
  }
});

// PayPal returns here after the buyer approves. We verify, then capture.
router.get('/paypal/success', async (req, res) => {
  const { token, orderId } = req.query;
  const order = await store.find(orderId);
  if (!order) return res.redirect('/?payment=notfound');
  try {
    if (order.status !== 'paid') {
      // the PayPal token must be the PayPal order we created for THIS order
      if (!order.paypalOrderId || order.paypalOrderId !== token || !paypalReady()) throw new Error('PayPal token mismatch');
      const cr = new paypal.orders.OrdersCaptureRequest(token);
      cr.requestBody({});
      const cap = await paypalClient().execute(cr);
      const capture = cap.result.purchase_units?.[0]?.payments?.captures?.[0];
      const okAmount = capture && Number(capture.amount.value) === PRICES_USD[order.package] && capture.amount.currency_code === 'USD';
      if (cap.result.status === 'COMPLETED' && okAmount) {
        await store.update(order._id, { status: 'paid', paypalCaptureId: capture.id });
      } else {
        console.log('PayPal capture not valid:', cap.result.status);
      }
    }
  } catch (e) { console.error('PayPal capture error:', e.message); }
  res.redirect(successPage(order));
});

// PayHere server-to-server notification (signature verified)
router.post('/notify', async (req, res) => {
  try {
    if (!payhereReady()) return res.sendStatus(503);
    const { merchant_id, order_id, payhere_amount, payhere_currency, status_code, md5sig } = req.body || {};
    const local = md5(String(merchant_id) + order_id + payhere_amount + payhere_currency + status_code +
      md5(process.env.PAYHERE_MERCHANT_SECRET).toUpperCase()).toUpperCase();
    if (merchant_id !== process.env.PAYHERE_MERCHANT_ID || !store.safeEqual(local, String(md5sig || '').toUpperCase())) return res.sendStatus(400);
    const order = await store.find(order_id);
    if (!order) return res.sendStatus(404);
    if (String(status_code) === '2' && payhere_currency === 'LKR' && Number(payhere_amount) === order.amount) {
      await store.update(order._id, { status: 'paid' });
    }
    res.sendStatus(200);
  } catch (e) { console.error('notify error', e.message); res.sendStatus(500); }
});

// Local testing only (ALLOW_MOCK_PAYMENTS=true and NODE_ENV!=production)
router.get('/mock-success/:orderId', async (req, res) => {
  if (!mockAllowed()) return res.status(404).send('Not found');
  const order = await store.find(req.params.orderId);
  if (!order || !store.safeEqual(order.downloadToken, req.query.t)) return res.status(404).send('Not found');
  await store.update(order._id, { status: 'paid' });
  res.redirect(successPage(order));
});

// Order status - needs the order's secret token
router.get('/status/:orderId', async (req, res) => {
  const order = await store.find(req.params.orderId);
  const owner = order && req.user && order.userId && String(order.userId) === String(req.user._id);
  if (!order || !(owner || store.safeEqual(order.downloadToken, req.query.t))) return res.status(404).json({ error: 'Order not found' });
  res.json({
    status: order.status, package: order.package, deviceModel: order.deviceModel, playstyle: order.playstyle,
    downloadUrl: order.status === 'paid' ? `/api/download/${order._id}/sensi.txt?t=${order.downloadToken}` : null
  });
});

module.exports = router;
