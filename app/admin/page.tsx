"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import useSWR from "swr"
import { getSupabase } from "../../lib/supabase"

type SurveyRow = {
  id: string
  created_at: string
  answers: Record<string, string | boolean>
}

type DashboardResult = {
  status: "signed-out" | "unauthorized" | "ready"
  rows: SurveyRow[]
  googleSheetId: string | null
  googleSheetUrl: string | null
}

async function loadDashboard(): Promise<DashboardResult> {
  const supabase = getSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { status: "signed-out", rows: [], googleSheetId: null, googleSheetUrl: null }

  const { data: admin, error: adminError } = await supabase
    .from("survey_admins")
    .select("user_id,google_sheet_id,google_sheet_url")
    .eq("user_id", user.id)
    .maybeSingle()

  if (adminError) throw new Error("Unable to verify researcher access.")
  if (!admin) return { status: "unauthorized", rows: [], googleSheetId: null, googleSheetUrl: null }

  const { data, error } = await supabase
    .from("survey_responses")
    .select("id,created_at,answers")
    .order("created_at", { ascending: false })

  if (error) throw new Error("Unable to load survey responses.")
  return {
    status: "ready",
    rows: (data ?? []) as SurveyRow[],
    googleSheetId: admin.google_sheet_id,
    googleSheetUrl: admin.google_sheet_url,
  }
}

