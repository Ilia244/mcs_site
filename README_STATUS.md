# MCS Status

## 概要

- `/status` で、設定済みサーバーと Proxy の稼働状況を表示します。
- `/api/status` の GET は公開ステータスを返し、POST は認証付きハートビートを保存します。
- ハートビートが90秒以上ないサーバーは `OFFLINE`、未登録のサーバーは `UNKNOWN` と表示します。
- ステータス画面は30秒ごとに自動更新します。

## 設定

Vercel の Environment Variables に `MCS_STATUS_SECRET` を設定し、Minecraft サーバー側の送信処理と同じ値を使用してください。秘密値はGitへコミットしないでください。

## 送信例

```powershell
$body = @{ entries = @(
  @{ id = "proxy"; status = "online" },
  @{ id = "lobby"; status = "online" },
  @{ id = "survival"; status = "online" }
) } | ConvertTo-Json -Depth 5

Invoke-RestMethod -Method Post -Uri "https://YOUR-DOMAIN/api/status" `
  -Headers @{ "x-mcs-status-secret" = $env:MCS_STATUS_SECRET } `
  -ContentType "application/json" -Body $body
```

公開APIでは接続先アドレス、プレイヤー数、診断メッセージを返しません。
