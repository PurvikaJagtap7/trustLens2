import type { Metadata } from "next"
import "./../styles.css"

export const metadata: Metadata = {
  title: "TrustLens — Seller Trust Intelligence",
  description: "TrustLens analyzes marketplace sellers like BuyHatke, but for trust instead of price."
}

export default function RootLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-bg text-slate-100">
        {children}
      </body>
    </html>
  )
}

