// Products, prices, stock and settings come from the shop's own server and are
// edited at /admin. samples.json stands in when the server can't be reached.
const SHOP = 'Rewind Club'
let PRODUCTS = []
let shop = { open: false, pay: [], shipping: 0, freeOver: 0, email: '', shippingPolicy: '', returnsPolicy: '', termsPolicy: '' }
const SIDES = {
  A: { title: 'Side A is for daylight', text: 'Loose shapes for college, chai and long train rides.', tracks: ['camp-shirt', 'wide-trousers', 'medallion-tee', 'long-kurta'] },
  B: { title: 'Side B is for after dark', text: 'Louder layers for weddings, gigs and rooftops.', tracks: ['bomber', 'border-skirt', 'sash-dress', 'dupatta'] },
}

const $ = (s, root = document) => root.querySelector(s)
const $$ = (s, root = document) => [...root.querySelectorAll(s)]
const main = $('#main')
const find = (id) => PRODUCTS.find((p) => p.id === id)
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`)
const money = (n) => '₹' + n.toLocaleString('en-IN')
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const sizesOf = (p) => p.sizes
const printsOf = (p) => p.prints.map((id) => [id, PRINTS[id]])
// The print to show a product in: the one asked for if it comes in that.
const inPrint = (p, print) => (p.prints.includes(print) ? print : p.print)
const printName = (print) => (PRINTS[print] ? PRINTS[print].name + ' print' : '')
const photo = (id) => `/api/image/${esc(id)}`
const picture = (p, print, label = '') => (p.photos.length ? `<img class="garment photo" src="${photo(p.photos[0])}" alt="${esc(label)}">` : garment(p.shape, print, esc(label)))
const link = (p, print = p.print) => `#/products/${p.id}/${print}`
const soldOut = (p, print, size) => p.sold.includes(`${print}.${size}`)
async function api(path, body) {
  const reply = await fetch('/api/' + path, body && { method: 'POST', body: JSON.stringify(body) }).catch(() => { throw new Error('The shop could not be reached. Check your connection and try again.') })
  const answer = await reply.json().catch(() => ({ error: 'Something went wrong. Try again.' }))
  if (!reply.ok) throw new Error(answer.error)
  return answer
}
const describe = (p, print) => (PRINTS[print] ? `${p.name} in the ${PRINTS[print].plain} print` : p.name)

/* Cart, remembered between visits. Keys look like "bomber.star.M". */
let cart = {}
const readKey = (key) => { const [id, print, size] = key.split('.'); return { key, p: find(id), print, size } }
function loadCart() {
  try {
    for (const [key, n] of Object.entries(JSON.parse(localStorage.getItem('folk-cart')) || {})) {
      const { p, print, size } = readKey(key)
      if (p && (p.prints.includes(print) || (!p.prints.length && print === 'plain')) && p.sizes.includes(size) && Number.isInteger(n) && n > 0) cart[key] = Math.min(n, 20)
    }
  } catch {}
}
function setQuantity(key, n) {
  if (n > 0) cart[key] = Math.min(n, 20)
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
        <a class="swatch" style="--tile:${look(print).tile}" href="${link(p, print)}" aria-label="${esc(p.name)}">${picture(p, print)}</a>
        <div><a href="${link(p, print)}">${esc(p.name)}</a><p>${[printName(print), esc(size)].filter(Boolean).join(', ')}</p>
          <div class="stepper"><button data-line="${esc(key)}" data-step="-1" aria-label="One fewer ${esc(p.name)}">−</button><output>${n}</output><button data-line="${esc(key)}" data-step="1" aria-label="One more ${esc(p.name)}">+</button></div> <button class="text-link" data-remove="${esc(key)}" aria-label="Remove ${esc(p.name)}">Remove</button></div>
        <span>${money(p.price * n)}</span></li>`).join('')}</ul>
      <div class="total"><span>Subtotal</span><span>${money(lines.reduce((s, l) => s + l.p.price * l.n, 0))}</span></div>
      ${!shop.open ? '<p class="bag-note">Orders are not open yet. Your bag is saved on this device until they are.</p>'
        : lines.some((l) => soldOut(l.p, l.print, l.size)) ? '<p class="bag-note">Something in your bag has sold out. Remove it to check out.</p>'
        : '<a class="button" href="#/checkout">Check out</a><p class="bag-note">Delivery and discount codes are added at checkout.</p>'}`
    : `<p>Nothing in here yet.</p><a class="button" href="#/shop">Shop all clothes</a>`)
}

