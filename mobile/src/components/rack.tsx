import { Image } from "expo-image"
import { useIsFocused } from "expo-router"
import { useEffect, useMemo, useRef, useState } from "react"
import { Animated, Easing, FlatList, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { openProduct } from "@/components/card"
import { SizeGuide } from "@/components/size-guide"
import { Body, Button, Choice, Problem, styles as ui, TextButton } from "@/components/ui"
import { Product, SITE, soldOut } from "@/lib/api"
import { ART } from "@/lib/art-files"
import { useStill } from "@/lib/motion"
import { useShop } from "@/lib/shop"
import { colors, fonts, money, PAGE, printName, PRINTS } from "@/lib/theme"

type Piece = { product: Product; print: string }
const TALL = 540 / 400
const FRONT = 1.75

/** The same turns as the website's rack.js: each product hangs in several prints, up to eight pieces a rail. */
function piecesFor(products: Product[], rail: "top" | "bottom"): Piece[] {
  const all = products.filter((p) => p.rail === rail), pieces: Piece[] = []
  for (let k = 0; k < 4; k++) for (const product of all) if (k < (product.prints.length || 1)) pieces.push({ product, print: product.prints[k] ?? "plain" })
  return pieces.slice(0, 8)
}
function Hanging({ piece, width }: { piece: Piece; width: number }) {
  const { shape, photos } = piece.product
  if (shape) return <Image source={ART[`hang-${shape}-${piece.print}`]} style={{ width, height: width * TALL }} contentFit="contain" accessible={false} />
  return (
    <View style={{ width, height: width * TALL }}>
      <Image source={ART.hanger} style={{ width, height: width * 0.4 }} contentFit="contain" accessible={false} />
      <Image source={`${SITE}/api/image/${photos[0]}`} style={{ position: "absolute", top: width * 0.29, left: width * 0.1, width: width * 0.8, height: width }} contentFit="contain" contentPosition="top" accessible={false} />
    </View>
  )
}
const RailBar = () => (
  <View style={styles.bar}>
    <View style={styles.stripes}>{Array.from({ length: 40 }, (_, i) => <View key={i} style={{ width: 16, height: 30, marginTop: -8, backgroundColor: i % 2 ? colors.gold : colors.pink, transform: [{ skewX: "-25deg" }] }} />)}</View>
    <View style={[styles.cap, { left: -10 }]} /><View style={[styles.cap, { right: -10 }]} />
  </View>
)

export function Rack() {
  const { data } = useShop()
  const [open, setOpen] = useState<Piece[] | null>(null)
  const [at, setAt] = useState(0)
  const rails = useMemo(() => ([["top", "Shirts and tees"], ["bottom", "Pants"]] as const).map(([rail, label]) => ({ label, pieces: piecesFor(data?.products ?? [], rail) })).filter((r) => r.pieces.length), [data])
  return (
    <View style={{ gap: 30 }}>
      {rails.map(({ label, pieces }, i) => <Rail key={label} label={label} pieces={pieces} later={i * 1400} paused={!!open} onOpen={(n) => { setAt(n); setOpen(pieces) }} />)}
      {open ? <CloseUp pieces={open} at={at} onAt={setAt} onClose={() => setOpen(null)} /> : null}
    </View>
  )
}

function Rail({ label, pieces, later, paused, onOpen }: { label: string; pieces: Piece[]; later: number; paused: boolean; onOpen: (i: number) => void }) {
  const still = useStill(), focused = useIsFocused(), { width: W } = useWindowDimensions()
  const PIECE = Math.min(190, Math.round(W * 0.33)), STEP = Math.round(PIECE * 0.42), start = Math.min(2, pieces.length - 1)
  const list = useRef<FlatList<Piece>>(null), touched = useRef(false), last = useRef(start * STEP)
  const [x] = useState(() => new Animated.Value(start * STEP))
  const [swing] = useState(() => new Animated.Value(0))
  const [enter] = useState(() => new Animated.Value(0))
  const [active, setActive] = useState(start)
  const now = Math.min(active, pieces.length - 1)

  // The clothes drop onto the rail one after another.
  useEffect(() => {
    if (still) enter.setValue(1)
    else Animated.timing(enter, { toValue: 1, duration: 1500, delay: 150, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
  }, [enter, still])
  // Until someone touches the rail, it turns the next piece round now and then.
  useEffect(() => {
    if (still || paused || !focused) return
    const id = setTimeout(() => !touched.current && list.current?.scrollToOffset({ offset: ((now + 1) % pieces.length) * STEP, animated: true }), 3400 + later)
    return () => clearTimeout(id)
  }, [now, paused, focused, still, later, pieces.length, STEP])
  useEffect(() => {
    const id = x.addListener(({ value }) => {
      const moved = value - last.current
      last.current = value
      setActive(Math.min(pieces.length - 1, Math.max(0, Math.round(value / STEP))))
      if (still) return
      // Hangers lean against the movement, then swing back.
      swing.setValue(Math.max(-12, Math.min(12, -moved * 0.5)))
      Animated.spring(swing, { toValue: 0, friction: 2.6, tension: 38, useNativeDriver: true }).start()
    })
    return () => x.removeListener(id)
  }, [x, swing, still, pieces.length, STEP])
  const onScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true }), [x])
  const goTo = (i: number) => { touched.current = true; list.current?.scrollToOffset({ offset: i * STEP, animated: true }) }

  const { product, print } = pieces[now]
  return (
    <View>
      <Body bold style={{ marginHorizontal: PAGE, marginBottom: 10 }}>{label}</Body>
      <View style={{ height: PIECE * FRONT * TALL + 12 }}>
        <RailBar />
        <Animated.FlatList ref={list} data={pieces} horizontal keyExtractor={(p, i) => `${p.product.id}-${p.print}-${i}`} showsHorizontalScrollIndicator={false} snapToInterval={STEP} decelerationRate="fast"
          initialScrollIndex={start} getItemLayout={(_, i) => ({ length: STEP, offset: STEP * i, index: i })} contentContainerStyle={{ paddingHorizontal: (W - STEP) / 2 }} onScroll={onScroll} scrollEventThrottle={16}
          onScrollBeginDrag={() => (touched.current = true)} style={{ overflow: "visible" }} initialNumToRender={8} extraData={now}
          CellRendererComponent={({ index, style, ...rest }) => <View {...rest} style={[style, { zIndex: index === now ? 10 : 1 }]} />}
          renderItem={({ item, index }) => {
            const spot = index * STEP, range = [spot - 2 * STEP, spot - STEP, spot, spot + STEP, spot + 2 * STEP], begin = index * 0.06
            const follow = <T extends string | number>(outputRange: T[]) => x.interpolate({ inputRange: range, outputRange: outputRange as string[], extrapolate: "clamp" }) as unknown as Animated.AnimatedInterpolation<T>
            return (
              <View style={{ width: STEP }}><Animated.View style={{
                position: "absolute", left: (STEP - PIECE) / 2, top: 0, width: PIECE, transformOrigin: "50% 0%",
                opacity: enter.interpolate({ inputRange: [begin, begin + 0.25], outputRange: [0, 1], extrapolate: "clamp" }),
                transform: [
                  { translateX: follow([PIECE * 0.6, PIECE * 0.6, 0, -PIECE * 0.6, -PIECE * 0.6]) },
                  { translateY: enter.interpolate({ inputRange: [begin, begin + 0.45], outputRange: [-70, 0], extrapolate: "clamp" }) },
                  { rotate: swing.interpolate({ inputRange: [-12, 12], outputRange: ["-12deg", "12deg"] }) },
                  { perspective: 900 }, { rotateY: follow(["-64deg", "-60deg", "0deg", "60deg", "64deg"]) }, { scale: follow([1, 1, FRONT, 1, 1]) },
                ],
              }}>
                <Pressable accessibilityRole="button" accessibilityLabel={`${item.product.name}, ${printName(item.print)}`} accessibilityHint="Opens a close-up" onPress={() => (index === now ? onOpen(index) : goTo(index))}>
                  <Hanging piece={item} width={PIECE} />
                </Pressable>
              </Animated.View></View>
            )
          }} />
      </View>
      <View style={{ alignItems: "center", gap: 10, paddingHorizontal: PAGE }}>
        <Body style={{ textAlign: "center" }}><Body bold>{product.name}</Body>{"  "}{money(product.price)}</Body>
        <Button label="Pick a size" onPress={() => onOpen(now)} style={{ minHeight: 46 }} />
      </View>
    </View>
  )
}

