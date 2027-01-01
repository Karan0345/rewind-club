/** The shop's own server, the same one the website uses. */
export const SITE = (process.env.EXPO_PUBLIC_SITE_URL || "https://rewindclub.store").replace(/\/$/, "")

export type Product = { id: string; name: string; type: string; about: string; price: number; shape: string; prints: string[]; sizes: string[]; photos: string[]; sold: string[]; rail: "" | "top" | "bottom" }
export type Shop = { open: boolean; pay: ("payu" | "cod")[]; shipping: number; freeOver: number; email: string }
export type Catalogue = { products: Product[]; shop: Shop }
export type Line = { id: string; print: string; size: string; n: number }
export type Sums = { subtotal: number; discount: number; shipping: number; total: number }
export type Placed = { token: string; number: number; payu?: { action: string; fields: Record<string, string> } }
export type Order = Sums & { number: number; status: "unpaid" | "new" | "packed" | "shipped" | "delivered" | "cancelled"; payment: "payu" | "cod"; paid: boolean; items: (Line & { name: string; price: number })[]; courier: string; tracking: string; created: string; name: string; city: string }

async function call<T>(path: string, body?: unknown): Promise<T> {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), 20000)
  try {
    const reply = await fetch(`${SITE}/api/${path}`, { signal: stop.signal, ...(body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) }).catch(() => {
      throw new Error("The shop could not be reached. Check your connection and try again.")
    })
    const answer = await reply.json().catch(() => ({ error: "Something went wrong. Try again." }))
    if (!reply.ok) throw new Error(answer.error || "Something went wrong. Try again.")
    return answer as T
  } finally {
    clearTimeout(timer)
  }
}
export const getCatalogue = () => call<Catalogue>("catalogue")
export const getQuote = (items: Line[], code: string) => call<Sums>("quote", { items, code })
export const placeOrder = (body: unknown) => call<Placed>("orders", body)
export const getOrder = (token: string) => call<Order>("orders/" + encodeURIComponent(token))
export const trackOrder = (number: string, phone: string) => call<{ token: string }>("track", { number, phone })
export const sendMessage = (body: unknown) => call<{ sent: true }>("messages", body)

/** The print to show a product in: the one asked for, if it comes in that. */
export const inPrint = (p: Product, print?: string) => (print && p.prints.includes(print) ? print : p.prints[0] ?? "plain")
export const soldOut = (p: Product, print: string, size: string) => p.sold.includes(`${print}.${size}`)
