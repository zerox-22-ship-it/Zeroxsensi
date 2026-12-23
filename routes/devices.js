
const express = require('express');
const router = express.Router();
const devices = require('../public/data/devices.js');

// Search devices - /api/devices/search?q=redmi
router.get('/search', (req, res) => {
  const q = (req.query.q || '').toLowerCase();
  const brand = (req.query.brand || '').toLowerCase();
  let results = devices;
  if (brand) results = results.filter(d => d.brand.toLowerCase() === brand);
  if (q) results = results.filter(d => d.search.includes(q)).slice(0, 50);
  else results = results.slice(0, 100);
  res.json({ total: devices.length, count: results.length, devices: results });
});

// All brands
router.get('/brands', (req, res) => {
  const brands = [...new Set(devices.map(d => d.brand))].sort();
  const counts = {};
  devices.forEach(d => counts[d.brand] = (counts[d.brand]||0)+1);
  res.json({ brands, counts, totalDevices: devices.length });
});

// All devices paginated
router.get('/all', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 100;
  const start = (page-1)*limit;
  res.json({ total: devices.length, page, totalPages: Math.ceil(devices.length/limit), devices: devices.slice(start, start+limit) });
});

router.get('/count', (req,res)=> res.json({ totalDevices: devices.length, message: `Zerox4Sensi supports ${devices.length} devices from all over the world` }));

module.exports = router;
