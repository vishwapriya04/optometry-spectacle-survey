import { UserAuthorizationRequiredError } from "@vercel/connect"
import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "../../../../../lib/supabase/server"
import {
  getGoogleSheetsToken,
  startGoogleSheetsAuthorization,
} from "../../../../../lib/google-sheets"

const spreadsheetTitle = "Optometry Spectacle Survey Responses"
const responseHeaders = [
  "Submitted at",
  "Contact follow-up permission",
  "Name",
  "Email",
  "Phone",
  "Age group",
  "Gender",
  "Education",
  "Occupation",
  "Residence",
  "Provider",
  "Purchase date",
  "Spectacle type",
  "Total cost",
  "Payment method",
  "Affordability",
  "Provider choice factors",
  "First purchase from provider",
  "Wear frequency",
  "Vision clarity",
  "Comfort",
  "Frame quality and fit",
  "Lens quality",
  "Durability",
  "Daily activity improvement",
  "Spectacle problems",
  "Staff communication",
  "Lens and price explanation",
  "Frame selection",
  "Waiting time",
  "Delivery time",
  "After-sales service",
  "Recommendation score",
  "Repurchase intention",
  "Provider trust",
  "Return reason",
  "Suggested improvements",
]

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin")
  if (!origin) return false
  const expectedHost = request.headers.get("x-forwarded-host") ?? new URL(request.url).host
  try {
    return new URL(origin).host === expectedHost
  } catch {
    return false
  }
}

function text(value: unknown) {
  if (Array.isArray(value)) return value.map(String).join("; ")
  if (typeof value === "boolean") return value ? "Yes" : "No"
  return String(value ?? "")
}

async function googleApi<T>(url: string, token: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
  })
  if (!response.ok) throw new Error("Google Sheets request failed.")
  return response.json() as Promise<T>
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 })
  }

  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 })
  }

  const { data: researcher, error: researcherError } = await supabase
    .from("survey_admins")
    .select("user_id,google_sheet_id,google_sheet_url")
    .eq("user_id", user.id)
    .maybeSingle()

  if (researcherError) {
    return NextResponse.json({ error: "Unable to verify researcher access." }, { status: 500 })
  }
  if (!researcher) {
    return NextResponse.json({ error: "Researcher access is required." }, { status: 403 })
  }

  let accessToken: string
  try {
    accessToken = await getGoogleSheetsToken(user.id)
  } catch (error) {
    if (error instanceof UserAuthorizationRequiredError) {
      try {
        const authorizationUrl = await startGoogleSheetsAuthorization(user.id)
        return NextResponse.json({ authorizationUrl })
      } catch {
        return NextResponse.json({ error: "Unable to start Google authorization." }, { status: 502 })
      }
    }
    return NextResponse.json({ error: "Unable to access Google Sheets." }, { status: 502 })
  }

  const { data: responses, error: responseError } = await supabase
    .from("survey_responses")
    .select("id,created_at,answers")
    .order("created_at", { ascending: true })

  if (responseError) {
    return NextResponse.json({ error: "Unable to load survey responses." }, { status: 500 })
  }

  let spreadsheetId = researcher.google_sheet_id as string | null
  let spreadsheetUrl = researcher.google_sheet_url as string | null

  try {
    if (!spreadsheetId) {
      const created = await googleApi<{ spreadsheetId?: string; spreadsheetUrl?: string }>(
        "https://sheets.googleapis.com/v4/spreadsheets",
        accessToken,
        {
          method: "POST",
          body: JSON.stringify({
            properties: { title: spreadsheetTitle },
            sheets: [{ properties: { title: "Responses" } }],
          }),
        },
      )

      if (!created.spreadsheetId) throw new Error("Google did not return a spreadsheet ID.")
      spreadsheetId = created.spreadsheetId
      spreadsheetUrl = created.spreadsheetUrl ?? `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`

      const { error: saveSheetError } = await supabase
        .from("survey_admins")
        .update({ google_sheet_id: spreadsheetId, google_sheet_url: spreadsheetUrl })
        .eq("user_id", user.id)
      if (saveSheetError) throw new Error("Unable to save the spreadsheet reference.")
    }

    const values = [
      responseHeaders,
      ...(responses ?? []).map((response) => {
        const answers = response.answers as Record<string, unknown>
        return [
          response.created_at,
          text(answers.contact_consent),
          text(answers.name),
          text(answers.email),
          text(answers.phone),
          text(answers.age),
          text(answers.gender),
          text(answers.education),
          text(answers.occupation),
          text(answers.residence),
          text(answers.provider),
          text(answers.purchase_when),
          text(answers.spectacle_type),
          text(answers.cost),
          text(answers.payment),
          text(answers.affordability),
          text(answers.factors),
          text(answers.first_provider),
          text(answers.wear),
          text(answers.vision),
          text(answers.comfort),
          text(answers.frame),
          text(answers.lens),
          text(answers.durability),
          text(answers.activity),
          text(answers.problems),
          text(answers.communication),
          text(answers.explanation),
          text(answers.frame_choice),
          text(answers.waiting),
          text(answers.delivery),
          text(answers.aftersales),
          text(answers.recommend),
          text(answers.repurchase),
          text(answers.trust),
          text(answers.loyalty_reason),
          text(answers.feedback),
        ]
      }),
    ]

    const range = "'Responses'!A1"
    const updateUrl = new URL(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`,
    )
    updateUrl.searchParams.set("valueInputOption", "RAW")

    await googleApi(updateUrl.toString(), accessToken, {
      method: "PUT",
      body: JSON.stringify({ range, majorDimension: "ROWS", values }),
    })

    return NextResponse.json({
      spreadsheetId,
      spreadsheetUrl,
      responseCount: responses?.length ?? 0,
    })
  } catch {
    return NextResponse.json({ error: "Unable to sync responses to Google Sheets." }, { status: 502 })
  }
}
