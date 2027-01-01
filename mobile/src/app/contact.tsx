import { useLocalSearchParams } from "expo-router"
import { useState } from "react"

import { MessageForm } from "@/components/message"
import { Field } from "@/components/ui"

export default function Contact() {
  const { order } = useLocalSearchParams<{ order?: string }>(), [text, setText] = useState(order ? `About order ${order}: ` : "")
  return <MessageForm kind="question" intro="Ask us about an order, a size or a print." fields={{ Message: text }} ready={!!text.trim()} button="Send message"><Field label="Message" value={text} onChangeText={setText} multiline maxLength={3000} /></MessageForm>
}
