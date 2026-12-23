# Zerox4Sensi - 1,000,000,000B Features (1 Quintillion) - Clean Final

# Zerox4Sensi - Node.js + PayPal - Host Ready 🚀
Clean version - No crazy animations, no 10 quintillion stuff. Just real working system.

## What is inside
- Frontend: Clean Zerox4Sensi website (public/index.html) - EX JANIYA style
- Backend: Node.js + Express + MongoDB + Passport (Google/Discord)
- Payments: PayPal (USD) + PayHere (LKR) - both connected
- Auto Delivery: After payment, Sensi Notepad .txt auto downloads from Dashboard

## Run on Your Host

### Option 1: cPanel / Shared Hosting with Node.js
1. Upload this zip to your host, extract
2. In cPanel -> Setup Node.js App -> Create App, Node 18+, App Root = folder, Startup File = server.js
3. Run `npm install` in terminal
4. Create .env from .env.example and fill it
5. Restart App

### Option 2: VPS / Railway / Render / Vercel
```bash
npm install
cp .env.example .env
# Edit .env with your keys
npm start
# Open http://your-domain.com
```

### Option 3: Local Test
```bash
npm install
npm start
# http://localhost:3000
```

## .env Setup - MUST DO

1. PayPal (Required for PayPal payments):
   - Go to https://developer.paypal.com/dashboard/applications
   - Create App (Sandbox for test, Live for real)
   - Copy Client ID + Secret to .env
   - PAYPAL_MODE=sandbox (test) or live (real)
   - For Sandbox, use PayPal Sandbox buyer account to test

2. Google Login:
   - https://console.cloud.google.com/apis/credentials
   - Create OAuth Client -> Web
   - Authorized redirect: https://your-domain.com/auth/google/callback

3. Discord Login:
   - https://discord.com/developers/applications
   - OAuth2 -> Add redirect: https://your-domain.com/auth/discord/callback

4. MongoDB:
   - Free: https://www.mongodb.com/atlas
   - Create cluster, get MONGO_URI, paste in .env
   - If no MongoDB, app still runs but orders won't persist (demo mode)

5. SITE_URL:
   - Change to your real domain: https://zerox4sensi.com
   - For localhost: http://localhost:3000

## Payment Flow
User -> Login (Google/Discord) -> Dashboard -> Select Package -> Pay with PayPal (USD) or PayHere (LKR)
-> PayPal Approve -> Capture -> Status = paid -> Dashboard shows Download button
-> Click -> Downloads personalized Zerox4Sensi-Device.txt

## Pricing
- Android: LKR 3400 / $11
- iOS: LKR 5100 / $17
- PC All-in-One: LKR 6800 / $23

## Support
WhatsApp: 0767288441
TikTok: @zerox4sensi

## Files
- server.js - Main server
- routes/payment.js - PayPal + PayHere logic
- routes/download.js - Sensi .txt generator
- routes/auth.js - Google/Discord
- public/index.html - Website
- public/dashboard.html - User dashboard with PayPal buttons
