"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts"
import { auth, onAuthStateChanged } from "../../lib/firebase"
import { loadSavedSellers } from "../../lib/userData"
import type { TrustScoreResult } from "../../lib/types"

type SavedSeller = {
  id: string
  name: string
  marketplace?: string
  scoreResult?: TrustScoreResult
}

export default function ComparePage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [saved, setSaved] = useState<SavedSeller[]>([])
  const [sellerAId, setSellerAId] = useState<string>("")
  const [sellerBId, setSellerBId] = useState<string>("")

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        const sellers = await loadSavedSellers(u.uid)
        setSaved(sellers as SavedSeller[])
        if (sellers.length >= 2) {
          setSellerAId(sellers[0].id)
          setSellerBId(sellers[1].id)
        }
      }
    })
    return () => unsub()
  }, [])

  const sellerA = saved.find((s) => s.id === sellerAId)
  const sellerB = saved.find((s) => s.id === sellerBId)

  const trendData =
    sellerA && sellerB
      ? Array.from({ length: 6 }).map((_, index) => {
          const baseA = sellerA.scoreResult?.finalScore || 0
          const baseB = sellerB.scoreResult?.finalScore || 0
          const offset = (index - 3) * 1.5
          return {
            point: `P${index + 1}`,
            a: Math.max(40, Math.min(100, baseA + offset)),
            b: Math.max(40, Math.min(100, baseB - offset))
          }
        })
      : []

  const verdict =
    sellerA && sellerB
      ? (sellerA.scoreResult?.finalScore || 0) >=
        (sellerB.scoreResult?.finalScore || 0)
        ? `${sellerA.name} is the safer choice`
        : `${sellerB.name} is the safer choice`
      : "Choose two sellers to compare"

  return (
    <main className="min-h-screen bg-bg text-slate-100">
      <header className="border-b border-border bg-slate-950/95">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-accent flex items-center justify-center text-xs font-bold shadow-card">
              TL
            </div>
            <button
              onClick={() => router.push("/dashboard")}
              className="text-xs text-slate-400 hover:text-slate-100"
            >
              Dashboard
            </button>
            <span className="text-xs text-slate-600">/</span>
            <span className="text-xs text-slate-100 font-medium">
              Compare
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-semibold">
              Compare Sellers
            </div>
            <div className="text-xs text-slate-500">
              Pick any two saved sellers for side-by-side trust
              comparison.
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
            <div className="text-xs text-slate-400 mb-1">
              Seller A
            </div>
            <select
              value={sellerAId}
              onChange={(e) => setSellerAId(e.target.value)}
              className="w-full bg-slate-950 border border-border rounded-xl px-3 py-2 text-xs"
            >
              <option value="">Select seller</option>
              {saved.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
            <div className="text-xs text-slate-400 mb-1">
              Seller B
            </div>
            <select
              value={sellerBId}
              onChange={(e) => setSellerBId(e.target.value)}
              className="w-full bg-slate-950 border border-border rounded-xl px-3 py-2 text-xs"
            >
              <option value="">Select seller</option>
              {saved.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="text-xs text-slate-400 mb-1">
              Seller A score
            </div>
            <div className="text-xl font-semibold mb-1">
              {sellerA?.scoreResult?.finalScore ?? "--"}
            </div>
            <div className="text-[11px] text-slate-500">
              {sellerA?.name || "Choose a seller"}
            </div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="text-xs text-slate-400 mb-1">
              Seller B score
            </div>
            <div className="text-xl font-semibold mb-1">
              {sellerB?.scoreResult?.finalScore ?? "--"}
            </div>
            <div className="text-[11px] text-slate-500">
              {sellerB?.name || "Choose a seller"}
            </div>
          </div>
        </section>

        <section className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <div className="text-sm font-medium">
            Trust trend comparison
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <XAxis
                  dataKey="point"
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
                  dataKey="a"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Seller A"
                />
                <Line
                  type="monotone"
                  dataKey="b"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Seller B"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-300">
            {verdict}
          </div>
        </section>
      </div>
    </main>
  )
}

