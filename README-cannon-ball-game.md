# Cannon Ball Game

35×35マスのキャノン陣取り対戦ゲーム

## プロジェクト構造

```
cannon-ball-game/
├── src/
│   ├── types/           # 基本的な型定義
│   │   ├── core.ts      # Position, Vector2, PlayerColor, GameState等
│   │   └── index.ts     # 型のエクスポート
│   ├── interfaces/      # コアインターフェース
│   │   ├── GameSystem.ts
│   │   ├── Board.ts
│   │   ├── Cannon.ts
│   │   ├── Ball.ts
│   │   ├── Device.ts
│   │   ├── Player.ts
│   │   └── index.ts
│   └── index.ts         # メインエクスポート
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

## セットアップ

```bash
# 依存関係のインストール
npm install

# テストの実行
npm test

# テストのウォッチモード
npm run test:watch

# カバレッジレポートの生成
npm run test:coverage
```

## 技術スタック

- **言語**: TypeScript
- **レンダリング**: HTML5 Canvas
- **テスト**: Vitest + fast-check (property-based testing)

## コアインターフェース

### GameSystem
ゲーム全体を統括するメインコントローラー

### Board
35×35のタイルグリッドを管理

### Cannon
自動回転し、玉を発射するキャノン

### Ball
発射された玉の物理挙動を管理

### Device
装置システム（✖️2、打つ、スピン）を管理

### Player
プレイヤーの状態を管理

## 基本的な型

- **Position**: 座標を表す型
- **Vector2**: 2次元ベクトルを表す型
- **PlayerColor**: プレイヤーの色（red, blue, green, yellow）
- **GameState**: ゲーム全体の状態
- **PlayerConfig**: プレイヤー設定

## 開発状況

- [x] プロジェクト構造とコアインターフェースのセットアップ
- [ ] ボードとタイル管理の実装
- [ ] キャノンと玉の物理演算
- [ ] 装置システムの実装
- [ ] ルーレットシステムの実装
- [ ] プレイヤー管理とゲームロジック
- [ ] GameSystemの統合
- [ ] AIプレイヤーの実装
- [ ] レンダリングエンジンの実装
- [ ] 入力処理の実装
- [ ] 永続化機能の実装
- [ ] HTMLエントリーポイントの作成
