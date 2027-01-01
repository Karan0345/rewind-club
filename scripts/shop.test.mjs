// Needs an empty test database: DATABASE_URL=postgres://127.0.0.1:55432/postgres npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import crypto from 'node:crypto'
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL || '')) throw new Error('Tests only run on a local database.')
Object.assign(process.env, { PAYU_MERCHANT_KEY: 'testkey', PAYU_MERCHANT_SALT: 'testsalt' })
const { db, rows, SCHEMA } = await import('../api/_db.js')
const { digest } = await import('../api/_admin.js')
const { default: handler } = await import('../api/index.js')

const server = http.createServer(handler)
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const site = `http://127.0.0.1:${server.address().port}`
let cookie = ''
async function call(method, path, body, headers = {}) {
  const r = await fetch(`${site}/api/${path}`, { method, redirect: 'manual', headers: { Origin: site, Cookie: cookie, ...headers }, body: body === undefined || body instanceof Buffer || body instanceof URLSearchParams ? body : JSON.stringify(body) })
  const type = r.headers.get('content-type') || ''
  return { status: r.status, headers: r.headers, body: type.includes('json') ? await r.json() : await r.arrayBuffer() }
}
const customer = { name: 'Asha Rao', phone: '+91 98765 43210', email: 'asha@example.com', address: '1 MG Road', city: 'Pune', state: 'Maharashtra', pin: '411001' }
const order = (over = {}) => ({ ref: crypto.randomUUID(), customer, items: [{ id: 'shirt', print: 'fish', size: 'M', n: 1 }], payment: 'cod', total: 1050, ...over })
const stock = async () => (await rows("select stock from products where id = 'shirt'"))[0].stock['fish.M']
const product = { name: 'Shirt', type: 'Tops', about: '<b>x</b>', price: 1000, shape: 'shirt', prints: ['fish'], sizes: ['S', 'M'], photos: [], rail: 'top', active: true, sort: 0 }
const shopOpen = { open: true, cod: true, payu: true, shipping: 50, freeOver: 3000, email: 'a@b.co', shippingPolicy: 'x', returnsPolicy: 'y', termsPolicy: '' }
// Stands in for PayU's own record of each payment.
const realFetch = fetch, payu = {}
globalThis.fetch = (url, o) => String(url).includes('payu.in') ? Promise.resolve({ json: async () => ({ transaction_details: { [o.body.get('var1')]: payu[o.body.get('var1')] } }) }) : realFetch(url, o)
const signed = (f) => ({ ...f, hash: crypto.createHash('sha512').update(['testsalt', f.status, '', '', '', '', '', '', '', '', '', f.udf1, f.email, f.firstname, f.productinfo, f.amount, f.txnid, 'testkey'].join('|')).digest('hex') })

test.before(async () => {
  await db().query('drop schema public cascade; create schema public')
  await db().query(SCHEMA)
  await rows(`insert into admin (id, setup, setup_ends) values (1, $1, now() + interval '1 hour')`, [digest('link')])
})
test.after(async () => { server.close(); await db().end() })
test.beforeEach(() => rows('delete from hits'))

