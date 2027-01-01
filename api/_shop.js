// What customers can do: see the catalogue, order, pay, track and write in.
import crypto from 'node:crypto'
import { rows, transaction } from './_db.js'
import { genuine, paymentForm, paymentStatus, payuReady } from './_payu.js'

export class Problem extends Error { constructor(message, status = 400) { super(message); this.status = status } }
export const text = (value, max, name) => {
  const clean = typeof value === 'string' ? value.trim() : ''
  if (name && !clean) throw new Problem(`${name} is missing.`)
  if (clean.length > max) throw new Problem(`${name || 'That text'} is too long.`)
  return clean
}
export const whole = (value, min, max, name) => {
  const n = typeof value === 'string' && value.trim() ? Number(value) : value
  if (!Number.isInteger(n) || n < min || n > max) throw new Problem(`${name} must be a whole number from ${min} to ${max}.`)
  return n
}
const token = () => crypto.randomBytes(18).toString('base64url')

export const DEFAULTS = { open: false, cod: false, payu: false, shipping: 0, freeOver: 0, email: 'teamtrinay@outlook.com', shippingPolicy: '', returnsPolicy: '', termsPolicy: '' }
export const settings = async (q = rows) => ({ ...DEFAULTS, ...(await q('select value from settings where id = 1'))[0]?.value })
const methods = (s) => [s.cod && 'cod', s.payu && payuReady() && 'payu'].filter(Boolean)

export async function limit(key, max, minutes) {
  const [{ n }] = await rows(`insert into hits (key, n, ends) values ($1, 1, now() + $2 * interval '1 minute')
    on conflict (key) do update set n = case when hits.ends < now() then 1 else hits.n + 1 end, ends = case when hits.ends < now() then excluded.ends else hits.ends end returning n`, [key, minutes])
  if (Math.random() < 0.02) await rows('delete from hits where ends < now()')
  if (n > max) throw new Problem('Too many tries. Wait a few minutes and try again.', 429)
}

export async function catalogue() {
  const [products, s] = await Promise.all([rows('select id, name, type, about, price, shape, prints, sizes, photos, stock, rail from products where active order by sort, name'), settings()])
  for (const p of products) {
    // Customers learn what has sold out, not how much is left.
    p.sold = Object.keys(p.stock).filter((k) => p.stock[k] <= 0)
    delete p.stock
  }
  const pay = methods(s)
  return { products, shop: { open: s.open && pay.length > 0, pay, shipping: s.shipping, freeOver: s.freeOver, email: s.email, shippingPolicy: s.shippingPolicy, returnsPolicy: s.returnsPolicy, termsPolicy: s.termsPolicy } }
}

/* Orders */
function readLines(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > 40) throw new Problem('Your bag is empty.')
  const lines = new Map()
  for (const l of raw) {
    const line = { id: text(l?.id, 80, 'Product'), print: text(l?.print, 20), size: text(l?.size, 20, 'Size'), n: whole(l?.n, 1, 20, 'Quantity') }
    const key = `${line.id}|${line.print}|${line.size}`
    if (lines.has(key)) lines.get(key).n += line.n
    else lines.set(key, line)
  }
  // Products are always locked in the same order, so two orders can't block each other.
  return [...lines.values()].sort((a, b) => (a.id < b.id ? -1 : 1))
}
async function price(q, lines, code, lock = '') {
  const found = new Map((await q(`select * from products where active and id = any($1) order by id ${lock}`, [lines.map((l) => l.id)])).map((p) => [p.id, p]))
  const items = lines.map((l) => {
    const p = found.get(l.id)
    if (!p || !p.sizes.includes(l.size) || (p.prints.length ? !p.prints.includes(l.print) : l.print !== 'plain')) throw new Problem('Something in your bag is no longer sold. Remove it and try again.', 409)
    return { ...l, name: p.name, price: p.price, key: `${l.print}.${l.size}` }
  })
  const subtotal = items.reduce((sum, i) => sum + i.price * i.n, 0)
  let discount = 0
  if (code) {
    const [d] = await q(`select * from discounts where code = $1 and active and (ends is null or ends >= (now() at time zone 'Asia/Kolkata')::date) ${lock}`, [code])
    if (!d || (d.max_uses !== null && d.used >= d.max_uses)) throw new Problem('That discount code doesn’t work.')
    if (subtotal < d.minimum) throw new Problem(`That code needs an order of ₹${d.minimum.toLocaleString('en-IN')} or more.`)
    discount = Math.min(subtotal, d.kind === 'percent' ? Math.round((subtotal * d.value) / 100) : d.value)
  }
  const s = await settings(q)
  const shipping = s.freeOver && subtotal - discount >= s.freeOver ? 0 : s.shipping
  return { items, found, subtotal, discount, shipping, total: subtotal - discount + shipping, s }
}
const readCode = (raw) => text(raw, 40).toUpperCase()

