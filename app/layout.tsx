import type { Metadata } from "next"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"

const title = "Desire Path"
const description =
  "Watch a shortcut form, draw a fence and see where people walk next. An editable pixel park with three pedestrian experiments."
export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL("https://desire-path-simulation.vercel.app"),
  openGraph: { title, description, type: "website", images: ["/park.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/park.png"] },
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
