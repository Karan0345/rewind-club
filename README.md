# Rewind Club

A clothing store front end that mixes Indian folk art with vintage retro shapes. Plain HTML, CSS and JavaScript, with no build step.

Products and prices are samples until Shopify has matching products.

## Opening orders

Checkout uses Shopify's public Storefront API, so there are no secret keys here. It turns on by itself when:

1. Shopify has products whose handles match the ids in `app.js`, with the options Print (Machhli, Tarpa, Sitara, Morpankh) and Size
2. Shopify's primary domain is no longer rewindclub.store, for example checkout.rewindclub.store
3. A payment provider is set up in Shopify

Shopify's prices and stock then replace the samples. Account links appear after step 2.

The contact and custom print forms open the customer's own email app.

## Files

- `art.js` draws the four prints, nine garments and the cassette as SVG
- `rack.js` runs the two-rail clothes rack on the home page
- `app.js` holds the products, pages, bag and search
- `style.css` holds the design

`vercel.json` sends the old Shopify store's links to the matching pages here.

Open `index.html` in a browser to run it.

The prints are original drawings inspired by Mithila, Warli, ajrakh and truck art. They are not the work of artisans from those traditions.
