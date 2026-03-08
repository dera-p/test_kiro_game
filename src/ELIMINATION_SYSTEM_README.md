# 脱落と勝利判定システム

タスク6.2の実装: キャノン真下タイル変更での脱落判定、最後の1人での勝利宣言、観戦モードへの移行

## 実装ファイル

### 1. `EliminationSystem.ts`
脱落と勝利判定のコアロジックを提供するモジュール。

#### 主要な関数

- **`getCannonTilePosition(playerId, boardWidth, boardHeight)`**
  - キャノンの位置からその真下のタイル座標を取得
  - 4つの角の位置を返す

- **`checkElimination(player, board)`**
  - 要件10.1: キャノン真下のタイルが他の色に変わったら脱落判定
  - 脱落した場合、`player.eliminate()`を呼び出す
  - 戻り値: 脱落した場合true

- **`checkAllEliminations(players, board)`**
  - すべてのプレイヤーの脱落判定を一括実行
  - 戻り値: 新たに脱落したプレイヤーの配列

- **`checkVictory(players)`**
  - 要件11.1: 脱落していないプレイヤーが1人だけの場合、勝者として判定
  - 戻り値: 勝者のプレイヤー、または勝者がいない場合はnull

- **`getVictoryMessage(winner)`**
  - 要件11.2: 勝利メッセージを生成
  - 例: "赤プレイヤーの勝利！"

- **`isSpectatorMode(player)`**
  - 要件10.3: 脱落後は観戦モード
  - 戻り値: 脱落している場合true

### 2. `EliminationSystem.test.ts`
包括的なユニットテスト（21テスト、すべて合格）

#### テストカバレッジ
- キャノン位置の取得（4つの角 + エラーケース）
- 脱落判定（色変更、自分の色、すでに脱落済み）
- 複数プレイヤーの脱落判定
- 勝利判定（1人残り、複数残り、全員脱落）
- 勝利メッセージ（4色すべて）
- 観戦モード判定
- 統合フロー（脱落→観戦→勝利）

### 3. `EliminationIntegration.example.ts`
ゲームループへの統合例を示すサンプルコード。

#### 主要な機能
- ゲームループでの脱落判定の実行
- 勝利判定とゲーム終了処理
- 脱落後の操作無効化
- 観戦モードへの移行
- リスタート機能

### 4. `Player.ts` (更新)
既存のPlayerImplクラスに以下のメソッドが実装済み:
- `eliminate()`: プレイヤーを脱落させる
- `canControl()`: 操作可能かどうかを判定（脱落または無効化中はfalse）

### 5. `interfaces/Player.ts` (更新)
Playerインターフェースに以下のメソッドシグネチャを追加:
- `update(deltaTime: number): void`
- `canControl(): boolean`
- `eliminate(): void`
- `activateBarrier(duration?: number): void`
- `disable(duration?: number): void`
- `multiplyBalls(multiplier: number): void`
- `setBallCount(count: number): void`

## 要件の実装状況

### 要件10.1: キャノン真下タイル変更での脱落
✅ `checkElimination()`関数で実装
- キャノンの位置を取得
- その位置のタイルの色をチェック
- 自分の色でない場合、`player.eliminate()`を呼び出す

### 要件10.2: 脱落後の操作無効化
✅ `Player.canControl()`メソッドで実装
- 脱落している場合はfalseを返す
- ゲームループで`canControl()`をチェックして操作を制限

### 要件10.3: 観戦モードへの移行
✅ `isSpectatorMode()`関数で実装
- 脱落したプレイヤーは観戦モードとみなされる
- ゲームの状態は見られるが操作はできない

### 要件11.1: 最後の1人での勝利宣言
✅ `checkVictory()`関数で実装
- 脱落していないプレイヤーが1人だけの場合、そのプレイヤーを勝者として返す

### 要件11.2: 勝利メッセージの表示
✅ `getVictoryMessage()`関数で実装
- 勝者の色に応じた日本語メッセージを生成
- 例: "赤プレイヤーの勝利！"

### 要件11.3: 勝利時のゲーム停止
✅ 統合例で実装
- `gameOver`フラグで管理
- 勝者が決定したらゲームループを停止

## 使用方法

### 基本的な使い方

```typescript
import { checkAllEliminations, checkVictory, getVictoryMessage } from './EliminationSystem';

// ゲームループ内で
function update(deltaTime: number) {
    // ... 玉の移動、タイルの色変更など ...

    // 脱落判定
    const eliminated = checkAllEliminations(players, board);
    for (const player of eliminated) {
        console.log(`Player ${player.id} eliminated!`);
    }

    // 勝利判定
    const winner = checkVictory(players);
    if (winner) {
        const message = getVictoryMessage(winner);
        console.log(message);
        // ゲームを停止
        gameOver = true;
    }
}
```

### プレイヤーの操作制御

```typescript
// プレイヤーが発射コマンドを実行する前にチェック
if (player.canControl()) {
    // 操作可能
    player.cannon.fire();
} else {
    // 脱落または無効化中
    console.log('Cannot control player');
}
```

## テストの実行

```bash
npm test EliminationSystem.test.ts
```

すべてのテストが合格することを確認済み（21/21テスト合格）。

## 今後の統合

このシステムは以下のコンポーネントと統合する必要があります:

1. **GameSystem**: メインゲームループに`checkAllEliminations()`と`checkVictory()`を追加
2. **RenderEngine**: 勝利メッセージの表示、観戦モードのUI表示
3. **InputHandler**: `player.canControl()`を使用して入力を制限

## 注意事項

- 脱落判定は毎フレーム実行されるため、パフォーマンスに配慮した実装
- すでに脱落したプレイヤーは再チェックをスキップ
- キャノンは脱落後も回転を続ける（要件3.4）
