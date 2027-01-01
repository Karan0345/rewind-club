// Every /api address comes here (see vercel.json).
import { rows } from './_db.js'
import * as shop from './_shop.js'
import * as admin from './_admin.js'

const PUBLIC = {
  'POST quote': (r) => shop.quote(r.json()),
  'POST orders': (r) => shop.placeOrder(r.json(), r.ip, r.site),
  'POST track': (r) => shop.trackOrder(r.json(), r.ip),
  'POST messages': (r) => shop.message(r.json(), r.ip),
}
const OWNER = {
  'GET admin': () => admin.everything(),
  'PUT admin/product': (r) => admin.saveProduct(r.json()), 'DELETE admin/product': (r) => admin.deleteProduct(r.json()),
  'POST admin/photo': (r) => admin.addPhoto(r.body),
  'PUT admin/order': (r) => admin.saveOrder(r.json()),
  'PUT admin/discount': (r) => admin.saveDiscount(r.json()), 'DELETE admin/discount': (r) => admin.deleteDiscount(r.json()),
  'PUT admin/message': (r) => admin.saveMessage(r.json()), 'DELETE admin/message': (r) => admin.deleteMessage(r.json()),
  'PUT admin/settings': (r) => admin.saveSettings(r.json()),
}
const SIGN_IN = { 'POST admin/login': admin.signIn, 'POST admin/setup': admin.setUp }

async function read(req) {
  const parts = []
  let size = 0
  for await (const part of req) {
    if ((size += part.length) > 4e6) throw new shop.Problem('That is too large.', 413)
    parts.push(part)
  }
  return Buffer.concat(parts)
}

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://shop')
  const path = (url.searchParams.get('p') ?? url.pathname.replace(/^\/api\/?/, '')).replace(/^\/|\/$/g, '')
  const send = (status, value) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)) }
  res.setHeader('Cache-Control', 'no-store')
  try {
    const host = req.headers['x-forwarded-host'] || req.headers.host
    const site = `${req.headers['x-forwarded-proto'] || 'http'}://${host}`
    const secure = site.startsWith('https')
    const cookie = /(?:^|;\s*)rewind_admin=([\w-]+)/.exec(req.headers.cookie || '')?.[1]
    const keep = (token, age) => res.setHeader('Set-Cookie', `rewind_admin=${token}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`)
    const name = `${req.method} ${path}`

    if (name === 'GET catalogue') {
      const value = await shop.catalogue()
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=10, stale-while-revalidate=60')
      return send(200, value)
    }
    if (req.method === 'GET' && path.startsWith('orders/')) return send(200, await shop.viewOrder(path.slice(7)))
    if (req.method === 'GET' && path.startsWith('image/')) {
      const [image] = await rows('select mime, data, private from images where id = $1', [path.slice(6)])
      if (!image || (image.private && !(await admin.signedIn(cookie)))) return send(404, { error: 'No such picture.' })
      res.setHeader('Content-Type', image.mime)
      res.setHeader('X-Content-Type-Options', 'nosniff')
      if (!image.private) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      return res.end(image.data)
    }

    const body = req.method === 'GET' ? Buffer.alloc(0) : await read(req)
    const request = { body, site, ip: String(req.headers['x-real-ip'] || req.socket?.remoteAddress || ''), json() { try { return JSON.parse(body.toString()) ?? {} } catch { throw new shop.Problem('That request could not be read.') } } }
    // PayU sends the customer back here, and also calls it directly.
    if (name === 'POST payu') {
      const order = await shop.payuReturn(Object.fromEntries(new URLSearchParams(body.toString())))
      res.statusCode = 303
      res.setHeader('Location', `/#/order/${order}`)
      return res.end()
    }
    // Browsers always say which site a change comes from, and only this one may make them. The phone
    // app sends nothing, which is fine for customers' actions: they don't rely on being signed in.
    const from = req.headers.origin || (path.startsWith('admin') ? 'http://none' : site)
    if (req.method !== 'GET' && (!URL.canParse(from) || new URL(from).host !== host)) throw new shop.Problem('That request came from another site.', 403)
    if (PUBLIC[name]) return send(200, await PUBLIC[name](request))
    if (SIGN_IN[name]) { keep(await SIGN_IN[name](request.json(), request.ip), 1209600); return send(200, {}) }
    if (!path.startsWith('admin')) throw new shop.Problem('Not found.', 404)
    if (!(await admin.signedIn(cookie))) throw new shop.Problem('Sign in first.', 401)
    if (name === 'POST admin/logout') { await admin.signOut(cookie); keep('', 0); return send(200, {}) }
    if (name === 'POST admin/password') { keep(await admin.changePassword(request.json(), request.ip), 1209600); return send(200, {}) }
    if (!OWNER[name]) throw new shop.Problem('Not found.', 404)
    send(200, await OWNER[name](request))
  } catch (error) {
    if (!(error instanceof shop.Problem)) console.error(error)
    send(error.status || 500, { error: error instanceof shop.Problem ? error.message : 'Something went wrong on our side. Try again.' })
  }
}
