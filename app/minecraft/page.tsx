"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { SITE_CONFIG, type JoinServerConfig } from "@/lib/site-config"
import ServerDirectory, { type DirectoryStatus } from "@/components/ServerDirectory"

export default function MinecraftPage() {
  const [servers, setServers] = useState<JoinServerConfig[]>([...SITE_CONFIG.servers])
  const [statuses, setStatuses] = useState<DirectoryStatus[]>([])

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const [joinResponse, statusResponse] = await Promise.all([
          fetch("/api/join/servers", { cache: "no-store" }),
          fetch("/api/status", { cache: "no-store" }),
        ])
        if (!active) return
        if (joinResponse.ok) {
          const data = await joinResponse.json()
          if (Array.isArray(data?.servers)) setServers(data.servers.filter((server: JoinServerConfig) => server.joinMode !== "none" && server.showStatus !== false).sort((a: JoinServerConfig, b: JoinServerConfig) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100)))
        }
        if (statusResponse.ok) {
          const data = await statusResponse.json()
          if (Array.isArray(data?.servers)) setStatuses(data.servers)
        }
      } catch { /* 取得できない場合も静的情報を表示 */ }
    }
    void load()
    const timer = window.setInterval(() => void load(), 30_000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])

  return (
    <div className="portal-bg min-h-screen text-white">
      <main className="max-w-6xl mx-auto px-5 py-14">
        <Link href="/" className="text-cyan-300 text-sm">← ホームへ戻る</Link>
        <div className="mt-6 mb-12">
          <p className="section-kicker">MCS</p>
          <h1 className="text-4xl md:text-6xl font-bold">Minecraft / MCS</h1>
          <p className="text-gray-400 mt-4 max-w-2xl">MCSはIlia./衣李亜のMinecraft関連サービス・コミュニティをまとめるブランドです。Server、Community、Eventなど、用途に合わせて展開します。</p>
        </div>
        <section className="portal-panel">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div><h2 className="text-2xl font-bold">MCS Servers</h2><p className="text-sm text-gray-400 mt-1">シリーズごとのサーバーリスト。カードを選択すると詳細と参加方法を確認できます。</p></div>
            <Link href="/join" className="portal-btn portal-btn-primary">参加方法を見る</Link>
          </div>
          <ServerDirectory servers={servers} statuses={statuses} showConnection />
          {servers.length === 0 && <div className="text-gray-400">現在公開中のサーバーはありません。</div>}
        </section>
        <div className="grid md:grid-cols-5 gap-4 mt-8">
          <Link href="/status" className="portal-card">📡<b className="block mt-2">稼働状況</b></Link>
          <Link href="/join" className="portal-card">🎮<b className="block mt-2">参加する</b></Link>
          <Link href="/rules" className="portal-card">📜<b className="block mt-2">ルール</b></Link>
          <Link href="/events" className="portal-card">🎉<b className="block mt-2">イベント</b></Link>
          <Link href="/map" className="portal-card">🗺️<b className="block mt-2">Dynmap</b></Link>
        </div>
      </main>
    </div>
  )
}
