import Link from "next/link"

export default function AuthErrorPage() {
  return (
    <main className="wrap">
      <header className="hero">
        <h1>Google sign-in didn’t finish</h1>
        <p>Your session wasn’t created.</p>
      </header>
      <section className="panel">
        <p>Return to researcher login and try again. If Google sign-in continues to fail, the Google provider or callback URL may need to be enabled for the linked Supabase project.</p>
        <Link className="btn" href="/login">Back to researcher login</Link>
      </section>
    </main>
  )
}
