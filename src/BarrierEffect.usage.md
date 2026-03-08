# バリア効果の使用方法

## 概要

バリア効果は、プレイヤーの色のタイルを30秒間保護する防御機能です。バリアが有効な間、他のプレイヤーはそのタイルの色を変更できません。

## 実装された要件

- **要件9.1**: バリアが有効な間、プレイヤーの色のタイルは他の色に変更されない
- **要件9.2**: バリアは30秒間有効
- **要件9.3**: 30秒経過後、バリアは解除される
- **要件9.4**: バリアの残り時間を表示する

## 主要な関数

### `canChangeTileColor()`

タイルの色変更が許可されているかチェックします。

```typescript
function canChangeTileColor(
    currentColor: PlayerColor | null,
    newColor: PlayerColor,
    players: Player[]
): boolean
```

**パラメータ:**
- `currentColor`: 現在のタイルの色（nullの場合は空のタイル）
- `newColor`: 変更しようとしている色
- `players`: すべてのプレイヤーの配列

**戻り値:**
- `true`: 色変更が許可される
- `false`: バリアで防止される

**動作:**
1. タイルに色がない場合は常に変更可能
2. 同じ色に変更する場合は常に許可
3. 現在の色のプレイヤーのバリアが有効な場合は変更を防止
4. それ以外の場合は変更可能

### `updateBarrierTime()`

バリアの残り時間を更新します。

```typescript
function updateBarrierTime(player: Player, deltaTime: number): void
```

**パラメータ:**
- `player`: プレイヤー
- `deltaTime`: 経過時間（秒）

**動作:**
1. バリアの残り時間を減らす
2. 残り時間が0になったらバリアを解除
3. 残り時間は0未満にならない

## 使用例

### 1. Boardクラスでの使用

```typescript
import { BoardImpl } from './Board';
import type { Player } from './interfaces/Player';

// ボードを作成
const board = new BoardImpl();

// プレイヤーを設定
const players: Player[] = [
    {
        id: 0,
        color: 'red',
        barrierActive: true,
        barrierTimeRemaining: 30,
        // ... その他のプロパティ
    },
];

board.setPlayers(players);

// タイルの色を設定
board.setTileColor(5, 10, 'red'); // 成功: true

// バリアが有効なので色変更は防止される
const result = board.setTileColor(5, 10, 'blue'); // 失敗: false
console.log(result); // false
console.log(board.getTile(5, 10).color); // 'red' (変更されていない)
```

### 2. ゲームループでのバリア時間更新

```typescript
import { updateBarrierTime } from './BarrierEffect';
import type { Player } from './interfaces/Player';

function gameLoop(players: Player[], deltaTime: number) {
    // 各プレイヤーのバリア時間を更新
    for (const player of players) {
        updateBarrierTime(player, deltaTime);
    }
}

// 使用例
const player: Player = {
    id: 0,
    color: 'red',
    barrierActive: true,
    barrierTimeRemaining: 30,
    // ... その他のプロパティ
};

// 1秒経過
gameLoop([player], 1);
console.log(player.barrierTimeRemaining); // 29

// 29秒経過
gameLoop([player], 29);
console.log(player.barrierTimeRemaining); // 0
console.log(player.barrierActive); // false (自動的に解除される)
```

### 3. ルーレット効果との統合

```typescript
import { applyRouletteEffect } from './RouletteEffects';
import { updateBarrierTime } from './BarrierEffect';
import type { Player } from './interfaces/Player';

// ルーレットでバリアを発動
const player: Player = {
    id: 0,
    color: 'red',
    barrierActive: false,
    barrierTimeRemaining: 0,
    // ... その他のプロパティ
};

applyRouletteEffect('barrier', player);
console.log(player.barrierActive); // true
console.log(player.barrierTimeRemaining); // 30

// ゲームループで時間を更新
function gameLoop(deltaTime: number) {
    updateBarrierTime(player, deltaTime);
    
    // バリアの残り時間を表示（要件9.4）
    if (player.barrierActive) {
        console.log(`バリア残り時間: ${player.barrierTimeRemaining.toFixed(1)}秒`);
    }
}
```

## 統合ポイント

### Boardクラス

`BoardImpl`クラスは自動的にバリア効果をチェックします：

```typescript
// setTileColorは内部でcanChangeTileColorを呼び出す
const success = board.setTileColor(x, y, color);
if (!success) {
    console.log('バリアで保護されているため、色を変更できません');
}
```

### GameSystemクラス（将来の実装）

GameSystemクラスでは以下を実装する必要があります：

1. **プレイヤーリストの設定**
   ```typescript
   board.setPlayers(players);
   ```

2. **バリア時間の更新**
   ```typescript
   for (const player of players) {
       updateBarrierTime(player, deltaTime);
   }
   ```

3. **バリア残り時間の表示**
   ```typescript
   for (const player of players) {
       if (player.barrierActive) {
           renderBarrierTimer(player.id, player.barrierTimeRemaining);
       }
   }
   ```

## テスト

バリア効果は以下のテストでカバーされています：

- `src/BarrierEffect.test.ts`: バリア効果のロジックテスト
- `src/Board.test.ts`: Boardクラスとの統合テスト
- `src/RouletteEffects.test.ts`: ルーレット効果との統合テスト

すべてのテストを実行：
```bash
npm test
```

特定のテストのみ実行：
```bash
npm test src/BarrierEffect.test.ts
```

## 注意事項

1. **プレイヤーリストの設定**: `Board.setPlayers()`を呼び出さないと、バリア効果は機能しません
2. **時間管理**: `updateBarrierTime()`を毎フレーム呼び出す必要があります
3. **戻り値のチェック**: `setTileColor()`の戻り値をチェックして、色変更が成功したか確認してください
4. **表示**: バリアの残り時間（`barrierTimeRemaining`）をUIに表示する必要があります（要件9.4）

## 次のステップ

タスク5.2は完了しました。バリア効果の基本実装が完了し、以下が実装されています：

- ✅ 30秒間の色変更防止（要件9.1）
- ✅ 残り時間の管理（要件9.2, 9.3）
- ✅ 残り時間の表示データ（要件9.4）

次のタスクに進むことができます。
