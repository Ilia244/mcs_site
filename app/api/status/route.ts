import { NextResponse } from "next/server"
import { supabaseServer } from "@/lib/supabase-server"
import { DEFAULT_JOIN_SERVERS, type JoinServerConfig } from "@/lib/site-config"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type ServerState = "online" | "degraded" | "maintenance" | "offline"
type StatusEntry = { id: string; status: ServerState; players?: number; maxPlayers?: number; message?: string; checkedAt: string }
type Snapshot = { entries: StatusEntry[]; updatedAt: string }
const STALE_AFTER_MS = 90_000
const PROXY: JoinServerConfig = {
  id: "proxy", name: "PROXY", label: "BungeeCord / Proxy", description: "",
  edition: "Java / Bedrock", javaAddress: "", javaPort: "25565", bedrockAddress: "", bedrockPort: "19132",
  bedrockFriendJoin: false, bedrockFriendName: "MCS", joinMode: "none", showStatus: true, monitorEnabled: true, statusOverride: "auto",
}

function normalizeServers(value: unknown): JoinServerConfig[] {
  const source = Array.isArray(value) ? value : DEFAULT_JOIN_SERVERS
  const result = source.filter((item): item is JoinServerConfig => !!item && typeof item === "object" && typeof (item as JoinServerConfig).id === "string")
  const servers = result.length ? result : [...DEFAULT_JOIN_SERVERS]
  if (!servers.some((server) => server.id === "proxy")) servers.unshift(PROXY)
  return servers
}

function safeStatus(value: unknown): Snapshot {
  if (!value || typeof value !== "object") return { entries: [], updatedAt: "" }
  const raw = value as Partial<Snapshot>
  const entries = Array.isArray(raw.entries) ? raw.entries.filter((entry): entry is StatusEntry => !!entry && typeof entry.id === "string" && ["online", "degraded", "maintenance", "offline"].includes(entry.status) && typeof entry.checkedAt === "string") : []
  return { entries, updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : "" }
}

async function readConfiguredServers(): Promise<JoinServerConfig[]> {
  const { data } = await supabaseServer.from("site_settings").select("value").eq("key", "join_servers").maybeSingle()
  try { return data?.value ? normalizeServers(JSON.parse(data.value)) : normalizeServers(DEFAULT_JOIN_SERVERS) }
  catch { return normalizeServers(DEFAULT_JOIN_SERVERS) }
}

export async function GET() {
  const [configured, { data: saved }] = await Promise.all([
    readConfiguredServers(),
    supabaseServer.from("site_settings").select("value").eq("key", "status_snapshot").maybeSingle(),
  ])
  let snapshot: Snapshot = { entries: [], updatedAt: "" }
  try { if (saved?.value) snapshot = safeStatus(JSON.parse(saved.value)) } catch { /* use empty status */ }

  const now = Date.now()
  const byId = new Map(snapshot.entries.map((entry) => [entry.id, entry]))
  const servers = configured.filter((server) => server.showStatus !== false).map((server) => {
    const monitoring = server.monitorEnabled !== false
    const entry = monitoring ? byId.get(server.id) : undefined
    const checkedAt = entry?.checkedAt ?? ""
    const fresh = !!checkedAt && now - new Date(checkedAt).getTime() <= STALE_AFTER_MS
    const override = server.statusOverride && server.statusOverride !== "auto" ? server.statusOverride : null
    // 手動指定は監視ツールの状態より優先。AUTOに戻すと従来の死活監視へ復帰します。
    const status: ServerState | "unknown" = override ?? (!monitoring || !entry ? "unknown" : !fresh ? "offline" : entry.status)
    const countIsFresh = fresh && entry?.status === "online"
    return {
      id: server.id, name: server.name, label: server.label, description: server.description,
      seriesId: server.seriesId || "", seriesName: server.seriesName || "",
      joinMode: server.joinMode || "none",
      sortOrder: Number.isFinite(Number(server.sortOrder)) ? Number(server.sortOrder) : 100,
      thumbnailUrl: server.thumbnailUrl || "",
      status, statusMode: override ? "manual" : "auto", checkedAt,
      players: countIsFresh && Number.isInteger(entry?.players) ? entry?.players : null,
      maxPlayers: countIsFresh && Number.isInteger(entry?.maxPlayers) ? entry?.maxPlayers : null,
    }
  })
  return NextResponse.json({ servers, updatedAt: snapshot.updatedAt, staleAfterSeconds: STALE_AFTER_MS / 1000 }, { headers: { "Cache-Control": "no-store, max-age=0" } })
}

export async function POST(request: Request) {
  const secret = process.env.MCS_STATUS_SECRET
  const supplied = request.headers.get("x-mcs-status-secret")
  if (!secret || !supplied || supplied !== secret) return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  const body = await request.json().catch(() => null) as { entries?: unknown } | null
  if (!body || !Array.isArray(body.entries) || body.entries.length > 50) return NextResponse.json({ error: "invalid_payload" }, { status: 400 })

  const configured = await readConfiguredServers()
  const monitorableIds = new Set(configured.filter((server) => server.monitorEnabled !== false).map((server) => server.id))
  const allowed = new Set(["online", "degraded", "maintenance", "offline"])
  const seen = new Set<string>()
  const entries: StatusEntry[] = []
  for (const raw of body.entries) {
    if (!raw || typeof raw !== "object") return NextResponse.json({ error: "invalid_entry" }, { status: 400 })
    const item = raw as Record<string, unknown>
    const id = typeof item.id === "string" ? item.id.trim() : ""
    if (!/^[a-zA-Z0-9_-]{1,40}$/.test(id) || seen.has(id) || typeof item.status !== "string" || !allowed.has(item.status)) return NextResponse.json({ error: "invalid_entry" }, { status: 400 })
    seen.add(id)
    // 管理画面で監視を無効にしたサーバーや未登録IDからの状態は保存しません。
    if (!monitorableIds.has(id)) continue
    const entry: StatusEntry = { id, status: item.status as ServerState, checkedAt: new Date().toISOString() }
    if (typeof item.players === "number" && Number.isInteger(item.players) && item.players >= 0) entry.players = item.players
    if (typeof item.maxPlayers === "number" && Number.isInteger(item.maxPlayers) && item.maxPlayers >= 0) entry.maxPlayers = item.maxPlayers
    if (typeof item.message === "string") entry.message = item.message.slice(0, 160)
    entries.push(entry)
  }
  const snapshot: Snapshot = { entries, updatedAt: new Date().toISOString() }
  const { error } = await supabaseServer.from("site_settings").upsert({ key: "status_snapshot", value: JSON.stringify(snapshot), updated_at: snapshot.updatedAt }, { onConflict: "key" })
  if (error) return NextResponse.json({ error: "storage_error" }, { status: 500 })
  return NextResponse.json({ ok: true, updatedAt: snapshot.updatedAt, accepted: entries.length })
}
