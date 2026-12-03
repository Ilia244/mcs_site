# MCS Status

## 概要

- `/status` で、設定済みサーバーと Proxy の稼働状況を表示します。
- `/api/status` の GET は公開ステータスを返し、POST は認証付きハートビートを保存します。
- ハートビートが90秒以上ないサーバーは `OFFLINE`、未登録のサーバーは `UNKNOWN` と表示します。
- ステータス画面と参加方法ページは30秒ごとに自動更新します。
- オンライン人数はMinecraft Java Server List Pingの応答から取得し、`players / maxPlayers` で表示します。人数を取得できない場合は `—` を表示します。
- サーバーカードはシリーズID・シリーズ名でグループ化され、カードを選ぶと詳細モーダルを開きます。

## 設定

Vercel の Environment Variables に `MCS_STATUS_SECRET` を設定し、監視ノートPCの Windows 環境変数 `MCS_STATUS_SECRET` に同じ値を設定してください。秘密値はGitへコミットしないでください。監視ノートPCには更新版 `MCS-StatusMonitor` を配置します。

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

公開APIでは接続先アドレスや内部診断メッセージを返しません。公開するのは状態・シリーズ情報・説明・人数です。


## 管理画面でのサーバー管理

- `/admin` の「参加方法 / サーバー管理」で参加方法ページとStatusページのサーバーを一元管理します。
- Proxy（ID: `proxy`）も同じ一覧に表示されますが、参加方法ページには表示されません。
- `Statusページに表示する` をOFFにすると `/status` の一覧から非表示になります。
- `シリーズID` が同じサーバーは同じグループにまとまり、`シリーズ名` が見出しになります。シリーズID未設定は「その他」にまとまります。
- `表示順` はカードの並び順、`サムネイル画像URL` はカードと詳細モーダルの画像に使用します。
- Statusと参加方法ページは共通カード・詳細モーダルを使用します。参加方法ページではロビー経由／特設の接続案内を詳細内に表示します。
- `死活監視を有効にする` をOFFにすると、そのIDのPOSTデータは保存されません。`AUTO`の場合はUNKNOWNになりますが、手動ステータスを指定している場合は手動状態を表示します。
- ロビー経由の分岐サーバーは接続先アドレスを持たず、Lobbyの接続先のみを参加方法ページに表示します。特設サーバーは個別接続情報を表示します。
- 管理画面のIDとサーバー機の `MCS-StatusMonitor/config.json` の `id` は一致させてください。監視対象の追加・削除は、サイト管理画面とサーバー機の `config.json` の両方を更新してください。

## 管理画面からの手動ステータス

管理画面の「参加方法 / サーバー管理」で各サーバーのStatusを`AUTO`、`ONLINE`、`DEGRADED`、`MAINTENANCE`、`OFFLINE`に変更できます。`AUTO`は監視ツールの状態を使用し、その他の値は手動指定として監視ツールの受信状態より優先されます。手動指定中は監視ツールからの定期送信で表示状態が変わりません。`AUTO`に戻すと通常の死活監視に戻ります。

## オンライン人数の注意

- 監視ツールは各ポートにTCP接続した後、Minecraft Java Status Pingを実行します。人数取得だけ失敗した場合もTCPの稼働判定は維持し、人数だけを未取得にします。
- Proxyの人数はネットワーク全体の人数になる場合があります。Proxyをバックエンドサーバーと同じシリーズに含めると二重計上になるため、Proxyは独立したグループに設定してください。
- 追加SQLは不要です。既存の `site_settings.status_snapshot` JSONに人数が保存されます。

## 更新版の適用

1. このサイト更新ZIPの内容を現在のサイトプロジェクトへ反映し、GitHubへPushしてVercelへデプロイします。
2. `/admin` →「参加方法 / サーバー管理」で各サーバーのシリーズID・シリーズ名・表示順・サムネイルURLを設定します。同じシリーズにしたいサーバーには同じシリーズIDを設定してください。
3. Proxyはネットワーク全体の人数になる場合があるため、バックエンドサーバーとは異なるシリーズIDに設定します。
4. 監視ノートPCの既存 `MCS-StatusMonitor` を停止し、更新版フォルダに差し替えます。既存の `config.json` のサーバーID・ポート設定は引き継いでいます。
5. `MCS_STATUS_SECRET` はWindows環境変数の既存値をそのまま使用します。config.jsonへ秘密鍵を書き込まないでください。
6. `Start-Monitor.bat` を起動し、`logs/monitor.log` に人数取得の記録が出ることを確認します。

追加SQLは不要です。シリーズ設定は既存の `site_settings.join_servers` JSONに保存されます。
