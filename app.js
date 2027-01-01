// Edit the shop's details and products here. Prices are samples.
const SHOP = 'Rewind Club'
const EMAIL = 'teamtrinay@outlook.com'
// Checkout runs on Shopify. A piece can be bought once Shopify has a product
// whose handle is its id below, with the options Print (Machhli, Tarpa, Sitara,
// Morpankh) and Size. Shopify's price and stock then replace the samples here.
const SHOPIFY = { api: 'https://kwqzdp-jv.myshopify.com/api/2026-10/graphql.json' }
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
const PRODUCTS = [
  { id: 'camp-shirt', name: 'Camp collar shirt', type: 'Tops', shape: 'shirt', print: 'fish', price: 1899, about: 'A boxy short-sleeved shirt with an open collar, cut like the ones in your father’s college photos.' },
  { id: 'wide-trousers', name: 'Wide-leg trousers', type: 'Bottoms', shape: 'trousers', print: 'star', price: 2299, about: 'High-waisted and pleated, with a straight wide leg and a plain band at the hem.' },
  { id: 'bell-bottoms', name: 'Bell bottoms', type: 'Bottoms', shape: 'flares', print: 'feather', price: 2499, about: 'Close at the knee and wide at the ankle, the way film heroes wore them in the seventies.' },
  { id: 'bomber', name: 'Bomber jacket', type: 'Layers', shape: 'bomber', print: 'feather', price: 3999, about: 'A zip-up bomber printed all over, with ribbed collar, cuffs and hem in a contrast colour.' },
  { id: 'long-kurta', name: 'Long kurta', type: 'Tops', shape: 'kurta', print: 'dance', price: 2199, about: 'A straight kurta with side slits, a band collar and a plain buttoned placket.' },
  { id: 'sash-dress', name: 'Sash dress', type: 'Dresses', shape: 'dress', print: 'fish', price: 2999, about: 'A sleeveless V-neck dress that ties at the waist and flares to a bordered hem.' },
  { id: 'medallion-tee', name: 'Medallion tee', type: 'Tops', shape: 'tee', print: 'star', price: 999, about: 'A plain tee with one round window of print on the chest.' },
  { id: 'border-skirt', name: 'Border skirt', type: 'Bottoms', shape: 'skirt', print: 'dance', price: 1999, about: 'A full midi skirt with a solid border at the hem, the way a sari is finished.' },
  { id: 'dupatta', name: 'Dupatta', type: 'Layers', shape: 'dupatta', print: 'feather', price: 1299, sizes: ['One size'], about: 'A long tasselled scarf with a plain band at each end. Wear it at the neck, on the shoulder or over your hair.' },
]
const SIDES = {
  A: { title: 'Side A is for daylight', text: 'Loose shapes for college, chai and long train rides.', tracks: ['camp-shirt', 'wide-trousers', 'medallion-tee', 'long-kurta'] },
  B: { title: 'Side B is for after dark', text: 'Louder layers for weddings, gigs and rooftops.', tracks: ['bomber', 'border-skirt', 'sash-dress', 'dupatta'] },
}

