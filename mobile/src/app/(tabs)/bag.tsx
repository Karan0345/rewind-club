import { router } from "expo-router"
import { Pressable, ScrollView, View } from "react-native"

import { openProduct } from "@/components/card"
import { Body, Button, Picture, Problem, styles, TextButton } from "@/components/ui"
import { soldOut } from "@/lib/api"
import { useShop } from "@/lib/shop"
import { colors, money, printName, tileOf } from "@/lib/theme"

export default function Bag() {
  const { bag, find, change, data } = useShop()
  if (!bag.length) return <View style={styles.page}><Body>Nothing in here yet.</Body><Button label="Shop all clothes" onPress={() => router.navigate("/shop")} /></View>
  const gone = bag.some((l) => soldOut(find(l.id)!, l.print, l.size))
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.page}>
        {bag.map((l) => {
          const p = find(l.id)!, step = (by: number, label: string, sign: string) => <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${p.name}`} onPress={() => change(l, l.n + by)} style={{ width: 46, height: 42, alignItems: "center", justifyContent: "center" }}><Body bold>{sign}</Body></Pressable>
          return (
            <View key={`${l.id}.${l.print}.${l.size}`} style={{ flexDirection: "row", gap: 14 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Open ${p.name}`} onPress={() => openProduct(p, l.print)} style={{ width: 92, height: 112, padding: p.photos.length ? 0 : 8, backgroundColor: tileOf(l.print) }}><Picture product={p} print={l.print} fit="cover" style={{ width: "100%", height: "100%" }} /></Pressable>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.between}><Body bold style={{ flex: 1 }}>{p.name}</Body><Body>{money(p.price * l.n)}</Body></View>
                <Body small>{[printName(l.print), l.size].filter(Boolean).join(", ")}</Body>
                {soldOut(p, l.print, l.size) ? <Problem text="Sold out" /> : null}
                <View style={{ flexDirection: "row", alignItems: "center", gap: 16, marginTop: 6 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", borderWidth: 2, borderColor: colors.ink, borderRadius: 8 }}>{step(-1, "One fewer", "−")}<Body>{l.n}</Body>{step(1, "One more", "+")}</View>
                  <TextButton label="Remove" onPress={() => change(l, 0)} />
                </View>
              </View>
            </View>
          )
        })}
      </ScrollView>
      <View style={{ padding: 18, gap: 10, borderTopWidth: 2, borderColor: colors.ink }}>
        <View style={styles.between}><Body bold>Subtotal</Body><Body bold>{money(bag.reduce((sum, l) => sum + find(l.id)!.price * l.n, 0))}</Body></View>
        {!data?.shop.open ? <Body small>Orders are not open yet. Your bag is saved on this phone until they are.</Body> : gone ? <Problem text="Something in your bag has sold out. Remove it to check out." /> : <><Button label="Check out" onPress={() => router.push("/checkout")} /><Body small>Delivery and discount codes are added at checkout.</Body></>}
      </View>
    </View>
  )
}
