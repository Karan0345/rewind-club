import { Image } from "expo-image"
import { router } from "expo-router"
import { ScrollView, View } from "react-native"

import { Body, TextButton, Title } from "@/components/ui"
import { ART } from "@/lib/art-files"
import { PAGE, PRINTS } from "@/lib/theme"

export default function Prints() {
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
      {Object.entries(PRINTS).map(([id, p]) => (
        <View key={id}>
          <Image source={ART[`print-${id}`]} style={{ width: "100%", height: 230 }} contentFit="cover" accessible={false} />
          <View style={{ padding: PAGE, paddingBottom: 32, gap: 8, alignItems: "flex-start" }}><Title size={28}>{p.name}</Title><Body>{p.note}</Body><TextButton label={`Shop the ${p.plain} print`} onPress={() => router.navigate({ pathname: "/shop", params: { print: id, type: "" } })} /></View>
        </View>
      ))}
    </ScrollView>
  )
}
