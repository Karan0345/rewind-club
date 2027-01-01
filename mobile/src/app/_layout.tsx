import { Hind_400Regular } from "@expo-google-fonts/hind/400Regular"
import { Hind_500Medium } from "@expo-google-fonts/hind/500Medium"
import { Hind_600SemiBold } from "@expo-google-fonts/hind/600SemiBold"
import { Shrikhand_400Regular } from "@expo-google-fonts/shrikhand/400Regular"
import { useFonts } from "expo-font"
import { Stack } from "expo-router"
import * as SplashScreen from "expo-splash-screen"
import { StatusBar } from "expo-status-bar"
import { useEffect } from "react"
import { SafeAreaProvider } from "react-native-safe-area-context"

import { ShopProvider } from "@/lib/shop"
import { colors, fonts } from "@/lib/theme"

SplashScreen.preventAutoHideAsync()
export default function Layout() {
  const [ready, failed] = useFonts({ Hind_400Regular, Hind_500Medium, Hind_600SemiBold, Shrikhand_400Regular })
  useEffect(() => {
    if (ready || failed) SplashScreen.hide()
  }, [ready, failed])
  if (!ready && !failed) return null
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <ShopProvider>
        <Stack screenOptions={{ contentStyle: { backgroundColor: colors.lime }, headerStyle: { backgroundColor: colors.gold }, headerTintColor: colors.ink, headerShadowVisible: false, headerTitleStyle: { fontFamily: fonts.display, fontSize: 21 }, headerBackButtonDisplayMode: "minimal" }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="product/[id]" options={{ title: "" }} />
          <Stack.Screen name="checkout" options={{ title: "Check out" }} />
          <Stack.Screen name="pay" options={{ title: "Payment" }} />
          <Stack.Screen name="order/[token]" options={{ title: "Your order" }} />
          <Stack.Screen name="track" options={{ title: "Track an order" }} />
          <Stack.Screen name="prints" options={{ title: "The prints" }} />
          <Stack.Screen name="custom" options={{ title: "Custom print" }} />
          <Stack.Screen name="contact" options={{ title: "Write to us" }} />
        </Stack>
      </ShopProvider>
    </SafeAreaProvider>
  )
}