export async function quote(body) {
  const { subtotal, discount, shipping, total } = await price(rows, readLines(body.items), readCode(body.code))
  return { subtotal, discount, shipping, total }
}

const STATES = new Set('Andaman and Nicobar Islands,Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chandigarh,Chhattisgarh,Dadra and Nagar Haveli and Daman and Diu,Delhi,Goa,Gujarat,Haryana,Himachal Pradesh,Jammu and Kashmir,Jharkhand,Karnataka,Kerala,Ladakh,Lakshadweep,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Puducherry,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal'.split(','))
const readEmail = (raw) => { const e = text(raw, 120, 'Email'); if (!/^[^\s@|]+@[^\s@|]+\.[^\s@|]+$/.test(e)) throw new Problem('Check the email address.'); return e }
function readCustomer(c = {}) {
  const phone = text(c.phone, 20, 'Phone number').replace(/[\s-]/g, '').replace(/^(\+91|0)(?=\d{10}$)/, '')
  if (!/^[6-9]\d{9}$/.test(phone)) throw new Problem('Enter a 10-digit Indian mobile number.')
  const pin = text(c.pin, 6, 'PIN code')
  if (!/^[1-9]\d{5}$/.test(pin)) throw new Problem('Enter a 6-digit PIN code.')
  if (!STATES.has(c.state)) throw new Problem('Choose your state.')
  return { name: text(c.name, 80, 'Name'), phone, email: readEmail(c.email), address: text(c.address, 300, 'Address'), city: text(c.city, 80, 'City'), state: c.state, pin, note: text(c.note, 300) }
}

export async function placeOrder(body, ip, site) {
  await limit('order:' + ip, 12, 60)
  const ref = text(body.ref, 60, 'Order reference'), customer = readCustomer(body.customer), lines = readLines(body.items), code = readCode(body.code)
  await releaseStale().catch(() => {})
  const answer = (o) => ({ token: o.token, number: o.number, ...(o.payment === 'payu' && !o.paid && o.status === 'unpaid' ? { payu: paymentForm(o, site) } : {}) })
  // A second tap on the button finds the first tap's order.
  const again = async () => (await rows('select * from orders where ref = $1', [ref]))[0]
  const earlier = await again()
  if (earlier) return answer(earlier)
  try {
    return await transaction(async (q) => {
      const p = await price(q, lines, code, 'for update')
      if (!p.s.open) throw new Problem('Orders are not open right now.', 409)
      if (!methods(p.s).includes(body.payment)) throw new Problem('Choose how to pay.')
      if (whole(body.total, 0, 1e8, 'Total') !== p.total) throw new Problem('A price has changed since you opened this page. Check the new total and try again.', 409)
      if (p.total === 0 && body.payment === 'payu') throw new Problem('There is nothing to pay online. Choose cash on delivery.')
      for (const i of p.items) {
        const stock = p.found.get(i.id).stock
        if (!(i.key in stock)) continue
        if (stock[i.key] < i.n) throw new Problem(stock[i.key] > 0 ? `Only ${stock[i.key]} left of ${i.name} in ${i.size}.` : `${i.name} in ${i.size} has just sold out.`, 409)
        stock[i.key] -= i.n
      }
      for (const product of p.found.values()) await q('update products set stock = $2 where id = $1', [product.id, product.stock])
      if (code) await q('update discounts set used = used + 1 where code = $1', [code])
      const [order] = await q(`insert into orders (token, ref, status, payment, items, subtotal, discount, code, shipping, total, customer, txnid) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning *`,
        [token(), ref, body.payment === 'payu' ? 'unpaid' : 'new', body.payment, JSON.stringify(p.items), p.subtotal, p.discount, code, p.shipping, p.total, customer, body.payment === 'payu' ? 'rw' + crypto.randomBytes(10).toString('hex') : null])
      return answer(order)
    })
  } catch (error) {
    const first = error.code === '23505' && (await again())
    if (first) return answer(first)
    throw error
  }
}

