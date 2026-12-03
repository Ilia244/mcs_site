"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import ServerDirectory, { type DirectoryStatus } from "@/components/ServerDirectory"

type Status = "online" | "degraded" | "maintenance" | "offline" | "unknown"
type ServerStatus = {
  id: string; name: string; label: string; description?: string; seriesId?: string; seriesName?: string
  joinMode?: "lobby" | "special" | "none"; sortOrder?: number; thumbnailUrl?: string
  status: Status; checkedAt: string; players?: number | null; maxPlayers?: number | null
}
type StatusResponse = { servers: ServerStatus[]; updatedAt: string; staleAfterSeconds: number }

const STATUS: Record<Status, { label: string; dot: string; description: string }> = {
  online: { label: "ONLINE", dot: "bg-emerald-400", description: "正常に稼働しています" },
  degraded: { label: "DEGRADED", dot: "bg-amber-400", description: "一部機能に問題が発生しています" },
  maintenance: { label: "MAINTENANCE", dot: "bg-sky-400", description: "メンテナンス中です" },
  offline: { label: "OFFLINE", dot: "bg-rose-400", description: "停止中、または応答を確認できません" },
  unknown: { label: "UNKNOWN", dot: "bg-gray-400", description: "まだ稼働情報を受信していません" },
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

  const counts = useMemo(() => data?.servers.reduce((acc, server) => { acc[server.status] = (acc[server.status] ?? 0) + 1; return acc }, {} as Record<string, number>), [data])
  const hasIncident = !!data?.servers.some((server) => server.status === "degraded" || server.status === "maintenance" || server.status === "offline")
  const directoryStatuses: DirectoryStatus[] = (data?.servers || []).map((server) => ({
    id: server.id, status: server.status, players: server.players, maxPlayers: server.maxPlayers, checkedAt: server.checkedAt,
  }))

  return <div className="portal-bg min-h-screen text-white"><main className="relative z-10 max-w-5xl mx-auto px-5 py-14">
    <Link href="/" className="text-cyan-300 text-sm hover:underline">← ホームへ戻る</Link>
    <header className="mt-6 mb-10"><p className="section-kicker">MCS / SYSTEM STATUS</p><h1 className="text-4xl md:text-5xl font-bold">Server Status</h1><p className="text-gray-400 mt-4">MCS各サーバーの稼働状況とオンライン人数を確認できます。状態は約30秒ごとに自動更新されます。</p></header>
    <section className="portal-panel mb-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm text-gray-400">NETWORK STATUS</p><h2 className="text-2xl font-bold mt-1">{!data ? "確認中..." : hasIncident ? "一部サービスに問題があります" : "サービスは正常です"}</h2><p className="text-xs text-gray-500 mt-2">{data ? `稼働 ${counts?.online ?? 0} / 停止・問題 ${((counts?.offline ?? 0) + (counts?.degraded ?? 0) + (counts?.maintenance ?? 0))} / 未確認 ${counts?.unknown ?? 0}` : "稼働状況を取得しています"}</p></div><button type="button" onClick={() => void refresh()} className="portal-btn portal-btn-secondary">↻ 更新</button></div>{error && <p className="text-rose-300 text-sm mt-4">稼働情報を取得できませんでした。時間をおいて再度お試しください。</p>}</section>
    {data ? <ServerDirectory servers={data.servers} statuses={directoryStatuses} /> : <div className="portal-card text-center text-gray-400">サーバー情報を読み込んでいます...</div>}
    <section className="mt-8 rounded-2xl border border-white/10 bg-black/10 p-5"><h2 className="font-bold">ステータスについて</h2><div className="grid sm:grid-cols-2 gap-3 mt-4 text-sm">{(["online", "degraded", "maintenance", "offline", "unknown"] as Status[]).map((key) => <div key={key} className="flex items-center gap-2"><span className={`w-2 h-2 rounded-full ${STATUS[key].dot}`} /><b className="w-28">{STATUS[key].label}</b><span className="text-gray-400">{STATUS[key].description}</span></div>)}</div><p className="text-xs text-gray-500 mt-5">オンライン人数は取得できたサーバーのみ表示します。OFFLINE・未確認・人数取得失敗時は「—」になります。</p><p className="text-xs text-gray-600 mt-2">{lastRefresh ? `ページ更新：${lastRefresh.toLocaleTimeString("ja-JP")}` : ""}</p></section>
    <div className="mt-8 flex flex-wrap gap-3"><Link href="/join" className="portal-btn portal-btn-primary">参加方法を見る</Link><Link href="/news" className="portal-btn portal-btn-secondary">お知らせ・メンテナンス情報</Link></div>
  </main></div>
}
