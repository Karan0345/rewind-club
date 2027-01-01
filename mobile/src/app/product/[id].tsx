import { Stack, useLocalSearchParams } from "expo-router"
import { useState } from "react"
import { ActivityIndicator, Pressable, ScrollView, Share, useWindowDimensions, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { Card } from "@/components/card"
import { Icon } from "@/components/icon"
import { PrintTags } from "@/components/rack"
import { SizeGuide } from "@/components/size-guide"
import { Body, Button, Choice, Picture, Problem, styles, Title } from "@/components/ui"
import { inPrint, SITE, soldOut } from "@/lib/api"
import { useShop } from "@/lib/shop"
import { colors, money, PAGE, PRINTS, tileOf } from "@/lib/theme"

export default function ProductScreen() {
  const params = useLocalSearchParams<{ id: string; print?: string }>(), { find, add, data, error } = useShop(), { width: W, height: H } = useWindowDimensions(), safe = useSafeAreaInsets()
  const p = find(params.id)
  const [picked, setPicked] = useState(params.print), [chosen, setSize] = useState(""), [note, setNote] = useState(""), [missing, setMissing] = useState(false)
  if (!p) return <View style={styles.page}>{data || error ? <Body>{data ? "This piece is no longer sold." : error}</Body> : <ActivityIndicator size="large" color={colors.pink} />}</View>
  const print = inPrint(p, picked), size = p.sizes.length === 1 ? p.sizes[0] : chosen, none = p.sizes.every((s) => soldOut(p, print, s)), tall = Math.min(H * 0.56, W * 1.2)
  const others = data!.products.filter((o) => o.type !== p.type).slice(0, 6)
  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ headerRight: () => <Pressable accessibilityRole="button" accessibilityLabel="Share this piece" hitSlop={12} onPress={() => void Share.share({ message: `${p.name} from Rewind Club\n${SITE}/#/products/${p.id}/${print}` })}><Icon name="share" color={colors.ink} /></Pressable> }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {p.photos.length > 1 ? (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator style={{ backgroundColor: tileOf(print) }}>{p.photos.map((x, i) => <Picture key={x} product={p} print={print} photo={i} style={{ width: W, height: tall }} />)}</ScrollView>
        ) : (
          <View style={{ height: tall, padding: p.photos.length ? 0 : 18, backgroundColor: tileOf(print) }}><Picture product={p} print={print} style={{ width: "100%", height: "100%" }} /></View>
        )}
        <View style={{ padding: PAGE, gap: 14 }}>
          <View><Title>{p.name}</Title><Body bold style={{ fontSize: 21, lineHeight: 30 }}>{money(p.price)}</Body></View>
          {p.about ? <Body>{p.about}</Body> : null}
          {p.prints.length ? <><Body bold>Print</Body><View style={{ marginHorizontal: -PAGE, alignItems: "flex-start" }}><PrintTags product={p} print={print} onPick={(x) => { setPicked(x); setNote(""); if (soldOut(p, x, size)) setSize("") }} /></View></> : null}
          <View style={styles.between}><Body bold>Size</Body>{p.sizes.length > 1 ? <SizeGuide /> : null}</View>
          <View style={styles.row}>{p.sizes.map((s) => <Choice key={s} label={s} on={s === size} disabled={soldOut(p, print, s)} onPress={() => { setSize(s); setMissing(false); setNote("") }} />)}</View>
          {PRINTS[print] ? <Body small>{PRINTS[print].note}</Body> : null}
        </View>
        {others.length ? <><Title size={26} style={{ margin: PAGE }}>Goes well with</Title><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: PAGE }}>{others.map((o) => <Card key={o.id} product={o} print={print} width={Math.min(170, W * 0.42)} />)}</ScrollView></> : null}
      </ScrollView>
      <View style={{ padding: 14, paddingBottom: 14 + safe.bottom, gap: 6, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.lime }}>
        <Problem text={missing ? "Pick a size first." : ""} />
        {note ? <Body small accessibilityLiveRegion="polite">{note}</Body> : null}
        <Button label={none ? "Sold out" : "Add to bag"} disabled={none} onPress={() => { if (!size) return setMissing(true); add({ id: p.id, print, size }); setNote("It’s in your bag.") }} />
      </View>
    </View>
  )
}
