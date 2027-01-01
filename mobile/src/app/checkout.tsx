import { router } from "expo-router"
import { useCallback, useEffect, useRef, useState } from "react"
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, ScrollView, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { Body, Button, Field, Problem, styles, TextButton, Title } from "@/components/ui"
import { getQuote, placeOrder, Sums } from "@/lib/api"
import { startPayment } from "@/lib/payment"
import { keepDetails, savedDetails, useShop } from "@/lib/shop"
import { colors, money, PAGE, printName } from "@/lib/theme"

const STATES = ["Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"]
const WAYS = { payu: "Pay online: UPI, cards, netbanking or wallets", cod: "Cash on delivery" }
const newRef = () => `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`
const BLANK = { name: "", phone: "", email: "", address: "", pin: "", city: "", state: "", note: "" }
export const SumRows = ({ sums }: { sums: Sums }) => (
  <View style={{ gap: 3 }}>
    {([["Subtotal", money(sums.subtotal)], ...(sums.discount ? [["Discount", "−" + money(sums.discount)]] : []), ["Delivery", sums.shipping ? money(sums.shipping) : "Free"]] as string[][]).map(([t, v]) => <View key={t} style={styles.between}><Body>{t}</Body><Body>{v}</Body></View>)}
    <View style={styles.between}><Body bold style={{ fontSize: 20 }}>Total</Body><Body bold style={{ fontSize: 20 }}>{money(sums.total)}</Body></View>
  </View>
)

