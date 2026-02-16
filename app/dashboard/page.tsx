"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { auth, onAuthStateChanged, signInWithGoogle } from "../../lib/firebase"
import { collection, getDocs, doc, setDoc } from "firebase/firestore"
import { db } from "../../lib/firebase"
import { loadSavedSellers } from "../../lib/userData"
import type { TrustScoreResult } from "../../lib/types"

type SavedSeller = {
  id: string
  name: string
  marketplace?: string
  scoreResult?: TrustScoreResult
  category?: string
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [saved, setSaved] = useState<SavedSeller[]>([])
  const [activeTab, setActiveTab] = useState<"overview" | "analytics" | "alerts" | "personalize">(
    "overview"
  )
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("All categories")
  const [sortBy, setSortBy] = useState("Trust Score")

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        const sellers = await loadSavedSellers(u.uid)
        setSaved(sellers as SavedSeller[])
        
        // Load alerts
        const alertsSnapshot = await getDocs(
          collection(db, 'users', u.uid, 'alerts')
        )
        const alertsData = alertsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        alertsData.sort((a, b) => 
          new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        )
        setAlerts(alertsData)
        setUnreadCount(alertsData.filter((a: any) => !a.read).length)
      }
    })
    return () => unsub()
  }, [])

  const markAsRead = async (alertId: string) => {
    if (!user) return
    
    await setDoc(
      doc(db, 'users', user.uid, 'alerts', alertId),
      { read: true },
      { merge: true }
    )
    
    setAlerts(alerts.map((a: any) => 
      a.id === alertId ? { ...a, read: true } : a
    ))
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  const handleLogin = async () => {
    const u = await signInWithGoogle()
    if (u) {
      const sellers = await loadSavedSellers(u.uid)
      setSaved(sellers as SavedSeller[])
    }
  }

  const filtered = saved
    .filter((s) =>
      search
        ? s.name.toLowerCase().includes(search.toLowerCase())
        : true
    )
    .filter((s) =>
      categoryFilter === "All categories"
        ? true
        : (s.category || "Electronics") === categoryFilter
    )
    .sort((a, b) => {
      if (sortBy === "Trust Score") {
        return (
          (b.scoreResult?.finalScore || 0) -
          (a.scoreResult?.finalScore || 0)
        )
      }
      return (b.name || "").localeCompare(a.name || "")
    })

  const avgTrust =
    filtered.length > 0
      ? Math.round(
          filtered.reduce(
            (acc, s) => acc + (s.scoreResult?.finalScore || 0),
            0
          ) / filtered.length
        )
      : 0

  const highRisk = filtered.filter(
    (s) => (s.scoreResult?.riskLevel || "LOW") === "HIGH"
  ).length

  const trendData =
    filtered[0]?.scoreResult?.stabilityIndex && filtered.length
      ? filtered.slice(0, 6).map((s, i) => ({
          label: `S${i + 1}`,
          score: s.scoreResult?.finalScore || 0
        }))
      : []

  return (
    <main className="min-h-screen bg-bg text-slate-100">
      <header className="border-b border-border bg-slate-950/95">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-accent flex items-center justify-center text-xs font-bold shadow-card">
              TL
            </div>
            <nav className="flex items-center gap-4 text-xs">
              <button
                onClick={() => router.push("/dashboard")}
                className="font-medium text-slate-100"
              >
                Dashboard
              </button>
              <button
                onClick={() => router.push("/dashboard")}
                className="text-slate-500 hover:text-slate-200"
              >
                Watchlist
              </button>
              <button
                onClick={() => router.push("/compare")}
                className="text-slate-500 hover:text-slate-200"
              >
                Compare
              </button>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center text-[11px]">
                {user.displayName?.[0] || "U"}
              </div>
            ) : (
              <button
                onClick={handleLogin}
                className="px-3 py-1.5 rounded-xl bg-accent text-white text-xs"
              >
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex gap-1 bg-slate-950/60 border border-border rounded-xl p-1 text-xs">
            {[
              ["overview", "Overview"],
              ["analytics", "Analytics"],
              ["alerts", "Alerts"],
              ["personalize", "Personalize"]
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() =>
                  setActiveTab(
                    key as "overview" | "analytics" | "alerts" | "personalize"
                  )
                }
                className={`px-3 py-1.5 rounded-lg relative ${
                  activeTab === key
                    ? "bg-accent text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {label}
                {key === "alerts" && unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 bg-rose-500 rounded-full text-[10px] flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3 items-center">
          <div className="flex-1 w-full">
            <input
              type="text"
              placeholder="Search sellers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-card border border-border rounded-xl px-4 py-2.5 text-sm placeholder:text-slate-500"
            />
          </div>
          <div className="flex gap-2 text-xs">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-card border border-border rounded-xl px-3 py-2"
            >
              <option>All categories</option>
              <option>Electronics</option>
              <option>Fashion</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-card border border-border rounded-xl px-3 py-2"
            >
              <option>Trust Score</option>
              <option>Name</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr),minmax(0,3fr)] gap-5">
          <div className="bg-card border border-border rounded-2xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-sm font-medium">
                  Overall TrustLens score
                </div>
                <div className="text-[11px] text-slate-500">
                  Weighted across your saved sellers
                </div>
              </div>
              <div className="text-3xl font-semibold">
                {avgTrust || "--"}
              </div>
            </div>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <XAxis
                    dataKey="label"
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
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="text-xs text-slate-400">
                Total Saved
              </div>
              <div className="text-2xl font-semibold mt-1">
                {saved.length}
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="text-xs text-slate-400">
                Avg Trust Score
              </div>
              <div className="text-2xl font-semibold mt-1">
                {avgTrust || "--"}
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="text-xs text-slate-400">
                High Risk
              </div>
              <div className="text-2xl font-semibold mt-1">
                {highRisk}
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="text-xs text-slate-400">
                Categories
              </div>
              <div className="text-2xl font-semibold mt-1">3</div>
            </div>
          </div>
        </div>

        {activeTab === "alerts" && (
          <section className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-sm font-medium">
                  Trust Score Alerts
                </div>
                <div className="text-[11px] text-slate-500">
                  Notifications when saved sellers&apos; trust scores change
                </div>
              </div>
              {unreadCount > 0 && (
                <span className="px-3 py-1 bg-rose-500 text-white rounded-full text-xs font-semibold">
                  {unreadCount} new
                </span>
              )}
            </div>

            {alerts.length === 0 ? (
              <div className="text-center py-10">
                <div className="text-4xl mb-3">🔔</div>
                <h3 className="text-sm font-medium mb-2">No Alerts Yet</h3>
                <p className="text-xs text-slate-500">
                  We&apos;ll notify you when a saved seller&apos;s trust score changes significantly
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert: any) => (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-xl border cursor-pointer transition-all relative ${
                      alert.read
                        ? "bg-slate-950/40 border-border"
                        : "bg-accent/5 border-accent/30"
                    } ${
                      alert.severity === "HIGH"
                        ? "border-l-4 border-l-rose-500"
                        : alert.severity === "MEDIUM"
                        ? "border-l-4 border-l-amber-500"
                        : "border-l-4 border-l-slate-500"
                    }`}
                    onClick={() => !alert.read && markAsRead(alert.id)}
                  >
                    <div className="flex gap-3">
                      <div className="text-2xl">
                        {alert.type === "SCORE_DROP" ? "📉" : "⚠️"}
                      </div>
                      <div className="flex-1">
                        <h4 className="text-sm font-medium mb-1">
                          {alert.sellerName}
                        </h4>
                        <p className="text-xs text-slate-400 mb-2">
                          {alert.type === "SCORE_DROP"
                            ? `Trust score dropped ${alert.drop} points`
                            : `Trust score fell below ${alert.newScore}`}
                        </p>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-slate-500">{alert.oldScore}</span>
                          <span className="text-slate-600">→</span>
                          <span className="text-rose-400 font-semibold">{alert.newScore}</span>
                          <span className="text-slate-500 ml-auto">
                            {new Date(alert.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      {!alert.read && (
                        <div className="absolute top-4 right-4 w-2 h-2 bg-accent rounded-full"></div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab !== "alerts" && (
          <section className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-sm font-medium">
                  Saved sellers
                </div>
                <div className="text-[11px] text-slate-500">
                  Sellers you&apos;ve added from TrustLens
                </div>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="text-center py-10 text-sm text-slate-500">
                No saved sellers yet. Analyze a product and use{" "}
                <span className="text-slate-200 font-medium">
                  Save Seller
                </span>{" "}
                to build your watchlist.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filtered.map((s) => (
                  <div
                    key={s.id}
                    className="bg-slate-950/40 border border-border rounded-xl px-4 py-3 flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium">
                          {s.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {s.marketplace || "Marketplace"} ·{" "}
                          {s.category || "Electronics"}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-400">
                          Trust score
                        </div>
                        <div className="text-lg font-semibold">
                          {s.scoreResult?.finalScore ?? "--"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-900 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-400"
                          style={{
                            width: `${s.scoreResult?.finalScore || 0}%`
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  )
}

