"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

export default function LandingPage() {
  const router = useRouter()
  const [inputUrl, setInputUrl] = useState("")

  const handleAnalyze = () => {
    if (!inputUrl.trim()) return
    const cleanUrl = inputUrl
      .trim()
      .replace("https://", "")
      .replace("http://", "")
    router.push(`/${cleanUrl}`)
  }

  return (
    <main className="min-h-screen bg-bg text-slate-100 flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-10">
        <div className="max-w-3xl w-full text-center space-y-8">
          <div className="inline-flex items-center px-3 py-1 rounded-full border border-accent-soft bg-accent-soft text-xs font-medium text-accent">
            TrustLens · Seller Trust Intelligence
          </div>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">
            See{" "}
            <span className="text-accent">
              which seller you can actually trust
            </span>{" "}
            before you buy.
          </h1>
          <p className="text-muted text-base md:text-lg max-w-2xl mx-auto">
            Paste any Amazon, Flipkart or Meesho product link. TrustLens
            shows real seller risk, fake review patterns and trust score
            history in one view.
          </p>

          <div className="url-input-container mt-4 flex flex-col sm:flex-row gap-3 bg-card border border-border rounded-2xl p-2 shadow-card-soft">
            <input
              type="text"
              placeholder="Paste any Amazon, Flipkart or Meesho product URL..."
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              className="flex-1 bg-transparent border-none outline-none px-4 py-3 text-sm md:text-base placeholder:text-slate-500"
            />
            <button
              onClick={handleAnalyze}
              className="px-5 py-3 rounded-xl bg-accent text-white text-sm md:text-base font-medium hover:opacity-90 transition"
            >
              Analyze Seller Trust →
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}

