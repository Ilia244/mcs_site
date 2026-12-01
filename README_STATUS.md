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


## 管理画面でのサーバー管理

- `/admin` の「参加方法 / サーバー管理」で参加方法ページとStatusページのサーバーを一元管理します。
- Proxy（ID: `proxy`）も同じ一覧に表示されますが、参加方法ページには表示されません。
- `Statusページに表示する` をOFFにすると `/status` の一覧から非表示になります。
- `死活監視を有効にする` をOFFにすると、そのIDのPOSTデータは保存されません。`AUTO`の場合はUNKNOWNになりますが、手動ステータスを指定している場合は手動状態を表示します。
- ロビー経由の分岐サーバーは接続先アドレスを持たず、Lobbyの接続先のみを参加方法ページに表示します。特設サーバーは個別接続情報を表示します。
- 管理画面のIDとサーバー機の `MCS-StatusMonitor/config.json` の `id` は一致させてください。監視対象の追加・削除は、サイト管理画面とサーバー機の `config.json` の両方を更新してください。

## 管理画面からの手動ステータス

管理画面の「参加方法 / サーバー管理」で各サーバーのStatusを`AUTO`、`ONLINE`、`DEGRADED`、`MAINTENANCE`、`OFFLINE`に変更できます。`AUTO`は監視ツールの状態を使用し、その他の値は手動指定として監視ツールの受信状態より優先されます。手動指定中は監視ツールからの定期送信で表示状態が変わりません。`AUTO`に戻すと通常の死活監視に戻ります。
