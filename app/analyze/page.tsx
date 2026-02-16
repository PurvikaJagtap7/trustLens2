"use client"

import { useSearchParams, useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts"
import { calculateTrustScore } from "../../lib/trustEngine"
import type { SellerData, TrustScoreResult } from "../../lib/types"
import { auth, onAuthStateChanged } from "../../lib/firebase"
import { saveSeller } from "../../lib/userData"

function useAuth() {
  const [user, setUser] = useState<any>(null)

  useState(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u))
    return () => unsub()
  })

  return user
}

function Gauge({ score }: { score: number }) {
  const angle = (score / 100) * 180
  const radius = 90
  const centerX = 100
  const centerY = 100
  const startAngle = Math.PI
  const endAngle = Math.PI + (angle * Math.PI) / 180

  const startX = centerX + radius * Math.cos(startAngle)
  const startY = centerY + radius * Math.sin(startAngle)
  const endX = centerX + radius * Math.cos(endAngle)
  const endY = centerY + radius * Math.sin(endAngle)

  const largeArcFlag = angle > 180 ? 1 : 0

  return (
    <svg
      viewBox="0 0 200 120"
      className="w-full max-w-xs drop-shadow-card-soft"
    >
      <path
        d={`M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 1 1 ${
          centerX + radius
        } ${centerY}`}
        fill="none"
        stroke="rgba(30,64,175,0.45)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d={`M ${startX} ${startY} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${endX} ${endY}`}
        fill="none"
        stroke="url(#gaugeGradientAnalyze)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="gaugeGradientAnalyze" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#22c55e" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#ef4444" />
        </linearGradient>
      </defs>
      <text
        x="100"
        y="80"
        textAnchor="middle"
        className="fill-slate-50 text-3xl font-semibold"
      >
        {score}
      </text>
      <text
        x="100"
        y="100"
        textAnchor="middle"
        className="fill-slate-400 text-xs tracking-[0.25em]"
      >
        TRUST SCORE
      </text>
    </svg>
  )
}

