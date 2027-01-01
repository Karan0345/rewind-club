import { router, useLocalSearchParams } from "expo-router"
import { useCallback, useEffect, useState } from "react"
import { ActivityIndicator, RefreshControl, ScrollView, View } from "react-native"

import { SumRows } from "@/app/checkout"
import { Body, Button, styles, TextButton, Title } from "@/components/ui"
import { getOrder, Order } from "@/lib/api"
import { useShop } from "@/lib/shop"
import { colors, money, printName } from "@/lib/theme"

const STEPS = { new: "Placed", packed: "Packed", shipped: "On its way", delivered: "Delivered" }
export default function OrderScreen() {
  const { token, paying } = useLocalSearchParams<{ token: string; paying?: string }>(), { empty, keepOrder } = useShop()
  const [o, setOrder] = useState<Order | null>(null), [error, setError] = useState(""), [loading, setLoading] = useState(false)
  const load = useCallback(async () => {
    try {
      const order = await getOrder(token)
      setOrder(order)
      setError("")
      keepOrder(token, order.number)
      // The bag is only emptied once an online payment has really arrived.
      if (paying && order.paid) empty()
    } catch (e) { setError((e as Error).message) }
    // empty and keepOrder change with the shop's data, which shouldn't reload the order.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, paying])
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t) }, [load])
  if (!o) return <View style={styles.page}>{error ? <><Body>{error}</Body><Button label="Try again" onPress={load} /></> : <ActivityIndicator size="large" color={colors.pink} />}</View>
  const steps = Object.keys(STEPS) as (keyof typeof STEPS)[], at = steps.indexOf(o.status as keyof typeof STEPS), failed = o.status === "cancelled" && o.payment === "payu" && !o.paid
  const [title, text] = failed ? ["The payment didn’t go through", "This order was not placed. If money left your account, your bank or PayU will return it. Your bag is still here if you want to try again."]
    : o.status === "cancelled" ? ["This order was cancelled", o.paid ? "Write to us if you have a question about your refund." : "Nothing will be sent or charged."]
    : o.status === "unpaid" ? ["We’re waiting for your payment", "If you’ve just paid, this can take a minute. Pull down to check again."]
    : o.status === "delivered" ? [`Order ${o.number} was delivered`, "We hope you wear it a lot."]
    : [`Thank you, ${o.name}`, `Your order number is ${o.number}. You can always find it under More.`]
  return (
    <ScrollView contentContainerStyle={styles.page} refreshControl={<RefreshControl refreshing={loading} colors={[colors.pink]} onRefresh={async () => { setLoading(true); await load(); setLoading(false) }} />}>
      <Title>{title}</Title><Body>{text}</Body>
      {at >= 0 ? <View accessible accessibilityLabel={`Status: ${STEPS[steps[at]]}`} style={{ flexDirection: "row", marginVertical: 8 }}>{steps.map((s, i) => <View key={s} style={{ flex: 1, gap: 6 }}><View style={{ height: 6, backgroundColor: i <= at ? colors.teal : colors.line }} /><Body small bold={i <= at}>{STEPS[s]}</Body></View>)}</View> : null}
      {o.courier || o.tracking ? <Body selectable>Sent with {o.courier || "our courier"}{o.tracking ? `, tracking number ${o.tracking}` : ""}.</Body> : null}
      {o.items.map((i) => <View key={`${i.id}.${i.print}.${i.size}`} style={styles.between}><View style={{ flex: 1 }}><Body>{i.n} × {i.name}</Body><Body small>{[printName(i.print), i.size].filter(Boolean).join(", ")}</Body></View><Body>{money(i.price * i.n)}</Body></View>)}
      <SumRows sums={o} />
      <Body>{o.payment === "cod" ? (o.paid ? "Paid in cash." : o.status === "cancelled" ? "" : "Pay in cash when it arrives.") : o.paid ? "Paid online." : "Not paid."}</Body>
      {failed ? <Button label="Back to your bag" onPress={() => { router.dismissAll(); router.navigate("/bag") }} /> : o.status === "unpaid" ? <Button label="Check again" onPress={load} /> : <Button label="Keep shopping" onPress={() => { if (router.canDismiss()) router.dismissAll(); router.navigate("/shop") }} />}
      <TextButton label="Ask about this order" onPress={() => router.push({ pathname: "/contact", params: { order: o.number } })} />
    </ScrollView>
  )
}
