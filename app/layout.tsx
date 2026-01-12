import type React from "react"
import type { Metadata } from "next"
import { Inter, JetBrains_Mono, Playfair_Display } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"

const _inter = Inter({ subsets: ["latin"], variable: "--font-inter" })
const _jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" })
const _playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-serif" })

export const metadata: Metadata = {
  title: "Desire Path Decision Simulation | Quant Psychology",
  description:
    "Interactive behavioral modeling simulation exploring agent decision-making between shortcuts and official paths. Adjust psychological parameters like time sensitivity, norm aversion, and risk tolerance.",
  keywords: [
    "behavioral modeling",
    "decision simulation",
    "quant psychology",
    "desire paths",
    "cognitive modeling",
    "agent-based simulation",
    "psychology experiment",
    "shortcut behavior",
  ],
  authors: [{ name: "Desire Path Simulation" }],
  openGraph: {
    title: "Desire Path Decision Simulation",
    description:
      "Explore why people take shortcuts instead of following official paths through interactive psychological modeling.",
    type: "website",
    siteName: "Desire Path Simulation",
  },
  twitter: {
    card: "summary_large_image",
    title: "Desire Path Decision Simulation",
    description:
      "Interactive simulation exploring agent decision-making between shortcuts and official paths.",
  },
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${_inter.variable} ${_jetbrainsMono.variable} ${_playfair.variable} font-sans antialiased`}>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
