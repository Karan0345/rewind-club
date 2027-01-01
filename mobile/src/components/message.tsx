import { useState } from "react"
import { KeyboardAvoidingView, ScrollView } from "react-native"

import { Body, Button, Field, Problem, styles, Title } from "@/components/ui"
import { sendMessage } from "@/lib/api"

/** Sends a message to the Messages page in the shop's admin. */
export function MessageForm({ kind, intro, children, fields, ready, image, button }: { kind: "question" | "custom"; intro: string; children: React.ReactNode; fields: Record<string, string>; ready: boolean; image?: string; button: string }) {
  const [name, setName] = useState(""), [email, setEmail] = useState(""), [problem, setProblem] = useState(""), [state, setState] = useState<"" | "busy" | "sent">("")
  if (state === "sent") return <ScrollView contentContainerStyle={styles.page}><Title>We’ve got it</Title><Body>We’ll reply to {email.trim()}.</Body></ScrollView>
  const send = async () => {
    setProblem(""); setState("busy")
    try { await sendMessage({ kind, name, email, fields, ...(image ? { image } : {}) }); setState("sent") } catch (e) { setProblem((e as Error).message); setState("") }
  }
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={90} style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
        <Body>{intro}</Body>
        <Field label="Name" value={name} onChangeText={setName} autoComplete="name" maxLength={80} />
        <Field label="Email" value={email} onChangeText={setEmail} autoComplete="email" keyboardType="email-address" autoCapitalize="none" maxLength={120} />
        {children}
        <Problem text={problem} />
        <Button label={state ? "Sending" : button} disabled={!!state || !ready || !name.trim() || !email.trim()} onPress={send} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
