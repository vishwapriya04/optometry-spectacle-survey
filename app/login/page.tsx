"use client"

import { useState } from "react"
import Link from "next/link"
import { getSupabase } from "../../lib/supabase"

export default function Login() {
  const [error, setError] = useState("")
  const [authorizationUrl, setAuthorizationUrl] = useState("")
  const [busy, setBusy] = useState(false)

  async function signInWithGoogle() {
    setBusy(true)
    setError("")
    setAuthorizationUrl("")
    const isEmbedded = window.self !== window.top
    const popup = isEmbedded ? window.open("about:blank", "_blank") : null

    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      if (!supabaseUrl || !anonKey) throw new Error("Supabase configuration is unavailable.")

      const settingsResponse = await fetch(`${supabaseUrl}/auth/v1/settings`, {
        headers: { apikey: anonKey },
        cache: "no-store",
      })
      if (!settingsResponse.ok) throw new Error("Unable to verify Google sign-in availability.")
      const settings = await settingsResponse.json() as { external?: Record<string, boolean> }
      if (settings.external?.google !== true) {
        popup?.close()
        setError("Google sign-in is not enabled for this Supabase project yet.")
        return
      }

      const { data, error: signInError } = await getSupabase().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ??
            `${window.location.origin}/auth/callback`,
          skipBrowserRedirect: true,
        },
      })

      if (signInError || !data.url) throw signInError ?? new Error("Missing Google authorization URL.")

      if (isEmbedded) {
        if (popup) {
          popup.opener = null
          popup.location.href = data.url
        } else {
          setAuthorizationUrl(data.url)
        }
      } else {
        window.location.href = data.url
      }
    } catch {
      popup?.close()
      setError("Google sign-in could not start. The Google provider must be enabled for this Supabase project.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="wrap">
      <header className="hero">
        <h1>Researcher Login</h1>
        <p>Approved study researchers only.</p>
      </header>
      <section className="panel" aria-labelledby="researcher-login-heading">
        <h2 id="researcher-login-heading">Continue with Google</h2>
        <p className="muted">Sign in with your approved researcher Google account. Google Sheets access is authorized separately.</p>
        <button className="btn" type="button" onClick={signInWithGoogle} disabled={busy}>
          {busy ? "Connecting to Google…" : "Continue with Google"}
        </button>
        {authorizationUrl && <p><a href={authorizationUrl} target="_blank" rel="noopener noreferrer">Open Google sign-in</a></p>}
        {error && <p className="error" role="alert">{error}</p>}
      </section>
      <p><Link href="/">← Back to survey</Link></p>
    </main>
  )
}