// Cancelling puts counted stock and the discount code back, once.
export async function cancel(q, order, note = '') {
  for (const id of [...new Set(order.items.map((i) => i.id))].sort()) {
    const [p] = await q('select stock from products where id = $1 for update', [id])
    if (!p) continue
    for (const i of order.items) if (i.id === id && i.key in p.stock) p.stock[i.key] += i.n
    await q('update products set stock = $2 where id = $1', [id, p.stock])
  }
  if (order.code) await q('update discounts set used = greatest(0, used - 1) where code = $1', [order.code])
  await q(`update orders set status = 'cancelled', note = trim(note || ' ' || $2) where number = $1`, [order.number, note])
}

// Settles an online payment using PayU's own record of it.
async function settle(txnid, giveUp) {
  const t = await paymentStatus(txnid)
  return transaction(async (q) => {
    const [o] = await q('select * from orders where txnid = $1 for update', [txnid])
    if (!o || o.paid) return o
    if (t?.status === 'success') {
      const right = Math.abs(Number(t.transaction_amount ?? t.amt) - o.total) < 0.01
      const note = !right ? `PayU received a different amount (${Number(t.transaction_amount ?? t.amt)}). Check it before sending.` : o.status === 'cancelled' ? 'Paid after it was cancelled. Check stock before sending.' : ''
      await q(`update orders set paid = true, status = 'new', payu_id = $2, note = trim(note || ' ' || $3) where number = $1`, [o.number, String(t.mihpayid ?? ''), note])
    } else if (o.status === 'unpaid' && (giveUp || ['failure', 'failed'].includes(t?.status))) await cancel(q, o, 'Payment not completed.')
    return o
  })
}
export async function payuReturn(form) {
  if (!genuine(form)) throw new Problem('That payment message could not be checked.', 403)
  const [order] = await rows('select token from orders where txnid = $1', [form.txnid])
  if (!order) throw new Problem('No such order.', 404)
  await settle(form.txnid, false).catch((e) => console.error('PayU check failed', e.message))
  return order.token
}
// Gives back stock held by online payments nobody finished.
export async function releaseStale() {
  if (!payuReady()) return
  const stale = await rows(`select txnid from orders where status = 'unpaid' and created < now() - interval '45 minutes' order by created limit 3`)
  await Promise.all(stale.map((o) => settle(o.txnid, true).catch((e) => console.error('PayU check failed', e.message))))
}

export async function viewOrder(id) {
  const find = async () => (await rows('select number, status, payment, paid, items, subtotal, discount, code, shipping, total, courier, tracking, created, txnid, customer from orders where token = $1', [text(id, 60, 'Order')]))[0]
  let o = await find()
  if (!o) throw new Problem('That order was not found.', 404)
  if (o.status === 'unpaid' && payuReady()) { await settle(o.txnid, false).catch(() => {}); o = await find() }
  const { txnid, customer, ...rest } = o
  return { ...rest, name: customer.name.split(' ')[0], city: customer.city }
}
export async function trackOrder(body, ip) {
  await limit('track:' + ip, 15, 15)
  const phone = text(body.phone, 20, 'Phone number').replace(/\D/g, '').slice(-10)
  const [o] = await rows(`select token from orders where number = $1 and customer->>'phone' = $2`, [whole(body.number, 1, 2e9, 'Order number'), phone])
  if (!o) throw new Problem('No order matches that number and phone.', 404)
  return o
}

/* Messages and pictures */
const KINDS = [['image/png', '89504e47'], ['image/jpeg', 'ffd8ff'], ['image/webp', '52494646']]
export async function saveImage(data, secret) {
  const mime = KINDS.find(([, start]) => data.subarray(0, 4).toString('hex').startsWith(start))?.[0]
  if (!mime || (mime === 'image/webp' && data.subarray(8, 12).toString() !== 'WEBP')) throw new Problem('Use a PNG, JPG or WebP picture.')
  const id = token()
  await rows('insert into images (id, mime, data, private) values ($1,$2,$3,$4)', [id, mime, data, secret])
  return { id }
}
export async function message(body, ip) {
  await limit('message:' + ip, 6, 60)
  const kind = body.kind === 'custom' ? 'custom' : 'question'
  const fields = Object.entries(body.fields ?? {}).slice(0, 8).map(([k, v]) => [text(k, 40, 'Field'), text(String(v ?? ''), 3000)])
  const name = text(body.name, 80, 'Name'), email = readEmail(body.email)
  let image = null
  if (kind === 'custom' && body.image) {
    const data = Buffer.from(text(body.image, 2e6), 'base64')
    image = (await saveImage(data, true)).id
  }
  await rows('insert into messages (kind, name, email, body, image) values ($1,$2,$3,$4,$5)', [kind, name, email, JSON.stringify(fields), image])
  return { sent: true }
}
