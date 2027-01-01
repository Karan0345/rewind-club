// What the owner can do, behind the password.
import crypto from 'node:crypto'
import { promisify } from 'node:util'
import { rows, transaction } from './_db.js'
import { cancel, limit, Problem, releaseStale, saveImage, settings, text, whole } from './_shop.js'
import { payuReady } from './_payu.js'

const scrypt = promisify(crypto.scrypt)
export const digest = (value) => crypto.createHash('sha256').update(String(value)).digest('hex')
const hash = async (password, salt = crypto.randomBytes(16).toString('hex')) => `${salt}:${(await scrypt(password, salt, 64)).toString('hex')}`
async function matches(password, stored) {
  const fresh = Buffer.from(await hash(password, (stored || 'none:').split(':')[0]))
  const saved = Buffer.from(stored || '')
  return fresh.length === saved.length && crypto.timingSafeEqual(fresh, saved)
}
const readPassword = (value) => { if (typeof value !== 'string' || value.length < 10 || value.length > 200) throw new Problem('Use a password of at least 10 characters.'); return value }
async function session() {
  const token = crypto.randomBytes(32).toString('base64url')
  await rows(`insert into sessions (token, ends) values ($1, now() + interval '14 days')`, [digest(token)])
  await rows('delete from sessions where ends < now()')
  return token
}
export const signedIn = async (token) => Boolean(token && (await rows('select 1 from sessions where token = $1 and ends > now()', [digest(token)])).length)
export async function signIn(body, ip) {
  await limit('login:' + ip, 8, 15)
  const [a] = await rows('select password from admin where id = 1')
  if (!(await matches(String(body.password ?? '').slice(0, 200), a?.password))) throw new Problem('That password is not right.', 401)
  return session()
}
// The one-time link made by scripts/setup.mjs lets the owner choose a password.
export async function setUp(body, ip) {
  await limit('setup:' + ip, 10, 15)
  const password = await hash(readPassword(body.password))
  const done = await rows('update admin set password = $2, setup = null, setup_ends = null where id = 1 and setup = $1 and setup_ends > now() returning 1', [digest(body.key), password])
  if (!done.length) throw new Problem('This link has been used or has run out.', 403)
  await rows('delete from sessions')
  return session()
}
export async function changePassword(body, ip) {
  await limit('login:' + ip, 8, 15)
  const next = readPassword(body.password)
  const [a] = await rows('select password from admin where id = 1')
  if (!(await matches(String(body.current ?? '').slice(0, 200), a?.password))) throw new Problem('Your current password is not right.', 401)
  await rows('update admin set password = $1 where id = 1', [await hash(next)])
  await rows('delete from sessions')
  return session()
}
export const signOut = (token) => rows('delete from sessions where token = $1', [digest(token)])

export async function everything() {
  await releaseStale().catch(() => {})
  const [orders, products, discounts, messages, s, [stats]] = await Promise.all([
    rows('select number, token, status, payment, paid, items, subtotal, discount, code, shipping, total, customer, courier, tracking, note, payu_id, created from orders order by number desc limit 500'),
    rows('select * from products order by sort, name'),
    rows(`select code, kind, value, minimum, max_uses as "maxUses", used, to_char(ends, 'YYYY-MM-DD') as ends, active from discounts order by code`),
    rows('select * from messages order by id desc limit 300'),
    settings(),
    rows(`select count(*) filter (where status = 'new') as waiting, count(*) filter (where status not in ('cancelled', 'unpaid') and created > now() - interval '30 days') as orders,
      coalesce(sum(total) filter (where status not in ('cancelled', 'unpaid') and created > now() - interval '30 days'), 0) as sales from orders`),
  ])
  return { orders, products, discounts, messages, settings: s, stats, payuReady: payuReady() }
}

