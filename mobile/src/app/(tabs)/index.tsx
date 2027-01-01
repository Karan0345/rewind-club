import { Image } from "expo-image"
import { router } from "expo-router"
import { useState } from "react"
import { ActivityIndicator, Animated, Pressable, RefreshControl, StyleSheet, useWindowDimensions, View } from "react-native"

import { Rack } from "@/components/rack"
import { Body, Button, Picture, Title } from "@/components/ui"
import { ART } from "@/lib/art-files"
import { useShop } from "@/lib/shop"
import { colors, PAGE, PRINTS, tileOf } from "@/lib/theme"

export default function Home() {
  const { data, error, refresh } = useShop(), { width: W } = useWindowDimensions(), [pulling, setPulling] = useState(false)
  const pull = async () => { setPulling(true); await refresh(); setPulling(false) }
  const types = [...new Set(data?.products.map((p) => p.type))]
  const half = W / 2
  return (
    <Animated.ScrollView refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} colors={[colors.pink]} />} contentContainerStyle={{ paddingBottom: 0 }}>
      <View style={{ paddingHorizontal: PAGE, paddingTop: 14, backgroundColor: colors.gold }}>
        <Title size={Math.min(64, W * 0.135)}>{"Old tunes,\nnew clothes"}</Title>
        <Body style={{ marginTop: 10, maxWidth: 420 }}>Everyday clothes in bold prints drawn from Indian folk art, cut in shapes from the mixtape years.</Body>
        <View style={[styles.under, { height: W * 0.3 }]} />
        <Image source={ART.cassette} accessibilityLabel="A cassette tape painted with folk flowers and fish" style={{ width: W * 0.94, height: W * 0.94 * (490 / 760), alignSelf: "center", marginTop: 22, transform: [{ rotate: "-5deg" }] }} contentFit="contain" />
      </View>
      <Title style={{ marginHorizontal: PAGE, marginTop: 34, marginBottom: 20 }}>Flick through the rack</Title>
      {data ? <Rack /> : error ? <View style={{ padding: PAGE, gap: 14 }}><Body>{error}</Body><Button label="Try again" onPress={refresh} /></View> : <ActivityIndicator size="large" color={colors.pink} style={{ margin: 60 }} />}
      <Title style={{ marginHorizontal: PAGE, marginTop: 52, marginBottom: 16 }}>Start with a print</Title>
      <View style={styles.grid}>
        {Object.entries(PRINTS).map(([id, p]) => (
          <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Shop the ${p.plain} print`} onPress={() => router.navigate({ pathname: "/shop", params: { print: id, type: "" } })} style={{ width: half, height: half }}>
            <Image source={ART[`print-${id}`]} style={StyleSheet.absoluteFill} contentFit="cover" />
            <View style={styles.label}><Title size={20}>{p.name}</Title><Body small>{p.plain}</Body></View>
          </Pressable>
        ))}
      </View>
      {types.length ? <Title style={{ marginHorizontal: PAGE, marginTop: 52, marginBottom: 16 }}>Or start with a shape</Title> : null}
      <View style={styles.grid}>
        {types.map((t, i) => {
          const all = data!.products.filter((p) => p.type === t), p = all[all.length - 1], print = p.prints[0] ?? "plain"
          return (
            <Pressable key={t} accessibilityRole="button" onPress={() => router.navigate({ pathname: "/shop", params: { type: t, print: "" } })} style={{ width: types.length % 2 && i === types.length - 1 ? W : half, padding: 16, backgroundColor: tileOf(print) }}>
              <Picture product={p} print={print} style={{ width: "100%", height: half * 0.95 }} />
              <Title size={23} style={{ marginTop: 8 }}>{t}</Title><Body small>{all.length} {all.length === 1 ? "piece" : "pieces"}</Body>
            </Pressable>
          )
        })}
      </View>
      <View style={{ padding: PAGE, paddingVertical: 44, gap: 14, backgroundColor: colors.pink }}>
        <Title color={colors.white}>Bring your own print</Title>
        <Body color={colors.white}>Send a drawing, a photo or just words. We’ll reply with a mockup and a price, and nothing is printed until you say yes.</Body>
        <Button label="Start a custom print" onPress={() => router.push("/custom")} style={{ alignSelf: "flex-start" }} />
      </View>
    </Animated.ScrollView>
  )
}
const styles = StyleSheet.create({
  under: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: colors.lime },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  label: { position: "absolute", left: 0, bottom: 14, paddingHorizontal: 13, paddingVertical: 5, backgroundColor: colors.white },
})