export default function Checkout() {
  const { bag, find, data, empty, keepOrder, refresh } = useShop(), safe = useSafeAreaInsets()
  const [form, setForm] = useState(BLANK), [states, setStates] = useState(false), [typed, setTyped] = useState(""), [code, setCode] = useState("")
  const [sums, setSums] = useState<Sums | null>(null), [problem, setProblem] = useState(""), [codeProblem, setCodeProblem] = useState(""), [busy, setBusy] = useState(false)
  const [way, setWay] = useState(data?.shop.pay[0] ?? "cod"), ref = useRef(newRef()), items = JSON.stringify(bag)
  const put = (key: keyof typeof BLANK) => (v: string) => setForm((f) => ({ ...f, [key]: v }))

  useEffect(() => { savedDetails().then((d) => setForm((f) => (f.name ? f : { ...f, ...d }))) }, [])
  const addUp = useCallback(async (wanted: string) => { const s = await getQuote(JSON.parse(items), wanted); setSums(s); setCode(wanted) }, [items])
  useEffect(() => {
    if (items !== "[]") getQuote(JSON.parse(items), "").then(setSums, (e) => setProblem(e.message))
  }, [items])
  if (!bag.length || !data?.shop.open) return <View style={styles.page}>{busy ? <ActivityIndicator color={colors.pink} /> : <Body>{bag.length ? "Orders are not open right now. Your bag is saved on this phone." : "Your bag is empty."}</Body>}</View>

  const order = async () => {
    setProblem("")
    if (!sums) return
    const missing = ([["name", "your name"], ["phone", "your mobile number"], ["email", "your email"], ["address", "your address"], ["pin", "your PIN code"], ["city", "your city"], ["state", "your state"]] as const).find(([k]) => !form[k].trim())
    if (missing) return setProblem(`Add ${missing[1]} to continue.`)
    setBusy(true)
    try {
      const placed = await placeOrder({ ref: ref.current, customer: form, items: bag, code, payment: way, total: sums.total })
      const { note, ...details } = form
      keepDetails(details)
      keepOrder(placed.token, placed.number)
      // A later try, after an unfinished payment, is a new order.
      ref.current = newRef()
      if (placed.payu) {
        startPayment(placed)
        setBusy(false)
        return router.push("/pay")
      }
      router.replace({ pathname: "/order/[token]", params: { token: placed.token } })
      empty()
    } catch (e) {
      setProblem((e as Error).message)
      // The price, stock or code may have changed.
      refresh()
      await addUp(code).catch(() => addUp("").catch(() => {}))
      setBusy(false)
    }
  }
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={90} style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.page, { paddingBottom: 32 + safe.bottom }]}>
        <Title size={26}>Your order</Title>
        {bag.map((l) => { const p = find(l.id)!; return <View key={`${l.id}.${l.print}.${l.size}`} style={styles.between}><View style={{ flex: 1 }}><Body>{l.n} × {p.name}</Body><Body small>{[printName(l.print), l.size].filter(Boolean).join(", ")}</Body></View><Body>{money(p.price * l.n)}</Body></View> })}
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 14 }}>
          <Field label="Discount code" value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} maxLength={40} style={{ flex: 1 }} />
          <View style={{ paddingBottom: 8 }}><TextButton label="Apply" onPress={() => { setCodeProblem(""); addUp(typed.trim()).catch((e) => setCodeProblem(e.message)) }} /></View>
        </View>
        <Problem text={codeProblem} />
        {sums ? <SumRows sums={sums} /> : <ActivityIndicator color={colors.pink} />}

        <Title size={26} style={{ marginTop: 16 }}>Where should we send it?</Title>
        <Field label="Full name" value={form.name} onChangeText={put("name")} autoComplete="name" maxLength={80} />
        <Field label="Mobile number" value={form.phone} onChangeText={put("phone")} autoComplete="tel" keyboardType="phone-pad" maxLength={20} />
        <Field label="Email" value={form.email} onChangeText={put("email")} autoComplete="email" keyboardType="email-address" autoCapitalize="none" maxLength={120} />
        <Field label="Address" value={form.address} onChangeText={put("address")} autoComplete="street-address" multiline maxLength={300} />
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Field label="PIN code" value={form.pin} onChangeText={put("pin")} autoComplete="postal-code" keyboardType="number-pad" maxLength={6} style={{ flex: 2 }} />
          <Field label="City or town" value={form.city} onChangeText={put("city")} maxLength={80} style={{ flex: 3 }} />
        </View>
        <View style={{ gap: 5 }}>
          <Body small>State</Body>
          <Pressable accessibilityRole="button" accessibilityLabel={`State, ${form.state || "not chosen"}`} onPress={() => setStates(true)} style={[styles.input, { justifyContent: "center" }]}><Body>{form.state || "Choose your state"}</Body></Pressable>
        </View>
        <Field label="Note for us, if any" value={form.note} onChangeText={put("note")} maxLength={300} />

        <Title size={26} style={{ marginTop: 16 }}>How would you like to pay?</Title>
        {data.shop.pay.map((w) => <Pressable key={w} accessibilityRole="radio" accessibilityState={{ checked: w === way }} onPress={() => setWay(w)} style={[styles.input, { justifyContent: "center", paddingVertical: 14 }, w === way && { backgroundColor: colors.gold }]}><Body bold={w === way}>{WAYS[w]}</Body></Pressable>)}
        <Problem text={problem} />
        <Button disabled={busy || !sums} onPress={order} label={busy ? "Placing your order" : !sums ? "Adding it up" : way === "payu" ? `Pay ${money(sums.total)}` : `Place order, ${money(sums.total)} on delivery`} />
      </ScrollView>
      <Modal visible={states} animationType="slide" onRequestClose={() => setStates(false)}>
        <ScrollView style={{ backgroundColor: colors.lime }} contentContainerStyle={{ paddingTop: safe.top + 14, paddingBottom: safe.bottom + 20 }}>
          <View style={[styles.between, { paddingHorizontal: PAGE, paddingBottom: 10 }]}><Title size={26}>Your state</Title><TextButton label="Close" onPress={() => setStates(false)} /></View>
          {STATES.map((s) => <Pressable key={s} accessibilityRole="button" onPress={() => { put("state")(s); setStates(false) }} style={{ minHeight: 50, justifyContent: "center", paddingHorizontal: PAGE, borderBottomWidth: 1, borderColor: colors.line, backgroundColor: s === form.state ? colors.gold : undefined }}><Body>{s}</Body></Pressable>)}
        </ScrollView>
      </Modal>
    </KeyboardAvoidingView>
  )
}