const $ = (s, root = document) => root.querySelector(s)
const $$ = (s, root = document) => [...root.querySelectorAll(s)]
const main = $('#main')
const find = (id) => PRODUCTS.find((p) => p.id === id)
const money = (n) => '₹' + n.toLocaleString('en-IN')
const sizesOf = (p) => p.sizes || SIZES
const link = (p, print = p.print) => `#/products/${p.id}/${print}`
/* What Shopify knows about each piece, by "print.size" */
const live = {}
let ordersOpen = false
const variantOf = (p, print, size) => live[p.id]?.[`${print}.${size}`]
const priceOf = (p, print, size) => (variantOf(p, print, size) || Object.values(live[p.id] || {})[0])?.price ?? p.price
const soldOut = (p, print, size) => !!live[p.id] && !!size && !variantOf(p, print, size)?.available
async function shopify(query, variables) {
  const reply = await fetch(SHOPIFY.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) })
  const { data, errors } = await reply.json()
  if (!data || errors) throw new Error(errors?.[0]?.message || 'Shopify did not answer')
  return data
}
async function loadShopify() {
  const data = await shopify(`{ shop { primaryDomain { host } } ${PRODUCTS.map((p, i) => `p${i}: product(handle: "${p.id}") { variants(first: 50) { nodes { id availableForSale price { amount } selectedOptions { name value } } } }`).join(' ')} }`)
  PRODUCTS.forEach((p, i) => {
    for (const v of data['p' + i]?.variants.nodes || []) {
      const option = (name) => v.selectedOptions.find((o) => o.name.toLowerCase() === name)?.value
      const print = Object.keys(PRINTS).find((id) => PRINTS[id].name === option('print'))
      if (print) (live[p.id] ||= {})[`${print}.${option('size') || sizesOf(p)[0]}`] = { id: v.id, available: v.availableForSale, price: +v.price.amount }
    }
  })
  // While Shopify still calls this site's address its own, its checkout and account links would lead back here.
  const moved = data.shop.primaryDomain.host.replace(/^www\./, '') !== 'rewindclub.store'
  ordersOpen = moved && Object.keys(live).length > 0
  for (const a of $$('[data-account]')) a.hidden = !moved
  $('#demo-note').hidden = ordersOpen
  if (Object.keys(live).length) { drawCart(); route() }
}
async function checkout(button) {
  button.disabled = true
  button.textContent = 'Opening checkout'
  try {
    const lines = Object.entries(cart).map(([key, quantity]) => { const { p, print, size } = readKey(key); return { merchandiseId: variantOf(p, print, size).id, quantity } })
    const { cartCreate } = await shopify('mutation ($lines: [CartLineInput!]!) { cartCreate(input: { lines: $lines }) { cart { checkoutUrl } userErrors { message } } }', { lines })
    if (!cartCreate.cart) throw new Error(cartCreate.userErrors[0]?.message)
    location.href = cartCreate.cart.checkoutUrl
  } catch {
    drawCart()
    toast('Checkout did not open. Check your connection and try again.')
  }
}
const describe = (p, print) => `${p.name} in the ${PRINTS[print].plain} print`

