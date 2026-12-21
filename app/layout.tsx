import type { Metadata } from "next"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"

const title = "Desire Path"
const description =
  "Draw a path, close a bridge or follow one walker. Compare the shortcuts your crowd makes in Trinity Bellwoods with trails mapped by Toronto."
export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL("https://desire-path-simulation.vercel.app"),
  openGraph: { title, description, type: "website", images: ["/bellwoods.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/bellwoods.png"] },
  icons: { icon: "/fork.svg" },
}
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  )
}
