# Rewind Club

A clothing store with its own admin. The shop mixes Indian folk art with vintage retro shapes.

- **Shop:** plain HTML, CSS and JavaScript. `art.js` draws the prints and garments, `rack.js` runs the clothes rack, `app.js` the pages, bag and checkout.
- **Admin:** `/admin`, in `admin.html`, `admin.js` and `admin.css`. Orders, products, photos, stock, discounts, messages and settings.
- **Server:** `api/`, one Vercel function using a Neon Postgres database.
- **Android app:** `mobile/`, which has its own README.

## Running it

    npm install
    DATABASE_URL=postgres://... SITE=http://127.0.0.1:4181 node scripts/setup.mjs
    DATABASE_URL=postgres://... npm run dev

The tests wipe the database they use, so they refuse to run on anything but a local one:

    DATABASE_URL=postgres://127.0.0.1:55432/postgres npm test

## Forgotten admin password

With `.env.local` pulled from Vercel, `npm run setup` prints a new one-time link. It never changes products or orders.

## Online payments

Add `PAYU_MERCHANT_KEY`, `PAYU_MERCHANT_SALT` and `PAYU_MODE` (`test` or `live`) in Vercel, redeploy, then turn PayU on in the admin's settings. In PayU, set the webhook for successful and failed payments to `https://rewindclub.store/api/payu`.

The prints are original drawings inspired by Mithila, Warli, ajrakh and truck art. They are not the work of artisans from those traditions.
