import { NextResponse } from "next/server"
import { supabaseServer } from "@/lib/supabase-server"
import { DEFAULT_JOIN_SERVERS, type JoinServerConfig } from "@/lib/site-config"

export const runtime = "nodejs"

const PROXY_SERVER: JoinServerConfig = {
  id: "proxy", name: "PROXY", label: "BungeeCord / Proxy",
  description: "ネットワーク入口となるBungeeCordサーバーです。",
  edition: "Java / Bedrock", javaAddress: "", javaPort: "25565",
  bedrockAddress: "", bedrockPort: "19132", bedrockFriendJoin: false,
  bedrockFriendName: "MCS", joinMode: "none", showStatus: true, monitorEnabled: true,
}

function normalize(value: unknown): JoinServerConfig[] {
  const source = Array.isArray(value) ? value : DEFAULT_JOIN_SERVERS
  const servers = source
    .filter((x: any) => x && typeof x === "object")
    .map((x: any): JoinServerConfig => ({
      id: String(x.id || "").trim(),
      name: String(x.name || "SERVER").trim(),
      label: String(x.label || "サーバー").trim(),
      description: String(x.description || "").trim(),
      edition: String(x.edition || "Java / Bedrock").trim(),
      javaAddress: String(x.javaAddress || "").trim(),
      javaPort: String(x.javaPort || "25565").trim(),
      bedrockAddress: String(x.bedrockAddress || "").trim(),
      bedrockPort: String(x.bedrockPort || "19132").trim(),
      bedrockFriendJoin: x.bedrockFriendJoin !== false,
      bedrockFriendName: String(x.bedrockFriendName || "MCS").trim(),
      joinMode: String(x.id || "").trim() === "proxy" ? "none" : x.joinMode === "special" ? "special" : x.joinMode === "none" ? "none" : "lobby",
      showStatus: x.showStatus !== false,
      monitorEnabled: x.monitorEnabled !== false,
      statusOverride: ["online", "degraded", "maintenance", "offline"].includes(x.statusOverride) ? x.statusOverride : "auto",
      seriesId: String(x.seriesId || "").trim().slice(0, 60),
      seriesName: String(x.seriesName || "").trim().slice(0, 80),
      sortOrder: Number.isFinite(Number(x.sortOrder)) ? Math.max(0, Math.min(9999, Number(x.sortOrder))) : 100,
      thumbnailUrl: /^https?:\/\//i.test(String(x.thumbnailUrl || "").trim()) ? String(x.thumbnailUrl).trim().slice(0, 500) : "",
    }))
    .filter((x) => x.id)

  if (!servers.some((x) => x.id === "lobby")) servers.unshift(DEFAULT_JOIN_SERVERS[0])
  if (!servers.some((x) => x.id === "proxy")) servers.unshift(PROXY_SERVER)
  return servers
}

export async function GET() {
  const { data } = await supabaseServer.from("site_settings").select("value").eq("key", "join_servers").maybeSingle()
  if (!data?.value) return NextResponse.json({ servers: normalize(DEFAULT_JOIN_SERVERS) })
  try { return NextResponse.json({ servers: normalize(JSON.parse(data.value)) }) }
  catch { return NextResponse.json({ servers: normalize(DEFAULT_JOIN_SERVERS) }) }
}

export async function PUT(req: Request) {
  const auth = req.headers.get("authorization") || ""
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : ""
  if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  const { data: { user }, error } = await supabaseServer.auth.getUser(token)
  if (error || !user) return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  const { data: profile } = await supabaseServer.from("profiles").select("role,is_admin").eq("id", user.id).maybeSingle()
  if (!(profile?.is_admin || profile?.role === "owner" || profile?.role === "admin")) return NextResponse.json({ error: "forbidden" }, { status: 403 })
  const body = await req.json().catch(() => ({}))
  const servers = normalize(body.servers)
  if (!servers.some((x) => x.id === "lobby")) return NextResponse.json({ error: "ロビーサーバーが必要です" }, { status: 400 })
  const ids = new Set<string>()
  for (const server of servers) {
    if (!/^[a-zA-Z0-9_-]{1,40}$/.test(server.id) || ids.has(server.id)) return NextResponse.json({ error: `サーバーIDが不正または重複しています: ${server.id}` }, { status: 400 })
    ids.add(server.id)
  }
  const { error: saveError } = await supabaseServer.from("site_settings").upsert({ key: "join_servers", value: JSON.stringify(servers), updated_at: new Date().toISOString() }, { onConflict: "key" })
  if (saveError) return NextResponse.json({ error: saveError.message }, { status: 500 })
  return NextResponse.json({ ok: true, servers })
}
