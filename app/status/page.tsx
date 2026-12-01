"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"

type Status = "online" | "degraded" | "maintenance" | "offline" | "unknown"
type ServerStatus = { id: string; name: string; label: string; status: Status; checkedAt: string }
type StatusResponse = { servers: ServerStatus[]; updatedAt: string; staleAfterSeconds: number }

const STATUS: Record<Status, { label: string; color: string; dot: string; description: string }> = {
  online: { label: "ONLINE", color: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300", dot: "bg-emerald-400", description: "正常に稼働しています" },
  degraded: { label: "DEGRADED", color: "border-amber-400/30 bg-amber-400/10 text-amber-300", dot: "bg-amber-400", description: "一部機能に問題が発生しています" },
  maintenance: { label: "MAINTENANCE", color: "border-sky-400/30 bg-sky-400/10 text-sky-300", dot: "bg-sky-400", description: "メンテナンス中です" },
  offline: { label: "OFFLINE", color: "border-rose-400/30 bg-rose-400/10 text-rose-300", dot: "bg-rose-400", description: "停止中、または応答を確認できません" },
  unknown: { label: "UNKNOWN", color: "border-white/15 bg-white/5 text-gray-300", dot: "bg-gray-400", description: "まだ稼働情報を受信していません" },
}

export default function StatusPage() {
  const [data, setData] = useState<StatusResponse | null>(null)
  const [error, setError] = useState(false)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)
  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/status", { cache: "no-store" })
      if (!response.ok) throw new Error("status request failed")
      setData(await response.json() as StatusResponse)
      setError(false)
      setLastRefresh(new Date())
    } catch { setError(true) }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 30_000)
    return () => window.clearInterval(timer)
  }, [refresh])

  const counts = data?.servers.reduce((acc, server) => { acc[server.status] = (acc[server.status] ?? 0) + 1; return acc }, {} as Record<string, number>)
  const hasIncident = !!data?.servers.some((server) => server.status === "degraded" || server.status === "maintenance" || server.status === "offline")

  return <div className="portal-bg min-h-screen text-white"><main className="relative z-10 max-w-5xl mx-auto px-5 py-14">
    <Link href="/" className="text-cyan-300 text-sm hover:underline">← ホームへ戻る</Link>
    <header className="mt-6 mb-10"><p className="section-kicker">MCS / SYSTEM STATUS</p><h1 className="text-4xl md:text-5xl font-bold">Server Status</h1><p className="text-gray-400 mt-4">MCS各サーバーの稼働状況を確認できます。状態は約30秒ごとに自動更新されます。</p></header>
    <section className="portal-panel mb-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm text-gray-400">NETWORK STATUS</p><h2 className="text-2xl font-bold mt-1">{!data ? "確認中..." : hasIncident ? "一部サービスに問題があります" : "サービスは正常です"}</h2><p className="text-xs text-gray-500 mt-2">{data ? `稼働 ${counts?.online ?? 0} / 停止・問題 ${((counts?.offline ?? 0) + (counts?.degraded ?? 0) + (counts?.maintenance ?? 0))} / 未確認 ${counts?.unknown ?? 0}` : "稼働状況を取得しています"}</p></div><button type="button" onClick={() => void refresh()} className="portal-btn portal-btn-secondary">↻ 更新</button></div>{error && <p className="text-rose-300 text-sm mt-4">稼働情報を取得できませんでした。時間をおいて再度お試しください。</p>}</section>
    <section className="grid sm:grid-cols-2 gap-4" aria-live="polite">{(data?.servers ?? []).map((server) => { const state = STATUS[server.status]; return <article key={server.id} className="portal-card"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs tracking-widest text-gray-500">{server.name}</p><h3 className="text-xl font-bold mt-1">{server.label}</h3></div><span className={`shrink-0 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold ${state.color}`}><span className={`w-2 h-2 rounded-full ${state.dot}`} />{state.label}</span></div><p className="text-sm text-gray-400 mt-4">{state.description}</p><p className="text-xs text-gray-600 mt-3">最終確認：{server.checkedAt ? new Date(server.checkedAt).toLocaleString("ja-JP") : "未確認"}</p></article> })}{!data && <div className="portal-card sm:col-span-2 text-center text-gray-400">サーバー情報を読み込んでいます...</div>}</section>
    <section className="mt-8 rounded-2xl border border-white/10 bg-black/10 p-5"><h2 className="font-bold">ステータスについて</h2><div className="grid sm:grid-cols-2 gap-3 mt-4 text-sm">{(["online", "degraded", "maintenance", "offline", "unknown"] as Status[]).map((key) => <div key={key} className="flex items-center gap-2"><span className={`w-2 h-2 rounded-full ${STATUS[key].dot}`} /><b className="w-28">{STATUS[key].label}</b><span className="text-gray-400">{STATUS[key].description}</span></div>)}</div><p className="text-xs text-gray-500 mt-5">非公開サーバーを含む全サーバーの状態を表示しています。接続先アドレス、プレイヤー数、内部情報などは公開しません。</p><p className="text-xs text-gray-600 mt-2">{lastRefresh ? `ページ更新：${lastRefresh.toLocaleTimeString("ja-JP")}` : ""}</p></section>
    <div className="mt-8 flex flex-wrap gap-3"><Link href="/join" className="portal-btn portal-btn-primary">参加方法を見る</Link><Link href="/news" className="portal-btn portal-btn-secondary">お知らせ・メンテナンス情報</Link></div>
  </main></div>
}
