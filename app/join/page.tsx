"use client"

import Link from "next/link"
import { Suspense, useEffect, useState } from "react"

import { STREAM_CONFIG, DEFAULT_JOIN_SERVERS, type JoinServerConfig } from "@/lib/site-config"
import ServerDirectory, { type DirectoryStatus } from "@/components/ServerDirectory"

function JoinContent() {
  const [servers, setServers] = useState<JoinServerConfig[]>(DEFAULT_JOIN_SERVERS)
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
          if (Array.isArray(data?.servers) && data.servers.length) setServers(data.servers.filter((item: JoinServerConfig) => item.joinMode !== "none"))
        }
        if (statusResponse.ok) {
          const data = await statusResponse.json()
          if (Array.isArray(data?.servers)) setStatuses(data.servers)
        }
      } catch { /* 公開情報が取得できない場合も参加案内は表示する */ }
    }
    void load()
    const timer = window.setInterval(() => void load(), 30_000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])

  const lobby =
    servers.find((item) => item.id.toLowerCase() === "lobby") ??
    servers.find((item) => item.name.toLowerCase() === "lobby") ??
    null

  const availableServers = servers.filter((item) => item.id !== lobby?.id)

  return (
    <div className="portal-bg min-h-screen text-white">
      <main className="relative z-10 max-w-5xl mx-auto px-5 py-14">
        <Link href="/" className="text-cyan-300 text-sm">
          ← ホームへ戻る
        </Link>

        <div className="mt-6 mb-10">
          <p className="section-kicker">MCS / JOIN</p>
          <h1 className="text-4xl md:text-5xl font-bold">Minecraft参加方法</h1>
          <p className="text-gray-400 mt-4">
            MCSでは、通常のサーバーはまずロビーへ参加し、ロビー内から各サーバーへ移動します。
          </p>
        </div>

        {STREAM_CONFIG.live && STREAM_CONFIG.participationEnabled && (
        <>
        <Link href="/status" className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4 transition hover:bg-cyan-400/10">
          <span><b className="block">サーバー稼働状況</b><span className="text-sm text-gray-400">参加前に各サーバーの状態を確認できます。</span></span>
          <span className="text-cyan-300 text-sm">Statusを見る →</span>
        </Link>
        <div className="live-card live-card-active mb-8">
            <div>
              <p className="text-xs text-red-400 font-bold tracking-widest">
                🔴 PARTICIPATION OPEN
              </p>
              <h2 className="text-xl font-bold mt-1">{STREAM_CONFIG.title}</h2>
            </div>
            <a
              href={STREAM_CONFIG.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="portal-btn portal-btn-primary"
            >
              配信を見る
            </a>
          </div>
        </>
        )}

        <section className="portal-panel">
          <p className="section-kicker">STEP 01</p>
          <h2 className="text-2xl font-bold mt-1">MCSロビーへ参加</h2>
          <p className="text-gray-400 mt-3">
            サバイバルやクリエイティブなどの通常サーバーを利用する場合、個別のサーバーを選ぶ必要はありません。
            まずMCSロビーへ参加し、ロビーから遊びたいサーバーを選択してください。
          </p>

          {lobby ? (
            <>
              <div className="info-box mt-6">
                <span>入口</span>
                <strong>MCSロビー</strong>
                <p className="text-gray-500 text-sm mt-1">
                  {lobby.description || "通常サーバーへ移動するための共通ロビーです。"}
                </p>
              </div>
              <div className="mt-6">
                <ServerDirectory servers={[lobby]} statuses={statuses} showConnection />
              </div>
              <div className="mt-8">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <h3 className="text-lg font-bold">参加できるサーバー</h3>
                  <span className="text-xs text-gray-500">{availableServers.length} servers</span>
                </div>
                <ServerDirectory servers={availableServers} statuses={statuses} showConnection />
              </div>
            </>
          ) : (
            <div className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-amber-200">
              MCSロビーの接続情報がまだ設定されていません。管理者は「管理画面 → 参加方法」から
              内部ID <code>lobby</code> のサーバーを登録してください。
            </div>
          )}
        </section>

        <section className="portal-panel mt-5">
          <p className="section-kicker">STEP 02</p>
          <h2 className="text-2xl font-bold mt-1">ロビーから遊びたいサーバーへ移動</h2>
          <ul className="mt-5 space-y-3 text-gray-300">
            <li>① 上の「MCSロビー」に参加します。</li>
            <li>② ロビー内にあるサーバー選択から遊びたいモードを選びます。</li>
            <li>③ サバイバル・クリエイティブなどへ移動して遊びます。</li>
          </ul>
          <p className="text-gray-500 text-sm mt-4">
            ※ ロビー経由のサーバーは、この参加方法ページで個別に接続する必要はありません。
          </p>
        </section>

        <section className="portal-panel mt-5">
          <p className="section-kicker">STEP 03</p>
          <h2 className="text-2xl font-bold mt-1">参加ルールを確認</h2>
          <ul className="mt-5 space-y-3 text-gray-300">
            <li>✓ 他の参加者が楽しめるように行動する</li>
            <li>✓ 暴言・荒らし・故意の妨害をしない</li>
            <li>✓ 配信主・運営スタッフの指示に従う</li>
            <li>✓ バグや不具合の悪用をしない</li>
          </ul>
          <Link href="/rules" className="inline-block mt-6 text-cyan-300 hover:underline">
            すべてのルールを読む →
          </Link>
        </section>
      </main>
    </div>
  )
}

function JoinLoading() {
  return (
    <div className="portal-bg min-h-screen text-white">
      <main className="relative z-10 max-w-5xl mx-auto px-5 py-14">
        <div className="portal-panel">
          <p className="text-gray-400">
            参加ページを読み込んでいます...
          </p>
        </div>
      </main>
    </div>
  )
}

export default function JoinPage() {
  return (
    <Suspense fallback={<JoinLoading />}>
      <JoinContent />
    </Suspense>
  )
}
