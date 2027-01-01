import { Image, ImageStyle } from "expo-image"
import { useState } from "react"
import { Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextProps, View, ViewStyle } from "react-native"

import { Product, SITE } from "@/lib/api"
import { ART } from "@/lib/art-files"
import { colors, fonts, PAGE } from "@/lib/theme"

export const Title = ({ size = 34, color = colors.ink, style, ...rest }: TextProps & { size?: number; color?: string }) => (
  <Text accessibilityRole="header" {...rest} style={[{ fontFamily: fonts.display, fontSize: size, lineHeight: size * 1.2, color }, style]} />
)
export const Body = ({ bold, small, color = colors.ink, style, ...rest }: TextProps & { bold?: boolean; small?: boolean; color?: string }) => (
  <Text {...rest} style={[{ fontFamily: bold ? fonts.bold : fonts.body, fontSize: small ? 15 : 17, lineHeight: small ? 21 : 25, color }, style]} />
)
export function Button({ label, onPress, disabled, quiet, style }: { label: string; onPress: () => void; disabled?: boolean; quiet?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} android_ripple={{ color: "#ffffff33" }}
      style={[styles.button, quiet && styles.quiet, disabled && { opacity: 0.5 }, style]}>
      <Text style={[styles.buttonText, quiet && { color: colors.ink }]}>{label}</Text>
    </Pressable>
  )
}
export const TextButton = ({ label, onPress, color = colors.ink }: { label: string; onPress: () => void; color?: string }) => (
  <Pressable accessibilityRole="button" onPress={onPress} hitSlop={10} style={{ paddingVertical: 6 }}>
    <Text style={{ fontFamily: fonts.medium, fontSize: 17, color, textDecorationLine: "underline" }}>{label}</Text>
  </Pressable>
)
export function Choice({ label, on, disabled, onPress }: { label: string; on: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on, disabled }} disabled={disabled} onPress={onPress} style={[styles.choice, on && { backgroundColor: colors.ink }, disabled && { opacity: 0.35 }]}>
      <Text style={{ fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: on ? colors.white : colors.ink, textDecorationLine: disabled ? "line-through" : "none" }}>{label}</Text>
    </Pressable>
  )
}
export function Field({ label, style, ...rest }: TextInputProps & { label: string }) {
  const [focus, setFocus] = useState(false)
  return (
    <View style={[{ gap: 5 }, style as ViewStyle]}>
      <Body small style={{ fontFamily: fonts.medium }}>{label}</Body>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.soft} {...rest} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        style={[styles.input, rest.multiline && { minHeight: 96, textAlignVertical: "top" }, focus && { borderColor: colors.pink }]} />
    </View>
  )
}
export const Problem = ({ text }: { text: string }) => (text ? <Text accessibilityLiveRegion="assertive" style={{ fontFamily: fonts.bold, fontSize: 16, lineHeight: 23, color: colors.error }}>{text}</Text> : null)

/** A product's photo, or its drawing if it has none. */
export function Picture({ product, print, drawing, photo = 0, style, fit = "contain" }: { product: Product; print: string; drawing?: boolean; photo?: number; style?: StyleProp<ImageStyle>; fit?: "contain" | "cover" }) {
  const useDrawing = (drawing && product.shape) || !product.photos.length
  return <Image source={useDrawing ? ART[`${product.shape || "tee"}-${print}`] ?? ART["tee-plain"] : `${SITE}/api/image/${product.photos[photo]}`} contentFit={useDrawing ? "contain" : fit} transition={150} style={style} accessible={false} />
}
export const styles = StyleSheet.create({
  page: { padding: PAGE, paddingBottom: 48, gap: 16 },
  button: { minHeight: 52, paddingHorizontal: 24, alignItems: "center", justifyContent: "center", borderRadius: 8, backgroundColor: colors.ink, overflow: "hidden" },
  quiet: { backgroundColor: "transparent", borderWidth: 2, borderColor: colors.ink },
  buttonText: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: colors.white },
  choice: { minWidth: 50, minHeight: 48, paddingHorizontal: 13, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.ink, borderRadius: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 14 },
  input: { minHeight: 50, paddingHorizontal: 13, paddingVertical: 10, borderWidth: 2, borderColor: colors.ink, borderRadius: 8, backgroundColor: colors.white, fontFamily: fonts.body, fontSize: 17, color: colors.ink },
})