const card = (p, print = p.print) => `<a class="card" href="${link(p, print)}">
  <div class="tile" style="--tile:${look(print).tile}">${picture(p, print)}</div>
  <h3>${esc(p.name)}</h3>${PRINTS[print] ? `<p>${printName(print)}</p>` : ''}<p class="price">${money(p.price)}</p></a>`

/* Pages */
function home() {
  main.innerHTML = `
    <section class="hero"><div class="hero-copy"><h1>Old tunes, new clothes</h1>
      <p>Everyday clothes in bold prints drawn from Indian folk art, cut in shapes from the mixtape years.</p>
      <a class="button" href="#/shop">Shop all clothes</a></div>${CASSETTE}</section>
    ${rackHTML()}
    <div class="ticker" aria-hidden="true"><div>${[...PRODUCTS.slice(0, 8).map((p) => p.name), 'Custom prints'].map((t) => `<span>${esc(t)}</span>`).join('').repeat(4)}</div></div>
    <section class="strips" aria-labelledby="strips-title"><h2 id="strips-title">Start with a print</h2>
      <div>${Object.entries(PRINTS).map(([id, p]) => `<a href="#/shop/${id}"><svg aria-hidden="true"><rect width="100%" height="100%" fill="url(#p-${id})"/></svg><span><b>${p.name}</b>${p.plain}</span></a>`).join('')}</div></section>
    <section class="kinds"><h2>Or start with a shape</h2><div>${types().map((t) => { const all = PRODUCTS.filter((p) => p.type === t), p = all.at(-1); return `<a href="#/shop/${slug(t)}" style="--tile:${look(p.print).tile}">${picture(p, p.print)}<span><b>${esc(t)}</b>${all.length} ${all.length === 1 ? 'piece' : 'pieces'}</span></a>` }).join('')}</div></section>
    <section class="mixtape"></section>
    <section class="custom-promo"><div><h2>Bring your own print</h2><p>A crew name, a family motif or a sketch from your notebook. We’ll put it on one piece or a whole group’s worth.</p><a class="button" href="#/custom">Start a custom print</a></div>
      <ol><li><b>Send your idea</b>A drawing, a photo or just words.</li><li><b>See a mockup and a price</b>We reply by email.</li><li><b>Approve it</b>Nothing is printed until you say yes.</li></ol></section>`
  if (tracksOf('A').length > 1 && tracksOf('B').length > 1) drawSide('A')
  else $('.mixtape').remove()
  startRack()
}
const tracksOf = (side) => SIDES[side].tracks.map(find).filter(Boolean)
function drawSide(side) {
  const s = SIDES[side]
  $('.mixtape').innerHTML = `<div class="mixtape-copy"><div class="flip" role="group" aria-label="Choose a side">
      ${Object.keys(SIDES).map((k) => `<button data-side="${k}" aria-pressed="${k === side}">Side ${k}</button>`).join('')}</div>
    <h2>${s.title}</h2><p>${s.text}</p>
    <ol>${tracksOf(side).map((p) => `<li><a href="${link(p)}"><span>${esc(p.name)}</span><span>${money(p.price)}</span></a></li>`).join('')}</ol></div>
    <div class="outfit">${tracksOf(side).slice(0, 2).map((p) => picture(p, p.print)).join('')}</div>`
}

