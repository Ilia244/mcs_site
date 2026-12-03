export type JoinServerConfig = {
  id: string
  name: string
  label: string
  description: string
  edition: string
  javaAddress: string
  javaPort: string
  bedrockAddress: string
  bedrockPort: string
  bedrockFriendJoin: boolean
  bedrockFriendName: string
  joinMode: "lobby" | "special" | "none"
  showStatus?: boolean
  monitorEnabled?: boolean
  statusOverride?: "auto" | "online" | "degraded" | "maintenance" | "offline"
  seriesId?: string
  seriesName?: string
  sortOrder?: number
  thumbnailUrl?: string
}

export const DEFAULT_JOIN_SERVERS: JoinServerConfig[] = [
  { id: "lobby", name: "LOBBY", label: "MCSロビー", description: "MCSの通常入口です。まずここへ参加し、ロビーから各サーバーへ移動します。", edition: "Java / Bedrock", javaAddress: "", javaPort: "25565", bedrockAddress: "", bedrockPort: "19132", bedrockFriendJoin: true, bedrockFriendName: "MCS", joinMode: "lobby", showStatus: true, monitorEnabled: true },
  { id: "survival", name: "SURVIVAL", label: "サバイバル", description: "ロビーから参加するメインサーバー", edition: "Java / Bedrock", javaAddress: "", javaPort: "25565", bedrockAddress: "", bedrockPort: "19132", bedrockFriendJoin: false, bedrockFriendName: "MCS", joinMode: "lobby", showStatus: true, monitorEnabled: true },
  { id: "creative", name: "CREATIVE", label: "クリエイティブ", description: "ロビーから参加する建築・制作サーバー", edition: "Java / Bedrock", javaAddress: "", javaPort: "25565", bedrockAddress: "", bedrockPort: "19132", bedrockFriendJoin: false, bedrockFriendName: "MCS", joinMode: "lobby", showStatus: true, monitorEnabled: true },
  { id: "event", name: "EVENT", label: "イベント", description: "特設イベント用サーバー", edition: "Java / Bedrock", javaAddress: "", javaPort: "25565", bedrockAddress: "", bedrockPort: "19132", bedrockFriendJoin: false, bedrockFriendName: "MCS", joinMode: "special", showStatus: true, monitorEnabled: true },
]

export const SITE_CONFIG = {
  name: "Ilia./衣李亜", subtitle: "Official Portal", youtube: "https://www.youtube.com/@Ilia_yk",
  discordOfficial: "https://discord.gg/bvaSDCqHc4", discordMcs: "https://discord.gg/x82YNjeHMr", dynmap: "", servers: DEFAULT_JOIN_SERVERS,
} as const

export const STREAM_CONFIG = { live:false,title:"みんなでサバイバル！",description:"視聴者参加型Minecraft配信を開催中！",participants:0,capacity:50,youtubeUrl:SITE_CONFIG.youtube,participationEnabled:true,nextStream:"次回配信日時はYouTubeで告知します。" } as const

export const POST_TYPES = [
  { value:"info",label:"お知らせ",icon:"📢" },{ value:"event",label:"イベント",icon:"🎉" },{ value:"mcs",label:"MCS / Minecraft",icon:"🎮" },{ value:"live",label:"配信",icon:"🔴" },{ value:"youtube",label:"YouTube",icon:"▶️" },{ value:"maintenance",label:"メンテナンス",icon:"🔧" },{ value:"important",label:"重要なお知らせ",icon:"🚨" },{ value:"community",label:"コミュニティ",icon:"💬" },
] as const
