# 問題作成のバッチ手順（クラウドの定期実行用）

利用上限を避けるため、1回のバッチで動かすのは **サブエージェント最大3つ**。上限エラーで止まったら、そのバッチはそこまでの成果を push して終わり、続きは次の回にやる。

## 対象と順番（各資格100問、分野ごとの目標数＝cert.json の weight）
1. architect-f
2. developer-p
3. architect-p

## ブランチ
- 作業ブランチは `claude/questions` に固定する。
- リモートにあれば取得して切り替え、`origin/main` をマージしてから作業する（main で人が直した内容を取り込むため）。無ければ main から作る。
- main には直接 push しない。

## 1回のバッチでやること
1. `npm ci`。
2. 状況を見る: 対象資格の各ファイルに `node scripts/check-file.mjs <file> <weight>` を実行し、問題数と ERROR を確認する。
3. 目標数に届いていないファイルを、上の順番で先頭から最大3つ選ぶ。前の資格の未完ファイルが3つ未満なら、次の資格のファイルで枠を埋めてよい。
4. 各ファイルに general-purpose のサブエージェントを1つずつ並行して起動する。プロンプトに入れること:
   - 資格 ID と名前、分野 ID と名前（cert.json の name・nameEn・topics）、担当ファイル、目標数、ID の範囲（`d<n>-001`〜）
   - 「docs/generation/brief.md と docs/generation/cert-notes.md の該当資格の節を読み、ルールに厳密に従う」
   - 「既に問題があるファイルは、既存の問題を読んで重複しない論点で続きの ID から追記する。既存の問題は書き換えない」
   - 「担当ファイル以外は編集しない。git・npm は実行しない。最後に brief.md の報告の形式で報告する」
5. 全員が終わったら（または上限で止まったら）、各ファイルを check-file で確認し、ERROR はメインで直す。refs が公式ドメイン（platform.claude.com、code.claude.com、support.claude.com、claude.com、www.anthropic.com、modelcontextprotocol.io）だけかも確認する。
6. `npm test` と `npm run build` が通ることを確認する。
7. 資格の全ファイルが目標数に届き ERROR が無ければ、その資格の cert.json の `status` を `"ready"` にする。エージェントが「自信がない」と報告した問題は、公式ページで確かめて必要なら直す。
8. commit（例「Architect-F: D1〜D3 を追加（60/100）」）して `claude/questions` に push する。
9. `claude/questions` から main へのプルリクエストが無ければ作る。あれば本文の進捗を更新する。本文には、資格ごとの問題数、完成した資格、確認が必要な問題（自信が低い問題の ID と理由）を書く。
10. 全資格が status ready になり、PR が最新になったら、PR の本文に「全資格の作成が完了」と書く（定期実行の停止はユーザーが行う）。