const types = () => [...new Set(PRODUCTS.map((p) => p.type))]
function listing(chosen = '', type = '') {
  const radio = (name, value, text, on) => `<label><input type="radio" name="${name}" value="${esc(value)}" ${on ? 'checked' : ''}><span>${esc(text)}</span></label>`
  main.innerHTML = `<section class="shop"><h1>All clothes</h1><form class="filters">
      <fieldset><legend>Type</legend>${radio('type', '', 'All', !type)}${types().map((t) => radio('type', t, t, t === type)).join('')}</fieldset>
      <fieldset><legend>Print</legend>${radio('print', '', 'Mixed', !chosen)}${Object.entries(PRINTS).map(([id, p]) => radio('print', id, p.name, id === chosen)).join('')}</fieldset>
      <label class="sort">Sort by <select name="sort"><option value="">Featured</option><option value="up">Price, low to high</option><option value="down">Price, high to low</option></select></label>
    </form><p class="sr" role="status"></p><div class="grid"></div></section>`
  const form = $('.filters')
  const draw = () => {
    const { type, print, sort } = Object.fromEntries(new FormData(form))
    const items = PRODUCTS.filter((p) => (!type || p.type === type) && (!print || p.prints.includes(print)))
    if (sort) items.sort((a, b) => (sort === 'up' ? 1 : -1) * (a.price - b.price))
    $('.shop [role=status]').textContent = `${items.length} items`
    $('.shop .grid').innerHTML = items.map((p) => card(p, print || p.print)).join('').replaceAll('h3>', 'h2>') || '<p>Nothing matches that yet. Try another type or print.</p>'
  }
  form.addEventListener('change', draw)
  form.addEventListener('submit', (e) => e.preventDefault())
  draw()
}

function product(p, print) {
  const sizes = sizesOf(p)
  main.innerHTML = `<section class="product"><div class="tile"></div><form id="buy" data-id="${p.id}">
      <h1>${esc(p.name)}</h1><p class="price">${money(p.price)}</p><p class="about">${esc(p.about)}</p>
      <fieldset class="prints" ${p.prints.length ? '' : 'hidden'}><legend>Print</legend>${printsOf(p).map(([id, x]) => `<label><input type="radio" name="print" value="${id}" ${id === print ? 'checked' : ''}>
        <svg viewBox="0 0 90 90" aria-hidden="true"><rect width="90" height="90" fill="url(#p-${id})"/></svg><span>${x.name}</span></label>`).join('')}</fieldset>
      <fieldset class="sizes"><legend>Size</legend>${sizes.map((s) => `<label><input type="radio" name="size" value="${esc(s)}" required ${sizes.length === 1 ? 'checked' : ''}><span>${esc(s)}</span></label>`).join('')}</fieldset>
      ${sizes.length > 1 ? '<button type="button" class="text-link guide-link" data-open="guide">Size guide</button>' : ''}
      <button class="button">Add to bag</button><p class="note"></p><button type="button" class="text-link" data-share>Share this piece</button></form></section>
    <section class="picks"><div class="section-head"><h2>Goes well with</h2></div><div class="grid"></div></section>`
  const draw = (id) => {
    const tile = $('.product .tile')
    tile.style.setProperty('--tile', look(id).tile)
    if (!tile.innerHTML || !p.photos.length) tile.innerHTML = picture(p, id, describe(p, id))
    $('.note').textContent = look(id).note
    for (const box of $$('.sizes input')) { box.disabled = soldOut(p, id, box.value); if (box.disabled) box.checked = false }
    $('#buy > .button').disabled = $$('.sizes input').every((box) => box.disabled)
    $('#buy > .button').textContent = $('#buy > .button').disabled ? 'Sold out' : 'Add to bag'
    $('.picks .grid').innerHTML = PRODUCTS.filter((o) => o.type !== p.type).slice(0, 4).map((o) => card(o, inPrint(o, id))).join('')
  }
  if (p.photos.length > 1) {
    $('.product .tile').insertAdjacentHTML('afterend', `<div class="gallery" role="group" aria-label="Photos">${p.photos.map((id, i) => `<button type="button" aria-label="Photo ${i + 1}" aria-pressed="${!i}"><img src="${photo(id)}" alt=""></button>`).join('')}</div>`)
    $('.gallery').addEventListener('click', (e) => {
      const button = e.target.closest('button')
      if (!button) return
      $('.product .tile img').src = $('img', button).src
      for (const b of $$('.gallery button')) b.setAttribute('aria-pressed', b === button)
    })
  }
  $('.prints').addEventListener('change', (e) => { draw(e.target.value); history.replaceState(null, '', link(p, e.target.value)) })
  draw(print)
}

