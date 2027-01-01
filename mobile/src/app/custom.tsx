import { Image } from "expo-image"
import { ImageManipulator, SaveFormat } from "expo-image-manipulator"
import * as ImagePicker from "expo-image-picker"
import { useState } from "react"
import { View } from "react-native"

import { MessageForm } from "@/components/message"
import { Body, Button, Choice, Field, Problem, styles } from "@/components/ui"
import { ART } from "@/lib/art-files"
import { useShop } from "@/lib/shop"
import { colors } from "@/lib/theme"

const PLACES = ["Front", "Back", "Front and back", "Small on the chest", "Not sure yet"]
export default function Custom() {
  const { data } = useShop(), pieces = [...(data?.products.map((p) => p.name) ?? []), "Not sure yet"]
  const [piece, setPiece] = useState("Not sure yet"), [place, setPlace] = useState("Front"), [many, setMany] = useState("1"), [idea, setIdea] = useState(""), [art, setArt] = useState<{ uri: string; base64?: string } | null>(null), [problem, setProblem] = useState("")
  const choose = async () => {
    setProblem("")
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"] })
      if (picked.canceled) return
      const { uri, width, height } = picked.assets[0], big = Math.max(width, height) > 1200
      const shrunk = await (big ? ImageManipulator.manipulate(uri).resize(width > height ? { width: 1200 } : { height: 1200 }) : ImageManipulator.manipulate(uri)).renderAsync()
      setArt(await shrunk.saveAsync({ base64: true, compress: 0.8, format: SaveFormat.WEBP }))
    } catch { setProblem("That picture could not be opened. Try another one.") }
  }
  return (
    <MessageForm kind="custom" intro="Tell us what you have in mind and we’ll reply with a mockup and a price. Nothing is printed until you approve it." fields={{ Piece: piece, "Where the print goes": place, "How many pieces": many, "Your idea": idea }} ready={!!idea.trim()} image={art?.base64} button="Send request">
      <View style={{ height: 300, alignItems: "center", justifyContent: "center", backgroundColor: colors.sky }}>
        <Image source={ART["tee-plain"]} style={{ width: 240, height: 288 }} contentFit="contain" accessible={false} />
        <View style={{ position: "absolute", width: 90, height: 100, top: 94, backgroundColor: colors.white }}>{art ? <Image source={art.uri} accessibilityLabel="Your design on a tee" style={{ width: "100%", height: "100%" }} contentFit="contain" /> : <View style={{ flex: 1, borderWidth: 2, borderStyle: "dashed", borderColor: colors.soft }} />}</View>
      </View>
      <Button quiet label={art ? "Choose another picture" : "Try your design on a tee"} onPress={choose} /><Problem text={problem} />
      {art ? <Body small>This picture will be sent with your request.</Body> : null}
      <Body bold>Piece</Body><View style={styles.row}>{pieces.map((p) => <Choice key={p} label={p} on={p === piece} onPress={() => setPiece(p)} />)}</View>
      <Body bold>Where the print goes</Body><View style={styles.row}>{PLACES.map((p) => <Choice key={p} label={p} on={p === place} onPress={() => setPlace(p)} />)}</View>
      <Field label="How many pieces" value={many} onChangeText={setMany} keyboardType="number-pad" maxLength={5} />
      <Field label="Your idea" value={idea} onChangeText={setIdea} multiline maxLength={3000} />
    </MessageForm>
  )
}
