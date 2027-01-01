import { router } from "expo-router"
import { useState } from "react"
import { ScrollView } from "react-native"

import { Body, Button, Field, Problem, styles } from "@/components/ui"
import { trackOrder } from "@/lib/api"

export default function Track() {
  const [number, setNumber] = useState(""), [phone, setPhone] = useState(""), [problem, setProblem] = useState(""), [busy, setBusy] = useState(false)
  const go = async () => {
    setProblem(""); setBusy(true)
    try { const { token } = await trackOrder(number.trim(), phone); router.replace({ pathname: "/order/[token]", params: { token } }) } catch (e) { setProblem((e as Error).message) }
    setBusy(false)
  }
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
      <Body>For an order you placed on the website or another phone.</Body>
      <Field label="Order number" value={number} onChangeText={setNumber} keyboardType="number-pad" />
      <Field label="Mobile number used for the order" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" />
      <Problem text={problem} /><Button label="Find my order" disabled={busy || !number || !phone} onPress={go} />
    </ScrollView>
  )
}
