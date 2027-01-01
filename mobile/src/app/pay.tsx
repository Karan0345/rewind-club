import * as Linking from "expo-linking"
import { router } from "expo-router"
import { useRef, useState } from "react"
import { ActivityIndicator, StyleSheet, View } from "react-native"
import { WebView } from "react-native-webview"

import { Body, Button, styles } from "@/components/ui"
import { SITE } from "@/lib/api"
import { currentPayment } from "@/lib/payment"
import { colors } from "@/lib/theme"

/** PayU's own page. PayU then returns to the shop's server, which checks the payment and sends us to the order. */
export default function Pay() {
  const order = currentPayment(), done = useRef(false), [failed, setFailed] = useState(false)
  if (!order?.payu) return <View style={styles.page}><Body>This payment has run out. Go back and try again.</Body><Button label="Back to checkout" onPress={() => router.back()} /></View>
  const finish = () => {
    if (done.current) return
    done.current = true
    router.replace({ pathname: "/order/[token]", params: { token: order.token, paying: "1" } })
  }
  const watch = (url: string) => {
    // UPI apps open outside this page. Only payment addresses may do that.
    if (!/^(https?|about|data|blob):/i.test(url)) {
      const upi = url.startsWith("intent:") ? url.replace(/^intent:/, "upi:").split("#Intent")[0] : url
      if (/^(upi|tez|gpay|phonepe|paytmmp|credpay|bhim):/i.test(upi)) Linking.openURL(upi).catch(() => {})
      return false
    }
    if (url.startsWith(SITE + "/") && !url.startsWith(SITE + "/api/")) { finish(); return false }
    return true
  }
  if (failed) return <View style={styles.page}><Body>PayU’s page didn’t open. Check your connection. Your bag is still here.</Body><Button label="Back to checkout" onPress={() => router.back()} /><Button quiet label="I’ve already paid" onPress={finish} /></View>
  return (
    <WebView originWhitelist={["*"]} setSupportMultipleWindows={false}
      source={{ uri: order.payu.action, method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: Object.entries(order.payu.fields).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&") }}
      onShouldStartLoadWithRequest={(r) => watch(r.url)} onNavigationStateChange={(n) => void watch(n.url)} onError={() => !done.current && setFailed(true)}
      startInLoadingState renderLoading={() => <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", backgroundColor: colors.lime }]}><ActivityIndicator size="large" color={colors.pink} /></View>} />
  )
}
