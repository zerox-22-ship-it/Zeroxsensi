const path = require('path');
// Only the real .env is loaded (never .env.example / file.env - those hold placeholders)
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const passport = require('passport');
const cors = require('cors');

const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// FIX: absolute path, so it works no matter which folder the host starts node from (cPanel!)
app.use(express.static(path.join(__dirname, 'public'), { index: false }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'zerox4sensi-secret-change-me',
  resave: false, saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000, sameSite: 'lax', secure: 'auto' }
}));
app.use(passport.initialize());
app.use(passport.session());

const mongoUri = process.env.MONGO_URI || '';
if (mongoUri && !mongoUri.includes('user:pass')) {
  mongoose.connect(mongoUri).then(() => console.log('MongoDB connected')).catch(e => console.log('MongoDB skip:', e.message));
} else {
  console.log('MongoDB not configured - MEMORY mode. Orders work but a restart clears them.');
}

require('./middleware/passport');
app.use('/auth', require('./routes/auth'));
app.use('/api/payment', require('./routes/payment'));
app.use('/api/download', require('./routes/download'));
app.use('/api/devices', require('./routes/devices'));

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard.html')));
app.get('/api/health', (req, res) => res.json({
  status: 'Zerox4Sensi Running',
  paypalConfigured: !!process.env.PAYPAL_CLIENT_ID && !/your_/i.test(process.env.PAYPAL_CLIENT_ID),
  paypalMode: process.env.PAYPAL_MODE || 'sandbox',
  payhereConfigured: !!process.env.PAYHERE_MERCHANT_ID,
  db: mongoose.connection.readyState === 1 ? 'mongo' : 'memory',
  mockPayments: process.env.ALLOW_MOCK_PAYMENTS === 'true' && process.env.NODE_ENV !== 'production'
}));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('Zerox4Sensi running on http://localhost:' + PORT);
  console.log('Health check: http://localhost:' + PORT + '/api/health');
});
