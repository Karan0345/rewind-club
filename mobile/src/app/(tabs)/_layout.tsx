import { Tabs } from "expo-router"

import { Icon, IconName } from "@/components/icon"
import { useShop } from "@/lib/shop"
import { colors, fonts } from "@/lib/theme"

export default function TabsLayout() {
  const { count } = useShop()
  const tab = (title: string, icon: IconName) => ({ title, tabBarIcon: ({ color }: { color: unknown }) => <Icon name={icon} color={color as string} /> })
  return (
    <Tabs screenOptions={{ sceneStyle: { backgroundColor: colors.lime }, headerStyle: { backgroundColor: colors.gold }, headerTintColor: colors.ink, headerShadowVisible: false, headerTitleStyle: { fontFamily: fonts.display, fontSize: 24 },
      tabBarActiveTintColor: colors.pink, tabBarInactiveTintColor: colors.ink, tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.line }, tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 13 } }}>
      <Tabs.Screen name="index" options={{ ...tab("Home", "home"), headerTitle: "Rewind Club" }} />
      <Tabs.Screen name="shop" options={tab("Shop", "shop")} />
      <Tabs.Screen name="bag" options={{ ...tab("Bag", "bag"), headerTitle: "Your bag", tabBarBadge: count || undefined, tabBarBadgeStyle: { backgroundColor: colors.pink, color: colors.white, fontFamily: fonts.bold } }} />
      <Tabs.Screen name="more" options={tab("More", "more")} />
    </Tabs>
  )
}
