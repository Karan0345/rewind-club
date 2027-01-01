import { router, useLocalSearchParams } from "expo-router"
import { useState } from "react"
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, TextInput, useWindowDimensions, View } from "react-native"

import { Card } from "@/components/card"
import { Body, Button, Choice, styles } from "@/components/ui"
import { useShop } from "@/lib/shop"
import { colors, PAGE, PRINTS } from "@/lib/theme"

const SORTS = { "": "Featured", up: "Price, low to high", down: "Price, high to low" } as const
export default function ShopScreen() {
  const { data, error, refresh } = useShop(), { width: W } = useWindowDimensions()
  const { type = "", print = "" } = useLocalSearchParams<{ type?: string; print?: string }>()
  const [q, setQ] = useState(""), [sort, setSort] = useState<keyof typeof SORTS>(""), [pulling, setPulling] = useState(false)
  if (!data) return <View style={styles.page}>{error ? <><Body>{error}</Body><Button label="Try again" onPress={refresh} /></> : <ActivityIndicator size="large" color={colors.pink} />}</View>
  const words = q.trim().toLowerCase()
  const items = data.products.filter((p) => (!type || p.type === type) && (!print || p.prints.includes(print)) && [p.name, p.type, ...p.prints.flatMap((x) => [PRINTS[x]?.name, PRINTS[x]?.plain])].join(" ").toLowerCase().includes(words))
  if (sort) items.sort((a, b) => (sort === "up" ? 1 : -1) * (a.price - b.price))
  const columns = W >= 700 ? 4 : 2, width = (W - PAGE * 2 - 12 * (columns - 1)) / columns
  const row = (children: React.ReactNode) => <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -PAGE }} contentContainerStyle={{ gap: 8, paddingHorizontal: PAGE }}>{children}</ScrollView>
  return (
    <FlatList key={columns} data={items} numColumns={columns} keyExtractor={(p) => p.id} columnWrapperStyle={{ gap: 12 }} contentContainerStyle={{ padding: PAGE, gap: 24 }} keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={pulling} colors={[colors.pink]} onRefresh={async () => { setPulling(true); await refresh(); setPulling(false) }} />}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <TextInput value={q} onChangeText={setQ} placeholder="Search clothes and prints" accessibilityLabel="Search clothes and prints" returnKeyType="search" placeholderTextColor={colors.soft} style={styles.input} />
          {row(["", ...new Set(data.products.map((p) => p.type))].map((t) => <Choice key={t} label={t || "All types"} on={t === type} onPress={() => router.setParams({ type: t })} />))}
          {row(["", ...Object.keys(PRINTS)].map((p) => <Choice key={p} label={PRINTS[p]?.name ?? "All prints"} on={p === print} onPress={() => router.setParams({ print: p })} />))}
          {row((Object.keys(SORTS) as (keyof typeof SORTS)[]).map((s) => <Choice key={s} label={SORTS[s]} on={s === sort} onPress={() => setSort(s)} />))}
        </View>
      }
      ListEmptyComponent={<Body>Nothing matches that yet. Try another type, print or search.</Body>}
      renderItem={({ item }) => <Card product={item} print={print || undefined} width={width} />} />
  )
}
