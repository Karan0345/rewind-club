// PayU India hosted checkout, as used by the Karme Club store.
import crypto from 'node:crypto'

const LIVE = () => process.env.PAYU_MODE === 'live'
const key = () => process.env.PAYU_MERCHANT_KEY
const salt = () => process.env.PAYU_MERCHANT_SALT
export const payuReady = () => Boolean(key() && salt())
export const sha512 = (text) => crypto.createHash('sha512').update(text).digest('hex')

export function paymentForm(order, site) {
  // PayU signs these with "|" between them, so the values can't contain one.
  const clean = (text, max) => String(text).replace(/[|<>"'\\]/g, ' ').trim().slice(0, max)
  const f = { key: key(), txnid: order.txnid, amount: order.total.toFixed(2), productinfo: `Rewind Club order ${order.number}`, firstname: clean(order.customer.name, 60) || 'Customer',
    email: clean(order.customer.email, 100), phone: order.customer.phone, udf1: order.token, surl: `${site}/api/payu`, furl: `${site}/api/payu` }
  f.hash = sha512([f.key, f.txnid, f.amount, f.productinfo, f.firstname, f.email, f.udf1, '', '', '', '', '', '', '', '', '', salt()].join('|'))
  return { action: LIVE() ? 'https://secure.payu.in/_payment' : 'https://test.payu.in/_payment', fields: f }
}

// Proves a message really came from PayU, so nobody can fake a payment.
export function genuine(p) {
  const v = (name) => p[name] ?? ''
  const parts = [salt(), v('status'), '', '', '', '', '', v('udf5'), v('udf4'), v('udf3'), v('udf2'), v('udf1'), v('email'), v('firstname'), v('productinfo'), v('amount'), v('txnid'), key()]
  if (p.additionalCharges) parts.unshift(p.additionalCharges)
  const expected = Buffer.from(sha512(parts.join('|'))), received = Buffer.from(String(v('hash')).toLowerCase())
  return payuReady() && received.length === expected.length && crypto.timingSafeEqual(received, expected)
}

// Asks PayU itself what happened to a payment.
export async function paymentStatus(txnid) {
  const command = 'verify_payment'
  const reply = await fetch(LIVE() ? 'https://info.payu.in/merchant/postservice.php?form=2' : 'https://test.payu.in/merchant/postservice.php?form=2', {
    method: 'POST', signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({ key: key(), command, var1: txnid, hash: sha512([key(), command, txnid, salt()].join('|')) }),
  })
  return (await reply.json())?.transaction_details?.[txnid] ?? null
}
