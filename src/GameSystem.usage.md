# GameSystem 使用ガイド

## 概要

`GameSystem`は、cannon-ball-gameの全体を統括するメインコントローラーです。ゲームの初期化、更新、状態管理を担当します。

## 主な機能

- **ゲームの初期化**: 1〜4人のプレイヤーでゲームを開始
- **ゲームループ**: 30fps以上の更新レート
- **コンポーネント統合**: Board、Player、Cannon、Ball、Deviceの統合管理
- **ストップウォッチ**: 経過時間の追跡
- **状態管理**: ゲーム状態の保存・読み込み

## 基本的な使い方

### 1. ゲームの初期化

```typescript
import { GameSystemImpl } from './GameSystem';
import type { PlayerConfig } from './types/core';

const gameSystem = new GameSystemImpl();

// プレイヤー設定
const playerConfig: PlayerConfig[] = [
    { isAI: false, color: 'red' },
    { isAI: true, aiDifficulty: 'easy', color: 'blue' }
];

// 初期化
gameSystem.initialize(playerConfig);
```

### 2. ゲームの開始

```typescript
gameSystem.start();
```

### 3. ゲームループ

```typescript
// 30fps = 0.033秒/フレーム
const deltaTime = 1 / 30;

function gameLoop() {
    if (gameSystem.getIsRunning()) {
        gameSystem.update(deltaTime);
        
        // レンダリングやUI更新をここで行う
        
        requestAnimationFrame(gameLoop);
    }
}

gameLoop();
```

### 4. プレイヤーの発射

```typescript
// プレイヤー0が発射
gameSystem.fire(0);
```

### 5. ゲーム状態の取得

```typescript
// 経過時間
const elapsedTime = gameSystem.getElapsedTime();

// プレイヤー情報
const players = gameSystem.getPlayers();

// ボード
const board = gameSystem.getBoard();

// 飛行中の玉
const balls = gameSystem.getBalls();

// 勝者
const winner = gameSystem.getWinner();
```

### 6. 保存と読み込み

```typescript
// 保存
const savedState = gameSystem.save();
localStorage.setItem('gameState', JSON.stringify(savedState));

// 読み込み
const loadedState = JSON.parse(localStorage.getItem('gameState')!);
gameSystem.load(loadedState);
```

## 要件との対応

### 要件1.1-1.5: ゲームボードの初期化
- `initialize()`: 35×35のボード、4つのキャノン、12×12の初期エリア、初期玉数1を設定

### 要件3.3: キャノンの自動回転
- `update()`: 30fps以上でキャノンを回転

### 要件12.1, 12.2, 12.4: ストップウォッチ機能
- `getElapsedTime()`: 経過時間を取得
- `update()`: 毎フレーム経過時間を更新

## 統合されるコンポーネント

### Board
- 35×35のタイルグリッド
- タイルの色管理
- バリア効果の適用

### Player
- プレイヤー状態（玉数、脱落、バリア、無効化）
- キャノンと装置の管理

### Cannon
- 自動回転
- 玉の発射

### Ball
- 物理演算（移動、壁反射）
- タイルへの着地

### Device
- 小さい玉の落下
- エリア効果（倍率、自動発射、ルーレット）

### AutoFireController
- 自動発射の管理
- 回転ごとの発射

### EliminationSystem
- 脱落判定
- 勝利判定

### Roulette
- ランダム効果の選択

## 注意事項

### 玉数の管理
- `Player.ballCount`が正式な玉数です
- `Cannon`の内部ballCountは使用しません
- 発射時は`Player.ballCount`を直接減らします

### 装置の更新
- `Player.update()`は呼ばず、GameSystem内で直接更新します
- これにより、装置のエリア進入を正しく検知できます

### 自動発射
- `AutoFireController`を使用して回転ごとに発射
- 玉数が0になると自動的に停止

### 脱落と勝利
- 毎フレーム脱落判定を実行
- 最後の1人になると勝者を宣言し、ゲームを停止

## パフォーマンス

- 30fps以上の更新レート（要件3.3）
- 効率的な玉の管理（配列操作）
- 最小限のオブジェクト生成

## テスト

`GameSystem.test.ts`に包括的なユニットテストがあります：
- 初期化テスト
- 更新テスト
- 発射テスト
- 保存・読み込みテスト
- 脱落・勝利テスト
- 装置効果テスト

## 例

詳細な使用例は`GameSystem.example.ts`を参照してください。