function prints() {
  main.innerHTML = `<section class="stories"><h1>Four prints and where they come from</h1>${Object.entries(PRINTS).map(([id, p]) => `
    <article><svg aria-hidden="true"><rect width="100%" height="100%" fill="url(#p-${id})"/></svg>
      <div><h2>${p.name}</h2><p>${p.note}</p><a class="text-link" href="#/shop/${id}">Shop the ${p.plain} print</a></div></article>`).join('')}</section>`
}

/* Messages go to the Messages page in the admin. */
const messageForm = (kind, fields, button) => `<form data-message="${kind}"><label>Name<input name="name" autocomplete="name" maxlength="80" required></label><label>Email<input name="email" type="email" autocomplete="email" maxlength="120" required></label>
  ${fields}<p class="problem" role="alert"></p><button class="button">${button}</button></form>`
function contact() {
  main.innerHTML = `<section class="contact"><div><h1>Write to us</h1><p>Questions about an order, a size or a print. You can also email <a class="text-link" href="mailto:${esc(shop.email)}">${esc(shop.email)}</a>.</p></div>
    ${messageForm('question', '<label>Message<textarea name="Message" rows="6" maxlength="3000" required></textarea></label>', 'Send message')}</section>`
}
let design = ''
function custom() {
  const choose = (name, list) => `<label>${name}<select name="${name}">${list.map((x) => `<option>${x}</option>`).join('')}</select></label>`
  main.innerHTML = `<section class="contact custom"><div><h1>Start a custom print</h1><p>Tell us what you have in mind and we’ll reply with a mockup and a price. Nothing is printed until you approve it.</p>
      <div class="tile try-on"></div><label class="button file">Try your design on a tee<input type="file" accept="image/png,image/jpeg,image/webp"></label>
      <p class="mail-note" id="try-note">If you add a picture, it’s sent with your request.</p></div>
    ${messageForm('custom', `${choose('Piece', [...PRODUCTS.map((p) => esc(p.name)), 'Not sure yet'])}${choose('Where the print goes', ['Front', 'Back', 'Front and back', 'Small on the chest', 'Not sure yet'])}
      <label>How many pieces<input name="How many pieces" type="number" min="1" value="1" required></label>
      <label>Your idea<textarea name="Your idea" rows="5" maxlength="3000" required></textarea></label>`, 'Send request')}</section>`
  const show = (art = '') => ($('.try-on').innerHTML = `<svg class="garment" viewBox="0 0 400 480" role="img" aria-label="A plain tee${art ? ' with your design' : ''}"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${GARMENTS.tee('none', TEAL).replace('<circle cx="200" cy="236" r="70" fill="none"/>', '')}</g>${art || '<rect x="132" y="150" width="136" height="160" fill="none" stroke="#8d8ea6" stroke-width="2" stroke-dasharray="7 7"/>'}</svg>`)
  show()
  design = ''
  $('.file input').addEventListener('change', async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      // Shrunk here so that big phone photos send quickly.
      const art = await createImageBitmap(file), scale = Math.min(1, 1200 / Math.max(art.width, art.height)), c = document.createElement('canvas')
      c.width = Math.round(art.width * scale)
      c.height = Math.round(art.height * scale)
      c.getContext('2d').drawImage(art, 0, 0, c.width, c.height)
      let url = c.toDataURL('image/webp', 0.85)
      if (!url.startsWith('data:image/webp') && url.length > 1.9e6) url = c.toDataURL('image/jpeg', 0.85)
      design = url.split(',')[1]
      show('<image x="132" y="150" width="136" height="160" preserveAspectRatio="xMidYMid meet"/>')
      $('.try-on image').setAttribute('href', url)
      $('#try-note').textContent = 'This picture will be sent with your request.'
    } catch { toast('That picture could not be opened. Try a PNG or JPG.') }
  })
}

