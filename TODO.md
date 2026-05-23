# social-story TODO
- [x] T001: src/popup.ts に popup骨格(ストーリー一覧 + ページ閲覧)を構築
- [x] T1B: 保存は src/storage.ts の store(get/set/remove)経由に統一し、状態・ロジックは src/core/ に chrome.*/DOM 非依存で分離する(将来PWA移植のため)
- [x] T002: ストーリーのCRUDを chrome.storage.local に保存・読込
- [x] T003: ストーリー内ページ(絵文字+短文)のCRUD+並べ替え
- [x] T004: 子供モードでページめくり(前へ/次へ)閲覧
- [x] T005: プリセット(よくある場面の物語)を内蔵し初回から使える状態に
- [x] T006: 保護者/子供モード切替を簡易PIN(storage.local)で実装
- [x] T007: 起動時に storage.local から全状態を復元
- [x] T008: _locales ja/en を chrome.i18n で全UIに適用
- [x] T009: Premiumゲート(7日トライアル + Stripe Checkout URL)。無料はストーリー2つ、Premiumで無制限+ページ数増+絵文字差し替え
- [x] T010: npm run build を通し ts/lint を解消
- [x] T011: release/social-story.zip 生成(node_modules除外)
- [x] T012: legal/PRIVACY.md と TERMS.md 作成(外部通信なし・データ収集なし・医療効果を主張しない)

## 改良 v1_1
- [x] U001: 子供向けに見た目を整える(大きな絵文字・角丸・やさしい配色・大きめのタップ領域)
- [x] U002: アクセシビリティ(キーボード操作・十分なコントラスト・色だけに依存しない表現・aria-label)
- [x] U003: 空状態の案内文と、削除など破壊的操作の取り消し/確認を追加
- [x] U004: 状態保存の堅牢化(保存失敗時のフォールバック、壊れたデータの安全な無視)
- [x] F001: 各ページに「よめたねボタン」、最後のページで達成演出
- [x] F002: ストーリーの並び替えと複製
- [x] F003: 文字サイズの大小切替
- [x] F004: 子供モードでページ送りを大きなボタン+スワイプ風に