/* Cart, remembered between visits. Keys look like "bomber.star.M". */
let cart = {}
const readKey = (key) => { const [id, print, size] = key.split('.'); return { key, p: find(id), print, size } }
try {
  for (const [key, n] of Object.entries(JSON.parse(localStorage.getItem('folk-cart')) || {})) {
    const { p, print, size } = readKey(key)
    if (p && Object.hasOwn(PRINTS, print) && sizesOf(p).includes(size) && Number.isInteger(n) && n > 0) cart[key] = n
  }
} catch {}
function setQuantity(key, n) {
  if (n > 0) cart[key] = n
  else delete cart[key]
  try { localStorage.setItem('folk-cart', JSON.stringify(cart)) } catch {}
  drawCart()
}
function addToBag(id, print, size) {
  const key = [id, print, size].join('.')
  setQuantity(key, (cart[key] || 0) + 1)
}
function flyToBag(art) {
  const from = art.getBoundingClientRect(), to = $('#cart-button').getBoundingClientRect()
  const copy = art.cloneNode(true)
  copy.setAttribute('class', 'flying')
  Object.assign(copy.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' })
  document.body.append(copy)
  const x = to.left + to.width / 2 - from.left - from.width / 2, y = to.top + to.height / 2 - from.top - from.height / 2
  copy.animate([{ transform: 'none' }, { transform: `translate(${x}px, ${y}px) scale(.06)`, opacity: 0.6 }], { duration: 650, easing: 'cubic-bezier(.5,0,.3,1)' }).finished.finally(() => copy.remove())
}
function drawCart() {
  const lines = Object.entries(cart).map(([key, n]) => ({ ...readKey(key), n }))
  const total = lines.reduce((s, l) => s + l.n, 0)
  $('#count').textContent = total
  $('#count').hidden = !total
  $('#cart-button').setAttribute('aria-label', `Bag, ${total} item${total === 1 ? '' : 's'}`)
  $('#cart-body').innerHTML = `<h2>Your bag</h2>` + (lines.length
    ? `<ul class="lines">${lines.map(({ key, p, print, size, n }) => `<li>
        <a class="swatch" style="--tile:${PRINTS[print].tile}" href="${link(p, print)}" aria-label="${p.name}">${garment(p.shape, print)}</a>
        <div><a href="${link(p, print)}">${p.name}</a><p>${PRINTS[print].name} print, ${size}</p>
          <div class="stepper"><button data-line="${key}" data-step="-1" aria-label="One fewer ${p.name}">−</button><output>${n}</output><button data-line="${key}" data-step="1" aria-label="One more ${p.name}">+</button></div> <button class="text-link" data-remove="${key}" aria-label="Remove ${p.name}">Remove</button></div>
        <span>${money(priceOf(p, print, size) * n)}</span></li>`).join('')}</ul>
      <div class="total"><span>Total</span><span>${money(lines.reduce((s, l) => s + priceOf(l.p, l.print, l.size) * l.n, 0))}</span></div>
      ${!ordersOpen ? '<p class="bag-note">Orders are not open yet. Your bag is saved on this device until they are.</p>'
        : lines.some((l) => soldOut(l.p, l.print, l.size) || !variantOf(l.p, l.print, l.size)) ? '<p class="bag-note">Something in your bag has sold out. Remove it to check out.</p>'
        : '<button class="button" data-checkout>Check out</button><p class="bag-note">Delivery and discount codes are added at checkout.</p>'}`
    : `<p>Nothing in here yet.</p><a class="button" href="#/shop">Shop all clothes</a>`)
}

const card = (p, print = p.print) => `<a class="card" href="${link(p, print)}">
  <div class="tile" style="--tile:${PRINTS[print].tile}">${garment(p.shape, print)}</div>
  <h3>${p.name}</h3><p>${PRINTS[print].name} print</p><p class="price">${money(priceOf(p, print))}</p></a>`

/* Pages */
function home() {
  main.innerHTML = `
    <section class="hero"><div class="hero-copy"><h1>Old tunes, new clothes</h1>
      <p>Everyday clothes in bold prints drawn from Indian folk art, cut in shapes from the mixtape years.</p>
      <a class="button" href="#/shop">Shop all clothes</a></div>${CASSETTE}</section>
    ${rackHTML()}
    <div class="ticker" aria-hidden="true"><div>${('Four prints in every piece,Bell bottoms,Camp collar shirts,Kurtas,Dupattas,Custom prints'.split(',').map((t) => `<span>${t}</span>`).join('')).repeat(4)}</div></div>
    <section class="strips" aria-labelledby="strips-title"><h2 id="strips-title">Start with a print</h2>
      <div>${Object.entries(PRINTS).map(([id, p]) => `<a href="#/shop/${id}"><svg aria-hidden="true"><rect width="100%" height="100%" fill="url(#p-${id})"/></svg><span><b>${p.name}</b>${p.plain}</span></a>`).join('')}</div></section>
    <section class="kinds"><h2>Or start with a shape</h2><div>${types().map((t) => { const all = PRODUCTS.filter((p) => p.type === t), p = all.at(-1); return `<a href="#/shop/${t.toLowerCase()}" style="--tile:${PRINTS[p.print].tile}">${garment(p.shape, p.print)}<span><b>${t}</b>${all.length} ${all.length === 1 ? 'piece' : 'pieces'}</span></a>` }).join('')}</div></section>
    <section class="mixtape"></section>
    <section class="custom-promo"><div><h2>Bring your own print</h2><p>A crew name, a family motif or a sketch from your notebook. We’ll put it on one piece or a whole group’s worth.</p><a class="button" href="#/custom">Start a custom print</a></div>
      <ol><li><b>Send your idea</b>A drawing, a photo or just words.</li><li><b>See a mockup and a price</b>We reply by email.</li><li><b>Approve it</b>Nothing is printed until you say yes.</li></ol></section>`
  drawSide('A')
  startRack()
}
function drawSide(side) {
  const s = SIDES[side]
  $('.mixtape').innerHTML = `<div class="mixtape-copy"><div class="flip" role="group" aria-label="Choose a side">
      ${Object.keys(SIDES).map((k) => `<button data-side="${k}" aria-pressed="${k === side}">Side ${k}</button>`).join('')}</div>
    <h2>${s.title}</h2><p>${s.text}</p>
    <ol>${s.tracks.map((id) => { const p = find(id); return `<li><a href="${link(p)}"><span>${p.name}</span><span>${money(priceOf(p, p.print))}</span></a></li>` }).join('')}</ol></div>
    <div class="outfit">${s.tracks.slice(0, 2).map((id) => garment(find(id).shape, find(id).print)).join('')}</div>`
}

const types = () => [...new Set(PRODUCTS.map((p) => p.type))]
function shop(chosen = '', type = '') {
  const radio = (name, value, text, on) => `<label><input type="radio" name="${name}" value="${value}" ${on ? 'checked' : ''}><span>${text}</span></label>`
  main.innerHTML = `<section class="shop"><h1>All clothes</h1><form class="filters">
      <fieldset><legend>Type</legend>${radio('type', '', 'All', !type)}${types().map((t) => radio('type', t, t, t === type)).join('')}</fieldset>
      <fieldset><legend>Print</legend>${radio('print', '', 'Mixed', !chosen)}${Object.entries(PRINTS).map(([id, p]) => radio('print', id, p.name, id === chosen)).join('')}</fieldset>
      <label class="sort">Sort by <select name="sort"><option value="">Featured</option><option value="up">Price, low to high</option><option value="down">Price, high to low</option></select></label>
    </form><p class="sr" role="status"></p><div class="grid"></div></section>`
  const form = $('.filters')
  const draw = () => {
    const { type, print, sort } = Object.fromEntries(new FormData(form))
    const items = PRODUCTS.filter((p) => !type || p.type === type)
    if (sort) items.sort((a, b) => (sort === 'up' ? 1 : -1) * (priceOf(a, a.print) - priceOf(b, b.print)))
    $('.shop [role=status]').textContent = `${items.length} items`
    $('.shop .grid').innerHTML = items.map((p) => card(p, print || p.print)).join('').replaceAll('h3>', 'h2>')
  }
  form.addEventListener('change', draw)
  form.addEventListener('submit', (e) => e.preventDefault())
  draw()
}

function product(p, print) {
  const sizes = sizesOf(p)
  main.innerHTML = `<section class="product"><div class="tile"></div><form id="buy" data-id="${p.id}">
      <h1>${p.name}</h1><p class="price"></p><p>${p.about}</p>
      <fieldset class="prints"><legend>Print</legend>${Object.entries(PRINTS).map(([id, x]) => `<label><input type="radio" name="print" value="${id}" ${id === print ? 'checked' : ''}>
        <svg viewBox="0 0 90 90" aria-hidden="true"><rect width="90" height="90" fill="url(#p-${id})"/></svg><span>${x.name}</span></label>`).join('')}</fieldset>
      <fieldset class="sizes"><legend>Size</legend>${sizes.map((s) => `<label><input type="radio" name="size" value="${s}" required ${sizes.length === 1 ? 'checked' : ''}><span>${s}</span></label>`).join('')}</fieldset>
      ${sizes.length > 1 ? '<button type="button" class="text-link guide-link" data-open="guide">Size guide</button>' : ''}
      <button class="button">Add to bag</button><p class="note"></p><button type="button" class="text-link" data-share>Share this piece</button></form></section>
    <section class="picks"><div class="section-head"><h2>Goes well with</h2></div><div class="grid"></div></section>`
  const draw = (id) => {
    const tile = $('.product .tile')
    tile.style.setProperty('--tile', PRINTS[id].tile)
    tile.innerHTML = garment(p.shape, id, describe(p, id))
    $('.note').textContent = PRINTS[id].note
    $('.product .price').textContent = money(priceOf(p, id))
    for (const box of $$('.sizes input')) { box.disabled = soldOut(p, id, box.value); if (box.disabled) box.checked = false }
    $('#buy > .button').disabled = $$('.sizes input').every((box) => box.disabled)
    $('#buy > .button').textContent = $('#buy > .button').disabled ? 'Sold out' : 'Add to bag'
    $('.picks .grid').innerHTML = PRODUCTS.filter((o) => o.type !== p.type).slice(0, 4).map((o) => card(o, id)).join('')
  }
  $('.prints').addEventListener('change', (e) => { draw(e.target.value); history.replaceState(null, '', link(p, e.target.value)) })
  draw(print)
}

function prints() {
  main.innerHTML = `<section class="stories"><h1>Four prints and where they come from</h1>${Object.entries(PRINTS).map(([id, p]) => `
    <article><svg aria-hidden="true"><rect width="100%" height="100%" fill="url(#p-${id})"/></svg>
      <div><h2>${p.name}</h2><p>${p.note}</p><a class="text-link" href="#/shop/${id}">Shop the ${p.plain} print</a></div></article>`).join('')}</section>`
}

/* These forms open the customer's own email app, already filled in. */
const mailForm = (subject, fields, button) => `<form data-mail="${subject}">${fields}<button class="button">${button}</button>
  <p class="mail-note" role="status">This opens your email app with everything filled in.</p></form>`
function contact() {
  main.innerHTML = `<section class="contact"><div><h1>Write to us</h1><p>Questions about an order, a size or a print. You can also email <a class="text-link" href="mailto:${EMAIL}">${EMAIL}</a>.</p></div>
    ${mailForm('Question from the website', `<label>Name<input name="Name" autocomplete="name" required></label>
      <label>Message<textarea name="Message" rows="6" required></textarea></label>`, 'Write the email')}</section>`
}
function custom() {
  const choose = (name, list) => `<label>${name}<select name="${name}">${list.map((x) => `<option>${x}</option>`).join('')}</select></label>`
  main.innerHTML = `<section class="contact custom"><div><h1>Start a custom print</h1><p>Tell us what you have in mind and we’ll reply with a mockup and a price. Nothing is printed until you approve it.</p>
      <div class="tile try-on"></div><label class="button file">Try your design on a tee<input type="file" accept="image/png,image/jpeg,image/webp"></label>
      <p class="mail-note" id="try-note">The picture stays on your device.</p></div>
    ${mailForm('Custom print request', `<label>Name<input name="Name" autocomplete="name" required></label>
      ${choose('Piece', [...PRODUCTS.map((p) => p.name), 'Not sure yet'])}${choose('Where the print goes', ['Front', 'Back', 'Front and back', 'Small on the chest', 'Not sure yet'])}
      <label>How many pieces<input name="How many pieces" type="number" min="1" value="1" required></label>
      <label>Your idea<textarea name="Your idea" rows="5" required></textarea></label>`, 'Write the email')}</section>`
  const show = (art = '') => ($('.try-on').innerHTML = `<svg class="garment" viewBox="0 0 400 480" role="img" aria-label="A plain tee${art ? ' with your design' : ''}"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${GARMENTS.tee('none', TEAL).replace('<circle cx="200" cy="236" r="70" fill="none"/>', '')}</g>${art || '<rect x="132" y="150" width="136" height="160" fill="none" stroke="#8d8ea6" stroke-width="2" stroke-dasharray="7 7"/>'}</svg>`)
  show()
  $('.file input').addEventListener('change', (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      show('<image x="132" y="150" width="136" height="160" preserveAspectRatio="xMidYMid meet"/>')
      $('.try-on image').setAttribute('href', reader.result)
      $('#try-note').textContent = 'The picture stays on your device. Attach it to the email yourself before you send it.'
    }
    reader.onerror = () => toast('That picture could not be opened. Try a PNG or JPG.')
    reader.readAsDataURL(file)
  })
}

