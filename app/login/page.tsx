"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { getSupabase } from "../../lib/supabase"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError("")
    try {
      const { error: signInError } = await getSupabase().auth.signInWithPassword({ email, password })
      if (signInError) throw signInError
      router.replace("/admin")
    } catch (cause) {
      const authError = cause as { code?: string; status?: number }
      if (authError.code === "email_not_confirmed") {
        setError("Please confirm your email before signing in.")
      } else if (authError.status === 429) {
        setError("Too many sign-in attempts. Please wait and try again.")
      } else {
        setError("Email or password wasn’t recognized.")
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="wrap">
      <header className="hero"><h1>Researcher Login</h1><p>Authorised study team members only.</p></header>
      <form className="panel" onSubmit={submit}>
        <div className="field">
          <label htmlFor="researcher-email">Email</label>
          <input id="researcher-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="researcher-password">Password</label>
          <input id="researcher-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
        </div>
        <button className="btn" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
      <p><Link href="/">← Back to survey</Link></p>
    </main>
  )
}
