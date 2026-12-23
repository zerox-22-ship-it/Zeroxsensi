// Order storage: MongoDB when connected, otherwise in-memory (demo mode).
const crypto = require('crypto');
const mongoose = require('mongoose');

let Order = null;
try { Order = require('../models/Order'); } catch (e) { console.log('Order model not loaded, memory mode'); }

const mem = new Map();
const dbReady = () => !!Order && mongoose.connection.readyState === 1;

function plain(doc) {
  if (!doc) return null;
  const o = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  o._id = String(o._id);
  return o;
}

async function create(data) {
  if (dbReady()) {
    try {
      const doc = await Order.create(data);
      return plain(doc);
    } catch (e) {
      console.log('DB save failed, using memory:', e.message);
    }
  }
  const id = 'ORD_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');
  const o = { ...data, _id: id, createdAt: new Date() };
  mem.set(id, o);
  return o;
}

async function find(id) {
  id = String(id || '');
  if (mem.has(id)) return mem.get(id);
  if (dbReady() && mongoose.isValidObjectId(id)) {
    try { return plain(await Order.findById(id).lean()); } catch (e) { return null; }
  }
  return null;
}

async function update(id, patch) {
  id = String(id || '');
  if (mem.has(id)) { const o = Object.assign(mem.get(id), patch); return o; }
  if (dbReady() && mongoose.isValidObjectId(id)) {
    try { return plain(await Order.findByIdAndUpdate(id, patch, { new: true }).lean()); } catch (e) { return null; }
  }
  return null;
}

async function listByUser(userId) {
  const uid = String(userId);
  let out = [];
  if (dbReady()) {
    try { out = (await Order.find({ userId }).sort({ createdAt: -1 }).lean()).map(plain); } catch (e) {}
  }
  for (const o of mem.values()) if (o.userId && String(o.userId) === uid) out.push(o);
  return out.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function safeEqual(a, b) {
  a = Buffer.from(String(a || '')); b = Buffer.from(String(b || ''));
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

module.exports = { create, find, update, listByUser, safeEqual };
