# サーバー管理 / Status統合 改修メモ

## 変更点

- 管理画面「参加方法 / サーバー管理」にStatus表示と死活監視の設定を統合しました。
- Proxy（`proxy`）を同じ管理一覧に追加しました。ProxyはStatus専用で、参加方法ページには出ません。
- `joinMode=lobby` の分岐サーバーは接続先入力を省略し、Lobbyの接続先だけを参加方法ページに表示します。
- `joinMode=special` は従来どおり個別接続情報を表示します。
- `joinMode=none` は参加方法ページには表示しません。
- `showStatus` でStatusページへの表示を制御します。
- `monitorEnabled` で死活監視の受信を制御します。監視OFFの場合、`AUTO`ではUNKNOWNになります。手動ステータスが指定されている場合は手動状態を優先表示します。
- 管理画面のサーバーリストには最新のStatusも表示します。
- ホームページと `/minecraft` のサーバーリストも管理画面の登録内容を取得し、`joinMode=none` のProxy等は掲載しません。

## データベース

追加テーブルやSQLマイグレーションは不要です。既存の `site_settings` の `join_servers` と `status_snapshot` を引き続き利用します。旧形式の `join_servers` はAPI側で新しい項目の既定値を補完します。

## 適用

1. このZIPの内容でGitHubリポジトリを更新します。
2. Vercelで新しいデプロイが完了したことを確認します。
3. 管理画面の「参加方法 / サーバー管理」を開き、Proxy・Lobby・分岐サーバーが一覧に表示されることを確認します。
4. 各サーバーのIDがサーバー機 `MCS-StatusMonitor/config.json` の `id` と一致していることを確認します。
5. 監視対象を追加・削除した場合は、サイト管理画面とサーバー機の `config.json` の両方を更新してください。

## 注意

- `monitorEnabled=false` はAPI側の受信を停止しますが、サーバー機のPowerShell `config.json` は自動編集しません。ローカル監視設定も必要に応じて更新してください。
- `showStatus=false` は公開Status一覧から隠すだけで、参加方法ページの表示には影響しません。
- ProxyとLobbyは必須エントリーとして管理され、削除できません。

## Statusの手動変更

「参加方法 / サーバー管理」の各サーバーカードにあるStatus選択欄から、次の状態を手動指定できます。編集フォーム内からも指定できます。カードの選択は即時保存されます。

- `AUTO`: 従来どおり監視ツールの受信状態を使用します。90秒以上更新がなければOFFLINE、未受信または監視OFFならUNKNOWNです。
- `ONLINE` / `DEGRADED` / `MAINTENANCE` / `OFFLINE`: 管理画面で指定した状態を公開Statusに優先表示します。監視ツールの定期送信では上書きされません。

`AUTO`に戻すと、監視ツールの状態とハートビート判定に復帰します。手動状態は`join_servers`設定に保存されるため、追加SQLやWindows側の`config.json`変更は不要です。