const PRINTS = ['fish', 'dance', 'star', 'feather'], SHAPES = ['', 'shirt', 'tee', 'kurta', 'bomber', 'trousers', 'flares', 'skirt', 'dress', 'dupatta']
const list = (value, max, name) => { if (!Array.isArray(value) || value.length > max) throw new Problem(`Check the ${name}.`); return [...new Set(value)] }
export async function saveProduct(b) {
  const name = text(b.name, 80, 'Name')
  const id = b.id ? text(b.id, 80) : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  if (!/^[a-z0-9-]+$/.test(id)) throw new Problem('Use some letters or numbers in the name.')
  const prints = list(b.prints, 4, 'prints'), sizes = list(b.sizes, 15, 'sizes').map((s) => text(s, 20, 'Size')), photos = list(b.photos, 8, 'photos').map((p) => text(p, 40, 'Photo'))
  if (!prints.every((p) => PRINTS.includes(p)) || !SHAPES.includes(b.shape) || !['', 'top', 'bottom'].includes(b.rail)) throw new Problem('Check the prints and drawing.')
  if (!sizes.length || sizes.some((s) => /[.|"<>]/.test(s))) throw new Problem('Add at least one size, using letters and numbers.')
  if (!photos.length && !b.shape) throw new Problem('Add a photo or choose a drawing.')
  const keys = new Set((prints.length ? prints : ['plain']).flatMap((p) => sizes.map((s) => `${p}.${s}`)))
  const fields = [id, name, text(b.type, 30, 'Category'), text(b.about, 1000), whole(b.price, 1, 1e6, 'Price'), b.shape, JSON.stringify(prints), JSON.stringify(sizes), JSON.stringify(photos), b.rail, b.active === true, whole(b.sort ?? 0, 0, 9999, 'Position')]
  return transaction(async (q) => {
    const [old] = await q('select stock from products where id = $1 for update', [id])
    if (old && !b.id) throw new Problem('There is already a product with that name.', 409)
    if (!old && b.id) throw new Problem('That product was deleted.', 404)
    const stock = Object.fromEntries(Object.entries(old?.stock ?? {}).filter(([k]) => keys.has(k)))
    // Stock arrives as changes, so orders placed while the form was open still count.
    for (const [key, change] of Object.entries(b.stock ?? {})) {
      if (!keys.has(key)) continue
      const from = change.from === null ? null : whole(change.from, 0, 99999, 'Stock'), to = change.to === null ? null : whole(change.to, 0, 99999, 'Stock')
      if (to === null) delete stock[key]
      else stock[key] = from === null || !(key in stock) ? to : Math.max(0, stock[key] + to - from)
    }
    const [p] = await q(`insert into products (id, name, type, about, price, shape, prints, sizes, photos, rail, active, sort, stock) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      on conflict (id) do update set name=$2, type=$3, about=$4, price=$5, shape=$6, prints=$7, sizes=$8, photos=$9, rail=$10, active=$11, sort=$12, stock=$13 returning *`, [...fields, stock])
    return p
  })
}
export const deleteProduct = async (b) => { await rows('delete from products where id = $1', [text(b.id, 80, 'Product')]); return {} }
export const addPhoto = (data) => saveImage(data, false)

const STEPS = ['new', 'packed', 'shipped', 'delivered']
export async function saveOrder(b) {
  return transaction(async (q) => {
    const [o] = await q('select * from orders where number = $1 for update', [whole(b.number, 1, 2e9, 'Order')])
    if (!o) throw new Problem('That order was not found.', 404)
    if (b.status !== o.status) {
      if (o.status === 'cancelled') throw new Problem('A cancelled order can’t be reopened.', 409)
      if (b.status === 'cancelled') await cancel(q, o)
      else if (!STEPS.includes(b.status) || o.status === 'unpaid') throw new Problem('This order is still waiting for its online payment.', 409)
      // Cash on delivery is paid when it's delivered.
      else await q('update orders set status = $2, paid = paid or (payment = $3 and $2 = $4) where number = $1', [o.number, b.status, 'cod', 'delivered'])
    }
    await q('update orders set courier = $2, tracking = $3, note = $4 where number = $1', [o.number, text(b.courier, 60), text(b.tracking, 80), text(b.note, 1000)])
    return {}
  })
}
export async function saveDiscount(b) {
  const code = text(b.code, 40, 'Code').toUpperCase()
  if (!/^[A-Z0-9-]+$/.test(code)) throw new Problem('Use only letters, numbers and dashes in the code.')
  if (!['percent', 'flat'].includes(b.kind)) throw new Problem('Choose a kind of discount.')
  const ends = text(b.ends ?? '', 10)
  if (ends && !/^\d{4}-\d\d-\d\d$/.test(ends)) throw new Problem('Check the end date.')
  await rows(`insert into discounts (code, kind, value, minimum, max_uses, ends, active) values ($1,$2,$3,$4,$5,$6,$7)
    on conflict (code) do update set kind=$2, value=$3, minimum=$4, max_uses=$5, ends=$6, active=$7`,
  [code, b.kind, whole(b.value, 1, b.kind === 'percent' ? 100 : 1e6, 'Discount'), whole(b.minimum || 0, 0, 1e6, 'Minimum order'), b.maxUses ? whole(b.maxUses, 1, 1e6, 'Number of uses') : null, ends || null, b.active === true])
  return {}
}
export const deleteDiscount = async (b) => { await rows('delete from discounts where code = $1', [text(b.code, 40, 'Code')]); return {} }
export const saveMessage = async (b) => { await rows('update messages set done = $2 where id = $1', [whole(b.id, 1, 2e9, 'Message'), b.done === true]); return {} }
export const deleteMessage = async (b) => {
  const [m] = await rows('delete from messages where id = $1 returning image', [whole(b.id, 1, 2e9, 'Message')])
  if (m?.image) await rows('delete from images where id = $1', [m.image])
  return {}
}
export async function saveSettings(b) {
  const value = { open: b.open === true, cod: b.cod === true, payu: b.payu === true, shipping: whole(b.shipping || 0, 0, 1e5, 'Delivery charge'), freeOver: whole(b.freeOver || 0, 0, 1e6, 'Free delivery amount'), email: text(b.email, 120, 'Email'),
    shippingPolicy: text(b.shippingPolicy, 8000), returnsPolicy: text(b.returnsPolicy, 8000), termsPolicy: text(b.termsPolicy, 20000) }
  if (value.payu && !payuReady()) throw new Problem('Add your PayU keys in Vercel before turning PayU on.')
  if (value.open && !value.cod && !value.payu) throw new Problem('Turn on a way to pay before opening orders.')
  if (value.open && !(value.shippingPolicy && value.returnsPolicy)) throw new Problem('Write your shipping and returns pages before opening orders.')
  await rows('insert into settings (id, value) values (1, $1) on conflict (id) do update set value = $1', [value])
  return {}
}