/** One piece up close: change its print, pick a size and add it to the bag. */
function CloseUp({ pieces, at, onAt, onClose }: { pieces: Piece[]; at: number; onAt: (i: number) => void; onClose: () => void }) {
  const { add } = useShop(), still = useStill(), { width: W, height: H } = useWindowDimensions(), safe = useSafeAreaInsets()
  const { product, print: first } = pieces[at]
  const [print, setPrint] = useState(first), [size, setSize] = useState(product.sizes.length === 1 ? product.sizes[0] : ""), [note, setNote] = useState(""), [missing, setMissing] = useState(false)
  const [drop] = useState(() => new Animated.Value(0))
  useEffect(() => {
    drop.setValue(still ? 1 : 0)
    if (!still) Animated.spring(drop, { toValue: 1, friction: 4, tension: 36, useNativeDriver: true }).start()
  }, [drop, at, still])
  const show = (i: number) => {
    const p = pieces[i]
    onAt(i); setPrint(p.print); setSize(p.product.sizes.length === 1 ? p.product.sizes[0] : ""); setNote(""); setMissing(false)
  }
  const width = Math.min(W * 0.66, (H * 0.42) / TALL)
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <ScrollView style={{ backgroundColor: colors.lime }} contentContainerStyle={{ paddingTop: safe.top + 10, paddingBottom: safe.bottom + 24, gap: 16 }}>
        <View style={[ui.between, { paddingHorizontal: PAGE }]}><TextButton label="Back to the rack" onPress={onClose} /><SizeGuide /></View>
        <View style={{ height: width * TALL + 8, marginTop: 6, alignItems: "center" }}>
          <RailBar />
          <Animated.View style={{ transformOrigin: "50% 0%", transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) }, { rotate: drop.interpolate({ inputRange: [0, 1], outputRange: ["9deg", "0deg"] }) }] }}>
            <Hanging piece={{ product, print }} width={width} />
          </Animated.View>
        </View>
        <View style={[ui.between, { paddingHorizontal: PAGE }]}>
          <TextButton label="Previous" color={at ? colors.ink : colors.line} onPress={() => at && show(at - 1)} />
          <View style={{ flex: 1 }}><Body bold style={{ textAlign: "center" }}>{product.name}</Body><Body style={{ textAlign: "center" }}>{money(product.price)}</Body></View>
          <TextButton label="Next" color={at < pieces.length - 1 ? colors.ink : colors.line} onPress={() => at < pieces.length - 1 && show(at + 1)} />
        </View>
        {product.prints.length > 1 ? <PrintTags product={product} print={print} onPick={(p) => { setPrint(p); setNote(""); if (soldOut(product, p, size)) setSize("") }} /> : null}
        <View style={[ui.row, { justifyContent: "center", paddingHorizontal: PAGE }]}>{product.sizes.map((s) => <Choice key={s} label={s} on={s === size} disabled={soldOut(product, print, s)} onPress={() => { setSize(s); setMissing(false); setNote("") }} />)}</View>
        <View style={{ paddingHorizontal: PAGE, gap: 10, alignItems: "center" }}>
          <Problem text={missing ? "Pick a size first." : ""} />
          <Button label="Add to bag" style={{ alignSelf: "stretch" }} onPress={() => { if (!size) return setMissing(true); add({ id: product.id, print, size }); setNote("It’s in your bag.") }} />
          {note ? <Body accessibilityLiveRegion="polite">{note}</Body> : null}
          <TextButton label="Full details" onPress={() => { onClose(); openProduct(product, print) }} />
        </View>
      </ScrollView>
    </Modal>
  )
}