const paragraphs = (text) => text.split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replaceAll('\n', '<br>')}</p>`).join('')
const HELP = {
  shipping: ['Shipping', () => shop.shippingPolicy ? paragraphs(shop.shippingPolicy) : '<p>Orders are not open yet, so nothing is shipping today. Delivery areas, times and costs will be listed here before the first order is taken.</p>'],
  returns: ['Returns', () => shop.returnsPolicy ? paragraphs(shop.returnsPolicy) : '<p>Orders are not open yet. The full returns policy will be here before the first order is taken.</p>'],
  terms: ['Terms', () => shop.termsPolicy ? paragraphs(shop.termsPolicy) : '<p>Our terms will be here before the first order is taken.</p>'],
  privacy: ['Privacy', () => `<h2>On this site</h2><p>Your bag is stored in your own browser. We don’t use advertising or tracking cookies.</p>
    <h2>When you order</h2><p>We keep your name, phone number, email, address and what you bought, so we can deliver it, help you afterwards and keep the records the law asks for. We pass your name, address and phone number to the courier. If you pay online, PayU handles the payment; we never see your card or UPI details.</p>
    <h2>When you write to us</h2><p>We keep your message, your email address and any picture you add until we’ve dealt with your request.</p>
    <h2>Companies that help run the site</h2><p>Vercel hosts the site, Neon stores its database, PayU takes online payments and Google Fonts supplies the lettering. They receive your IP address when your browser contacts them. We also keep it for a short time to stop people misusing our forms.</p>
    <h2>Questions</h2><p>Email <a class="text-link" href="mailto:${esc(shop.email)}">${esc(shop.email)}</a> to ask what we hold about you or to have it corrected or deleted.</p>`],
}
function help(page) {
  main.innerHTML = `<section class="help"><h1>${HELP[page][0]}</h1>${HELP[page][1]()}</section>`
}

/* Checkout and orders */
const STATES = 'Andaman and Nicobar Islands,Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chandigarh,Chhattisgarh,Dadra and Nagar Haveli and Daman and Diu,Delhi,Goa,Gujarat,Haryana,Himachal Pradesh,Jammu and Kashmir,Jharkhand,Karnataka,Kerala,Ladakh,Lakshadweep,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Puducherry,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal'.split(',')
const WAYS = { payu: 'Pay online: UPI, cards, netbanking or wallets', cod: 'Cash on delivery' }
const bagItems = () => Object.entries(cart).map(([key, n]) => { const { p, print, size } = readKey(key); return { id: p.id, print, size, n } })
const sums = (o) => `<dl class="sums"><dt>Subtotal</dt><dd>${money(o.subtotal)}</dd>${o.discount ? `<dt>Discount</dt><dd>−${money(o.discount)}</dd>` : ''}<dt>Delivery</dt><dd>${o.shipping ? money(o.shipping) : 'Free'}</dd><dt class="all">Total</dt><dd class="all">${money(o.total)}</dd></dl>`
const itemList = (items) => `<ul class="items">${items.map((i) => `<li><span>${i.n} × ${esc(i.name)}<br><small>${[printName(i.print), esc(i.size)].filter(Boolean).join(', ')}</small></span><span>${money(i.price * i.n)}</span></li>`).join('')}</ul>`
function checkout() {
  if (!shop.open || !Object.keys(cart).length) {
    main.innerHTML = `<section class="help"><h1>Check out</h1><p>${shop.open ? 'Your bag is empty.' : 'Orders are not open yet. Your bag is saved on this device until they are.'}</p><p><a class="button" href="#/shop">Shop all clothes</a></p></section>`
    return
  }
  const field = (name, label, more = '') => `<label>${label}<input name="${name}" ${more}></label>`
  main.innerHTML = `<section class="checkout"><form id="order"><h1>Check out</h1>
      <fieldset><legend>Where should we send it?</legend>${field('name', 'Full name', 'autocomplete="name" maxlength="80" required')}
        <div class="pair">${field('phone', 'Mobile number', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required')}${field('email', 'Email', 'type="email" autocomplete="email" maxlength="120" required')}</div>
        <label>Address<textarea name="address" rows="2" autocomplete="street-address" maxlength="300" required></textarea></label>
        <div class="pair">${field('pin', 'PIN code', 'inputmode="numeric" autocomplete="postal-code" pattern="[1-9][0-9]{5}" title="6 digits" maxlength="6" required')}${field('city', 'City or town', 'autocomplete="address-level2" maxlength="80" required')}</div>
        <label>State<select name="state" autocomplete="address-level1" required><option value="">Choose your state</option>${STATES.map((s) => `<option>${s}</option>`).join('')}</select></label>
        <label>Note for us, if any<input name="note" maxlength="300"></label></fieldset>
      <fieldset><legend>How would you like to pay?</legend>${shop.pay.map((w, i) => `<label class="way"><input type="radio" name="payment" value="${w}" ${i ? '' : 'checked'} required><span>${WAYS[w]}</span></label>`).join('')}</fieldset>
      <p class="problem" role="alert"></p><button class="button" disabled>Adding it up</button>
      <p class="mail-note">By ordering you agree to our <a class="text-link" href="#/terms">terms</a> and <a class="text-link" href="#/returns">returns policy</a>.</p></form>
    <aside><h2>Your order</h2>${itemList(Object.entries(cart).map(([key, n]) => { const { p, print, size } = readKey(key); return { n, name: p.name, price: p.price, print, size } }))}
      <form id="code"><label>Discount code<input name="code" maxlength="40" autocomplete="off"></label><button class="text-link">Apply</button></form><p class="problem" role="alert"></p><div id="sums" aria-live="polite"></div></aside></section>`
  const form = $('#order'), button = $('.button', form), ref = crypto.randomUUID()
  let code = '', total = null
  const label = () => (button.textContent = form.elements.payment.value === 'payu' ? `Pay ${money(total)}` : `Place order, ${money(total)} on delivery`)
  const addUp = async (wanted) => {
    const o = await api('quote', { items: bagItems(), code: wanted })
    code = wanted
    total = o.total
    $('#sums').innerHTML = sums(o)
    button.disabled = false
    label()
  }
  addUp('').catch((e) => { $('.problem', form).textContent = e.message; button.textContent = 'Place order' })
  form.addEventListener('change', () => total !== null && label())
  $('#code').addEventListener('submit', async (e) => {
    e.preventDefault()
    const note = $('aside .problem')
    note.textContent = ''
    try { await addUp(e.target.elements.code.value.trim()) } catch (error) { note.textContent = error.message }
  })
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const { payment, ...customer } = Object.fromEntries(new FormData(form)), problem = $('.problem', form)
    problem.textContent = ''
    button.disabled = true
    button.textContent = payment === 'payu' ? 'Opening PayU' : 'Placing your order'
    try {
      const o = await api('orders', { ref, customer, items: bagItems(), code, payment, total })
      if (o.payu) {
        try { localStorage.setItem('rewind-paying', o.token) } catch {}
        const pay = document.createElement('form')
        pay.method = 'post'
        pay.action = o.payu.action
        for (const [name, value] of Object.entries(o.payu.fields)) pay.append(Object.assign(document.createElement('input'), { type: 'hidden', name, value }))
        document.body.append(pay)
        return pay.submit()
      }
      emptyBag()
      location.hash = '#/order/' + o.token
    } catch (error) {
      problem.textContent = error.message
      // The price or a code may have changed, so show today's total.
      await addUp(code).catch(() => addUp('').catch(() => {}))
      button.disabled = false
      if (total !== null) label()
    }
  })
}
function emptyBag() { cart = {}; try { localStorage.removeItem('folk-cart'); localStorage.removeItem('rewind-paying') } catch {} drawCart() }

const STEPS = { new: 'Order placed', packed: 'Packed', shipped: 'On its way', delivered: 'Delivered' }
async function showOrder(token) {
  main.innerHTML = '<section class="help"><h1>Finding your order</h1></section>'
  const here = location.hash
  let o
  try { o = await api('orders/' + encodeURIComponent(token)) } catch (error) {
    if (location.hash === here) main.innerHTML = `<section class="help"><h1>We couldn’t open that order</h1><p>${esc(error.message)}</p><p><a class="button" href="#/track">Track an order</a></p></section>`
    return
  }
  let paying
  try { paying = localStorage.getItem('rewind-paying') } catch {}
  if (o.paid && paying === token) emptyBag()
  if (location.hash !== here) return
  const steps = Object.keys(STEPS), at = steps.indexOf(o.status)
  const intro = o.status === 'cancelled' ? (o.payment === 'payu' && !o.paid ? ['The payment didn’t go through', 'This order was not placed. If money left your account, your bank or PayU will return it. Your bag is still here if you want to try again.'] : ['This order was cancelled', o.paid ? 'Write to us if you have a question about your refund.' : 'Nothing will be sent or charged.'])
    : o.status === 'unpaid' ? ['We’re waiting for your payment', 'If you’ve just paid, this can take a minute. Refresh the page to check again.']
    : o.status === 'delivered' ? [`Order ${o.number} was delivered`, 'We hope you wear it a lot.']
    : [`Thank you, ${esc(o.name)}`, `Your order number is <b>${o.number}</b>. Save this page, or use the number and your phone number to <a class="text-link" href="#/track">track it</a>.`]
  main.innerHTML = `<section class="help order"><h1>${intro[0]}</h1><p>${intro[1]}</p>
    ${at >= 0 ? `<ol class="steps">${steps.map((s, i) => `<li ${i <= at ? 'class="done"' : ''} ${i === at ? 'aria-current="step"' : ''}>${STEPS[s]}</li>`).join('')}</ol>` : ''}
    ${o.tracking || o.courier ? `<p>Sent with ${esc(o.courier || 'our courier')}${o.tracking ? `, tracking number <b>${esc(o.tracking)}</b>` : ''}.</p>` : ''}
    ${itemList(o.items)}${sums(o)}<p>${o.payment === 'cod' ? (o.paid ? 'Paid in cash.' : 'Pay in cash when it arrives.') : o.paid ? 'Paid online.' : 'Not paid.'}</p>
    ${o.status === 'cancelled' && !o.paid && o.payment === 'payu' ? '<p><a class="button" href="#/checkout">Try again</a></p>' : '<p><a class="text-link" href="#/contact">Ask about this order</a></p>'}</section>`
}
function track() {
  main.innerHTML = `<section class="contact"><div><h1>Track your order</h1><p>Your order number was on the page you saw after ordering.</p></div>
    <form id="track"><label>Order number<input name="number" inputmode="numeric" required></label><label>Mobile number used for the order<input name="phone" type="tel" autocomplete="tel" required></label><p class="problem" role="alert"></p><button class="button">Find my order</button></form></section>`
  $('#track').addEventListener('submit', async (e) => {
    e.preventDefault()
    try { location.hash = '#/order/' + (await api('track', Object.fromEntries(new FormData(e.target)))).token } catch (error) { $('#track .problem').textContent = error.message }
  })
}

/* Routing */
function route(event) {
  const [page = '', a = '', b = ''] = location.hash.replace(/^#\/?/, '').split('/')
  const known = (id) => Object.hasOwn(PRINTS, id)
  const kind = types().find((t) => slug(t) === a)
  let title = ''
  if (!page) home()
  else if (page === 'shop' && (!a || known(a) || kind)) { listing(known(a) ? a : '', kind); title = kind || 'All clothes' }
  else if (page === 'prints') { prints(); title = 'The prints' }
  else if (page === 'contact') { contact(); title = 'Contact' }
  else if (page === 'checkout') { checkout(); title = 'Check out' }
  else if (page === 'order' && a) { showOrder(a); title = 'Your order' }
  else if (page === 'track') { track(); title = 'Track your order' }
  else if (page === 'custom') { custom(); title = 'Custom prints' }
  else if (Object.hasOwn(HELP, page)) { help(page); title = HELP[page][0] }
  else if (page === 'products' && find(a)) { product(find(a), inPrint(find(a), b)); title = find(a).name }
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
  const words = (p) => [p.name, p.type, ...printsOf(p).flatMap(([, x]) => [x.name, x.plain])].join(' ').toLowerCase()
  const print = q && Object.keys(PRINTS).find((id) => `${PRINTS[id].name} ${PRINTS[id].plain}`.toLowerCase().includes(q))
  $('#results').innerHTML = PRODUCTS.filter((p) => words(p).includes(q)).slice(0, 4).map((p) => card(p, inPrint(p, print))).join('')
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
    ;($(`[data-line="${CSS.escape(d.line)}"][data-step="${d.step}"]`) || $('#cart [data-close]')).focus()
  } else if (d.remove) { setQuantity(d.remove, 0); $('#cart [data-close]').focus() }
  else if ('share' in d) {
    const page = { title: document.title, url: location.href }
    if (navigator.share) navigator.share(page).catch(() => {})
    else navigator.clipboard.writeText(page.url).then(() => toast('Link copied'), () => toast('The link could not be copied'))
  } else if (d.side) { drawSide(d.side); $(`[data-side=${d.side}]`).focus() }
})
document.addEventListener('submit', (e) => {
  if (e.target.id === 'buy') {
    e.preventDefault()
    const { print = 'plain', size } = Object.fromEntries(new FormData(e.target))
    addToBag(e.target.dataset.id, print, size)
    $('#cart').showModal()
  } else if (e.target.dataset.message) {
    e.preventDefault()
    const form = e.target, button = $('.button', form), { name, email, ...fields } = Object.fromEntries(new FormData(form)), kind = form.dataset.message
    button.disabled = true
    $('.problem', form).textContent = ''
    api('messages', { kind, name, email, fields, ...(kind === 'custom' && design ? { image: design } : {}) }).then(() => {
      form.innerHTML = `<div tabindex="-1" class="sent"><h2>We’ve got it</h2><p>We’ll reply to ${esc(email)}.</p></div>`
      $('.sent', form).focus()
    }, (error) => { $('.problem', form).textContent = error.message; button.disabled = false })
  }
})
$('#skip').addEventListener('click', () => main.focus())
$('#search-input').addEventListener('input', drawResults)
// The reels wind forward as you scroll down and rewind as you scroll up.
addEventListener('scroll', () => $('.cassette')?.style.setProperty('--turn', scrollY * 0.5 + 'deg'), { passive: true })
addEventListener('hashchange', route)
document.body.insertAdjacentHTML('afterbegin', DEFS)
$('#year').textContent = new Date().getFullYear()
// Coming back from PayU with the Back button needs a fresh order form.
addEventListener('pageshow', (e) => { if (e.persisted && location.hash.startsWith('#/checkout')) location.reload() })
async function start() {
  try {
    const reply = await fetch('/api/catalogue', { signal: AbortSignal.timeout(8000) })
    if (!reply.ok) throw new Error()
    ;({ products: PRODUCTS, shop } = await reply.json())
  } catch { PRODUCTS = await (await fetch('samples.json')).json(); shop.email = 'teamtrinay@outlook.com' }
  for (const p of PRODUCTS) { p.print = p.prints[0] || 'plain'; p.sold ||= [] }
  $('#demo-note').hidden = shop.open
  $('#shop-types').innerHTML = '<b>Shop</b><a href="#/shop">All clothes</a>' + types().slice(0, 6).map((t) => `<a href="#/shop/${slug(t)}">${esc(t)}</a>`).join('')
  loadCart()
  drawCart()
  route()
}
start()
