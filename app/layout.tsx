import "./globals.css"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" })
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" })

export const metadata: Metadata = {
  title: "Clearview Research | Spectacle Patient Experience Study",
  description: "Share your experience with spectacle affordability, optical dispensing, and patient care in this confidential academic survey.",
  applicationName: "Clearview Research",
}

export const viewport: Viewport = {
  themeColor: "#f5f7f2",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className="bg-background"><body className={`${geistSans.variable} ${geistMono.variable} font-sans`}>{children}</body></html>
}