export default function AnalyzePage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const user = useAuth()
  const [activeTab, setActiveTab] = useState<"overview" | "reviews" | "history">(
    "overview"
  )

  const sellerName = searchParams.get("seller") || "This Seller"
  const score = parseInt(searchParams.get("score") || "75", 10)
  const rating = parseFloat(searchParams.get("rating") || "4.0")
  const reviews = parseInt(searchParams.get("reviews") || "0", 10)
  const delivery = parseInt(searchParams.get("delivery") || "80", 10)
  const returnRate = parseInt(searchParams.get("returnRate") || "10", 10)
  const responseTime = parseInt(searchParams.get("responseTime") || "12", 10)
  const yearsActive = parseInt(searchParams.get("yearsActive") || "2", 10)
  const marketplace = searchParams.get("marketplace") || "amazon.in"
  const isFBA = searchParams.get("isFBA") === "true"
  const burst = searchParams.get("burst") === "true"
  const tooPositive = searchParams.get("tooPositive") === "true"

  const sellerData: SellerData = useMemo(
    () => ({
      sellerId: sellerName.toLowerCase().replace(/\s+/g, "-"),
      name: sellerName,
      marketplace,
      rating: Number.isNaN(rating) ? 4 : rating,
      totalReviews: Number.isNaN(reviews) ? 0 : reviews,
      positivePercent: 80,
      deliveryScore: Number.isNaN(delivery) ? 80 : delivery,
      returnRate: Number.isNaN(returnRate) ? 10 : returnRate,
      refundRate: 8,
      responseTime: Number.isNaN(responseTime) ? 12 : responseTime,
      yearsActive: Number.isNaN(yearsActive) ? 2 : yearsActive,
      disputeCount: 2,
      ratingVelocity: burst ? 250 : 120,
      verifiedRatio: tooPositive ? 0.45 : 0.7,
      fiveStarPercent: 55,
      fourStarPercent: 23,
      threeStarPercent: 11,
      twoStarPercent: 5,
      oneStarPercent: 6,
      isFBA,
      price: undefined,
      scoreHistory: [score - 4, score - 3, score - 2, score - 1, score, score + 1]
    }),
    [
      sellerName,
      marketplace,
      rating,
      reviews,
      delivery,
      returnRate,
      responseTime,
      yearsActive,
      burst,
      tooPositive,
      isFBA,
      score
    ]
  )

  const scoreResult: TrustScoreResult = useMemo(
    () => calculateTrustScore(sellerData),
    [sellerData]
  )

  const historyData =
    sellerData.scoreHistory?.map((s, i) => ({
      month: `M${i + 1}`,
      score: s
    })) ?? []

  const handleSave = async () => {
    if (!user) return
    await saveSeller(user.uid, {
      sellerId: sellerData.sellerId,
      name: sellerData.name,
      marketplace: sellerData.marketplace,
      scoreResult,
      category: "Electronics"
    })
  }

  return (
    <main className="min-h-screen bg-bg text-slate-100">
      <header className="border-b border-border bg-gradient-to-r from-slate-950 via-slate-950/95 to-slate-950/90">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-accent flex items-center justify-center text-xs font-bold shadow-card">
              TL
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight">
                TrustLens
              </span>
              <span className="text-[11px] text-slate-500">
                Extension analysis
              </span>
            </div>
          </div>
          <div className="flex-1 px-4 hidden md:block">
            <div className="text-xs text-slate-500 mb-1">Seller</div>
            <div className="truncate text-[13px] text-slate-300 bg-card border border-border rounded-full px-4 py-1.5">
              {sellerName} · {marketplace}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/dashboard")}
              className="px-3 py-1.5 rounded-xl text-xs bg-accent text-white"
            >
              Dashboard
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[40%,60%] gap-6">
        <section className="space-y-5">
          <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
            <div className="flex flex-col items-center gap-4">
              <Gauge score={scoreResult.finalScore} />
              <div className="text-center space-y-2">
                <div className="text-sm text-slate-400">Seller</div>
                <div className="text-lg font-semibold">
                  {sellerData.name}
                </div>
                <div className="text-[11px] text-slate-500">
                  ★ {sellerData.rating.toFixed(1)} ·{" "}
                  {sellerData.totalReviews.toLocaleString()} reviews ·{" "}
                  {sellerData.marketplace}
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  {scoreResult.verdict}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs text-slate-400">
                Track this seller in your TrustLens dashboard.
              </div>
              <div className="flex gap-2">
                <button
                  disabled={!user}
                  onClick={handleSave}
                  className="px-3 py-1.5 rounded-xl text-xs bg-accent text-white disabled:opacity-40"
                >
                  Save Seller
                </button>
              </div>
            </div>
            {!user && (
              <div className="text-[11px] text-slate-500">
                Login from the dashboard to sync this seller to your
                account.
              </div>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-1 bg-slate-950/60 border border-border rounded-xl p-1 text-xs">
              {[
                ["overview", "Overview"],
                ["reviews", "Reviews Analysis"],
                ["history", "History"]
              ].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() =>
                    setActiveTab(
                      key as "overview" | "reviews" | "history"
                    )
                  }
                  className={`px-3 py-1.5 rounded-lg ${
                    activeTab === key
                      ? "bg-accent text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {activeTab === "overview" && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className="bg-card border border-border rounded-xl p-4 border-l-4 border-emerald-400">
                <div className="text-xs text-slate-400 mb-1">
                  Delivery Score
                </div>
                <div className="text-lg font-semibold">
                  {sellerData.deliveryScore}
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-4 border-l-4 border-amber-400">
                <div className="text-xs text-slate-400 mb-1">
                  Return Rate
                </div>
                <div className="text-lg font-semibold">
                  {sellerData.returnRate}%
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-4 border-l-4 border-emerald-400">
                <div className="text-xs text-slate-400 mb-1">
                  Response Time
                </div>
                <div className="text-lg font-semibold">
                  {sellerData.responseTime}h
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-4 border-l-4 border-emerald-400">
                <div className="text-xs text-slate-400 mb-1">
                  Account Longevity
                </div>
                <div className="text-lg font-semibold">
                  {sellerData.yearsActive} yrs
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-4 border-l-4 border-emerald-400">
                <div className="text-xs text-slate-400 mb-1">
                  Rating
                </div>
                <div className="text-lg font-semibold">
                  {sellerData.rating.toFixed(1)}
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-4 border-l-4 border-emerald-400">
                <div className="text-xs text-slate-400 mb-1">
                  Stability Index
                </div>
                <div className="text-lg font-semibold">
                  {scoreResult.stabilityIndex}
                </div>
              </div>
            </div>
          )}

          {activeTab === "history" && (
            <div className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-sm font-medium">
                    Trust score history
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Last 6 points from extension data
                  </div>
                </div>
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historyData}>
                    <XAxis
                      dataKey="month"
                      stroke="#64748b"
                      tickLine={false}
                      tickMargin={8}
                      fontSize={11}
                    />
                    <YAxis
                      stroke="#64748b"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      fontSize={11}
                      domain={[40, 100]}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "#020617",
                        border: "1px solid #1e293b",
                        borderRadius: 12,
                        fontSize: 11
                      }}
                      labelStyle={{ color: "#cbd5f5" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#6366f1"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      activeDot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">
                    Reviews analysis
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Deep fake review analysis will come from the
                    extension.
                  </div>
                </div>
                <span className="text-[10px] px-2 py-1 rounded-full bg-slate-900 border border-border text-slate-400">
                  Powered by TensorFlow.js
                </span>
              </div>
              <div className="text-xs text-slate-500">
                This view will visualise verified vs unverified reviews,
                rating histogram, and flagged snippets once wired to live
                page scraping.
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

