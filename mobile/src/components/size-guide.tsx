import { useState } from "react"
import { Modal, Pressable, View } from "react-native"

import { Body, Button, TextButton, Title } from "@/components/ui"
import { colors } from "@/lib/theme"

// The same body sizes as the website's size guide (../index.html).
const SIZES = [["Size", "Chest", "Waist", "Hips"], ["XS", "32–34", "26–28", "34–36"], ["S", "35–37", "29–31", "37–39"], ["M", "38–40", "32–34", "40–42"], ["L", "41–43", "35–37", "43–45"], ["XL", "44–46", "38–40", "46–48"], ["XXL", "47–49", "41–43", "49–51"]]
export function SizeGuide() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <TextButton label="Size guide" onPress={() => setOpen(true)} />
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityLabel="Close the size guide" style={{ flex: 1, backgroundColor: "#1b1d4599" }} onPress={() => setOpen(false)} />
        <View style={{ padding: 22, paddingBottom: 36, gap: 12, backgroundColor: colors.lime }}>
          <Title size={28}>Size guide</Title>
          <Body small>Body measurements in inches. Measure yourself, not a garment.</Body>
          <View>{SIZES.map((r, i) => <View key={r[0]} style={{ flexDirection: "row", paddingVertical: 7, borderBottomWidth: 1, borderColor: colors.line }}>{r.map((c, j) => <Body key={j} small bold={!i || !j} style={{ flex: 1 }}>{c}</Body>)}</View>)}</View>
          <Body small>Between two sizes, take the larger one for a looser fit.</Body>
          <Button label="Close" onPress={() => setOpen(false)} />
        </View>
      </Modal>
    </>
  )
}
