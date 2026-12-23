const express = require('express');
const store = require('../lib/orderStore');
const router = express.Router();

router.get('/my-orders', async (req, res) => {
  if (!req.isAuthenticated || !req.isAuthenticated()) return res.status(401).json([]);
  const orders = await store.listByUser(req.user._id);
  res.json(orders.map(({ downloadToken, sensiConfig, ...o }) => o));
});

router.get('/:orderId/sensi.txt', async (req, res) => {
  const order = await store.find(req.params.orderId);
  const owner = order && req.user && order.userId && String(order.userId) === String(req.user._id);
  if (!order || !(owner || store.safeEqual(order.downloadToken, req.query.t))) {
    return res.status(404).send('Order not found. Open the download link from your payment success page or dashboard.');
  }
  if (order.status !== 'paid') return res.status(403).send('Payment not completed yet. Please pay first.');
  const s = order.sensiConfig || {};
  const txt = `ZEROX4SENSI - PAID SENSI
WhatsApp: 0767288441
TikTok: @zerox4sensi

User: ${order.username || 'Player'}
Device: ${s.device || order.deviceModel}
Playstyle: ${s.playstyle || order.playstyle}
Package: ${order.package}
Paid: LKR ${order.amount} / USD ${order.amountUSD}

SENSITIVITY SETTINGS
General: ${s.general}
Red Dot: ${s.redDot}
2x Scope: ${s.scope2x}
4x Scope: ${s.scope4x}
Sniper Scope: ${s.sniper}
Free Look: ${s.freeLook}
DPI: ${s.dpi}
Fire Button Size: ${s.fireButton}%

CUSTOM HUD
Code: ${s.customHUD}

OPTIMIZATION STEPS
1. Game Settings > Sensitivity > Custom > Enter above values
2. Set DPI to ${s.dpi} in Developer Options
3. Fire button size ${s.fireButton}%
4. Clear cache, restart phone

SUPPORT
WhatsApp: 0767288441
Discord: Zerox4Sensi Official

Thank you for buying from Zerox4Sensi!
100% Safe - No Ban Risk
`;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename=Zerox4Sensi-${String(s.device || 'device').replace(/[^a-zA-Z0-9]/g, '_')}.txt`);
  res.send(txt);
});

module.exports = router;
