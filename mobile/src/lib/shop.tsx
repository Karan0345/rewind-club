import AsyncStorage from "@react-native-async-storage/async-storage"
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { AppState } from "react-native"

import { Catalogue, getCatalogue, Line, Product } from "@/lib/api"

const SAVED = "catalogue", BAG = "bag", ORDERS = "orders", DETAILS = "details"
type SavedOrder = { token: string; number: number; placed: string }
type Value = {
  data: Catalogue | null
  error: string
  refresh: () => Promise<void>
  find: (id: string) => Product | undefined
  bag: Line[]
  count: number
  add: (line: Omit<Line, "n">) => void
  change: (line: Line, n: number) => void
  empty: () => void
  orders: SavedOrder[]
  keepOrder: (token: string, number: number) => void
}
const Context = createContext<Value | null>(null)
export const useShop = () => useContext(Context)!
const same = (a: Omit<Line, "n">, b: Omit<Line, "n">) => a.id === b.id && a.print === b.print && a.size === b.size
const read = async <T,>(key: string, otherwise: T): Promise<T> => JSON.parse((await AsyncStorage.getItem(key).catch(() => null)) ?? "null") ?? otherwise
const write = (key: string, value: unknown) => void AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {})
/** Delivery details from the last order, kept only on this phone. */
export const savedDetails = () => read<Record<string, string>>(DETAILS, {})
export const keepDetails = (d: Record<string, string>) => write(DETAILS, d)

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Catalogue | null>(null)
  const [error, setError] = useState("")
  const [saved, setBag] = useState<Line[] | null>(null)
  const [orders, setOrders] = useState<SavedOrder[]>([])

  const refresh = useCallback(async () => {
    try {
      const fresh = await getCatalogue()
      setData(fresh)
      setError("")
      write(SAVED, fresh)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  useEffect(() => {
    // Last time's products show at once, then today's replace them.
    read<Catalogue | null>(SAVED, null).then((old) => old && setData((now) => now ?? old))
    read<Line[]>(BAG, []).then((old) => setBag((now) => now ?? old))
    read<SavedOrder[]>(ORDERS, []).then(setOrders)
    const first = setTimeout(refresh, 0)
    const back = AppState.addEventListener("change", (s) => s === "active" && refresh())
    return () => {
      clearTimeout(first)
      back.remove()
    }
  }, [refresh])
  useEffect(() => {
    if (saved) write(BAG, saved)
  }, [saved])

  const value = useMemo<Value>(() => {
    const find = (id: string) => data?.products.find((p) => p.id === id)
    // Lines whose product, print or size is no longer sold drop out.
    const bag = (saved ?? []).filter((l) => {
      const p = find(l.id)
      return p && p.sizes.includes(l.size) && (p.prints.length ? p.prints.includes(l.print) : l.print === "plain")
    })
    return {
      data, error, refresh, find, bag, orders,
      count: bag.reduce((sum, l) => sum + l.n, 0),
      add: (line) => setBag((now) => (now?.some((l) => same(l, line)) ? now.map((l) => (same(l, line) ? { ...l, n: Math.min(20, l.n + 1) } : l)) : [...(now ?? []), { ...line, n: 1 }])),
      change: (line, n) => setBag((now) => (now ?? []).flatMap((l) => (!same(l, line) ? [l] : n > 0 ? [{ ...l, n: Math.min(20, n) }] : []))),
      empty: () => setBag([]),
      keepOrder: (token, number) =>
        setOrders((now) => {
          if (now.some((o) => o.token === token)) return now
          const next = [{ token, number, placed: new Date().toISOString() }, ...now].slice(0, 50)
          write(ORDERS, next)
          return next
        }),
    }
  }, [data, error, refresh, saved, orders])
  return <Context.Provider value={value}>{children}</Context.Provider>
}
