# Zerox4Sensi - what was fixed

## Bugs fixed
1. BUY NOW always chose the iOS package (it read the text of the whole pricing grid). Now it reads its own card.
2. BUY NOW listener was attached before React drew the buttons, so it often did nothing. Now uses click delegation.
3. Guest checkout: after paying, /dashboard sent guests back to home. Now a public /success.html page shows the download (secret token link).
4. Downloads failed in memory mode (download.js only looked in MongoDB). One shared lib/orderStore.js is now used everywhere.
5. express.static('public') used a relative path -> broke on cPanel. Now uses __dirname.
6. PayHere had no real checkout: it now posts the proper form to PayHere (sandbox/live via PAYHERE_MODE).
7. Dashboard: "No orders yet" message was wiped right after being shown.
8. /auth/google or /auth/discord crashed when keys were missing. Now redirects with ?login=unavailable.
9. Page title was "React Artifact".

## Security holes closed (important)
- /api/payment/mock-success marked ANY order paid for free. Now disabled unless ALLOW_MOCK_PAYMENTS=true AND NODE_ENV is not production, and needs the order token.
- /api/payment/notify trusted anyone. Now verifies PayHere md5sig, merchant id, currency and amount.
- PayPal return now checks the PayPal order id belongs to that order and the captured amount matches.
- Downloads and order status need the secret order token (or the logged-in owner).
- server no longer loads .env.example / file.env, and /api/health no longer returns the user object.

## Design (to match the reference screenshot)
- "INITIALIZING SYSTEM..." loading screen
- Red "24/7 SERVICE" pill next to the logo
- "SENSI & OPTIMIZATION" on one line with underline
- Stat cards: 98% Accuracy / Headshot Rate, 8,000+ Gamers / Happy Customers, 0ms Delay / Input Response
Brand stays ZEROX4SENSI. The character artwork in the reference is not included - put your own image in the hero circle if you have one.

## Setup
1. Copy .env.example to .env (exact name) and fill it in. Set NODE_ENV=production on the live host.
2. npm install && npm start
3. Open /api/health  ->  paypalConfigured should be true.
