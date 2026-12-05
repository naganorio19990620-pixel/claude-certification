# CCDV-F 問題集

Claude Certified Developer: Foundations の学習用の一問一答アプリです。全分野からランダムに出題し、回答するとすぐに解説（選択肢ごとの理由・図解・公式ドキュメントへのリンク）が表示されます。

公開ページ: https://naganorio19990620-pixel.github.io/claude-certification/

> 公式の試験ガイドは公開されていないため、出題分野と配点は公開されている公式ドキュメントからの推定です。問題と解説はすべて独自に書き下ろしています。

## 開発

```bash
npm install
npm run dev      # 開発サーバー
npm test         # 問題データの品質検査とロジックのテスト
npm run build    # dist/ に静的サイトを出力
```

main ブランチに push すると、GitHub Actions がテスト・ビルドして GitHub Pages に公開します。

## 問題の追加

`src/data/` の分野ごとの JSON（`d1-api.json` など）に追記します。形式は `src/types.ts` の `Question` を参照してください。

- `answer` は正解の選択肢のインデックス（0 始まり）の配列。複数選択は問題文に「2つ選べ」と書く
- `why` は選択肢と同じ数。正解の選択肢は「正解。」で始める
- 正解の選択肢だけが長くならないようにする（`npm test` で検査される）
- `diagram.svg` は `<script>` や `<style>` を含まないインライン SVG。色はクラス（`box` `hlb` `okb` `ngb` など）で指定する