export function PrintTags({ product, print, onPick }: { product: Product; print: string; onPick: (print: string) => void }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "center", gap: 8, paddingHorizontal: PAGE }}>
      {product.prints.map((p) => (
        <Pressable key={p} accessibilityRole="radio" accessibilityState={{ checked: p === print }} accessibilityLabel={printName(p)} onPress={() => onPick(p)} style={[styles.tag, p === print && { backgroundColor: colors.gold }]}>
          <Image source={ART[`print-${p}`]} style={{ width: "100%", aspectRatio: 1 }} contentFit="cover" accessible={false} />
          <Body small style={{ fontFamily: fonts.medium, fontSize: 14 }} numberOfLines={1} adjustsFontSizeToFit>{PRINTS[p].name}</Body>
        </Pressable>
      ))}
    </View>
  )
}
const styles = StyleSheet.create({
  bar: { position: "absolute", top: 5, left: 18, right: 18, height: 11, borderWidth: 2, borderColor: colors.ink, borderRadius: 6, backgroundColor: colors.pink },
  stripes: { ...StyleSheet.absoluteFill, flexDirection: "row", overflow: "hidden", borderRadius: 4 },
  cap: { position: "absolute", top: -7, width: 21, height: 21, borderRadius: 11, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.gold },
  tag: { flex: 1, maxWidth: 84, padding: 6, alignItems: "center", gap: 3, borderWidth: 2, borderColor: colors.ink, borderRadius: 8, backgroundColor: colors.white },
})
