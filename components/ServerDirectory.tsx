 "use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import type { JoinServerConfig } from "@/lib/site-config"

export type DirectoryStatus = {
  id: string
  status: "online" | "degraded" | "maintenance" | "offline" | "unknown"
  players?: number | null
  maxPlayers?: number | null
  checkedAt?: string
}

type DirectoryServer = Pick<JoinServerConfig, "id" | "name" | "label"> & Partial<Omit<JoinServerConfig, "id" | "name" | "label">>

type Props = {
  servers: DirectoryServer[]
  statuses?: DirectoryStatus[]
  showConnection?: boolean
  emptyText?: string
  compactList?: boolean
}

const STATUS = {
  online: { label: "ONLINE", cls: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300", dot: "bg-emerald-400", desc: "正常に稼働しています" },
  degraded: { label: "DEGRADED", cls: "border-amber-400/30 bg-amber-400/10 text-amber-300", dot: "bg-amber-400", desc: "一部機能に問題が発生しています" },
  maintenance: { label: "MAINTENANCE", cls: "border-sky-400/30 bg-sky-400/10 text-sky-300", dot: "bg-sky-400", desc: "メンテナンス中です" },
  offline: { label: "OFFLINE", cls: "border-rose-400/30 bg-rose-400/10 text-rose-300", dot: "bg-rose-400", desc: "停止中、または応答を確認できません" },
  unknown: { label: "UNKNOWN", cls: "border-white/15 bg-white/5 text-gray-300", dot: "bg-gray-400", desc: "まだ稼働情報を受信していません" },
} as const

function PlayerCount({ status }: { status?: DirectoryStatus }) {
  if (!status || status.status === "offline" || status.status === "unknown" || status.players == null || status.maxPlayers == null) {
    return <span className="text-xs text-gray-500">プレイヤー数 —</span>
  }
  return <span className="text-xs text-cyan-200 tabular-nums">プレイヤー {status.players} / {status.maxPlayers}</span>
}

function CopyConnection({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch { /* Clipboard APIが利用できない環境では何もしない */ }
  }
  return <button type="button" onClick={() => void copy()} disabled={!value} aria-live="polite" className={`mt-3 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition-all duration-200 active:scale-95 disabled:opacity-40 ${copied ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-200 shadow-[0_0_18px_rgba(52,211,153,0.18)]" : "border-cyan-400/20 bg-cyan-400/5 text-cyan-200 hover:border-cyan-300/50 hover:bg-cyan-400/15"}`}><span className={`inline-flex h-4 w-4 items-center justify-center rounded-full ${copied ? "bg-emerald-300 text-slate-950" : "border border-current"}`}>{copied ? "✓" : "⧉"}</span>{copied ? "コピーしました！" : "接続情報をコピー"}</button>
}

function ConnectionDetails({ server }: { server: DirectoryServer }) {
  if ((server.joinMode || "none") === "lobby" && server.id !== "lobby") {
    return <p className="text-sm text-gray-400">このサーバーはMCSロビー内のサーバー選択から参加できます。</p>
  }
  if ((server.joinMode || "none") === "none") {
    return <p className="text-sm text-gray-400">このサーバーは接続案内の対象外です。</p>
  }
  return <div className="grid sm:grid-cols-2 gap-3">
    <div className="rounded-xl border border-white/10 bg-black/20 p-3">
      <b className="text-sm">Java Edition</b>
      <p className="text-xs text-gray-500 mt-2">アドレス</p><p className="break-all text-sm">{server.javaAddress || "未設定"}</p>
      <p className="text-xs text-gray-500 mt-2">ポート</p><p className="text-sm">{server.javaPort || "25565"}</p>
      <CopyConnection value={[server.javaAddress, server.javaPort || "25565"].filter(Boolean).join(":")} />
      <Link href="/help#java" className="ml-3 text-xs text-cyan-300 hover:underline">ヘルプ →</Link>
    </div>
    <div className="rounded-xl border border-white/10 bg-black/20 p-3">
      <b className="text-sm">Bedrock Edition</b>
      <p className="text-xs text-gray-500 mt-2">アドレス</p><p className="break-all text-sm">{server.bedrockAddress || "未設定"}</p>
      <p className="text-xs text-gray-500 mt-2">ポート</p><p className="text-sm">{server.bedrockPort || "19132"}</p>
      {server.bedrockFriendJoin && <p className="text-xs text-cyan-200 mt-2">フレンド参加名: {server.bedrockFriendName || "MCS"}</p>}
      <CopyConnection value={[server.bedrockAddress, server.bedrockPort || "19132"].filter(Boolean).join(":")} />
      <Link href="/help#bedrock" className="ml-3 text-xs text-cyan-300 hover:underline">ヘルプ →</Link>
    </div>
  </div>
}

export default function ServerDirectory({ servers, statuses = [], showConnection = false, emptyText = "サーバーは登録されていません。", compactList = false }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [listOpen, setListOpen] = useState(false)
  const statusById = useMemo(() => new Map(statuses.map((item) => [item.id, item])), [statuses])
  const sortedServers = useMemo(() => [...servers].sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100) || a.label.localeCompare(b.label, "ja")), [servers])
  const selected = sortedServers.find((server) => server.id === selectedId) || null
  const selectedStatus = selected ? statusById.get(selected.id) : undefined
  const groups = useMemo(() => {
    const grouped = new Map<string, DirectoryServer[]>()
    for (const server of sortedServers) {
      const key = server.seriesId || server.seriesName || "__ungrouped"
      grouped.set(key, [...(grouped.get(key) || []), server])
    }
    return [...grouped.entries()].sort(([a, aa], [b, bb]) => {
      if (a === "__ungrouped") return 1
      if (b === "__ungrouped") return -1
      return (aa[0]?.sortOrder ?? 100) - (bb[0]?.sortOrder ?? 100)
    })
  }, [sortedServers])

  useEffect(() => {
    if (!selected && !listOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedId(null)
        setListOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [selected, listOpen])

  if (!sortedServers.length) return <p className="text-sm text-gray-500">{emptyText}</p>

  const cards = (members: DirectoryServer[]) => <div className="grid sm:grid-cols-2 gap-3">
    {members.map((server) => {
      const live = statusById.get(server.id)
      const state = STATUS[live?.status || "unknown"]
      return <button key={server.id} type="button" onClick={() => { setSelectedId(server.id); setListOpen(false) }} className="portal-card text-left transition hover:-translate-y-0.5 hover:border-cyan-400/30 focus:outline-none focus:ring-2 focus:ring-cyan-400/50">
        {server.thumbnailUrl && <img src={server.thumbnailUrl} alt="" loading="lazy" className="mb-3 h-28 w-full rounded-xl border border-white/10 object-cover" />}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><p className="text-xs tracking-widest text-gray-500">{server.name}</p><h4 className="font-bold text-lg mt-1">{server.label}</h4></div>
          <span className={`shrink-0 inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-bold ${state.cls}`}><span className={`w-2 h-2 rounded-full ${state.dot}`} />{state.label}</span>
        </div>
        {server.description && <p className="text-sm text-gray-400 mt-3 line-clamp-2">{server.description}</p>}
        <div className="flex items-center justify-between gap-3 mt-4"><PlayerCount status={live} /><span className="text-xs text-cyan-300">詳細を見る →</span></div>
      </button>
    })}
  </div>

  const groupedCards = () => <div className="space-y-6">
    {groups.map(([key, members]) => {
      const title = members[0]?.seriesName || (key === "__ungrouped" ? "その他" : key)
      return <section key={key}>
        {(key !== "__ungrouped" || groups.length > 1) && <div className="flex items-center gap-3 mb-3"><h3 className="font-bold text-cyan-200">{title}</h3><span className="text-xs text-gray-500">{members.length} servers</span><div className="h-px flex-1 bg-white/10" /></div>}
        {cards(members)}
      </section>
    })}
  </div>

  return <>
    {compactList ? (
      <button type="button" onClick={() => setListOpen(true)} className="w-full rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4 text-left transition hover:border-cyan-300/40 hover:bg-cyan-400/10 focus:outline-none focus:ring-2 focus:ring-cyan-400/50">
        <span className="flex items-center justify-between gap-3">
          <span><b className="block text-base">サーバーリストを見る</b><span className="mt-1 block text-xs text-gray-400">{sortedServers.length} servers · 稼働状況・参加情報を確認</span></span>
          <span className="shrink-0 text-cyan-300 text-sm">一覧を開く →</span>
        </span>
      </button>
    ) : groupedCards()}

    {listOpen && compactList && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setListOpen(false) }}>
      <section role="dialog" aria-modal="true" aria-labelledby="server-list-title" className="w-full max-w-4xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-white/15 bg-slate-950 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/10 bg-slate-950/95 p-4 sm:p-5 backdrop-blur">
          <div><p className="text-xs tracking-widest text-cyan-300">MCS SERVER DIRECTORY</p><h2 id="server-list-title" className="text-xl font-bold mt-1">サーバーリスト</h2><p className="text-xs text-gray-500 mt-1">{sortedServers.length} servers · サーバーを選択すると詳細を確認できます</p></div>
          <button type="button" onClick={() => setListOpen(false)} className="rounded-lg border border-white/15 px-3 py-2 text-sm hover:bg-white/10" aria-label="閉じる">✕</button>
        </div>
        <div className="p-4 sm:p-5">{groupedCards()}</div>
      </section>
    </div>}

    {selected && <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedId(null) }}>
      <section role="dialog" aria-modal="true" aria-labelledby="server-dialog-title" className="w-full max-w-2xl max-h-[88dvh] overflow-y-auto rounded-2xl border border-white/15 bg-slate-950 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-white/10 bg-slate-950/95 p-5 backdrop-blur">
          <div className="min-w-0"><p className="text-xs tracking-widest text-cyan-300">{selected.seriesName || "MCS SERVER"}</p><h2 id="server-dialog-title" className="text-2xl font-bold mt-1">{selected.label}</h2><p className="text-xs text-gray-500 mt-1">{selected.name} · {selected.id}</p></div>
          <button type="button" onClick={() => setSelectedId(null)} className="rounded-lg border border-white/15 px-3 py-2 text-sm hover:bg-white/10" aria-label="閉じる">✕</button>
        </div>
        <div className="p-5 space-y-5">
          {selected.thumbnailUrl && <img src={selected.thumbnailUrl} alt="" className="max-h-56 w-full rounded-xl border border-white/10 object-cover" />}
          <div className="flex flex-wrap items-center gap-3">
            {(() => { const state = STATUS[selectedStatus?.status || "unknown"]; return <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${state.cls}`}><span className={`w-2 h-2 rounded-full ${state.dot}`} />{state.label}</span> })()}
            <span className="rounded-full border border-cyan-400/20 bg-cyan-400/5 px-3 py-1.5 text-xs text-cyan-200"><PlayerCount status={selectedStatus} /></span>
          </div>
          <p className="text-xs text-gray-500">{STATUS[selectedStatus?.status || "unknown"].desc}</p>
          <div><h3 className="text-sm font-bold text-gray-300">サーバー情報</h3><p className="text-sm text-gray-400 whitespace-pre-wrap mt-2">{selected.description || "説明は登録されていません。"}</p></div>
          {showConnection && <div><h3 className="text-sm font-bold text-gray-300 mb-3">参加方法</h3><ConnectionDetails server={selected} /></div>}
          {selectedStatus?.checkedAt && <p className="text-xs text-gray-600">最終確認：{new Date(selectedStatus.checkedAt).toLocaleString("ja-JP")}</p>}
        </div>
      </section>
    </div>}
  </>
}
