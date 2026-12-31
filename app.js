// Edit the shop's details and products here. Prices are samples.
const SHOP = 'Rewind Club'
const EMAIL = 'hello@example.com'
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
const PRODUCTS = [
  { id: 'camp-shirt', name: 'Camp collar shirt', type: 'Tops', shape: 'shirt', print: 'fish', price: 1899, about: 'A boxy short-sleeved shirt with an open collar, cut like the ones in your father’s college photos.' },
  { id: 'wide-trousers', name: 'Wide-leg trousers', type: 'Bottoms', shape: 'trousers', print: 'star', price: 2299, about: 'High-waisted and pleated, with a straight wide leg and a plain band at the hem.' },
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
          <div class="stepper"><button data-line="${key}" data-step="-1" aria-label="One fewer ${p.name}">−</button><output>${n}</output><button data-line="${key}" data-step="1" aria-label="One more ${p.name}">+</button></div></div>
        <span>${money(p.price * n)}</span></li>`).join('')}</ul>
      <div class="total"><span>Total</span><span>${money(lines.reduce((s, l) => s + l.p.price * l.n, 0))}</span></div>
      <button class="button" data-toast="Checkout is not connected yet.">Check out</button>`
    : `<p>Nothing in here yet.</p><a class="button" href="#/shop">Shop all clothes</a>`)
}

const card = (p, print = p.print) => `<a class="card" href="${link(p, print)}">
  <div class="tile" style="--tile:${PRINTS[print].tile}">${garment(p.shape, print)}</div>
  <h3>${p.name}</h3><p>${PRINTS[print].name} print</p><p class="price">${money(p.price)}</p></a>`

/* Pages */
function home() {
  main.innerHTML = `
    <section class="hero"><div class="hero-copy"><h1>Old tunes, new clothes</h1>
      <p>Everyday clothes in bold prints drawn from Indian folk art, cut in shapes from the mixtape years.</p>
      <a class="button" href="#/shop">Shop all clothes</a></div>${CASSETTE}</section>
    <section class="strips" aria-labelledby="strips-title"><h2 id="strips-title">Start with a print</h2>
      <div>${Object.entries(PRINTS).map(([id, p]) => `<a href="#/shop/${id}"><svg aria-hidden="true"><rect width="100%" height="100%" fill="url(#p-${id})"/></svg><span><b>${p.name}</b>${p.plain}</span></a>`).join('')}</div></section>
    <section class="picks"><div class="section-head"><h2>Wear it four ways</h2><p>Every piece comes in all four prints. Pick a shape and change the cloth.</p></div>
      <div class="grid">${['camp-shirt', 'bomber', 'long-kurta', 'wide-trousers'].map((id) => card(find(id))).join('')}</div></section>
    <section class="mixtape"></section>`
  drawSide('A')
}
function drawSide(side) {
  const s = SIDES[side]
  $('.mixtape').innerHTML = `<div class="mixtape-copy"><div class="flip" role="group" aria-label="Choose a side">
      ${Object.keys(SIDES).map((k) => `<button data-side="${k}" aria-pressed="${k === side}">Side ${k}</button>`).join('')}</div>
    <h2>${s.title}</h2><p>${s.text}</p>
    <ol>${s.tracks.map((id) => { const p = find(id); return `<li><a href="${link(p)}"><span>${p.name}</span><span>${money(p.price)}</span></a></li>` }).join('')}</ol></div>
    <div class="outfit">${s.tracks.slice(0, 2).map((id) => garment(find(id).shape, find(id).print)).join('')}</div>`
}

function shop(chosen = '') {
  const types = [...new Set(PRODUCTS.map((p) => p.type))]
  const radio = (name, value, text, on) => `<label><input type="radio" name="${name}" value="${value}" ${on ? 'checked' : ''}><span>${text}</span></label>`
  main.innerHTML = `<section class="shop"><h1>All clothes</h1><form class="filters">
      <fieldset><legend>Type</legend>${radio('type', '', 'All', true)}${types.map((t) => radio('type', t, t)).join('')}</fieldset>
      <fieldset><legend>Print</legend>${radio('print', '', 'Mixed', !chosen)}${Object.entries(PRINTS).map(([id, p]) => radio('print', id, p.name, id === chosen)).join('')}</fieldset>
      <label class="sort">Sort by <select name="sort"><option value="">Featured</option><option value="up">Price, low to high</option><option value="down">Price, high to low</option></select></label>
    </form><p class="sr" role="status"></p><div class="grid"></div></section>`
  const form = $('.filters')
  const draw = () => {
    const { type, print, sort } = Object.fromEntries(new FormData(form))
    const items = PRODUCTS.filter((p) => !type || p.type === type)
    if (sort) items.sort((a, b) => (sort === 'up' ? 1 : -1) * (a.price - b.price))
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
      <h1>${p.name}</h1><p class="price">${money(p.price)}</p><p>${p.about}</p>
      <fieldset class="prints"><legend>Print</legend>${Object.entries(PRINTS).map(([id, x]) => `<label><input type="radio" name="print" value="${id}" ${id === print ? 'checked' : ''}>
        <svg viewBox="0 0 90 90" aria-hidden="true"><rect width="90" height="90" fill="url(#p-${id})"/></svg><span>${x.name}</span></label>`).join('')}</fieldset>
      <fieldset class="sizes"><legend>Size</legend>${sizes.map((s) => `<label><input type="radio" name="size" value="${s}" required ${sizes.length === 1 ? 'checked' : ''}><span>${s}</span></label>`).join('')}</fieldset>
      <button class="button">Add to bag</button><p class="note"></p></form></section>
    <section class="picks"><div class="section-head"><h2>Goes well with</h2></div><div class="grid"></div></section>`
  const draw = (id) => {
    const tile = $('.product .tile')
    tile.style.setProperty('--tile', PRINTS[id].tile)
    tile.innerHTML = garment(p.shape, id, describe(p, id))
    $('.note').textContent = PRINTS[id].note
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

function contact() {
  main.innerHTML = `<section class="contact"><div><h1>Write to us</h1><p>Questions about an order, a size or a print. You can also email <a class="text-link" href="mailto:${EMAIL}">${EMAIL}</a>.</p></div>
    <form data-demo="The contact form is not connected yet.">
      <label>Name<input name="name" autocomplete="name" required></label><label>Email<input name="email" type="email" autocomplete="email" required></label>
      <label>Message<textarea name="message" rows="6" required></textarea></label><button class="button">Send message</button></form></section>`
}

/* Routing */
function route(event) {
  const [page = '', a = '', b = ''] = location.hash.replace(/^#\/?/, '').split('/')
  const known = (id) => Object.hasOwn(PRINTS, id)
  let title = ''
  if (!page) home()
  else if (page === 'shop' && (!a || known(a))) { shop(a); title = 'All clothes' }
  else if (page === 'prints') { prints(); title = 'The prints' }
  else if (page === 'contact') { contact(); title = 'Contact' }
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
  } else if (d.side) { drawSide(d.side); $(`[data-side=${d.side}]`).focus() }
})
document.addEventListener('submit', (e) => {
  if (e.target.id === 'buy') {
    e.preventDefault()
    const { print, size } = Object.fromEntries(new FormData(e.target))
    const key = [e.target.dataset.id, print, size].join('.')
    setQuantity(key, (cart[key] || 0) + 1)
    $('#cart').showModal()
  } else if (e.target.dataset.demo) { e.preventDefault(); toast(e.target.dataset.demo) }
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
