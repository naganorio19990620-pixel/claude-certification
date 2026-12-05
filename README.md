# Claude 認定資格 問題集

Claude 認定資格（Associate / Developer / Architect の Foundations・Professional）の学習用の一問一答アプリです。回答するとすぐに、選択肢ごとの理由・図解・公式ドキュメントへのリンクつきの解説が表示されます。トップページでは分野別の正答率、直近30日の学習量、苦手な問題を確認できます。

公開ページ: https://naganorio19990620-pixel.github.io/claude-certification/

> 出題分野と配点は各資格の公式試験ガイドに合わせています。問題と解説はすべて独自に書き下ろしたもので、公式の試験問題ではありません。学習記録はブラウザの localStorage にだけ保存されます（トップページから書き出し・読み込みで端末間の引き継ぎができます）。

## 開発

```bash
npm install
npm run dev      # 開発サーバー
npm test         # 問題データの品質検査とロジックのテスト
npm run build    # dist/ に静的サイトを出力
```

main ブランチに push すると、GitHub Actions がテスト・ビルドして GitHub Pages に公開します。

## データの構成

```
src/data/certs/<資格ID>/cert.json      資格の情報と分野（id・配点・ファイル名）
src/data/certs/<資格ID>/d<N>-*.json    分野ごとの問題（JSON 配列）
```

問題の形式は `src/types.ts` の `Question` を参照してください。

- `answer` は正解の選択肢のインデックス（0 始まり）の配列。複数選択は選択肢5つ・正解2つで、問題文に「2つ選べ」と書く
- `why` は選択肢と同じ数。正解の選択肢は「正解。」で始める
- 選択肢は長さをそろえ、正解だけが長くならないようにする（`npm test` で検査される）
- `diagram.svg` は `<script>` や `<style>` を含まないインライン SVG。色はクラス（`box` `hlb` `okb` `ngb` など）で指定する
- 1ファイルだけ検査するときは `node scripts/check-file.mjs <ファイル> [目標数]`