const HELP = {
  shipping: ['Shipping', `<p>Orders are not open yet, so nothing is shipping today.</p><p>Delivery areas, times and costs will be listed here before the first order is taken, and the exact cost will always show at checkout before you pay.</p>`],
  returns: ['Returns', `<p>Orders are not open yet. The full returns policy will be here before the first order is taken.</p><p>If you have a question about fit before then, check the <button class="text-link" data-open="guide">size guide</button> or <a class="text-link" href="#/contact">write to us</a>.</p>`],
  privacy: ['Privacy', `<h2>On this site</h2><p>Your bag is stored in your own browser. We don’t use advertising or tracking cookies. A picture you try on a tee never leaves your device.</p>
    <h2>When you write to us</h2><p>Our forms open your email app, so we only receive what you choose to send. We use it to answer you.</p>
    <h2>Companies that help run the site</h2><p>Vercel hosts these pages, Google Fonts supplies the lettering, and Shopify supplies prices, stock, accounts and checkout. Like any website, they receive your IP address when your browser contacts them. What you enter in your account or at checkout is handled by Shopify.</p>
    <h2>Questions</h2><p>Email <a class="text-link" href="mailto:${EMAIL}">${EMAIL}</a> to ask what we hold about you or to have it deleted.</p>`],
}
function help(page) {
  main.innerHTML = `<section class="help"><h1>${HELP[page][0]}</h1>${HELP[page][1]}</section>`
}

