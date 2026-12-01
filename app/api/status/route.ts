import { NextResponse } from "next/server"
import { supabaseServer } from "@/lib/supabase-server"
import { DEFAULT_JOIN_SERVERS, type JoinServerConfig } from "@/lib/site-config"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type ServerState = "online" | "degraded" | "maintenance" | "offline"
type StatusEntry = { id: string; status: ServerState; players?: number; maxPlayers?: number; message?: string; checkedAt: string }
type Snapshot = { entries: StatusEntry[]; updatedAt: string }
const STALE_AFTER_MS = 90_000

function normalizeServers(value: unknown): JoinServerConfig[] {
  if (!Array.isArray(value)) return DEFAULT_JOIN_SERVERS
  const result = value.filter((item): item is JoinServerConfig => !!item && typeof item === "object" && typeof (item as JoinServerConfig).id === "string")
  return result.length ? result : DEFAULT_JOIN_SERVERS
}

function safeStatus(value: unknown): Snapshot {
  if (!value || typeof value !== "object") return { entries: [], updatedAt: "" }
  const raw = value as Partial<Snapshot>
  const entries = Array.isArray(raw.entries) ? raw.entries.filter((entry): entry is StatusEntry => !!entry && typeof entry.id === "string" && ["online", "degraded", "maintenance", "offline"].includes(entry.status) && typeof entry.checkedAt === "string") : []
  return { entries, updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : "" }
}

export async function GET() {
  const [{ data: config }, { data: saved }] = await Promise.all([
    supabaseServer.from("site_settings").select("value").eq("key", "join_servers").maybeSingle(),
    supabaseServer.from("site_settings").select("value").eq("key", "status_snapshot").maybeSingle(),
  ])
  let configured: JoinServerConfig[] = DEFAULT_JOIN_SERVERS
  try { if (config?.value) configured = normalizeServers(JSON.parse(config.value)) } catch { /* use defaults */ }
  let snapshot: Snapshot = { entries: [], updatedAt: "" }
  try { if (saved?.value) snapshot = safeStatus(JSON.parse(saved.value)) } catch { /* use empty status */ }

  const now = Date.now()
  const byId = new Map(snapshot.entries.map((entry) => [entry.id, entry]))
  const ids = [{ id: "proxy", name: "BungeeCord / Proxy", label: "Network / Proxy" }, ...configured.map((server) => ({ id: server.id, name: server.name, label: server.label }))]
  const servers = ids.map((server) => {
    const entry = byId.get(server.id)
    const checkedAt = entry?.checkedAt ?? ""
    const fresh = checkedAt && now - new Date(checkedAt).getTime() <= STALE_AFTER_MS
    const status: ServerState | "unknown" = !entry ? "unknown" : !fresh ? "offline" : entry.status
    return { id: server.id, name: server.name, label: server.label, status, checkedAt }
  })
  return NextResponse.json({ servers, updatedAt: snapshot.updatedAt, staleAfterSeconds: STALE_AFTER_MS / 1000 }, { headers: { "Cache-Control": "no-store, max-age=0" } })
}

export async function POST(request: Request) {
  const secret = process.env.MCS_STATUS_SECRET
  const supplied = request.headers.get("x-mcs-status-secret")
  if (!secret || !supplied || supplied !== secret) return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  const body = await request.json().catch(() => null) as { entries?: unknown } | null
  if (!body || !Array.isArray(body.entries) || body.entries.length > 50) return NextResponse.json({ error: "invalid_payload" }, { status: 400 })
  const allowed = new Set(["online", "degraded", "maintenance", "offline"])
  const seen = new Set<string>()
  const entries: StatusEntry[] = []
  for (const raw of body.entries) {
    if (!raw || typeof raw !== "object") return NextResponse.json({ error: "invalid_entry" }, { status: 400 })
    const item = raw as Record<string, unknown>
    const id = typeof item.id === "string" ? item.id.trim() : ""
    if (!/^[a-zA-Z0-9_-]{1,40}$/.test(id) || seen.has(id) || typeof item.status !== "string" || !allowed.has(item.status)) return NextResponse.json({ error: "invalid_entry" }, { status: 400 })
    seen.add(id)
    const entry: StatusEntry = { id, status: item.status as ServerState, checkedAt: new Date().toISOString() }
    if (typeof item.players === "number" && Number.isInteger(item.players) && item.players >= 0) entry.players = item.players
    if (typeof item.maxPlayers === "number" && Number.isInteger(item.maxPlayers) && item.maxPlayers >= 0) entry.maxPlayers = item.maxPlayers
    if (typeof item.message === "string") entry.message = item.message.slice(0, 160)
    entries.push(entry)
  }
  const snapshot: Snapshot = { entries, updatedAt: new Date().toISOString() }
  const { error } = await supabaseServer.from("site_settings").upsert({ key: "status_snapshot", value: JSON.stringify(snapshot), updated_at: snapshot.updatedAt }, { onConflict: "key" })
  if (error) return NextResponse.json({ error: "storage_error" }, { status: 500 })
  return NextResponse.json({ ok: true, updatedAt: snapshot.updatedAt })
}
