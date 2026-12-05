import "server-only"
import { getToken, startAuthorization } from "@vercel/connect"
import { headers } from "next/headers"

export const GOOGLE_SHEETS_CONNECTOR = "google/optometry-survey-response-sheet"
export const GOOGLE_SHEETS_SCOPE = "https://www.googleapis.com/auth/drive.file"

function getUserSubject(userId: string) {
  return {
    subject: { type: "user" as const, id: userId },
    scopes: [GOOGLE_SHEETS_SCOPE],
  }
}

export function getGoogleSheetsToken(userId: string) {
  return getToken(GOOGLE_SHEETS_CONNECTOR, getUserSubject(userId))
}

export async function startGoogleSheetsAuthorization(userId: string) {
  const origin = await getAppOrigin()
  const { url } = await startAuthorization(
    GOOGLE_SHEETS_CONNECTOR,
    getUserSubject(userId),
    { callbackUrl: `${origin}/admin?googleSheetsAuthorized=1` },
  )
  return url
}

async function getAppOrigin() {
  if (process.env.NODE_ENV !== "production" && process.env.V0_RUNTIME_URL) {
    return process.env.V0_RUNTIME_URL
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`

  const requestHeaders = await headers()
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host")
  if (!host) throw new Error("Unable to determine the application origin.")
  return `${requestHeaders.get("x-forwarded-proto") ?? "https"}://${host}`
}