/* Routing */
function route(event) {
  const [page = '', a = '', b = ''] = location.hash.replace(/^#\/?/, '').split('/')
  const known = (id) => Object.hasOwn(PRINTS, id)
  const kind = types().find((t) => t.toLowerCase() === a)
  let title = ''
  if (!page) home()
  else if (page === 'shop' && (!a || known(a) || kind)) { shop(known(a) ? a : '', kind); title = kind || 'All clothes' }
  else if (page === 'prints') { prints(); title = 'The prints' }
  else if (page === 'contact') { contact(); title = 'Contact' }
  else if (page === 'custom') { custom(); title = 'Custom prints' }
  else if (Object.hasOwn(HELP, page)) { help(page); title = HELP[page][0] }
  else if (page === 'products' && find(a)) { product(find(a), known(b) ? b : find(a).print); title = find(a).name }
  else { title = 'Page not found'; main.innerHTML = '<section class="shop"><h1>This page does not exist</h1><p>The link may be old or mistyped.</p><a class="button" href="#/shop">Shop all clothes</a></section>' }
  document.title = title ? `${title} | ${SHOP}` : `${SHOP} | Clothes in Indian folk prints`
  $$('nav a').forEach((l) => l.hash === '#/' + page ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'))
  $$('dialog[open]').forEach((d) => d.close())
  if (event) { scrollTo(0, 0); main.focus({ preventScroll: true }) }
}

/* Interactions */
let toastTimer
function toast(message) {
  const el = $('#toast')
  // An open dialog covers the page, so the message moves inside it.
  ;($('dialog[open]') || document.body).append(el)
  el.textContent = message
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600)
}
function drawResults() {
  const q = $('#search-input').value.trim().toLowerCase()
  const words = (p) => [p.name, p.type, ...Object.values(PRINTS).flatMap((x) => [x.name, x.plain])].join(' ').toLowerCase()
  const print = q && Object.keys(PRINTS).find((id) => `${PRINTS[id].name} ${PRINTS[id].plain}`.toLowerCase().includes(q))
  $('#results').innerHTML = PRODUCTS.filter((p) => words(p).includes(q)).slice(0, 4).map((p) => card(p, print || p.print)).join('')
    || '<p>No clothes match that. Try “shirt” or “fish”.</p>'
}
document.addEventListener('click', (e) => {
  if (e.target.matches('dialog')) return e.target.close()
  e.target.closest('dialog a')?.closest('dialog').close()
  const button = e.target.closest('button')
  if (!button) return
  const d = button.dataset
  if (d.open) {
    if (d.open === 'search') { $('#search-input').value = ''; drawResults() }
    $('#' + d.open).showModal()
  } else if ('close' in d) button.closest('dialog').close()
  else if (d.toast) toast(d.toast)
  else if (d.line) {
    setQuantity(d.line, cart[d.line] + +d.step)
    ;($(`[data-line="${d.line}"][data-step="${d.step}"]`) || $('#cart [data-close]')).focus()
  } else if (d.remove) { setQuantity(d.remove, 0); $('#cart [data-close]').focus() }
  else if ('checkout' in d) checkout(button)
  else if ('share' in d) {
    const page = { title: document.title, url: location.href }
    if (navigator.share) navigator.share(page).catch(() => {})
    else navigator.clipboard.writeText(page.url).then(() => toast('Link copied'), () => toast('The link could not be copied'))
  } else if (d.side) { drawSide(d.side); $(`[data-side=${d.side}]`).focus() }
})
document.addEventListener('submit', (e) => {
  if (e.target.id === 'buy') {
    e.preventDefault()
    const { print, size } = Object.fromEntries(new FormData(e.target))
    addToBag(e.target.dataset.id, print, size)
    $('#cart').showModal()
  } else if (e.target.dataset.mail) {
    e.preventDefault()
    const body = [...new FormData(e.target)].map(([name, value]) => `${name}: ${value}`).join('\n')
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(e.target.dataset.mail)}&body=${encodeURIComponent(body)}`
    $('.mail-note', e.target).textContent = `Your email app should be open. If it isn’t, write to ${EMAIL}.`
  }
})
$('#skip').addEventListener('click', () => main.focus())
$('#search-input').addEventListener('input', drawResults)
// The reels wind forward as you scroll down and rewind as you scroll up.
addEventListener('scroll', () => $('.cassette')?.style.setProperty('--turn', scrollY * 0.5 + 'deg'), { passive: true })
addEventListener('hashchange', route)
document.body.insertAdjacentHTML('afterbegin', DEFS)
$('#year').textContent = new Date().getFullYear()
drawCart()
route()
// If Shopify can't be reached the site still works, with ordering closed.
loadShopify().catch(() => {})
