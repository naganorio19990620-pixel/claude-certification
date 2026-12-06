# 資格ごとの注意

出題範囲（分野・配点・スキル名）は各資格の `src/data/certs/<資格>/cert.json` にある。分野ごとの問題数は weight と同じ（合計100問）。

## associate-f — Claude Certified Associate – Foundations（CCAO-F）
- 資格略号（marker id 用）: `af`。ID 形式: `d<分野番号>-<3桁連番>`（例 `d3-007`）。完成済み（100問）。
- 対象者は開発者ではないビジネス職。claude.ai の機能を職場の場面で使いこなす判断を問う。API・コードは出さない。

## architect-f — Claude Certified Architect – Foundations（CCAR-F）
- 資格略号: `rf`。ID 形式: `d<分野番号>-<3桁連番>`。
- 対象は Agent SDK・Claude Code・Claude API・MCP で本番アプリを設計・実装するソリューションアーキテクト。
- 状況設定には、カスタマーサポートの解決エージェント、Claude Code でのコード生成、マルチエージェントの調査システム、開発者の生産性向上、Claude Code の CI/CD 連携、構造化データの抽出といった本番の場面を幅広く使う。
- コード・設定（CLAUDE.md、.claude/ 配下、tool 定義 JSON、CLI 呼び出し、ログ）を読ませる問題を3割以上。
- よくある題材（顧客確認ツールを飛ばす、説明の短いツールの取り違え、エスカレーション基準、/コマンドの置き場所、CI で対話待ちになる、Batch でのコスト削減、大きな PR のレビュー）は、状況を工夫して独自の問題にすること。

## developer-p — Claude Certified Developer – Professional（CCDV-P）
- 資格略号: `dp`。ID 形式: `d<分野番号>-<3桁連番>`。
- 対象は本番の Claude システムの信頼性・品質・コスト・安全に責任を持つシニア／スタッフエンジニア、SRE。Messages API、Agent SDK、Claude Managed Agents、Claude Code、MCP を日常的に使う。Foundations より一段深い、運用中の問題の原因特定とトレードオフ判断を問う。
- トレース・メトリクス・使用量・ログ・設定・コードを読ませる問題を4割以上。

## architect-p — Claude Certified Architect – Professional（CCAR-P）
- 資格略号: `rp`。ID 形式: `d<分野番号>-<3桁連番>`。
- 対象は本番級の Claude ソリューションをライフサイクル全体で設計・提供するアーキテクト、技術リード。要件（データの所在、規制、SLA、コスト、組織）から設計を選び、関係者に説明する判断を問う。クラウド提供経路（Amazon Bedrock、Google Cloud Vertex AI、Microsoft Foundry など）は公式ドキュメントで確認できた事実だけを使う。
- 構成・要件表・トレース・評価結果などを読ませる問題を3割以上。