test('admin needs a password, and the setup link works once', async () => {
  for (const [m, p] of [['GET', 'admin'], ['PUT', 'admin/product'], ['PUT', 'admin/settings'], ['DELETE', 'admin/product'], ['POST', 'admin/photo'], ['POST', 'admin/password']]) assert.equal((await call(m, p, m === 'GET' ? undefined : {})).status, 401, p)
  assert.equal((await call('POST', 'admin/login', { password: '' })).status, 401)
  assert.equal((await call('POST', 'admin/setup', { key: 'link', password: 'short' })).status, 400)
  assert.equal((await call('POST', 'admin/setup', { key: 'wrong', password: 'a long test password' })).status, 403)
  const ok = await call('POST', 'admin/setup', { key: 'link', password: 'a long test password' })
  assert.equal(ok.status, 200)
  assert.match(ok.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/)
  cookie = ok.headers.get('set-cookie').split(';')[0]
  assert.equal((await call('POST', 'admin/setup', { key: 'link', password: 'another long password' })).status, 403)
  assert.equal((await call('GET', 'admin')).status, 200)
  for (const from of ['https://evil.example', 'null', '']) assert.equal((await call('PUT', 'admin/settings', {}, { Origin: from })).status, 403, from)
  assert.equal((await call('POST', 'quote', {}, { Origin: 'https://evil.example' })).status, 403)
  // The phone app sends no origin, and gets as far as the bag check.
  assert.equal((await call('POST', 'quote', {}, { Origin: '' })).body.error, 'Your bag is empty.')
})
test('guessing passwords gets blocked', async () => {
  let last
  for (let i = 0; i < 9; i++) last = await call('POST', 'admin/login', { password: 'guess' + i })
  assert.equal(last.status, 429)
})
test('orders stay closed until the shop is ready', async () => {
  assert.equal((await call('PUT', 'admin/product', product)).status, 200)
  assert.equal((await call('PUT', 'admin/product', product)).status, 409)
  assert.equal((await call('POST', 'orders', order({ total: 1000 }))).status, 409)
  assert.equal((await call('PUT', 'admin/settings', { ...shopOpen, cod: false, payu: false })).status, 400)
  assert.equal((await call('PUT', 'admin/settings', { ...shopOpen, returnsPolicy: '' })).status, 400)
  assert.equal((await call('PUT', 'admin/settings', shopOpen)).status, 200)
  const c = (await call('GET', 'catalogue')).body
  assert.equal(c.shop.open, true)
  assert.equal('stock' in c.products[0], false)
})
test('the server sets the price', async () => {
  assert.equal((await call('POST', 'orders', order({ total: 1 }))).status, 409)
  for (const bad of [{ n: 0 }, { n: -1 }, { n: 1.5 }, { size: 'XXL' }, { print: 'star' }, { id: 'nope' }]) assert.notEqual((await call('POST', 'orders', order({ items: [{ ...order().items[0], ...bad }] }))).status, 200, JSON.stringify(bad))
  for (const bad of [{ phone: '123' }, { pin: '0123' }, { state: 'Mars' }, { email: 'x' }, { address: '' }]) assert.equal((await call('POST', 'orders', order({ customer: { ...customer, ...bad } }))).status, 400)
})
test('the last piece is sold once, and a double tap makes one order', async () => {
  await call('PUT', 'admin/product', { ...product, id: 'shirt', stock: { 'fish.M': { from: null, to: 2 } } })
  const same = order()
  const twice = await Promise.all([call('POST', 'orders', same), call('POST', 'orders', same)])
  assert.deepEqual(twice.map((r) => r.status), [200, 200])
  assert.equal(twice[0].body.number, twice[1].body.number)
  assert.equal(await stock(), 1)
  const race = await Promise.all(Array.from({ length: 6 }, () => call('POST', 'orders', order())))
  assert.equal(race.filter((r) => r.status === 200).length, 1)
  assert.equal(await stock(), 0)
  assert.deepEqual((await call('GET', 'catalogue')).body.products[0].sold, ['fish.M'])
})
test('cancelling puts stock back once, and edits keep new orders', async () => {
  const { number } = (await rows('select number from orders order by number desc limit 1'))[0]
  const o = { number, status: 'cancelled', courier: '', tracking: '', note: '' }
  assert.equal((await call('PUT', 'admin/order', o)).status, 200)
  assert.equal((await call('PUT', 'admin/order', o)).status, 200)
  assert.equal(await stock(), 1)
  assert.equal((await call('PUT', 'admin/order', { ...o, status: 'packed' })).status, 409)
  // The owner opened the form at 1 and types 10, but one sold in between.
  await call('POST', 'orders', order())
  await call('PUT', 'admin/product', { ...product, id: 'shirt', stock: { 'fish.M': { from: 1, to: 10 } } })
  assert.equal(await stock(), 9)
})
test('discounts follow their rules', async () => {
  await call('PUT', 'admin/discount', { code: 'welcome10', kind: 'percent', value: 10, minimum: 500, maxUses: 1, ends: '', active: true })
  await call('PUT', 'admin/discount', { code: 'OLD', kind: 'flat', value: 50, ends: '2020-01-01', active: true })
  assert.equal((await call('PUT', 'admin/discount', { code: 'X', kind: 'percent', value: 101, active: true })).status, 400)
  const items = order().items
  assert.deepEqual((await call('POST', 'quote', { items, code: 'Welcome10' })).body, { subtotal: 1000, discount: 100, shipping: 50, total: 950 })
  assert.equal((await call('POST', 'quote', { items, code: 'old' })).status, 400)
  const both = await Promise.all([1, 2].map(() => call('POST', 'orders', order({ code: 'welcome10', total: 950 }))))
  assert.equal(both.filter((r) => r.status === 200).length, 1)
  assert.equal((await call('POST', 'quote', { items: [{ ...items[0], n: 3 }] })).body.shipping, 0)
})
test('a product with no prints can be bought', async () => {
  await call('PUT', 'admin/product', { ...product, name: 'Plain cap', prints: [], sizes: ['One size'] })
  const items = [{ id: 'plain-cap', print: 'plain', size: 'One size', n: 1 }]
  assert.equal((await call('POST', 'orders', order({ items }))).status, 200)
  assert.equal((await call('POST', 'orders', order({ items: [{ ...items[0], print: 'fish' }] }))).status, 409)
})
test('online payments must be real', async () => {
  const before = await stock()
  const o = (await call('POST', 'orders', order({ payment: 'payu' }))).body
  const f = o.payu.fields
  // The hash has to match PayU's documented order, with five empty places before the salt.
  assert.equal(f.hash, crypto.createHash('sha512').update(`testkey|${f.txnid}|1050.00|${f.productinfo}|${f.firstname}|${f.email}|${f.udf1}||||||||||testsalt`).digest('hex'))
  const reply = { status: 'success', txnid: f.txnid, amount: f.amount, productinfo: f.productinfo, firstname: f.firstname, email: f.email, udf1: f.udf1 }
  const post = (r) => call('POST', 'payu', new URLSearchParams(r), { Origin: 'https://secure.payu.in' })
  assert.equal((await post({ ...reply, hash: 'f'.repeat(128) })).status, 403)
  assert.equal((await call('GET', 'orders/' + o.token)).body.paid, false)
  payu[f.txnid] = { status: 'success', transaction_amount: '1050.00', mihpayid: '42' }
  const back = await post(signed(reply))
  assert.equal(back.status, 303)
  assert.equal(back.headers.get('location'), '/#/order/' + o.token)
  const seen = (await call('GET', 'orders/' + o.token)).body
  assert.equal(seen.paid, true)
  assert.equal(seen.status, 'new')
  for (const hidden of ['customer', 'txnid', 'note']) assert.equal(hidden in seen, false)
  // A failed payment gives its stock back.
  const second = (await call('POST', 'orders', order({ payment: 'payu' }))).body
  const txn = second.payu.fields.txnid
  assert.equal(await stock(), before - 2)
  payu[txn] = { status: 'failure' }
  await post(signed({ ...reply, status: 'failure', txnid: txn, udf1: second.token, productinfo: second.payu.fields.productinfo }))
  assert.equal(await stock(), before - 1)
  // So does one nobody finished.
  const third = (await call('POST', 'orders', order({ payment: 'payu' }))).body
  await rows("update orders set created = now() - interval '1 hour' where token = $1", [third.token])
  await call('GET', 'admin')
  assert.equal(await stock(), before - 1)
  // Too little paid is flagged, not hidden.
  const fourth = (await call('POST', 'orders', order({ payment: 'payu' }))).body
  payu[fourth.payu.fields.txnid] = { status: 'success', transaction_amount: '1.00' }
  await call('GET', 'orders/' + fourth.token)
  assert.match((await rows('select note from orders where token = $1', [fourth.token]))[0].note, /different amount/)
})
test('tracking needs the right phone, and cash orders are paid on delivery', async () => {
  const o = (await call('POST', 'orders', order())).body
  assert.equal((await call('POST', 'track', { number: o.number, phone: '9000000000' })).status, 404)
  assert.equal((await call('POST', 'track', { number: String(o.number), phone: '98765 43210' })).body.token, o.token)
  await call('PUT', 'admin/order', { number: o.number, status: 'delivered', courier: 'Delhivery', tracking: 'AB1', note: '' })
  const seen = (await call('GET', 'orders/' + o.token)).body
  assert.equal(seen.paid, true)
  assert.equal(seen.tracking, 'AB1')
})
test('pictures are checked, and customers’ pictures stay private', async () => {
  const png = Buffer.from('89504e470d0a1a0a0000', 'hex')
  assert.equal((await call('POST', 'admin/photo', Buffer.from('<svg onload=alert(1)>'))).status, 400)
  const { id } = (await call('POST', 'admin/photo', png)).body
  assert.equal((await call('GET', 'image/' + id)).headers.get('content-type'), 'image/png')
  assert.equal((await call('POST', 'messages', { kind: 'custom', name: 'A', email: 'a@b.co', fields: { Idea: 'x' }, image: png.toString('base64') })).status, 200)
  const [m] = (await call('GET', 'admin')).body.messages
  assert.equal((await call('GET', 'image/' + m.image)).status, 200)
  assert.equal((await call('GET', 'image/' + m.image, undefined, { Cookie: '' })).status, 404)
})
