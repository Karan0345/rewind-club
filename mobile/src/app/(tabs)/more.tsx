import { router } from "expo-router"
import * as WebBrowser from "expo-web-browser"
import { Pressable, ScrollView } from "react-native"

import { Icon } from "@/components/icon"
import { Body, Title } from "@/components/ui"
import { SITE } from "@/lib/api"
import { useShop } from "@/lib/shop"
import { colors, PAGE } from "@/lib/theme"

const Row = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={onPress} android_ripple={{ color: "#1b1d4518" }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 56, paddingHorizontal: PAGE, borderBottomWidth: 1, borderColor: colors.line }}>
    <Body style={{ flex: 1 }}>{label}</Body><Icon name="next" color={colors.ink} size={20} />
  </Pressable>
)
export default function More() {
  const { orders } = useShop()
  const page = (name: string) => () => void WebBrowser.openBrowserAsync(`${SITE}/#/${name}`, { toolbarColor: colors.gold })
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <Title size={26} style={{ margin: PAGE, marginBottom: 8 }}>Your orders</Title>
      {orders.map((o) => <Row key={o.token} label={`Order ${o.number}, placed ${new Date(o.placed).toLocaleDateString()}`} onPress={() => router.push({ pathname: "/order/[token]", params: { token: o.token } })} />)}
      {orders.length ? null : <Body style={{ marginHorizontal: PAGE, marginBottom: 8 }}>Orders you place in this app will show here.</Body>}
      <Row label="Track another order" onPress={() => router.push("/track")} />
      <Title size={26} style={{ margin: PAGE, marginTop: 34, marginBottom: 8 }}>Rewind Club</Title>
      <Row label="The prints and where they come from" onPress={() => router.push("/prints")} />
      <Row label="Start a custom print" onPress={() => router.push("/custom")} />
      <Row label="Write to us" onPress={() => router.push("/contact")} />
      <Row label="Shipping" onPress={page("shipping")} /><Row label="Returns" onPress={page("returns")} /><Row label="Terms" onPress={page("terms")} /><Row label="Privacy" onPress={page("privacy")} />
    </ScrollView>
  )
}
