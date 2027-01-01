// The shop owner's side. All checks that matter happen on the server.
const $ = (s, root = document) => root.querySelector(s)
const $$ = (s, root = document) => [...root.querySelectorAll(s)]
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`)
const money = (n) => '₹' + Number(n).toLocaleString('en-IN')
const day = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const STATUS = { unpaid: 'Waiting for payment', new: 'To pack', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' }
const SHAPES = { '': 'None, use photos', shirt: 'Camp shirt', tee: 'Tee', kurta: 'Kurta', bomber: 'Bomber', trousers: 'Trousers', flares: 'Bell bottoms', skirt: 'Skirt', dress: 'Dress', dupatta: 'Dupatta' }
const TABS = ['Orders', 'Products', 'Discounts', 'Messages', 'Settings']
let data, tab = 'Orders', filter = 'open', photos = [], editing

async function api(method, path, body) {
  const r = await fetch('/api/' + path, { method, body: body === undefined || body instanceof Blob ? body : JSON.stringify(body) }).catch(() => { throw new Error('Could not reach the shop. Check your connection.') })
  const answer = await r.json().catch(() => ({ error: 'Something went wrong. Try again.' }))
  if (r.status === 401 && data) { data = null; $('#panel').close(); signIn() }
  if (!r.ok) throw Object.assign(new Error(answer.error), { status: r.status })
  return answer
}
let toastTimer
function toast(text) {
  const t = $('#toast')
  ;($('dialog[open]') || document.body).append(t)
  t.textContent = text
  t.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600)
}
const input = (name, label, value = '', more = '', hint = '') => `<label>${label}<input name="${name}" value="${esc(value)}" ${more}>${hint ? `<small>${hint}</small>` : ''}</label>`
const area = (name, label, value = '', n = 4, hint = '') => `<label>${label}<textarea name="${name}" rows="${n}">${esc(value)}</textarea>${hint ? `<small>${hint}</small>` : ''}</label>`
const check = (name, label, on, more = '') => `<label class="check"><input type="checkbox" name="${name}" ${on ? 'checked' : ''} ${more}>${label}</label>`
const choose = (name, label, options, value) => `<label>${label}<select name="${name}">${Object.entries(options).map(([v, t]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`
const saveRow = (text, more = '') => `<p class="error" role="alert"></p><div class="save"><button class="button">${text}</button>${more}</div>`

/* Signing in */
function signIn() {
  const key = new URLSearchParams(location.hash.slice(1)).get('setup')
  $('#app').innerHTML = key
    ? `<form class="sign-in" data-form="setup"><span class="brand">Rewind Club</span><h1>Choose your admin password</h1><input type="hidden" name="key" value="${esc(key)}"><input type="text" name="username" value="admin" autocomplete="username" hidden>
        ${input('password', 'New password', '', 'type="password" autocomplete="new-password" minlength="10" required', 'At least 10 characters. Keep it in your password manager.')}${input('again', 'Type it again', '', 'type="password" autocomplete="new-password" required')}${saveRow('Save and sign in')}</form>`
    : `<form class="sign-in" data-form="login"><span class="brand">Rewind Club</span><h1>Sign in to your shop</h1><input type="text" name="username" value="admin" autocomplete="username" hidden>${input('password', 'Password', '', 'type="password" autocomplete="current-password" required autofocus')}${saveRow('Sign in')}</form>`
}
async function load() {
  try { data = await api('GET', 'admin'); draw() } catch (e) { if (e.status === 401) signIn(); else $('#app').innerHTML = `<div class="sign-in"><p>${esc(e.message)}</p><button class="button" data-do="reload">Try again</button></div>` }
}

/* Screens */
function draw() {
  const waiting = { Orders: data.stats.waiting, Messages: data.messages.filter((m) => !m.done).length }
  $('#app').innerHTML = `<div class="frame"><nav class="side"><a class="brand" href="/">Rewind Club</a>${TABS.map((t) => `<button data-tab="${t}" ${t === tab ? 'aria-current="page"' : ''}>${t}${waiting[t] ? `<span>${waiting[t]}</span>` : ''}</button>`).join('')}
    <a class="out" href="/" target="_blank">See the shop</a><button data-do="logout">Sign out</button></nav><main class="work">${{ Orders: orders, Products: products, Discounts: discounts, Messages: messages, Settings: settingsPage }[tab]()}</main></div>`
}
const FILTERS = { open: ['To send', (o) => ['new', 'packed'].includes(o.status)], shipped: ['Shipped', (o) => o.status === 'shipped'], all: ['All', () => true], off: ['Cancelled or unpaid', (o) => ['cancelled', 'unpaid'].includes(o.status)] }
function orders() {
  const list = data.orders.filter(FILTERS[filter][1])
  return `<div class="head"><h1>Orders</h1><button class="plain" data-do="csv">Download as a spreadsheet</button><button class="plain" data-do="reload">Refresh</button></div>
    ${data.settings.open ? '' : '<p class="notice">Orders are closed. Open them in Settings when you’re ready to sell.</p>'}
    <div class="facts"><p><b>${data.stats.waiting}</b> to pack</p><p><b>${data.stats.orders}</b> orders in 30 days</p><p><b>${money(data.stats.sales)}</b> in 30 days</p></div>
    <div class="chips">${Object.entries(FILTERS).map(([k, [name]]) => `<button data-filter="${k}" aria-pressed="${k === filter}">${name}</button>`).join('')}</div>
    ${list.length ? `<div class="scroll"><table><thead><tr><th>Order</th><th>Placed</th><th>Customer</th><th>Pieces</th><th class="num">Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>
      ${list.map((o) => `<tr data-open="order" data-id="${o.number}"><td><button class="link">${o.number}</button></td><td>${day(o.created)}</td><td class="long">${esc(o.customer.name)}, ${esc(o.customer.city)}</td><td>${o.items.reduce((n, i) => n + i.n, 0)}</td><td class="num">${money(o.total)}</td><td>${o.payment === 'cod' ? 'Cash' : 'Online'}, ${o.paid ? 'paid' : 'not paid'}</td><td><span class="tag ${o.status}">${STATUS[o.status]}</span></td></tr>`).join('')}</tbody></table></div>`
      : '<p class="empty">No orders here.</p>'}`
}
function openOrder(id) {
  const o = data.orders.find((x) => x.number === +id), c = o.customer
  const next = { [o.status]: STATUS[o.status], ...(['cancelled', 'unpaid'].includes(o.status) ? {} : { new: STATUS.new, packed: STATUS.packed, shipped: STATUS.shipped, delivered: STATUS.delivered }) }
  show(`<h2>Order ${o.number}</h2><p>${day(o.created)}, ${o.payment === 'cod' ? 'cash on delivery' : 'paid online'} (${o.paid ? 'paid' : 'not paid'})</p>
    <div class="detail"><div><h3>Send to</h3><p>${esc(c.name)}<br>${esc(c.address)}<br>${esc(c.city)}, ${esc(c.state)} ${esc(c.pin)}</p></div><div><h3>Contact</h3><p><a href="tel:+91${esc(c.phone)}">${esc(c.phone)}</a><br><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>${c.note ? `<h3>Their note</h3><p>${esc(c.note)}</p>` : ''}</div></div>
    <table><tbody>${o.items.map((i) => `<tr><td class="long">${esc(i.name)}</td><td>${PRINTS[i.print] ? PRINTS[i.print].name + ', ' : ''}${esc(i.size)}</td><td>× ${i.n}</td><td class="num">${money(i.price * i.n)}</td></tr>`).join('')}</tbody></table>
    <table class="sum"><tbody>${[['Subtotal', o.subtotal], ...(o.discount ? [[`Discount ${o.code}`, -o.discount]] : []), ['Delivery', o.shipping], ['Total', o.total]].map(([t, n]) => `<tr><td>${esc(t)}</td><td class="num">${n < 0 ? '−' + money(-n) : money(n)}</td></tr>`).join('')}</tbody></table>
    ${o.payu_id ? `<p class="no-print">PayU payment ${esc(o.payu_id)}. Refunds are made in your PayU account.</p>` : ''}
    <form class="stack" data-form="order"><input type="hidden" name="number" value="${o.number}">${choose('status', 'Status', next, o.status)}
      <div class="two">${input('courier', 'Courier', o.courier, '', 'The customer sees this.')}${input('tracking', 'Tracking number', o.tracking, '', 'The customer sees this.')}</div>${area('note', 'Private note', o.note, 2)}
      ${saveRow('Save order', `<button type="button" class="plain" data-do="print">Print</button>${['cancelled', 'delivered'].includes(o.status) ? '' : '<button type="button" class="danger" data-do="cancel">Cancel this order</button>'}`)}</form>`)
}

const thumb = (p) => p.photos[0] ? `<img class="thumb" src="/api/image/${esc(p.photos[0])}" alt="">` : `<div class="thumb">${garment(p.shape, p.prints[0] || 'plain')}</div>`
function stockNote(p) {
  const all = (p.prints.length ? p.prints : ['plain']).flatMap((x) => p.sizes.map((s) => p.stock[`${x}.${s}`]))
  const counted = all.filter((n) => n !== undefined), out = counted.filter((n) => n <= 0).length
  return !counted.length ? 'Not counted' : `${counted.reduce((a, b) => a + b, 0)} in stock${out ? `, ${out} sold out` : ''}`
}
function products() {
  return `<div class="head"><h1>Products</h1><button class="button" data-do="new-product">Add a product</button></div>
    ${data.products.length ? `<div class="scroll"><table><thead><tr><th></th><th>Name</th><th>Category</th><th class="num">Price</th><th>Stock</th><th>In the shop</th></tr></thead><tbody>${data.products.map((p) => `<tr data-open="product" data-id="${esc(p.id)}"><td>${thumb(p)}</td><td class="long"><button class="link">${esc(p.name)}</button></td><td>${esc(p.type)}</td><td class="num">${money(p.price)}</td><td>${stockNote(p)}</td><td>${p.active ? 'Yes' : 'Hidden'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No products yet. Add your first one.</p>'}`
}
function openProduct(id) {
  editing = data.products.find((p) => p.id === id) || { name: '', type: '', about: '', price: '', shape: '', prints: [], sizes: ['S', 'M', 'L', 'XL'], photos: [], stock: {}, rail: '', active: true, sort: data.products.length }
  photos = [...editing.photos]
  const p = editing
  show(`<h2>${p.id ? 'Edit product' : 'Add a product'}</h2><form class="stack" data-form="product">
    <div class="two">${input('name', 'Name', p.name, 'required maxlength="80"')}${input('type', 'Category', p.type, 'required maxlength="30" list="types"', 'Tops, Bottoms, Layers and so on.')}<datalist id="types">${[...new Set(data.products.map((x) => x.type))].map((t) => `<option value="${esc(t)}">`).join('')}</datalist>
    ${input('price', 'Price in rupees', p.price, 'type="number" min="1" required')}${input('sort', 'Position in the shop', p.sort, 'type="number" min="0"', 'Lower numbers come first.')}</div>
    ${area('about', 'Description', p.about, 3)}
    <fieldset><legend>Photos</legend><div class="photos"></div><input type="file" id="add-photo" accept="image/*" multiple aria-label="Add photos"><span class="hint">The first photo is the main one. With no photos, the shop shows the drawing.</span></fieldset>
    <div class="two">${choose('shape', 'Drawing', SHAPES, p.shape)}${choose('rail', 'Hangs on the home page rack', { '': 'No', top: 'Top rail', bottom: 'Bottom rail' }, p.rail)}</div>
    <fieldset><legend>Prints</legend><div class="checks">${Object.entries(PRINTS).map(([k, x]) => check('print', x.name, p.prints.includes(k), `value="${k}"`)).join('')}</div><span class="hint">Leave all of these off for a product with no choice of print.</span></fieldset>
    ${input('sizes', 'Sizes', p.sizes.join(', '), 'required', 'Separate them with commas.')}
    <fieldset><legend>Stock</legend><div class="scroll stock"></div><span class="hint">Leave a box empty if you make that one to order. It will never sell out.</span></fieldset>
    ${check('active', 'Show in the shop', p.active)}${saveRow('Save product', p.id ? '<button type="button" class="danger" data-do="delete-product">Delete product</button>' : '')}</form>`)
  drawPhotos(); drawStock()
}
const readSizes = () => [...new Set($('[name=sizes]').value.split(',').map((s) => s.trim()).filter(Boolean))]
const readPrints = () => $$('[name=print]:checked').map((b) => b.value)
function drawPhotos() {
  $('.photos').innerHTML = photos.map((id, i) => `<figure><img src="/api/image/${esc(id)}" alt="Photo ${i + 1}"><button type="button" data-photo="${i}" data-do="photo-off">Remove</button>${i ? `<button type="button" data-photo="${i}" data-do="photo-first">Put first</button>` : ''}</figure>`).join('')
}
function drawStock() {
  const typed = Object.fromEntries($$('.stock input').map((b) => [b.dataset.key, b.value])), sizes = readSizes(), prints = readPrints()
  $('.stock').innerHTML = `<table><thead><tr><th></th>${sizes.map((s) => `<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${(prints.length ? prints : ['plain']).map((x) => `<tr><th>${PRINTS[x]?.name || 'All'}</th>${sizes.map((s) => { const k = `${x}.${s}`; return `<td><input type="number" min="0" data-key="${esc(k)}" value="${esc(typed[k] ?? editing.stock[k] ?? '')}" aria-label="Stock of ${esc(s)}"></td>` }).join('')}</tr>`).join('')}</tbody></table>`
}
async function shrink(file) {
  const picture = await createImageBitmap(file).catch(() => { throw new Error(`${file.name} could not be opened. Try a JPG or PNG.`) })
  const scale = Math.min(1, 1400 / Math.max(picture.width, picture.height)), c = document.createElement('canvas')
  c.width = Math.round(picture.width * scale); c.height = Math.round(picture.height * scale)
  const x = c.getContext('2d'), save = (type) => new Promise((r) => c.toBlob(r, type, 0.85))
  x.drawImage(picture, 0, 0, c.width, c.height)
  const webp = await save('image/webp')
  if (webp?.type === 'image/webp') return webp
  // Safari can't save WebP, and JPG has no see-through parts.
  x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height)
  return save('image/jpeg')
}

function discounts() {
  return `<div class="head"><h1>Discounts</h1><button class="button" data-do="new-discount">Add a code</button></div>
    ${data.discounts.length ? `<div class="scroll"><table><thead><tr><th>Code</th><th>Takes off</th><th>Minimum order</th><th>Used</th><th>Ends</th><th>On</th></tr></thead><tbody>${data.discounts.map((d) => `<tr data-open="discount" data-id="${esc(d.code)}"><td><button class="link">${esc(d.code)}</button></td><td>${d.kind === 'percent' ? d.value + '%' : money(d.value)}</td><td>${d.minimum ? money(d.minimum) : 'None'}</td><td>${d.used}${d.maxUses ? ' of ' + d.maxUses : ''}</td><td>${d.ends || 'Never'}</td><td>${d.active ? 'Yes' : 'No'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No codes yet. Customers type a code at checkout.</p>'}`
}
function openDiscount(code) {
  const d = data.discounts.find((x) => x.code === code) || { code: '', kind: 'percent', value: 10, minimum: '', maxUses: '', ends: '', active: true }
  show(`<h2>${code ? 'Edit ' + esc(code) : 'Add a code'}</h2><form class="stack" data-form="discount">${input('code', 'Code', d.code, `required maxlength="40" ${code ? 'readonly' : ''}`)}
    <div class="two">${choose('kind', 'Kind', { percent: 'Percent off', flat: 'Rupees off' }, d.kind)}${input('value', 'How much', d.value, 'type="number" min="1" required')}${input('minimum', 'Minimum order in rupees', d.minimum || '', 'type="number" min="0"')}${input('maxUses', 'Times it can be used', d.maxUses || '', 'type="number" min="1"', 'Empty means no limit.')}${input('ends', 'Last day', d.ends || '', 'type="date"')}</div>
    ${check('active', 'Customers can use it', d.active)}${saveRow('Save code', code ? '<button type="button" class="danger" data-do="delete-discount">Delete code</button>' : '')}</form>`)
}
function messages() {
  return `<div class="head"><h1>Messages</h1></div>${data.messages.length ? data.messages.map((m) => `<article class="message ${m.done ? 'done' : ''}"><h3>${m.kind === 'custom' ? 'Custom print' : 'Question'} from ${esc(m.name)}</h3><p class="hint">${day(m.created)}, <a href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Your message to Rewind Club')}">${esc(m.email)}</a></p>
    ${m.body.map(([k, v]) => `<p>${m.kind === 'custom' ? `<b>${esc(k)}:</b> ` : ''}${esc(v)}</p>`).join('')}${m.image ? `<a href="/api/image/${esc(m.image)}" target="_blank"><img src="/api/image/${esc(m.image)}" alt="Picture from ${esc(m.name)}"></a>` : ''}
    <div class="save"><button class="plain" data-do="done" data-id="${m.id}">${m.done ? 'Mark as not answered' : 'Mark as answered'}</button><button class="danger" data-do="delete-message" data-id="${m.id}">Delete</button></div></article>`).join('') : '<p class="empty">No messages yet.</p>'}`
}
function settingsPage() {
  const s = data.settings
  return `<div class="head"><h1>Settings</h1></div><form class="stack" data-form="settings" style="max-width:640px;margin:0">
    <h2>Selling</h2>${check('open', 'Orders are open', s.open)}<fieldset><legend>Ways to pay</legend>${check('cod', 'Cash on delivery', s.cod)}${check('payu', 'PayU: UPI, cards, netbanking and wallets', s.payu, data.payuReady ? '' : 'disabled')}${data.payuReady ? '' : '<span class="hint">PayU needs your merchant key and salt, added in Vercel.</span>'}</fieldset>
    <div class="two">${input('shipping', 'Delivery charge in rupees', s.shipping, 'type="number" min="0"')}${input('freeOver', 'Free delivery from', s.freeOver || '', 'type="number" min="0"', 'Order amount in rupees. Empty means never.')}</div>
    ${input('email', 'Email customers see', s.email, 'type="email"')}
    <h2>Pages</h2>${area('shippingPolicy', 'Shipping', s.shippingPolicy, 6, 'Where you deliver, how long it takes and what it costs.')}${area('returnsPolicy', 'Returns', s.returnsPolicy, 6, 'How many days, what condition, and how refunds are paid.')}${area('termsPolicy', 'Terms', s.termsPolicy, 6)}${saveRow('Save settings')}</form>
    <form class="stack" data-form="password" style="max-width:640px;margin-top:48px"><h2>Change password</h2><input type="text" name="username" value="admin" autocomplete="username" hidden><div class="two">${input('current', 'Current password', '', 'type="password" autocomplete="current-password" required')}${input('password', 'New password', '', 'type="password" autocomplete="new-password" minlength="10" required')}</div>${saveRow('Change password')}</form>`
}

/* Actions */
function show(html) { $('#panel-body').innerHTML = html; if (!$('#panel').open) $('#panel').showModal(); $('#panel').scrollTop = 0 }
function csv() {
  // A leading quote stops a spreadsheet from running customers' text as a formula.
  const cell = (v) => { const t = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(t) ? "'" + t : t).replaceAll('"', '""')}"` }
  const lines = [['Order', 'Placed', 'Status', 'Payment', 'Paid', 'Name', 'Phone', 'Email', 'Address', 'City', 'State', 'PIN', 'Pieces', 'Subtotal', 'Discount', 'Delivery', 'Total', 'Courier', 'Tracking'],
    ...data.orders.map((o) => [o.number, o.created, STATUS[o.status], o.payment, o.paid ? 'yes' : 'no', o.customer.name, o.customer.phone, o.customer.email, o.customer.address, o.customer.city, o.customer.state, o.customer.pin, o.items.map((i) => `${i.n} x ${i.name} ${PRINTS[i.print]?.name || ''} ${i.size}`).join('; '), o.subtotal, o.discount, o.shipping, o.total, o.courier, o.tracking])]
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.map((l) => l.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
  a.download = `rewind-club-orders-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
const refresh = async (text) => { $('#panel').close(); await load(); if (data) toast(text) }
const DO = {
  reload: load, csv, print: () => print(), 'new-product': () => openProduct(), 'new-discount': () => openDiscount(),
  logout: async () => { await api('POST', 'admin/logout', {}); data = null; signIn() },
  cancel: async () => { if (confirm('Cancel this order? Its pieces go back into stock. If it was paid online, refund it in your PayU account.')) { const f = values($('#panel form')); await api('PUT', 'admin/order', { ...f, number: +f.number, status: 'cancelled' }); await refresh('Order cancelled') } },
  'delete-product': async () => { if (confirm(`Delete ${editing.name}? To bring it back later, hide it instead.`)) { await api('DELETE', 'admin/product', { id: editing.id }); await refresh('Product deleted') } },
  'delete-discount': async () => { if (confirm('Delete this code?')) { await api('DELETE', 'admin/discount', { code: $('#panel [name=code]').value }); await refresh('Code deleted') } },
  'photo-off': (b) => { photos.splice(+b.dataset.photo, 1); drawPhotos() }, 'photo-first': (b) => { photos.unshift(...photos.splice(+b.dataset.photo, 1)); drawPhotos() },
  done: async (b) => { const m = data.messages.find((x) => x.id === +b.dataset.id); await api('PUT', 'admin/message', { id: m.id, done: !m.done }); await load() },
  'delete-message': async (b) => { if (confirm('Delete this message for good?')) { await api('DELETE', 'admin/message', { id: +b.dataset.id }); await refresh('Message deleted') } },
}
const values = (form) => Object.fromEntries(new FormData(form))
const ticks = (form, ...names) => Object.fromEntries(names.map((n) => [n, form.elements[n].checked]))
const SAVE = {
  login: async (f) => { await api('POST', 'admin/login', { password: f.password }); await load() },
  setup: async (f) => { if (f.password !== f.again) throw new Error('The two passwords are different.'); await api('POST', 'admin/setup', { key: f.key, password: f.password }); history.replaceState(null, '', '/admin'); await load() },
  password: async (f, form) => { await api('POST', 'admin/password', { current: f.current, password: f.password }); form.reset(); toast('Password changed') },
  order: async (f) => { await api('PUT', 'admin/order', { ...f, number: +f.number }); await refresh('Order saved') },
  discount: async (f, form) => { await api('PUT', 'admin/discount', { ...f, ...ticks(form, 'active') }); await refresh('Code saved') },
  settings: async (f, form) => { await api('PUT', 'admin/settings', { ...f, ...ticks(form, 'open', 'cod', 'payu') }); await refresh('Settings saved') },
  product: async (f, form) => {
    const stock = {}
    for (const b of $$('.stock input')) { const from = editing.stock[b.dataset.key] ?? null, to = b.value === '' ? null : +b.value; if (from !== to) stock[b.dataset.key] = { from, to } }
    await api('PUT', 'admin/product', { id: editing.id, name: f.name, type: f.type, about: f.about, price: f.price, sort: f.sort || 0, shape: f.shape, rail: f.rail, prints: readPrints(), sizes: readSizes(), photos, stock, ...ticks(form, 'active') })
    await refresh('Product saved')
  },
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button, tr[data-open]')
  if (!b) return
  if ('close' in b.dataset) return $('#panel').close()
  if (b.dataset.tab) { tab = b.dataset.tab; draw(); return $(`[data-tab=${tab}]`).focus() }
  if (b.dataset.filter) { filter = b.dataset.filter; return draw() }
  const row = b.closest('tr[data-open]')
  if (row) return { order: openOrder, product: openProduct, discount: openDiscount }[row.dataset.open](row.dataset.id)
  if (b.dataset.do) { b.disabled = true; try { await DO[b.dataset.do](b) } catch (error) { toast(error.message) } b.disabled = false }
})
document.addEventListener('submit', async (e) => {
  e.preventDefault()
  const form = e.target, button = $('.button', form), error = $('.error', form)
  error.textContent = ''
  button.disabled = true
  try { await SAVE[form.dataset.form](values(form), form) } catch (problem) { error.textContent = problem.message }
  button.disabled = false
})
document.addEventListener('change', async (e) => {
  if (['print', 'sizes'].includes(e.target.name)) drawStock()
  if (e.target.id !== 'add-photo') return
  const box = e.target
  box.disabled = true
  for (const file of box.files) {
    try { if (photos.length >= 8) throw new Error('A product can have up to 8 photos.'); photos.push((await api('POST', 'admin/photo', await shrink(file))).id); drawPhotos() } catch (error) { toast(error.message) }
  }
  box.disabled = false
  box.value = ''
})
document.body.insertAdjacentHTML('afterbegin', DEFS)
if (new URLSearchParams(location.hash.slice(1)).has('setup')) signIn()
else load()
