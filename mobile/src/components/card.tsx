import { router } from "expo-router"
import { Pressable, View } from "react-native"

import { Body, Picture } from "@/components/ui"
import { inPrint, Product } from "@/lib/api"
import { money, printName, tileOf } from "@/lib/theme"

export const openProduct = (p: Product, print?: string) => router.push({ pathname: "/product/[id]", params: { id: p.id, print: inPrint(p, print) } })
export function Card({ product, print, width }: { product: Product; print?: string; width: number }) {
  const shown = inPrint(product, print)
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${product.name}, ${printName(shown)}, ${money(product.price)}`} onPress={() => openProduct(product, shown)} style={{ width }}>
      <View style={{ width, height: width * 1.2, backgroundColor: tileOf(shown), alignItems: "center", justifyContent: "center" }}>
        <Picture product={product} print={shown} fit="cover" style={product.photos.length ? { width: "100%", height: "100%" } : { width: "84%", height: "84%" }} />
      </View>
      <Body bold style={{ marginTop: 8 }}>{product.name}</Body>
      {printName(shown) ? <Body small>{printName(shown)}</Body> : null}
      <Body bold small>{money(product.price)}</Body>
    </Pressable>
  )
}