export default function Admin() {
  const router = useRouter()
  const { data, error, isLoading, isValidating, mutate } = useSWR<DashboardResult>("survey-admin-dashboard", loadDashboard)
  const rows = data?.rows ?? []
  const [sheetBusy, setSheetBusy] = useState(false)
  const [sheetMessage, setSheetMessage] = useState("")
  const [sheetAuthorizationUrl, setSheetAuthorizationUrl] = useState("")

  useEffect(() => {
    if (data?.status === "signed-out") router.replace("/login")
  }, [data?.status, router])

  async function logout() {
    await getSupabase().auth.signOut()
    router.replace("/login")
  }

  async function syncGoogleSheet() {
    setSheetBusy(true)
    setSheetMessage("")
    setSheetAuthorizationUrl("")
    try {
      const response = await fetch("/api/admin/google-sheets/sync", { method: "POST" })
      const result = await response.json() as { error?: string; authorizationUrl?: string; spreadsheetId?: string; spreadsheetUrl?: string; responseCount?: number }

      if (result.authorizationUrl) {
        setSheetAuthorizationUrl(result.authorizationUrl)
        setSheetMessage("Authorize Google Sheets, then return and sync again.")
        return
      }
      if (!response.ok || !result.spreadsheetId || !result.spreadsheetUrl) {
        throw new Error("Google Sheets sync failed.")
      }

      await mutate(data ? {
        ...data,
        googleSheetId: result.spreadsheetId,
        googleSheetUrl: result.spreadsheetUrl,
      } : data, false)
      setSheetMessage(`Synced ${result.responseCount ?? 0} responses to Google Sheets.`)
    } catch {
      setSheetMessage("Unable to sync responses right now. Please try again.")
    } finally {
      setSheetBusy(false)
    }
  }

  function downloadCsv() {
    const columns = ["Submitted at", "Contact follow-up consent", "Name", "Email", "Phone", "Age", "Gender", "Provider", "Purchase cost", "Affordability", "Vision", "Comfort", "Service communication", "Recommendation score", "Repurchase intention"]
    const values = rows.map((row) => [
      row.created_at,
      row.answers.contact_consent ? "Yes" : "No",
      row.answers.name,
      row.answers.email,
      row.answers.phone,
      row.answers.age,
      row.answers.gender,
      row.answers.provider,
      row.answers.cost,
      row.answers.affordability,
      row.answers.vision,
      row.answers.comfort,
      row.answers.communication,
      row.answers.recommend,
      row.answers.repurchase,
    ])
    const csv = [columns, ...values]
      .map((line) => line.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n")
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "optometry-survey-responses.csv"
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const promoters = rows.filter((row) => Number(row.answers.recommend) >= 9).length
  const detractors = rows.filter((row) => Number(row.answers.recommend) <= 6).length
  const netPromoterScore = rows.length ? Math.round(100 * (promoters - detractors) / rows.length) : 0

  if (isLoading || isValidating || data?.status === "signed-out") {
    return <main className="wrap"><section className="panel" role="status">Loading researcher dashboard…</section></main>
  }

  return (
    <main className="wrap">
      <header className="hero">
        {data?.status === "ready" && <button className="btn secondary toplink" type="button" onClick={logout}>Sign out</button>}
        <h1>Researcher Dashboard</h1>
        <p>Optometry spectacle satisfaction survey</p>
      </header>

      {error ? (
        <section className="panel" role="alert">Unable to load the researcher dashboard. Please try again later.</section>
      ) : data?.status === "unauthorized" ? (
        <section className="panel" role="alert">
          <h2>Researcher access required</h2>
          <p>This account isn’t authorised to review responses. Contact the study administrator to request access.</p>
          <button className="btn secondary" type="button" onClick={logout}>Sign out</button>
        </section>
      ) : (
        <>
          <div className="grid" aria-label="Survey summary">
            <div className="stat"><span>Total responses</span><strong>{rows.length}</strong></div>
            <div className="stat"><span>Promoters (9–10)</span><strong>{promoters}</strong></div>
            <div className="stat"><span>Detractors (0–6)</span><strong>{detractors}</strong></div>
            <div className="stat"><span>Net Promoter Score</span><strong>{netPromoterScore}</strong></div>
          </div>
          <section className="panel" aria-labelledby="google-sheets-heading">
            <h2 id="google-sheets-heading">Google Sheets</h2>
            <p className="muted">Responses remain in Supabase. Sync copies the full response set, including required contact details, to a sheet in your connected Google account. Google Drive sharing settings control access to that copy.</p>
            {data?.googleSheetUrl && <p><a href={data.googleSheetUrl} target="_blank" rel="noopener noreferrer">Open your response sheet</a></p>}
            <button className="btn" type="button" onClick={syncGoogleSheet} disabled={sheetBusy}>
              {sheetBusy ? "Syncing…" : data?.googleSheetId ? "Sync current responses" : "Create Google Sheet and sync"}
            </button>
            {sheetAuthorizationUrl && <p><a href={sheetAuthorizationUrl} target="_blank" rel="noopener noreferrer">Authorize Google Sheets access</a></p>}
            {sheetMessage && <p className="muted" role="status">{sheetMessage}</p>}
          </section>
          <section className="panel">
            <h2>Collected responses</h2>
            <button className="btn" type="button" onClick={downloadCsv} disabled={!rows.length}>Download CSV</button>
            <p className="muted">Responses are shown newest first. CSV exports can include optional contact details; keep downloads restricted to authorised researchers.</p>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <caption className="muted" style={{ textAlign: "left", paddingBottom: 8 }}>Patient survey responses</caption>
                <thead><tr>{["Date", "Age", "Provider", "Cost", "Recommendation"].map((heading) => <th key={heading} scope="col" style={{ textAlign: "left", padding: 10, borderBottom: "1px solid var(--border)" }}>{heading}</th>)}</tr></thead>
                <tbody>
                  {rows.map((row) => <tr key={row.id}>{[
                    new Date(row.created_at).toLocaleDateString(),
                    row.answers.age,
                    row.answers.provider,
                    row.answers.cost,
                    row.answers.recommend,
                  ].map((value, index) => <td key={index} style={{ padding: 10, borderBottom: "1px solid var(--border)" }}>{value || "—"}</td>)}</tr>)}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
      <p><Link href="/">← Back to survey</Link></p>
    </main>
  )
}
